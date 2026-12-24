import { db, save, exportData, importData, SCOPES, getWebdavPass, flushSave } from './store.js';
import { download, readFileAsText, fmtBytes } from '../util.js';
import { toast, openSheet, confirmDialog } from '../ui.js';

function filename(prefix = '夹子备份') {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `${prefix}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`;
}

function recordFailure(message, name, text, s, url) {
  const record = { at: Date.now(), filename: name, size: new Blob([text]).size, status: 'error', error: message, path: s.path || '/', url };
  s.backupRecords = [record, ...(s.backupRecords || [])].slice(0, 8);
  db.data.settings.sidebar.lastBackupResult = 'error';
  save();
}

export function exportSnapshotFile(scopes = SCOPES.map(s => s[0])) {
  const snap = exportData(scopes);
  download(filename('夹子备份'), JSON.stringify(snap, null, 2));
  toast('已生成本地备份文件', { ic: 'download' });
  return snap;
}

export async function backupToWebdav() {
  const s = db.data.settings.data;
  const w = s.webdav || {};
  if (!w.url) throw new Error('还没有填写 WebDAV 地址');
  const pass = getWebdavPass();
  const snap = exportData(SCOPES.map(sc => sc[0]));
  const text = JSON.stringify(snap);
  const name = filename('backup');
  const base = String(w.url).replace(/\/+$/, '');
  const path = String(w.path || '/').replace(/^\/?/, '/').replace(/\/?$/, '/');
  const url = base + path + name;
  const auth = 'Basic ' + btoa(unescape(encodeURIComponent(`${w.user || ''}:${pass || ''}`)));
  let res;
  try {
    res = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': auth }, body: text });
  } catch (e) {
    recordFailure('网络连接失败，或 WebDAV 服务不允许跨域请求', name, text, s, url);
    throw new Error('网络连接失败，或 WebDAV 服务不允许跨域请求');
  }
  if (!res.ok) {
    recordFailure(`WebDAV 返回 HTTP ${res.status}`, name, text, s, url);
    throw new Error(`WebDAV 返回 HTTP ${res.status}`);
  }
  const record = { at: Date.now(), filename: name, size: new Blob([text]).size, status: 'ok', path, url };
  s.backupRecords = [record, ...(s.backupRecords || [])].slice(0, 8);
  db.data.settings.sidebar.lastBackupAt = Date.now();
  db.data.settings.sidebar.lastBackupResult = 'ok';
  s.reminder.lastAt = Date.now();
  save();
  toast('已备份到 WebDAV', { ic: 'cloud' });
  return record;
}

async function zipEntries(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const u16 = o => dv.getUint16(o, true);
  const u32 = o => dv.getUint32(o, true);
  let eocd = -1;
  const min = Math.max(0, buf.length - 22 - 65536);
  for (let i = buf.length - 22; i >= min; i--) {
    if (u32(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('不是有效的 ZIP 文件');
  const total = u16(eocd + 10);
  const td = new TextDecoder('utf-8');
  const entries = [];
  let off = u32(eocd + 16);
  for (let i = 0; i < total; i++) {
    if (u32(off) !== 0x02014b50) throw new Error('ZIP 目录损坏');
    const method = u16(off + 10);
    const csize = u32(off + 20);
    const nameLen = u16(off + 28);
    const extraLen = u16(off + 30);
    const commentLen = u16(off + 32);
    const local = u32(off + 42);
    const name = td.decode(buf.subarray(off + 46, off + 46 + nameLen));
    entries.push({ name, isDir: name.endsWith('/'), method, csize, local });
    off += 46 + nameLen + extraLen + commentLen;
  }
  for (const e of entries) {
    e.bytes = async () => {
      if (u32(e.local) !== 0x04034b50) throw new Error('ZIP 本地头损坏');
      const n = u16(e.local + 26);
      const x = u16(e.local + 28);
      const start = e.local + 30 + n + x;
      const raw = buf.subarray(start, start + e.csize);
      if (e.method === 0) return raw;
      if (e.method === 8) {
        const ds = new DecompressionStream('deflate-raw');
        const stream = new Blob([raw]).stream().pipeThrough(ds);
        return new Uint8Array(await new Response(stream).arrayBuffer());
      }
      throw new Error(`不支持的压缩方式 ${e.method}`);
    };
    e.text = async () => td.decode(await e.bytes());
  }
  return entries;
}

async function findBackupJson(entries) {
  const files = entries.filter(e => !e.isDir && !/__MACOSX/.test(e.name) && /\.json$/i.test(e.name));
  files.sort((a, b) => {
    const score = n => /(^|\/)data\.json$/i.test(n) ? 0 : /backup/i.test(n) ? 1 : /export/i.test(n) ? 2 : 3;
    return score(a.name) - score(b.name) || a.name.length - b.name.length;
  });
  if (!files.length) throw new Error('压缩包里没有 JSON 文件');
  for (const e of files) {
    try {
      const obj = JSON.parse(String(await e.text()).replace(/^\uFEFF/, ''));
      if (obj && (obj.data || obj.messages || obj.letters || obj.board || obj.wordCards || obj.version != null || isLegacyChatBackup(obj))) return obj;
    } catch (err) {}
  }
  throw new Error('压缩包里的 JSON 不是可识别的备份' + (files.length ? '（' + files.slice(0, 3).map(e => e.name).join('、') + '）' : ''));
}

async function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error('读取图片失败'));
    r.readAsDataURL(blob);
  });
}

