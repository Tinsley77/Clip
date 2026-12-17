/* 数据导出/导入/WebDAV 备份。API 密钥始终不进入备份。 */
import { db, save, exportData, importData, SCOPES, getWebdavPass } from './store.js';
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

export function loadImportFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try { resolve(JSON.parse(String(reader.result || ''))); } catch { reject(new Error('文件不是合法 JSON')); }
    };
    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.readAsText(file);
  });
}

export function openImportPicker() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'application/json,.json';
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