function mimeForImage(name) {
  const m = name.match(/\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i);
  if (!m) return 'application/octet-stream';
  return { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp', avif: 'image/avif' }[m[1].toLowerCase()];
}

async function resolveZipImages(obj, entries) {
  const ext = /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i;
  const map = new Map();
  const baseMap = new Map();
  for (const e of entries) {
    if (e.isDir || !ext.test(e.name)) continue;
    map.set(e.name, e);
    const base = e.name.split('/').pop();
    if (!baseMap.has(base)) baseMap.set(base, e);
  }
  if (!map.size) return obj;
  const resolve = async s => {
    if (typeof s !== 'string') return s;
    if (/^(data:|https?:|blob:)/i.test(s)) return s;
    const hit = map.get(s) || baseMap.get(s.split('/').pop());
    if (!hit) return s;
    try { return await blobToDataURL(new Blob([await hit.bytes()], { type: mimeForImage(hit.name) })); } catch { return s; }
  };
  async function walk(v) {
    if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) v[i] = await walk(v[i]); return v; }
    if (v && typeof v === 'object') { for (const k of Object.keys(v)) v[k] = await walk(v[k]); return v; }
    return resolve(v);
  }
  return walk(obj);
}

function isLegacyChatBackup(obj) {
  if (!obj || typeof obj !== 'object') return false;
  if (obj.formatVersion === 5 && obj.type === 'chatapp-backup-v5') return true;
  if (obj.formatVersion === 4 && obj.type === 'chatapp-backup-v4') return true;
  if (obj.indexedDB && typeof obj.indexedDB === 'object') return true;
  if (obj.localforage && typeof obj.localforage === 'object') return true;
  return false;
}

function legacyId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function legacyMs(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v < 1e12 ? v * 1000 : v;
  if (v instanceof Date) return v.getTime();
  const n = Date.parse(String(v || ''));
  return Number.isFinite(n) ? n : Date.now();
}

function legacyArray(v) {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string') {
    try { const p = JSON.parse(v); return Array.isArray(p) ? p : []; } catch { return []; }
  }
  return [];
}

function legacyTextList(v) {
  return legacyArray(v).map(x => typeof x === 'string' ? x : (x && typeof x.text === 'string' ? x.text : '')).map(x => x.trim()).filter(Boolean);
}

function inlineMedia(node, store) {
  if (node === null || node === undefined) return node;
  if (Array.isArray(node)) { for (let i = 0; i < node.length; i++) node[i] = inlineMedia(node[i], store); return node; }
  if (typeof node === 'object') {
    if (typeof node.__mRef === 'string' && store[node.__mRef] !== undefined) return store[node.__mRef];
    for (const k of Object.keys(node)) node[k] = inlineMedia(node[k], store);
    return node;
  }
  return node;
}

function inlineJsonString(v, store) {
  if (typeof v !== 'string') return v;
  try { return JSON.stringify(inlineMedia(JSON.parse(v), store)); } catch { return v; }
}

async function restoreLegacyMedia(obj, entries) {
  const store = { ...(obj && obj.mediaStore && typeof obj.mediaStore === 'object' ? obj.mediaStore : {}) };
  const idx = obj && obj.mediaIndex && typeof obj.mediaIndex === 'object' ? obj.mediaIndex : {};
  if (!entries || !entries.length) return store;
  const byName = new Map();
  for (const e of entries) {
    if (e.isDir) continue;
    byName.set(e.name.replace(/\\/g, '/'), e);
  }
  for (const [id, meta] of Object.entries(idx)) {
    if (store[id]) continue;
    const path = meta && meta.path ? String(meta.path).replace(/\\/g, '/') : `media/${id}`;
    const e = byName.get(path) || byName.get(path.replace(/^\.\//, '')) || byName.get(`media/${id}`);
    if (!e) continue;
    try {
      if (meta && meta.mime === 'text/plain+dataurl') store[id] = await e.text();
      else store[id] = await blobToDataURL(new Blob([await e.bytes()], { type: (meta && meta.mime) || mimeForImage(path) }));
    } catch (err) {}
  }
  return store;
}

function legacyLfGet(lf, prefix, base) {
  if (!lf || typeof lf !== 'object') return undefined;
  if (prefix && Object.prototype.hasOwnProperty.call(lf, prefix + base)) return lf[prefix + base];
  const key = Object.keys(lf).find(k => k === base || k.endsWith('_' + base));
  return key ? lf[key] : undefined;
}

function legacyLfSession(lf, obj) {
  const keys = Object.keys(lf || {});
  if (obj && obj.appPrefix && obj.sessionId) {
    const p = obj.appPrefix + obj.sessionId + '_';
    if (keys.some(k => k.startsWith(p))) return p;
  }
  const k = keys.find(x => x.endsWith('_chatMessages')) || keys.find(x => x.endsWith('_chatSettings'));
  if (!k) return '';
  return k.slice(0, -(k.endsWith('_chatMessages') ? 'chatMessages' : 'chatSettings').length);
}

async function convertLegacyChatBackup(obj, entries) {
  const lf = obj.localforage || obj.indexedDB || {};
  const media = await restoreLegacyMedia(obj, entries);
  for (const k of Object.keys(lf)) lf[k] = inlineMedia(lf[k], media);
  const ls = obj.localStorage && typeof obj.localStorage === 'object' ? obj.localStorage : {};
  for (const k of Object.keys(ls)) ls[k] = inlineJsonString(ls[k], media);
  const prefix = legacyLfSession(lf, obj);
  const get = base => legacyLfGet(lf, prefix, base);
  const settings = get('chatSettings') && typeof get('chatSettings') === 'object' ? get('chatSettings') : {};
  const personaList = legacyArray(get('partnerPersonas'));
  const partnerAvatar = get('partnerAvatar') || '';
  const myAvatar = get('myAvatar') || '';
  const rawMessages = legacyArray(get('chatMessages'));
  // 老版本支持多角色：把除了「我」和系统以外的 sender 名都当成独立角色，
  // 否则别的角色的消息会全部堆到主角色那一侧。
  const senderNames = [];
  rawMessages.forEach(m => {
    if (!m || typeof m !== 'object') return;
    const s = typeof m.sender === 'string' ? m.sender.trim() : '';
    if (!s || s === 'user' || s === 'system') return;
    if (m.type === 'system' || m.type === 'call-event') return;
    if (!senderNames.includes(s)) senderNames.push(s);
  });
  const roleNames = personaList.length
    ? personaList.slice(0, 6).map(p => (p && p.name) || settings.partnerName || 'TA')
    : (() => {
        const ordered = [];
        const mainName = settings.partnerName || 'TA';
        ordered.push(mainName);                       // 主角色固定排第一
        senderNames.forEach(n => { if (!ordered.includes(n)) ordered.push(n); });
        return ordered.slice(0, 6);
      })();
  if (!roleNames.length) roleNames.push(settings.partnerName || 'TA');
  const colors = ['#8ED125', '#6F8FC9', '#E58C6A', '#B48CDB', '#4FA8A0', '#D89A3D'];
  const roles = roleNames.map((name, i) => ({
    id: `r_legacy_${i + 1}`, name, emoji: '', color: colors[i % colors.length],
    avatar: (personaList[i] && personaList[i].avatar) || (i === 0 ? partnerAvatar : ''),
    nicknames: [], statusCardId: '', createdAt: Date.now(),
  }));
  const activeRoleId = roles[0].id;
  const nameToRoleId = {};
  roles.forEach(r => { if (r.name) nameToRoleId[r.name] = r.id; });
  const profile = { name: settings.myName || '我', emoji: '🌙', color: '#6F8FC9', nicknames: [], avatar: myAvatar };
  const messages = rawMessages.map(m => {
    if (!m || typeof m !== 'object') return null;
    const sender = typeof m.sender === 'string' ? m.sender.trim() : '';
    const system = m.type === 'system' || m.type === 'call-event' || sender === 'system';
    const from = system ? 'system' : (sender === 'user' ? 'me' : 'ta');
    const image = typeof m.image === 'string' ? m.image : '';
    const kind = system ? 'system' : (image ? 'image' : 'text');
    // 按发送者归到对应角色；系统事件则从文案里匹配角色名（如「梦角 拍了拍手」）
    let roleId = from === 'me' ? activeRoleId : (nameToRoleId[sender] || '');
    if (!roleId) {
      const text = String(m.text || '');
      const hit = roles.find(r => r.name && text.includes(r.name));
      roleId = hit ? hit.id : activeRoleId;
    }
    return {
      id: String(m.id != null ? m.id : legacyId('m')), roleId, from, kind,
      text: m.text || '', image, at: legacyMs(m.timestamp || m.time || m.at),
      status: m.status || (from === 'me' ? 'read' : null), read: m.read !== false,
      quoteId: m.replyTo && m.replyTo.id != null ? String(m.replyTo.id) : null,
    };
  }).filter(Boolean);
  const envelope = get('envelopeData') && typeof get('envelopeData') === 'object' ? get('envelopeData') : {};
  const letters = [];
  legacyArray(envelope.outbox).forEach(l => {
    if (!l) return;
    letters.push({
      id: String(l.id != null ? l.id : legacyId('l')), roleId: activeRoleId, direction: 'out',
      title: '寄出的信', body: l.content || '', images: [], sign: profile.name, read: true,
      at: legacyMs(l.sentTime), replyToId: null, source: 'user', readAt: 0,
    });
  });
  legacyArray(envelope.inbox).forEach(l => {
    if (!l) return;
    letters.push({
      id: String(l.id != null ? l.id : legacyId('l')), roleId: activeRoleId, direction: 'in',
      title: '回信', body: l.content || '', images: [], sign: roles[0].name,
      read: !l.isNew, at: legacyMs(l.receivedTime), replyToId: l.refId != null ? String(l.refId) : null,
      source: 'user', readAt: l.isNew ? 0 : legacyMs(l.receivedTime),
    });
  });
  const cards = [];
  const addTextCards = (list, cat) => {
    for (const text of legacyTextList(list)) cards.push({
      id: legacyId('w'), text, image: '', cat, source: 'handwrite', joinable: cat === 'main',
      blocked: false, groupId: null, createdAt: Date.now(),
    });
  };
  addTextCards(get('customReplies'), 'main');
  addTextCards(get('customEmojis'), 'emoji');
  addTextCards(get('customPokes'), 'poke');
  addTextCards(get('customStatuses'), 'status');
  const stickers = [...legacyArray(get('stickerLibrary')), ...legacyArray(get('myStickerLibrary'))];
  for (const s of stickers) {
    const img = typeof s === 'string' ? s : (s && (s.image || s.src || s.data) ? (s.image || s.src || s.data) : '');
    if (img) cards.push({ id: legacyId('w'), text: '表情包', image: img, cat: 'sticker', source: 'handwrite', joinable: false, blocked: false, groupId: null, createdAt: Date.now() });
  }
  const wordBank = legacyArray(get('wordBank')).map(w => typeof w === 'string' ? { text: w, source: 'chat' } : w).filter(Boolean);
  const v11 = {
    version: 11, activeRoleId, roles, profile, messages, letters,
    board: { entries: [], meta: { lastReadAt: {} } },
    wordCards: cards, wordBank, collections: [],
    settings: {
      chat: {
        quote: settings.replyEnabled !== false,
        readReceipt: settings.readReceiptsEnabled !== false,
        typing: settings.typingIndicatorEnabled !== false,
        replyCount: 'random',
        waitMin: Math.max(1, Math.round(Number(settings.replyDelayMin || 3000) / 1000)),
        waitMax: Math.max(1, Math.round(Number(settings.replyDelayMax || 7000) / 1000)),
        waitUnit: 's',
      },
    },
    ui: { onboarded: true, lastRoute: '/home' },
  };
  return { app: '夹子', version: '1.1', schema: 11, exportedAt: obj.timestamp || new Date().toISOString(), data: v11 };
}

export async function loadImportFile(file) {
  const name = String(file.name || '').toLowerCase();
  if (name.endsWith('.zip') || file.type === 'application/zip' || file.type === 'application/x-zip-compressed') {
    const entries = await zipEntries(file);
    const found = await findBackupJson(entries);
    if (isLegacyChatBackup(found)) return convertLegacyChatBackup(found, entries);
    await resolveZipImages(found, entries);
    return found;
  }
  const text = String(await file.text()).replace(/^\uFEFF/, '');
  let obj;
  try { obj = JSON.parse(text); } catch { throw new Error('文件不是合法 JSON'); }
  if (isLegacyChatBackup(obj)) return convertLegacyChatBackup(obj, null);
  return obj;
}

export function openImportPicker() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.json,.zip,application/json,application/zip,application/x-zip-compressed';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    try {
      const obj = await loadImportFile(f);
      const data = obj.data || obj;
      const count = {
        messages: data.messages?.length || 0, letters: data.letters?.length || 0,
        board: data.board?.entries?.length || 0, collections: data.collections?.length || 0,
      };
      const choice = await new Promise(resolve => {
        const api = openSheet({
          title: '导入备份',
          body: `<div class="card pad">识别到：<b>${count.messages}</b> 条消息 · <b>${count.letters}</b> 封信 · <b>${count.board}</b> 条留言 · <b>${count.collections}</b> 条收藏</div>
            <div class="sheet-actions" style="margin-top:12px">
              <button class="act" data-mode="merge">合并到当前数据</button>
              <button class="act danger" data-mode="overwrite">覆盖当前全部数据</button>
            </div>`,
          onMount(a) {
            a.body.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
              a.close(() => resolve(b.dataset.mode));
            });
          },
        });
      });
      if (!choice) return;
      importData(obj, choice);
      await flushSave();
      toast('导入完成，正在重新载入', { ic: 'checkCircle' });
      setTimeout(() => location.reload(), 500);
    } catch (e) {
      toast(e.message || '导入失败', { ic: 'alert' });
    }
  };
  inp.click();
}

export function maybeAutoBackup() {
  const s = db.data.settings;
  if (!s.sidebar.autoBackup) return;
  if (!s.data.webdav?.url) return;
  backupToWebdav().catch(e => {
    s.sidebar.lastBackupResult = 'error';
    save();
    console.warn('auto backup failed', e);
  });
}

function nextReminderTime(r, after) {
  const now = new Date();
  const [hh, mm] = String(r.time || '20:00').split(':').map(Number);
  if (r.freq === 'daily') {
    const d = new Date(now); d.setHours(hh || 0, mm || 0, 0, 0);
    if (after < d.getTime()) return d.getTime();
    d.setDate(d.getDate() + 1); return d.getTime();
  }
  if (r.freq === 'weekly') {
    const target = Number(r.day) || 0;
    const d = new Date(now); d.setHours(hh || 0, mm || 0, 0, 0);
    d.setDate(d.getDate() + ((target - d.getDay() + 7) % 7));
    while (d.getTime() <= after) d.setDate(d.getDate() + 7);
    return d.getTime();
  }
  const day = Math.max(1, Math.min(31, Number(r.day) || 1));
  const base = new Date(now); base.setHours(hh || 0, mm || 0, 0, 0); base.setDate(1);
  const mk = (y, m) => new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()), hh || 0, mm || 0, 0, 0);
  let c = mk(base.getFullYear(), base.getMonth());
  if (c.getTime() <= after) c = mk(base.getFullYear(), base.getMonth() + 1);
  return c.getTime();
}

export function runReminderIfDue() {
  const r = db.data.settings.data.reminder || {};
  if (!r.on) return;
  const last = r.lastAt || 0;
  if (Date.now() < nextReminderTime(r, last)) return;
  r.lastAt = Date.now();
  save();
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('夹子 · 备份提醒', { body: '该检查一下本地数据备份了。' });
    } else {
      toast('备份提醒：该检查一下本地数据备份了', { ic: 'bell', ms: 3200 });
    }
  } catch { toast('备份提醒：该检查一下本地数据备份了', { ic: 'bell', ms: 3200 }); }
}

export { fmtBytes, download, readFileAsText };
