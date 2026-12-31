import { ymd, hm, uid, startOfDay, normalizeStrict, clamp } from '../util.js';

export const KEY = 'clip.v20';
export const META_KEY = 'clip.v20.meta';
const OLD_KEY = 'clip.v11';
const SECRET_KEY = 'clip.v20.secrets';
const IDB_NAME = 'clip-pwa-v2';
const IDB_STORE = 'kv';
const IDB_DATA = 'data';
const IDB_MEDIA_PREFIX = 'media:';
const MEDIA_REF_PREFIX = 'clip-media:';
const MEDIA_MIN_LEN = 512;
let idbPromise = null;
let saveTimer = null;
let pendingSave = Promise.resolve();
let saveDirty = false;
let embeddedMediaFound = false;
let needsMediaCompaction = false;
const mediaById = new Map();
const mediaIdByData = new Map();
const persistedMedia = new Set();

function idbOpen() {
  if (!idbPromise) {
    idbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) { reject(new Error('IndexedDB unavailable')); return; }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) req.result.createObjectStore(IDB_STORE);
      };
      req.onsuccess = () => {
        const idb = req.result;
        idb.onversionchange = () => { idb.close(); idbPromise = null; };
        resolve(idb);
      };
      req.onerror = () => { idbPromise = null; reject(req.error || new Error('IndexedDB open failed')); };
      req.onblocked = () => { idbPromise = null; reject(new Error('IndexedDB blocked')); };
    });
  }
  return idbPromise;
}
async function idbGet(key) {
  const idb = await idbOpen();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function idbSet(key, value) {
  const idb = await idbOpen();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
    tx.objectStore(IDB_STORE).put(value, key);
  });
}
async function idbSetMany(entries) {
  const idb = await idbOpen();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
    const store = tx.objectStore(IDB_STORE);
    for (const [key, value] of entries) store.put(value, key);
  });
}
async function idbReadMedia() {
  const idb = await idbOpen();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, 'readonly');
    const store = tx.objectStore(IDB_STORE);
    const range = IDBKeyRange.bound(IDB_MEDIA_PREFIX, IDB_MEDIA_PREFIX + '\uffff');
    const keysReq = store.getAllKeys(range);
    const valsReq = store.getAll(range);
    tx.oncomplete = () => {
      const keys = keysReq.result || [];
      const vals = valsReq.result || [];
      const out = [];
      for (let i = 0; i < keys.length && i < vals.length; i++) {
        out.push([String(keys[i]).slice(IDB_MEDIA_PREFIX.length), vals[i]]);
      }
      resolve(out);
    };
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('读取媒体失败'));
  });
}
async function idbClear() {
  const idb = await idbOpen();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('清空 IndexedDB 失败'));
    tx.objectStore(IDB_STORE).clear();
  });
}
function measureSize(value) {
  if (value === null || value === undefined) return 0;
  const type = typeof value;
  if (type === 'string') return value.length * 2;
  if (type === 'number') return 8;
  if (type === 'boolean') return 4;
  if (Array.isArray(value)) {
    let bytes = 0;
    for (let i = 0; i < value.length; i++) bytes += measureSize(value[i]);
    return bytes;
  }
  if (type === 'object') {
    let bytes = 0;
    for (const key of Object.keys(value)) bytes += key.length * 2 + measureSize(value[key]);
    return bytes;
  }
  return 0;
}
function rememberMedia(id, dataUrl) {
  mediaById.set(id, dataUrl);
  mediaIdByData.set(dataUrl, id);
}
function mediaIdFor(dataUrl) {
  let id = mediaIdByData.get(dataUrl);
  if (!id) {
    id = uid('md');
    mediaIdByData.set(dataUrl, id);
    mediaById.set(id, dataUrl);
  }
  return id;
}
// 大图片单独存，主数据保存时只写 clip-media:<id> 引用，避免每次操作都复制几十 MB 字符串
function extractMedia(value, used) {
  if (typeof value === 'string') {
    if (value.length >= MEDIA_MIN_LEN && value.startsWith('data:')) {
      const id = mediaIdFor(value);
      used.add(id);
      return MEDIA_REF_PREFIX + id;
    }
    return value;
  }
  if (Array.isArray(value)) {
    const out = new Array(value.length);
    for (let i = 0; i < value.length; i++) out[i] = extractMedia(value[i], used);
    return out;
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value)) out[key] = extractMedia(value[key], used);
    return out;
  }
  return value;
}
function hydrateMedia(value) {
  if (typeof value === 'string') {
    if (value.startsWith(MEDIA_REF_PREFIX)) {
      const id = value.slice(MEDIA_REF_PREFIX.length);
      return mediaById.get(id) ?? value;
    }
    if (value.length >= MEDIA_MIN_LEN && value.startsWith('data:')) embeddedMediaFound = true;
    return value;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) value[i] = hydrateMedia(value[i]);
    return value;
  }
  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) value[key] = hydrateMedia(value[key]);
    return value;
  }
  return value;
}
export const SCOPES = [
  ['chat', '聊天消息'],
  ['letter', '信封'],
  ['board', '留言'],
  ['collection', '收藏'],
  ['meta', '资料、字卡与设置'],
];

const listeners = new Set();

function emptySecrets() {
  return {
    chat: { key: '', expiresAt: 0, expired: false, days: 0 },
    tools: { key: '', expiresAt: 0, expired: false, days: 0 },
    // 模型密钥统一存在一份池子里，聊天 / API 两个入口共用
    models: {},
    webdav: { pass: '' },
  };
}
export function loadSecrets() {
  try {
    const raw = localStorage.getItem(SECRET_KEY);
    if (!raw) return emptySecrets();
    const s = JSON.parse(raw);
    const base = emptySecrets();
    // 兼容老版本：以前按入口分成 chatModels / toolsModels 两个桶，这里合并成一份
    const models = { ...(s.models || {}) };
    for (const k of ['chatModels', 'toolsModels']) {
      const bucket = s[k];
      if (!bucket || typeof bucket !== 'object') continue;
      for (const [id, v] of Object.entries(bucket)) {
        if (v && v.key && !(models[id] && models[id].key)) models[id] = { ...v };
      }
    }
    const { chatModels, toolsModels, ...rest } = s;
    return {
      ...base, ...rest,
      chat: { ...base.chat, ...(s.chat || {}) },
      tools: { ...base.tools, ...(s.tools || {}) },
      models,
      webdav: { ...base.webdav, ...(s.webdav || {}) },
    };
  } catch { return emptySecrets(); }
}
export function saveSecrets(s) {
  try { localStorage.setItem(SECRET_KEY, JSON.stringify(s)); } catch {}
}
export function keyInfo(kind) {
  const s = loadSecrets();
  const x = s[kind] || emptySecrets()[kind];
  if (x.key && x.expiresAt && x.expiresAt <= Date.now()) {
    x.key = '';
    x.expired = true;
    s[kind] = x;
    saveSecrets(s);
  }
  return { configured: !!x.key, expired: !!x.expired, expiresAt: x.expiresAt || 0, days: x.days || 0 };
}
export function getKey(kind) {
  const s = loadSecrets();
  const x = s[kind] || {};
  if (x.key && x.expiresAt && x.expiresAt <= Date.now()) {
    x.key = '';
    x.expired = true;
    s[kind] = x;
    saveSecrets(s);
    return '';
  }
  return x.key || '';
}
function secretBucket() {
  return 'models';
}
// 密钥共用一份：写完后要把所有「当前使用」的入口副本一起刷新
function syncActiveSecret(s, id, value) {
  for (const kind of ['chat', 'tools']) {
    if (id === activeModelId(kind)) s[kind] = { ...value };
  }
}
function activeModelId(kind) {
  const c = db && db.data && db.data.ai ? db.data.ai[kind] : null;
  return c && c.activeId ? c.activeId : '';
}
function emptyModelSecret() {
  return { key: '', expiresAt: 0, expired: false, days: 0 };
}
function checkModelSecret(kind, id) {
  const s = loadSecrets();
  const bucket = s[secretBucket()] || {};
  let x = bucket[id] || emptyModelSecret();
  if (x.key && x.expiresAt && x.expiresAt <= Date.now()) {
    x = { ...x, key: '', expired: true };
    bucket[id] = x;
    s[secretBucket()] = bucket;
    syncActiveSecret(s, id, x);
    saveSecrets(s);
  }
  return { s, bucket, x };
}
export function modelKeyInfo(kind, id) {
  const { x } = checkModelSecret(kind, id);
  return { configured: !!x.key, expired: !!x.expired, expiresAt: x.expiresAt || 0, days: x.days || 0 };
}
export function getModelKey(kind, id) {
  return checkModelSecret(kind, id).x.key || '';
}
export function setModelKey(kind, id, key, days) {
  const s = loadSecrets();
  const bucket = s[secretBucket()] || {};
  const value = { key: String(key || '').trim(), expiresAt: days ? Date.now() + days * 864e5 : 0, expired: false, days: days || 0 };
  bucket[id] = value;
  s[secretBucket()] = bucket;
  syncActiveSecret(s, id, value);
  saveSecrets(s);
}
export function setModelKeyRetention(kind, id, days) {
  const s = loadSecrets();
  const bucket = s[secretBucket()] || {};
  const x = bucket[id] || emptyModelSecret();
  if (!x.key) return;
  x.expiresAt = days ? Date.now() + days * 864e5 : 0;
  x.expired = false;
  x.days = days || 0;
  bucket[id] = x;
  s[secretBucket()] = bucket;
  syncActiveSecret(s, id, x);
  saveSecrets(s);
}
export function clearModelKey(kind, id) {
  const s = loadSecrets();
  const bucket = s[secretBucket()] || {};
  bucket[id] = emptyModelSecret();
  s[secretBucket()] = bucket;
  syncActiveSecret(s, id, emptyModelSecret());
  saveSecrets(s);
}
export function syncActiveModelKey(kind) {
  const id = activeModelId(kind);
  if (!id) return;
  const s = loadSecrets();
  const bucket = s[secretBucket()] || {};
  s[kind] = { ...(bucket[id] || emptyModelSecret()) };
  saveSecrets(s);
}
export function activateModel(kind, id) {
  const c = db.data.ai[kind];
  const model = (c.models || []).find(m => m.id === id);
  if (!model) return false;
  c.activeId = id;
  c.model = model.model;
  c.customModelId = '';
  c.baseUrl = model.baseUrl || '';
  c.retentionDays = model.retentionDays;
  save();
  syncActiveModelKey(kind);
  return true;
}
function migrateModelSecrets() {
  const s = loadSecrets();
  let changed = false;
  for (const kind of ['chat', 'tools']) {
    const id = activeModelId(kind);
    if (!id) continue;
    const bucketName = secretBucket(kind);
    const bucket = s[bucketName] || {};
    if (!bucket[id] && s[kind] && s[kind].key) {
      bucket[id] = { ...s[kind] };
      s[bucketName] = bucket;
      changed = true;
    }
  }
  if (changed) saveSecrets(s);
}
export function getWebdavPass() { return loadSecrets().webdav.pass || ''; }
export function setWebdavPass(pass) {
  const s = loadSecrets();
  s.webdav.pass = String(pass || '');
  saveSecrets(s);
}

const DAY = 864e5;
const nowMs = () => Date.now();
const ts = (date, time) => {
  const [Y, M, D] = date.split('-').map(Number);
  const [h, m] = (time || '12:00').split(':').map(Number);
  return new Date(Y, M - 1, D, h, m, 0, 0).getTime();
};
const ago = (n, h = 12, m = 0) => { const d = startOfDay(new Date()); d.setDate(d.getDate() - n); d.setHours(h, m, 0, 0); return d.getTime(); };

const MODEL_DEFAULTS = {
  chat: { model: 'Kimi K2', baseUrl: 'https://api.moonshot.cn/v1', retentionDays: 15 },
  tools: { model: 'DeepSeek V3', baseUrl: 'https://api.deepseek.com/v1', retentionDays: 30 },
};

function ensureModelConfig(c, kind) {
  const def = MODEL_DEFAULTS[kind];
  c.models = Array.isArray(c.models) ? c.models : [];
  c.models = c.models.filter(m => m && typeof m === 'object').map(m => ({
    id: String(m.id || uid('m')),
    model: String(m.model || m.customModelId || m.name || '').trim(),
    baseUrl: String(m.baseUrl || '').trim(),
    retentionDays: Number.isFinite(Number(m.retentionDays)) ? Number(m.retentionDays) : def.retentionDays,
    createdAt: Number(m.createdAt) || Date.now(),
  })).filter(m => m.model || m.baseUrl);
  if (!c.models.length) {
    const model = String(c.customModelId || c.model || def.model || '').trim();
    if (model || c.baseUrl) {
      c.models.push({
        id: `m_${kind}_default`, model: model || def.model, baseUrl: c.baseUrl || def.baseUrl,
        retentionDays: Number.isFinite(Number(c.retentionDays)) ? Number(c.retentionDays) : def.retentionDays, createdAt: Date.now(),
      });
    }
  }
  if (!c.activeId || !c.models.some(m => m.id === c.activeId)) c.activeId = c.models[0] ? c.models[0].id : '';
  const active = c.models.find(m => m.id === c.activeId);
  if (active) {
    c.model = active.model;
    c.customModelId = '';
    c.baseUrl = active.baseUrl || '';
    c.retentionDays = active.retentionDays;
  }
  return c;
}

// 聊天模型和 API 模型共用一个模型池：新增/修改一次，两个入口都能看到。
// 只有「当前使用哪个」仍然是各管各的（activeId 独立）。
function mergeModelPool(d) {
  const chat = d.ai.chat;
  const tools = d.ai.tools;
  const pool = [];
  const seen = new Set();
  for (const m of [...(chat.models || []), ...(tools.models || [])]) {
    if (!m || !m.id || seen.has(m.id)) continue;
    seen.add(m.id);
    pool.push(m);
  }
  if (!pool.length) return;
  // 指向同一个数组对象，运行时任一边 push / 修改都会同步
  chat.models = pool;
  tools.models = pool;
  for (const c of [chat, tools]) {
    if (!pool.some(m => m.id === c.activeId)) c.activeId = pool[0].id;
    const active = pool.find(m => m.id === c.activeId);
    if (active) {
      c.model = active.model;
      c.customModelId = '';
      c.baseUrl = active.baseUrl || '';
      c.retentionDays = active.retentionDays;
    }
  }
}

const AUTO_TAG_DEFAULTS = [
  { id: 'mood', name: '心情', options: ['开心', '难过', '思念', '平静'] },
  { id: 'place', name: '地点', options: ['家里', '公司', '咖啡厅', '沙发'] },
  { id: 'length', name: '字数', options: ['10 字以内', '20 字以内', '30 字以内'] },
];
export function defaultAutoTagDims() {
  return AUTO_TAG_DEFAULTS.map(d => ({ id: d.id, name: d.name, options: [...d.options] }));
}
export function normalizeAutoTagDims(value) {
  if (!Array.isArray(value)) return defaultAutoTagDims();
  const out = [];
  const names = new Set();
  const ids = new Set();
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;
    const name = String(raw.name || '').trim();
    const nameKey = normalizeStrict(name);
    if (!name || !nameKey || names.has(nameKey)) continue;
    let id = String(raw.id || '').trim();
    if (!id || ids.has(id)) id = uid('tag');
    ids.add(id);
    names.add(nameKey);
    const options = [];
    const seen = new Set();
    for (const item of Array.isArray(raw.options) ? raw.options : []) {
      const text = String(item || '').trim();
      const textKey = normalizeStrict(text);
      if (!text || !textKey || textKey === '无' || seen.has(textKey)) continue;
      seen.add(textKey);
      options.push(text);
    }
    out.push({ id, name, options });
  }
  return out;
}
export function autoTagDims() {
  if (!db.data || !db.data.ai || !Array.isArray(db.data.ai.autoTagDims)) return defaultAutoTagDims();
  return db.data.ai.autoTagDims;
}

function seedAi(roles) {
  const profiles = {
    r_adao: '你是阿岛，语气温和、真诚，像熟悉的人在认真回应。保留一点生活感和牵挂，不使用机械客服语气，不刻意煽情。尊重用户的表达节奏，不连续追问，不替用户做决定。',
    r_xiaodao: '你是小岛，慢热、爱吃，说话像在写便签。语气轻一点，别急着给建议。',
    r_azhou: '你是阿昼，作息混乱的自由职业者，永远在赶稿。语气有点困，但会认真听人说话。',
  };
  return {
    chat: {
      enabled: false, model: 'Kimi K2', customModelId: '', baseUrl: 'https://api.moonshot.cn/v1', retentionDays: 15, activeId: 'm_chat_default',
      models: [{ id: 'm_chat_default', model: 'Kimi K2', baseUrl: 'https://api.moonshot.cn/v1', retentionDays: 15, createdAt: Date.now() }],
    },
    tools: {
      model: 'DeepSeek V3', customModelId: '', baseUrl: 'https://api.deepseek.com/v1', retentionDays: 30, activeId: 'm_tools_default',
      models: [{ id: 'm_tools_default', model: 'DeepSeek V3', baseUrl: 'https://api.deepseek.com/v1', retentionDays: 30, createdAt: Date.now() }],
    },
    roles: Object.fromEntries(roles.map(r => [r.id, { personaPrompt: profiles[r.id] || `你是${r.name}。`, temperature: 0.7 }])),
    memories: [],
    tokenUsage: [],
    failures: [],
    autoHistory: [],
    autoTagDims: defaultAutoTagDims(),
    cardPrompt: '语气温和、真诚，像 TA 在认真回应用户。保留一点生活感和牵挂，不使用机械客服语气，不刻意煽情。',
  };
}

function normalizeChatTime(value) {
  const m = String(value || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return '';
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return '';
  return `${String(h).padStart(2, '0')}:${m[2]}`;
}
function normalizeChatProactivePlans(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  const ids = new Set();
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;
    const start = normalizeChatTime(raw.start);
    const end = normalizeChatTime(raw.end);
    if (!start || !end || start >= end) continue;
    let id = String(raw.id || '').trim();
    if (!id || ids.has(id)) id = uid('pp');
    ids.add(id);
    out.push({
      id,
      name: String(raw.name || '').trim().slice(0, 12),
      start,
      end,
    });
    if (out.length >= 3) break;
  }
  return out;
}

function seedData() {
  const now = new Date();
  const today = ymd(now);
  const activeRoleId = 'r_adao';
  const roles = [
    { id: 'r_adao', name: '阿岛', emoji: '🌿', color: '#8ED125', nicknames: ['岛岛', '阿岛同学', '岛老师'], statusCardId: '', statusAutoDate: '', createdAt: ago(420, 10, 0) },
    { id: 'r_xiaodao', name: '小岛', emoji: '🍊', color: '#F5A623', nicknames: ['小岛'], statusCardId: '', statusAutoDate: '', createdAt: ago(300, 15, 20) },
    { id: 'r_azhou', name: '阿昼', emoji: '☀️', color: '#EDA43C', nicknames: ['阿昼'], statusCardId: '', statusAutoDate: '', createdAt: ago(180, 9, 30) },
  ];
  const profile = { name: '林沫', emoji: '🌙', color: '#6f8fc9', nicknames: ['沫沫'] };
  return {
    version: 20,
    createdAt: nowMs(),
    profile,
    roles,
    activeRoleId,
    messages: [],
    board: {
      entries: [],
      meta: {
        selectedDate: today,
        view: 'week',
        monthExpanded: false,
        dayFilter: false,
        lastReadAt: Object.fromEntries(roles.map(r => [r.id, ago(1, 23, 59)])),
      },
    },
    letters: [],
    collections: [],
    wordCards: [],
    cardGroups: [],
    wordBank: [],
    ai: seedAi(roles),
    settings: {
      chat: {
        quote: true, readReceipt: true, receiptStyle: 'text', readNoReply: true, typing: true, callIncoming: true, emojiMixEnabled: true,
        proactive: false, proactiveInterval: 300, proactivePlans: [],
        replyCount: 'random', cardMin: 1, cardMax: 2, waitMin: 5, waitMax: 20, waitUnit: 's',
      },
      board: { dailyTime: '21:30', cardMin: 1, cardMax: 3, proactiveExtra: false, plans: [] },
      letter: { cardMin: 2, cardMax: 4, waitMin: 4, waitMax: 12, proactive: false, interval: 3 },
      data: {
        webdav: { url: '', user: '', path: '/Clip/' },
        scopes: SCOPES.map(s => s[0]),
        reminder: { on: true, freq: 'weekly', day: 0, time: '20:00', lastAt: nowMs() },
        backupRecords: [],
      },
      sidebar: { autoBackup: false, lastBackupAt: 0, lastBackupResult: '' },
    },
    jobs: [],
    ui: {
      onboarded: true, tutorialDone: true, tutorialStep: 0, lastRoute: '/home',
      recentCards: [], boardDrafts: {}, recentMemories: [],
    },
  };
}

function migrateV11(old) {
  const base = seedData();
  const activeRoleId = old.activeRoleId && (old.roles || []).some(r => r.id === old.activeRoleId) ? old.activeRoleId : (old.roles?.[0]?.id || 'r_adao');
  const statusFallback = '';
  const roles = (old.roles || []).map(r => ({
    id: r.id, name: r.name || 'TA', emoji: r.emoji || '', color: r.color || '#8a94a6',
    avatar: r.avatar || '', nicknames: Array.isArray(r.nicknames) ? r.nicknames : [],
    statusCardId: statusFallback, statusAutoDate: '', createdAt: r.createdAt || nowMs(),
  }));
  if (!roles.length) roles.push(...base.roles);
  const profile = {
    name: old.profile?.name || '我', emoji: old.profile?.emoji || '🌙', color: old.profile?.color || '#6f8fc9',
    avatar: old.profile?.avatar || '', nicknames: Array.isArray(old.profile?.nicknames) ? old.profile.nicknames : [],
  };
  const messages = (old.messages || []).map(m => {
    if (m.kind === 'call') {
      const text = m.text || '';
      if (/撤回/.test(text)) return null;
      const eventType = /未接听/.test(text) ? 'call_missed' : (/拒绝/.test(text) ? 'call_rejected' : 'call_ended');
      return { id: m.id, roleId: m.roleId, from: 'system', kind: 'system', text, eventType, reason: text, at: m.at || nowMs(), status: null, read: true };
    }
    return {
      id: m.id || uid('m'), roleId: m.roleId || activeRoleId, from: m.from || 'ta', kind: m.kind || 'text',
      text: m.text || '', image: m.image || '', at: m.at || nowMs(), status: m.status || (m.from === 'me' ? 'read' : null),
      read: m.read !== false, quoteId: m.quoteId || null,
    };
  }).filter(Boolean);
  const entries = (old.board?.entries || []).map(e => ({
    id: e.id || uid('n'), roleId: e.author === 'me' ? activeRoleId : (e.roleId || e.author), author: e.author || 'me',
    text: e.text || '', images: Array.isArray(e.images) ? e.images : [], date: e.date, time: e.time, at: e.at || ts(e.date, e.time),
    source: e.source || 'user', likes: e.likes || 0,
  }));
  const letters = (old.letters || []).map(l => ({
    id: l.id || uid('l'), roleId: l.roleId, direction: l.direction || 'in', title: l.title || '', body: l.body || '',
    images: Array.isArray(l.images) ? l.images : [], sign: l.sign || '', read: l.read !== false, at: l.at || nowMs(),
    replyToId: l.replyToId || null, source: l.source || 'user', readAt: l.readAt || 0,
  }));
  const wordCards = (old.wordCards || []).map(c => ({
    id: c.id || uid('w'), text: c.text || '', image: c.image || '', cat: c.cat || 'main', source: c.source || 'handwrite',
    joinable: c.joinable !== false && (c.cat || 'main') === 'main', blocked: false, groupId: c.groupId || null, createdAt: c.createdAt || nowMs(),
  }));
  const wordBank = (old.wordBank || []).map(w => ({
    id: w.id || uid('wb'), roleId: activeRoleId, text: w.text || w, source: w.source || 'chat', blocked: false, movedCardId: null, createdAt: w.createdAt || nowMs(),
  }));
  const oldChat = old.settings?.chat || {};
  const oldBoard = old.settings?.board || {};
  const oldLetter = old.settings?.letter || {};
  const oldAi = old.settings?.ai || {};
  const baseAi = base.ai;
  const ai = {
    ...baseAi,
    chat: { ...baseAi.chat, enabled: false, model: 'Kimi K2' },
    tools: {
      ...baseAi.tools, model: oldAi.model || baseAi.tools.model, baseUrl: oldAi.baseUrl || baseAi.tools.baseUrl, customModelId: '',
      activeId: 'm_tools_default',
      models: [{ id: 'm_tools_default', model: oldAi.model || baseAi.tools.model, baseUrl: oldAi.baseUrl || baseAi.tools.baseUrl, retentionDays: 30, createdAt: nowMs() }],
    },
    roles: Object.fromEntries(roles.map(r => [r.id, {
      personaPrompt: old.roles?.find(x => x.id === r.id)?.persona || baseAi.roles?.[r.id]?.personaPrompt || `你是${r.name}。`,
      temperature: typeof oldAi.temperature === 'number' ? oldAi.temperature : 0.7,
    }])),
  };
  const settings = {
    chat: {
      quote: oldChat.quote !== false, readReceipt: oldChat.readReceipt !== false, receiptStyle: oldChat.receiptStyle === 'icon' ? 'icon' : 'text',
      readNoReply: oldChat.readNoReply !== false, typing: oldChat.typing !== false, callIncoming: oldChat.callIncoming !== false,
      emojiMixEnabled: oldChat.emojiMixEnabled !== false,
      proactive: false, proactiveInterval: 300, proactivePlans: [],
      replyCount: ['1', '2', '3', 'random'].includes(String(oldChat.replyCount)) ? String(oldChat.replyCount) : 'random',
      cardMin: clamp(Number(oldChat.cardMin) || 1, 1, 6), cardMax: clamp(Number(oldChat.cardMax) || 2, 1, 6),
      waitMin: clamp(Number(oldChat.waitMin) || 1, 1, 120), waitMax: clamp(Number(oldChat.waitMax) || 15, 1, 120),
    },
    board: {
      dailyTime: '21:30', cardMin: clamp(Number(oldBoard.cardMin) || 1, 1, 20), cardMax: clamp(Number(oldBoard.cardMax) || 3, 1, 20),
      proactiveExtra: false, plans: (oldBoard.plans || []).slice(0, 3).map((p, i) => ({
        id: p.id || uid('p'), name: p.name || `计划${i + 1}`, start: p.start || '09:00', end: p.end || '10:00', maxCount: clamp(Number(p.count) || 1, 1, 3),
      })),
    },
    letter: {
      cardMin: clamp(Number(oldLetter.cardMin) || 2, 1, 20), cardMax: clamp(Number(oldLetter.cardMax) || 4, 1, 20),
      waitMin: 4, waitMax: 12, proactive: !!oldLetter.proactive, interval: clamp(Number(oldLetter.interval) || 3, 1, 30),
    },
    data: base.settings.data,
    sidebar: base.settings.sidebar,
  };
  if (oldBoard.proactive) settings.board.proactiveExtra = false;
  const ui = { ...base.ui, onboarded: old.ui?.onboarded !== false, tutorialDone: true, lastRoute: old.ui?.lastRoute || '/home' };
  return {
    data: {
      ...base, profile, roles, activeRoleId, messages, board: { entries, meta: { ...base.board.meta, lastReadAt: Object.fromEntries(roles.map(r => [r.id, old.board?.meta?.lastReadAt || 0])) } },
      letters, wordCards, wordBank, collections: [], ai, settings, jobs: [], ui,
    },
    oldToolKey: oldAi.key || '',
  };
}

function loadLocalData() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && d.version >= 20) {
        return normalizeLoaded(d);
      }
    }
  } catch (e) { console.warn('读取 v20 数据失败', e); }
  try {
    const oldRaw = localStorage.getItem(OLD_KEY);
    if (oldRaw) {
      const old = JSON.parse(oldRaw);
      if (old && old.version >= 11) {
        const migrated = migrateV11(old);
        if (migrated.oldToolKey) {
          const s = loadSecrets();
          s.tools = { key: migrated.oldToolKey, expiresAt: nowMs() + 30 * DAY, expired: false };
          saveSecrets(s);
        }
        return migrated.data;
      }
    }
  } catch (e) { console.warn('迁移 v11 失败', e); }
  return seedData();
}

function normalizeLoaded(d) {
  d.version = 20;
  d.roles = Array.isArray(d.roles) ? d.roles : [];
  d.roles.forEach(r => { if (r && typeof r.statusAutoDate !== 'string') r.statusAutoDate = ''; });
  d.messages = Array.isArray(d.messages) ? d.messages : [];
  d.letters = Array.isArray(d.letters) ? d.letters : [];
  d.collections = Array.isArray(d.collections) ? d.collections : [];
  d.wordCards = Array.isArray(d.wordCards) ? d.wordCards : [];
  d.cardGroups = Array.isArray(d.cardGroups) ? d.cardGroups : [];
  d.cardGroups.forEach(g => {
    g.color = g.color || '#8ED125';
    g.disabled = !!g.disabled;
    if (!g.cat) {
      const first = d.wordCards.find(c => c.groupId === g.id);
      g.cat = first?.cat || 'main';
    }
  });
  d.wordBank = Array.isArray(d.wordBank) ? d.wordBank : [];
  d.jobs = Array.isArray(d.jobs) ? d.jobs : [];
  d.settings = d.settings || {};
  const legacyChat = d.settings.chat && typeof d.settings.chat === 'object' ? d.settings.chat : {};
  const needWaitScale = legacyChat.waitUnit !== 's';
  d.settings.chat = { ...{ quote: true, readReceipt: true, receiptStyle: 'text', readNoReply: true, typing: true, callIncoming: true, emojiMixEnabled: true, proactive: false, proactiveInterval: 300, proactivePlans: [], replyCount: 'random', cardMin: 1, cardMax: 2, waitMin: 5, waitMax: 20, waitUnit: 's' }, ...legacyChat };
  d.settings.chat.emojiMixEnabled = d.settings.chat.emojiMixEnabled !== false;
  d.settings.chat.proactive = d.settings.chat.proactive === true;
  d.settings.chat.proactiveInterval = clamp(Number(d.settings.chat.proactiveInterval) || 300, 1, 7200);
  d.settings.chat.proactivePlans = normalizeChatProactivePlans(d.settings.chat.proactivePlans);
  // 记忆提取节奏：攒够 everyN 轮才总结一次，避免每轮都产出一条「习惯观察」
  const memDefaults = { on: true, everyN: 10, minGapMin: 5, minChars: 8, maxMsgs: 40, maxChars: 2000, maxItems: 1, staleHours: 24 };
  const memCfg = { ...memDefaults, ...((d.settings.chat.memCfg && typeof d.settings.chat.memCfg === 'object') ? d.settings.chat.memCfg : {}) };
  memCfg.on = memCfg.on !== false;
  memCfg.everyN = clamp(Number(memCfg.everyN) || 10, 1, 200);
  memCfg.minGapMin = clamp(Number(memCfg.minGapMin) || 5, 0, 1440);
  memCfg.minChars = clamp(Number(memCfg.minChars) || 8, 0, 500);
  memCfg.maxMsgs = clamp(Number(memCfg.maxMsgs) || 40, 1, 500);
  memCfg.maxChars = clamp(Number(memCfg.maxChars) || 2000, 100, 20000);
  memCfg.maxItems = clamp(Number(memCfg.maxItems) || 1, 1, 5);
  memCfg.staleHours = clamp(Number(memCfg.staleHours) || 24, 1, 720);
  d.settings.chat.memCfg = memCfg;
  if (needWaitScale) {
    // 老数据里等待区间以「分钟」存储，统一换算成「秒」，最小支持 1 秒。
    // 但必须确认值确实像「分钟」：早期版本已经把秒写进去了却没写 waitUnit，
    // 再乘一次 60 会把 60~900 秒放大成 1~15 小时。
    const lo = Number(legacyChat.waitMin);
    const hi = Number(legacyChat.waitMax);
    if (lo > 0 && lo <= 120 && hi > 0 && hi <= 240) {
      d.settings.chat.waitMin = Math.max(1, Math.round(lo * 60));
      d.settings.chat.waitMax = Math.max(1, Math.round(hi * 60));
    }
  }
  // 早期版本把默认等待区间误写成 60~900 秒（1~15 分钟），量级大了 60 倍。
  // 只在用户没手动改过（仍等于那个错误默认）时一次性校正到 3~7 秒，对齐旧项目 3000~7000ms。
  if (!needWaitScale && !d.settings.chat.waitFixed) {
    if (Number(d.settings.chat.waitMin) === 60 && Number(d.settings.chat.waitMax) === 900) {
      d.settings.chat.waitMin = 3;
      d.settings.chat.waitMax = 7;
    }
    d.settings.chat.waitFixed = true;
  }
  // 上面那条 ×60 在没有 waitUnit 的老数据上会把秒当分钟再乘一次，
  // 结果变成 3600~54000 秒（1~15 小时），表现为「等待区间早到了却一直没回复」。
  // 这里一次性回退，并把上限收到 10 分钟。
  if (!d.settings.chat.waitGuard) {
    let lo = Number(d.settings.chat.waitMin);
    let hi = Number(d.settings.chat.waitMax);
    if (lo >= 1800) lo = Math.round(lo / 60);
    if (hi >= 1800) hi = Math.round(hi / 60);
    if (!isFinite(lo) || lo < 1) lo = 3;
    if (!isFinite(hi) || hi < 1) hi = 7;
    if (lo === 60 && hi === 900) { lo = 3; hi = 7; }
    d.settings.chat.waitMin = clamp(lo, 1, 600);
    d.settings.chat.waitMax = clamp(hi, 1, 600);
    if (d.settings.chat.waitMax < d.settings.chat.waitMin) d.settings.chat.waitMax = d.settings.chat.waitMin;
    d.settings.chat.waitGuard = true;
  }
  d.settings.chat.waitUnit = 's';
  // 等待速度下限回到 5 秒：分组窗口自己已经要吃 5 秒，等待再叠 20 秒会让一段对话动辄等 25 秒
  if (!d.settings.chat.waitFastGuard) {
    const lo0 = Number(d.settings.chat.waitMin);
    const hi0 = Number(d.settings.chat.waitMax);
    if (lo0 === 3 && hi0 === 7) {
      // 还是旧默认值，一次性换成新默认
      d.settings.chat.waitMin = 5;
      d.settings.chat.waitMax = 20;
    } else {
      const lo = clamp(isFinite(lo0) && lo0 > 0 ? lo0 : 5, 5, 600);
      const hi = clamp(isFinite(hi0) && hi0 > 0 ? hi0 : Math.max(lo, 20), 5, 600);
      d.settings.chat.waitMin = lo;
      d.settings.chat.waitMax = Math.max(hi, lo);
    }
    d.settings.chat.waitFastGuard = true;
  }
  // 上一版把下限临时抬到 20 秒，这里做一次对齐：低于 5 的拉回 5，并把被强制改成的 20–20 还回 5–20
  if (!d.settings.chat.waitFloor5Guard) {
    const forced20 = d.settings.chat.waitFloor20Guard === true;
    let lo1 = Number(d.settings.chat.waitMin);
    let hi1 = Number(d.settings.chat.waitMax);
    if (forced20 && lo1 === 20 && hi1 === 20) { lo1 = 5; hi1 = 20; }
    const lo = clamp(isFinite(lo1) && lo1 > 0 ? lo1 : 5, 5, 600);
    const hi = clamp(isFinite(hi1) && hi1 > 0 ? hi1 : Math.max(lo, 20), 5, 600);
    d.settings.chat.waitMin = lo;
    d.settings.chat.waitMax = Math.max(hi, lo);
    d.settings.chat.waitFloor5Guard = true;
  }
  d.settings.board = { ...{ dailyTime: '21:30', cardMin: 1, cardMax: 3, proactiveExtra: false, plans: [] }, ...(d.settings.board || {}) };
  d.settings.letter = { ...{ cardMin: 2, cardMax: 4, waitMin: 4, waitMax: 12, proactive: false, interval: 3 }, ...(d.settings.letter || {}) };
  d.settings.data = d.settings.data || { webdav: { url: '', user: '', path: '/Clip/' }, scopes: SCOPES.map(s => s[0]), reminder: { on: true, freq: 'weekly', day: 0, time: '20:00', lastAt: 0 }, backupRecords: [] };
  d.settings.sidebar = d.settings.sidebar || { autoBackup: false, lastBackupAt: 0, lastBackupResult: '' };
  d.ai = d.ai || seedAi(d.roles);
  d.ai.chat = ensureModelConfig({ ...{ enabled: false, model: 'Kimi K2', customModelId: '', baseUrl: 'https://api.moonshot.cn/v1' }, ...(d.ai.chat || {}) }, 'chat');
  d.ai.tools = ensureModelConfig({ ...{ model: 'DeepSeek V3', customModelId: '', baseUrl: 'https://api.deepseek.com/v1' }, ...(d.ai.tools || {}) }, 'tools');
  mergeModelPool(d);
  d.ai.roles = d.ai.roles || {};
  d.ai.memories = Array.isArray(d.ai.memories) ? d.ai.memories : [];
  // 记忆提取的轮次游标：按角色记录已攒轮数，开关智能体不会清它
  d.ai.memCursor = (d.ai.memCursor && typeof d.ai.memCursor === 'object' && !Array.isArray(d.ai.memCursor)) ? d.ai.memCursor : {};
  d.ai.tokenUsage = Array.isArray(d.ai.tokenUsage) ? d.ai.tokenUsage : [];
  d.ai.failures = Array.isArray(d.ai.failures) ? d.ai.failures : [];
  d.ai.autoHistory = Array.isArray(d.ai.autoHistory) ? d.ai.autoHistory : [];
  d.ai.autoTagDims = Array.isArray(d.ai.autoTagDims) ? normalizeAutoTagDims(d.ai.autoTagDims) : defaultAutoTagDims();
  d.board = d.board || { entries: [], meta: {} };
  d.board.entries = Array.isArray(d.board.entries) ? d.board.entries : [];
  d.board.meta = d.board.meta || {};
  d.board.meta.lastReadAt = d.board.meta.lastReadAt || {};
  d.ui = d.ui || { onboarded: true, tutorialDone: true, recentCards: [], boardDrafts: {} };
  d.ui.recentCards = Array.isArray(d.ui.recentCards) ? d.ui.recentCards : [];
  d.ui.boardDrafts = d.ui.boardDrafts || {};
  d.profile = d.profile || { name: '我', emoji: '🌙', color: '#6f8fc9', nicknames: [] };
  d.profile.nicknames = Array.isArray(d.profile.nicknames) ? d.profile.nicknames : [];
  return d;
}

export const db = { data: null };

async function initDb() {
  let data = null;
  let fromIdb = false;
  embeddedMediaFound = false;
  try {
    const raw = await idbGet(IDB_DATA);
    if (raw) {
      const mediaPairs = await idbReadMedia();
      for (const [id, value] of mediaPairs) {
        rememberMedia(id, value);
        persistedMedia.add(id);
      }
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      const hydrated = hydrateMedia(parsed);
      if (hydrated && hydrated.version >= 20) { data = normalizeLoaded(hydrated); fromIdb = true; }
    }
  } catch (e) {
    console.warn('读取 IndexedDB 失败，改用 localStorage', e);
  }
  if (!data) {
    data = normalizeLoaded(loadLocalData());
  }
  needsMediaCompaction = embeddedMediaFound;
  db.data = data;
  try { localStorage.setItem(META_KEY, JSON.stringify({ savedAt: Date.now(), version: data.version, storage: fromIdb ? 'idb' : 'idb-migrated' })); } catch {}
  migrateModelSecrets();
  syncActiveModelKey('chat');
  syncActiveModelKey('tools');
  if (!fromIdb) {
    try { await writeSnapshot(); } catch {}
  }
  return data;
}
export const dbReady = initDb();

function writeSnapshot() {
  if (!db.data) return Promise.resolve();
  saveDirty = false;
  needsMediaCompaction = false;
  try {
    localStorage.setItem(META_KEY, JSON.stringify({ savedAt: Date.now(), version: db.data.version }));
  } catch {}
  const fullData = db.data;
  const used = new Set();
  const stripped = extractMedia(fullData, used);
  // 主数据仍以字符串保存，这样旧版缓存代码至少还能读到消息文本，不会整库空白
  const payload = JSON.stringify(stripped);
  const mediaEntries = [];
  for (const id of used) {
    if (!persistedMedia.has(id)) mediaEntries.push([IDB_MEDIA_PREFIX + id, mediaById.get(id)]);
  }
  pendingSave = pendingSave.then(async () => {
    try {
      await idbSetMany([...mediaEntries, [IDB_DATA, payload]]);
      for (const id of used) persistedMedia.add(id);
      try { localStorage.removeItem(KEY); localStorage.removeItem(OLD_KEY); } catch {}
    } catch (e) {
      try {
        localStorage.setItem(KEY, JSON.stringify(fullData));
        localStorage.setItem(META_KEY, JSON.stringify({ savedAt: Date.now(), version: fullData.version }));
      } catch (e2) {
        console.warn('保存失败', e2);
      }
    }
  }).catch(e => console.warn('保存失败', e));
  return pendingSave;
}
export function save(immediate = false) {
  if (!db.data) return Promise.resolve();
  saveDirty = true;
  clearTimeout(saveTimer);
  if (immediate) return writeSnapshot();
  saveTimer = setTimeout(() => { void writeSnapshot(); }, 80);
  return pendingSave;
}
export function flushSave() {
  clearTimeout(saveTimer);
  if (!saveDirty) return pendingSave;
  return writeSnapshot();
}
export function compactMediaStorage() {
  if (!db.data || !needsMediaCompaction) return Promise.resolve();
  return writeSnapshot();
}

export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function emit() { listeners.forEach(fn => { try { fn(db.data); } catch (e) { console.error(e); } }); }
export const get = () => db.data;

export function roleById(id) { return db.data.roles.find(r => r.id === id) || null; }
export function activeRole() { return roleById(db.data.activeRoleId) || db.data.roles[0] || { id: 'r_adao', name: 'TA', emoji: '·', color: '#8a94a6', nicknames: [], statusCardId: '' }; }
export function displayRole(id) { return roleById(id) || { id, name: '已删除角色', emoji: '·', color: '#a8b0bd', deleted: true, nicknames: [] }; }
export function person(id) {
  if (!id || id === 'me') {
    const p = db.data.profile;
    return { name: p.name, emoji: p.emoji, avatar: p.avatar, color: p.color || '#6f8fc9', nicknames: p.nicknames || [] };
  }
  return displayRole(id);
}
export function setActiveRole(id) {
  if (!roleById(id)) return false;
  db.data.activeRoleId = id; save(); return true;
}

/** 删除某个角色前，先统计会被一起清掉的数据量，给确认弹窗用 */
export function roleDeleteStats(roleId) {
  const d = db.data;
  if (!d) return {};
  return {
    messages: d.messages.filter(m => m.roleId === roleId).length,
    board: d.board.entries.filter(e => e.roleId === roleId).length,
    letters: d.letters.filter(l => l.roleId === roleId).length,
    collections: d.collections.filter(c => c.roleId === roleId).length,
    wordBank: d.wordBank.filter(w => w.roleId === roleId).length,
    memories: (d.ai.memories || []).filter(m => m.roleId === roleId).length,
    jobs: d.jobs.filter(j => j.roleId === roleId).length,
  };
}

/** 删除角色，并连带清掉只属于它的消息、留言板、信封、收藏、造词、记忆、任务与人设 */
export function deleteRole(roleId) {
  const d = db.data;
  if (!d) return { ok: false, reason: '数据未就绪' };
  const idx = d.roles.findIndex(r => r.id === roleId);
  if (idx < 0) return { ok: false, reason: '找不到这个角色' };
  if (d.roles.length <= 1) return { ok: false, reason: '至少要保留一个角色' };
  const role = d.roles[idx];
  const counts = roleDeleteStats(roleId);
  d.roles.splice(idx, 1);
  d.messages = d.messages.filter(m => m.roleId !== roleId);
  d.board.entries = d.board.entries.filter(e => e.roleId !== roleId);
  if (d.board.meta && d.board.meta.lastReadAt) delete d.board.meta.lastReadAt[roleId];
  d.letters = d.letters.filter(l => l.roleId !== roleId);
  d.collections = d.collections.filter(c => c.roleId !== roleId);
  d.wordBank = d.wordBank.filter(w => w.roleId !== roleId);
  d.jobs = d.jobs.filter(j => j.roleId !== roleId);
  if (d.ai) {
    if (d.ai.roles) delete d.ai.roles[roleId];
    d.ai.memories = (d.ai.memories || []).filter(m => m.roleId !== roleId);
    d.ai.tokenUsage = (d.ai.tokenUsage || []).filter(u => u.roleId !== roleId);
    d.ai.failures = (d.ai.failures || []).filter(f => f.roleId !== roleId);
  }
  if (d.ui && d.ui.boardDrafts) delete d.ui.boardDrafts[roleId];
  const wasActive = d.activeRoleId === roleId;
  if (wasActive) d.activeRoleId = d.roles[0].id;
  save(true);
  return { ok: true, role, counts, wasActive, nextActive: d.activeRoleId };
}
export function statusCard(role = activeRole()) {
  return db.data.wordCards.find(c => c.cat === 'status' && c.id === role.statusCardId) || db.data.wordCards.find(c => c.cat === 'status' && !c.blocked) || { text: '在线', id: '' };
}
export function statusCards() { return db.data.wordCards.filter(c => c.cat === 'status' && !c.blocked); }
export function setRoleStatus(roleId, cardId) {
  const r = roleById(roleId); if (!r) return;
  r.statusCardId = cardId; save();
}

export function wordCards(cat) {
  const off = new Set((db.data.cardGroups || []).filter(g => g.disabled).map(g => g.id));
  return db.data.wordCards.filter(c => (!cat || c.cat === cat) && !c.blocked && !off.has(c.groupId));
}
export function mainCards() {
  const disabledGroups = new Set((db.data.cardGroups || []).filter(g => g.disabled).map(g => g.id));
  return db.data.wordCards.filter(c => c.cat === 'main' && !c.blocked && c.text.trim() && !disabledGroups.has(c.groupId));
}
export function actionCards() { return wordCards('poke'); }
export function emojiCards() { return wordCards('emoji'); }
export function stickerCards() { return wordCards('sticker'); }
export function cardsFor(cat) { return wordCards(cat); }

export function messagesFor(roleId = db.data.activeRoleId) { return db.data.messages.filter(m => m.roleId === roleId).sort((a, b) => a.at - b.at); }
export function boardFor(roleId = db.data.activeRoleId) { return db.data.board.entries.filter(e => e.roleId === roleId).sort((a, b) => b.at - a.at); }
export function lettersFor(roleId = db.data.activeRoleId) { return db.data.letters.filter(l => l.roleId === roleId).sort((a, b) => b.at - a.at); }
export function collectionsFor(roleId = db.data.activeRoleId) { return db.data.collections.filter(c => c.roleId === roleId).sort((a, b) => b.collectedAt - a.collectedAt); }
export function wordBankFor(roleId = db.data.activeRoleId) { return db.data.wordBank.filter(w => w.roleId === roleId).sort((a, b) => b.createdAt - a.createdAt); }
export function memoriesFor(roleId = db.data.activeRoleId) { return db.data.ai.memories.filter(m => m.roleId === roleId).sort((a, b) => b.updatedAt - a.updatedAt); }

export function unreadBoard(roleId = db.data.activeRoleId) {
  const last = db.data.board.meta.lastReadAt?.[roleId] || 0;
  return db.data.board.entries.filter(e => e.roleId === roleId && e.author !== 'me' && e.at > last).length;
}
export function unreadLetters(roleId = db.data.activeRoleId) {
  return db.data.letters.filter(l => l.roleId === roleId && l.direction === 'in' && !l.read).length;
}
export function unreadTotal(roleId = db.data.activeRoleId) { return unreadBoard(roleId) + unreadLetters(roleId); }
export function markBoardRead(roleId = db.data.activeRoleId) {
  db.data.board.meta.lastReadAt = db.data.board.meta.lastReadAt || {};
  db.data.board.meta.lastReadAt[roleId] = Date.now();
  save();
}
export function markLettersRead(roleId = db.data.activeRoleId) {
  db.data.letters.forEach(l => { if (l.roleId === roleId && l.direction === 'in') l.read = true; });
  save();
}

export function getMessage(id) { return db.data.messages.find(m => m.id === id) || null; }
export function getBoardEntry(id) { return db.data.board.entries.find(e => e.id === id) || null; }
export function getLetter(id) { return db.data.letters.find(l => l.id === id) || null; }
export function getCollection(id) { return db.data.collections.find(c => c.id === id) || null; }
export function getCard(id) { return db.data.wordCards.find(c => c.id === id) || null; }

export function addMessage(m, { immediate = false } = {}) {
  const item = {
    id: uid('m'), roleId: m.roleId || db.data.activeRoleId, from: m.from || 'me', kind: m.kind || 'text',
    text: m.text || '', image: m.image || '', at: m.at || Date.now(),
    status: m.status !== undefined ? m.status : (m.from === 'me' ? 'sent' : null),
    read: m.read !== undefined ? m.read : (m.from !== 'me'), quoteId: m.quoteId || null,
    eventType: m.eventType || null, reason: m.reason || '', failureId: m.failureId || null,
    meta: m.meta || null,
  };
  db.data.messages.push(item);
  save(immediate);
  return item;
}
export function addSystemEvent(roleId, eventType, { reason = '', failureId = null, at = Date.now(), meta = null } = {}) {
  return addMessage({ roleId, from: 'system', kind: 'system', text: reason || eventType, eventType, reason, failureId, at, meta, status: null, read: true });
}
export function addBoardEntry(e, { immediate = false } = {}) {
  const [Y, M, D] = (e.date || ymd(new Date())).split('-').map(Number);
  const [hh, mm] = (e.time || hm(new Date())).split(':').map(Number);
  const item = {
    id: uid('n'), roleId: e.roleId || db.data.activeRoleId, author: e.author || 'me', text: String(e.text || '').trim(),
    images: Array.isArray(e.images) ? e.images : [], date: e.date || ymd(new Date()), time: e.time || hm(new Date()),
    at: e.at || new Date(Y, M - 1, D, hh, mm).getTime(), source: e.source || 'user', planId: e.planId || null, likes: 0,
  };
  db.data.board.entries.push(item);
  save(immediate);
  return item;
}
export function addLetter(l, { immediate = false } = {}) {
  const item = {
    id: uid('l'), roleId: l.roleId || db.data.activeRoleId, direction: l.direction || 'out', title: l.title || '',
    body: l.body || '', images: Array.isArray(l.images) ? l.images : [], sign: l.sign || '', read: l.direction === 'in' ? false : true,
    at: l.at || Date.now(), replyToId: l.replyToId || null, source: l.source || 'user', readAt: 0,
  };
  db.data.letters.push(item);
  save(immediate);
  return item;
}
export function addCollection({ roleId, type, sourceId, author, text, title = '', sourceAt, meta = null }) {
  const exists = db.data.collections.find(c => c.roleId === roleId && c.type === type && c.sourceId === sourceId);
  if (exists) return { item: exists, existed: true };
  const item = {
    id: uid('c'), roleId, type, sourceId, author: author || 'me', text: text || '', title,
    sourceAt: sourceAt || Date.now(), collectedAt: Date.now(), meta,
  };
  db.data.collections.push(item);
  save();
  return { item, existed: false };
}
export function removeCollection(id) {
  db.data.collections = db.data.collections.filter(c => c.id !== id);
  save();
}
export function addWordBank(roleId, text) {
  const t = String(text || '').trim();
  if (!t) return null;
  const n = normalizeStrict(t);
  if (db.data.wordBank.some(w => w.roleId === roleId && normalizeStrict(w.text) === n)) return null;
  const item = { id: uid('wb'), roleId, text: t, source: 'chat', blocked: false, movedCardId: null, createdAt: Date.now() };
  db.data.wordBank.unshift(item);
  save();
  return item;
}
export function moveWordBankToCard(id) {
  const w = db.data.wordBank.find(x => x.id === id);
  if (!w) return null;
  const card = addCard(w.text, 'wordbank', 'main', true, { groupId: null });
  w.movedCardId = card?.id || null;
  db.data.wordBank = db.data.wordBank.filter(x => x.id !== id);
  save();
  return card;
}
export function addCard(text, source = 'handwrite', cat = 'main', joinable = cat === 'main', meta = {}) {
  const t = String(text || '').trim();
  if (!t && !(cat === 'sticker' && meta.image)) return null;
  const card = {
    id: uid('w'), text: t, image: meta.image || '', cat, source, joinable,
    blocked: false, groupId: meta.groupId || null, createdAt: Date.now(),
  };
  db.data.wordCards.push(card);
  save();
  return card;
}
export function updateCard(id, patch) {
  const c = getCard(id); if (!c) return null;
  Object.assign(c, patch); save(); return c;
}
export function deleteCards(ids) {
  const set = new Set(ids);
  db.data.wordCards = db.data.wordCards.filter(c => !set.has(c.id));
  save();
}
export function removeWordBank(ids) {
  const set = new Set(ids);
  db.data.wordBank = db.data.wordBank.filter(w => !set.has(w.id));
  save();
}
export function addMemory(roleId, type, text) {
  const t = String(text || '').trim();
  if (!t) return null;
  const n = normalizeStrict(t);
  const exists = db.data.ai.memories.find(m => m.roleId === roleId && normalizeStrict(m.text) === n);
  if (exists) { exists.updatedAt = Date.now(); exists.type = type || exists.type; save(); return exists; }
  const item = { id: uid('mem'), roleId, type: type || '偏好', text: t, createdAt: Date.now(), updatedAt: Date.now() };
  db.data.ai.memories.push(item); save(); return item;
}
export function updateMemory(id, patch) {
  const m = db.data.ai.memories.find(x => x.id === id); if (!m) return null;
  Object.assign(m, patch, { updatedAt: Date.now() }); save(); return m;
}
export function deleteMemory(id) {
  db.data.ai.memories = db.data.ai.memories.filter(m => m.id !== id); save();
}
export function recordUsage({ roleId, model, input = 0, output = 0, turns = 0, kind = 'chat' }) {
  db.data.ai.tokenUsage.push({ id: uid('tk'), roleId, model, input, output, turns, kind, at: Date.now() });
  save();
}
export function addFailure(f) {
  const item = { id: uid('f'), at: Date.now(), status: 'failed', ...f };
  db.data.ai.failures.unshift(item); save(); return item;
}
export function updateFailure(id, patch) {
  const f = db.data.ai.failures.find(x => x.id === id); if (!f) return null;
  Object.assign(f, patch); save(); return f;
}
export function tokenSummary() {
  const all = db.data.ai.tokenUsage || [];
  const today = ymd(new Date());
  const month = today.slice(0, 7);
  const sum = list => list.reduce((a, x) => ({ input: a.input + (x.input || 0), output: a.output + (x.output || 0), turns: a.turns + (x.turns || 0) }), { input: 0, output: 0, turns: 0 });
  const todayList = all.filter(x => ymd(new Date(x.at)) === today);
  const monthList = all.filter(x => ymd(new Date(x.at)).startsWith(month));
  const todayChat = todayList.filter(x => x.kind !== 'tool');
  const todayTools = todayList.filter(x => x.kind === 'tool');
  const monthChat = monthList.filter(x => x.kind !== 'tool');
  const monthTools = monthList.filter(x => x.kind === 'tool');
  const todayAll = sum(todayList), monthAll = sum(monthList);
  const todayChatSum = sum(todayChat), todayToolSum = sum(todayTools);
  const monthChatSum = sum(monthChat), monthToolSum = sum(monthTools);
  return {
    today: todayAll,
    month: monthAll,
    todayTotal: todayAll.input + todayAll.output,
    monthTotal: monthAll.input + monthAll.output,
    todayChat: todayChatSum,
    todayTools: todayToolSum,
    monthChat: monthChatSum,
    monthTools: monthToolSum,
    todayChatTotal: todayChatSum.input + todayChatSum.output,
    todayToolsTotal: todayToolSum.input + todayToolSum.output,
    monthChatTotal: monthChatSum.input + monthChatSum.output,
    monthToolsTotal: monthToolSum.input + monthToolSum.output,
    toolCallsToday: todayTools.length,
    toolCallsMonth: monthTools.length,
  };
}

export function addRecentCard(id) {
  const list = db.data.ui.recentCards || [];
  const next = [id, ...list.filter(x => x !== id)].slice(0, 24);
  db.data.ui.recentCards = next; save();
}
export function boardDraft(roleId) { return (db.data.ui.boardDrafts || {})[roleId] || null; }
export function setBoardDraft(roleId, draft) {
  db.data.ui.boardDrafts = db.data.ui.boardDrafts || {};
  if (draft) db.data.ui.boardDrafts[roleId] = draft; else delete db.data.ui.boardDrafts[roleId];
  save();
}

const CALL_LAYOUT_KEYS = { float: 'clip.call.float.v1', pill: 'clip.call.pill.v1' };
function readCallLayout() {
  const out = {};
  try {
    for (const [field, key] of Object.entries(CALL_LAYOUT_KEYS)) {
      const value = JSON.parse(localStorage.getItem(key) || 'null');
      if (value && typeof value === 'object' && !Array.isArray(value)) out[field] = value;
    }
  } catch {}
  return out;
}
function applyCallLayout(layout) {
  if (!layout || typeof layout !== 'object' || Array.isArray(layout)) return;
  try {
    for (const [field, key] of Object.entries(CALL_LAYOUT_KEYS)) {
      const value = layout[field];
      if (value && typeof value === 'object' && !Array.isArray(value)) localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {}
}
function isPlainObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
function mergeDeep(base, patch) {
  if (!isPlainObject(patch)) return patch;
  const out = isPlainObject(base) ? { ...base } : {};
  for (const [key, value] of Object.entries(patch)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    out[key] = isPlainObject(value) ? mergeDeep(out[key], value) : value;
  }
  return out;
}
function mergeById(base, patch) {
  const out = Array.isArray(base) ? base.slice() : [];
  const seen = new Set(out.map(x => x && x.id).filter(Boolean));
  (Array.isArray(patch) ? patch : []).forEach(x => {
    if (!x || !x.id) { out.push(x); return; }
    if (!seen.has(x.id)) { seen.add(x.id); out.push(x); }
  });
  return out;
}
export function snapshot() {
  const copy = JSON.parse(JSON.stringify(db.data));
  const callLayout = readCallLayout();
  if (Object.keys(callLayout).length) {
    copy.ui = copy.ui || {};
    copy.ui.callLayout = callLayout;
  }
  return { app: '夹子', version: '2.0', schema: 20, exportedAt: new Date().toISOString(), data: copy };
}
export function exportData(scopes = SCOPES.map(s => s[0])) {
  const set = new Set(scopes);
  const data = {};
  if (set.has('chat')) data.messages = db.data.messages;
  if (set.has('letter')) data.letters = db.data.letters;
  if (set.has('board')) data.board = db.data.board;
  if (set.has('collection')) data.collections = db.data.collections;
  if (set.has('meta')) {
    const meta = JSON.parse(JSON.stringify(db.data));
    delete meta.messages; delete meta.letters; delete meta.board; delete meta.collections;
    const callLayout = readCallLayout();
    if (Object.keys(callLayout).length) {
      meta.ui = meta.ui || {};
      meta.ui.callLayout = callLayout;
    }
    data.meta = meta;
  }
  return { app: '夹子', version: '2.0', schema: 20, exportedAt: new Date().toISOString(), scopes: [...set], data };
}
export function importData(obj, mode = 'merge') {
  const src = obj && obj.data ? obj.data : obj;
  if (!src || typeof src !== 'object') throw new Error('文件格式不正确');
  const callLayout = obj?.data?.meta?.ui?.callLayout || obj?.data?.ui?.callLayout || obj?.meta?.ui?.callLayout || obj?.ui?.callLayout || src?.meta?.ui?.callLayout || src?.ui?.callLayout;
  let incoming;
  if (typeof src.version === 'number' && src.version < 20) {
    incoming = migrateV11(src).data;
  } else if (src.version >= 20 || src.meta || src.messages || src.letters || src.board) {
    incoming = src;
    if (src.meta) {
      incoming = { ...src.meta, ...(src.messages ? { messages: src.messages } : {}), ...(src.letters ? { letters: src.letters } : {}), ...(src.board ? { board: src.board } : {}), ...(src.collections ? { collections: src.collections } : {}) };
    }
  } else {
    incoming = migrateV11(src).data;
  }
  if (mode === 'overwrite') {
    db.data = normalizeLoaded({ ...seedData(), ...incoming, version: 20 });
  } else {
    const cur = db.data;
    if (incoming.messages) { const seen = new Set(cur.messages.map(x => x.id)); incoming.messages.forEach(x => { if (!seen.has(x.id)) cur.messages.push(x); }); }
    if (incoming.letters) { const seen = new Set(cur.letters.map(x => x.id)); incoming.letters.forEach(x => { if (!seen.has(x.id)) cur.letters.push(x); }); }
    if (incoming.board?.entries) { const seen = new Set(cur.board.entries.map(x => x.id)); incoming.board.entries.forEach(x => { if (!seen.has(x.id)) cur.board.entries.push(x); }); }
    if (incoming.board?.meta) cur.board.meta = mergeDeep(cur.board.meta || {}, incoming.board.meta);
    if (incoming.collections) { const seen = new Set(cur.collections.map(x => x.id)); incoming.collections.forEach(x => { if (!seen.has(x.id)) cur.collections.push(x); }); }
    const m = incoming.meta || incoming;
    ['roles', 'wordCards', 'cardGroups', 'wordBank', 'collections', 'messages', 'letters'].forEach(k => {
      if (Array.isArray(m[k])) {
        const target = k === 'collections' ? cur.collections : (k === 'messages' ? cur.messages : (k === 'letters' ? cur.letters : cur[k]));
        const seen = new Set(target.map(x => x.id));
        m[k].forEach(x => { if (!seen.has(x.id)) target.push(x); });
      }
    });
    if (m.profile) cur.profile = mergeDeep(cur.profile, m.profile);
    if (m.settings) cur.settings = mergeDeep(cur.settings, m.settings);
    if (m.ai) {
      const incomingAi = { ...m.ai };
      ['memories', 'failures', 'autoHistory', 'tokenUsage'].forEach(key => {
        if (Array.isArray(incomingAi[key])) {
          cur.ai[key] = mergeById(cur.ai[key], incomingAi[key]);
          delete incomingAi[key];
        }
      });
      cur.ai = mergeDeep(cur.ai, incomingAi);
    }
    if (m.ui) {
      const incomingUi = { ...m.ui };
      ['recentCards', 'recentMemories'].forEach(key => {
        if (Array.isArray(incomingUi[key])) {
          cur.ui[key] = Array.from(new Set([...(cur.ui[key] || []), ...incomingUi[key]]));
          delete incomingUi[key];
        }
      });
      cur.ui = mergeDeep(cur.ui, incomingUi);
    }
    const importedActive = incoming.activeRoleId || (incoming.meta && incoming.meta.activeRoleId);
    if (importedActive && cur.roles.some(r => r.id === importedActive)) cur.activeRoleId = importedActive;
  }
  db.data = normalizeLoaded(db.data);
  syncActiveModelKey('chat');
  syncActiveModelKey('tools');
  applyCallLayout(callLayout);
  save(true);
}
export async function clearAllData() {
  db.data = seedData();
  localStorage.removeItem(SECRET_KEY);
  Object.values(CALL_LAYOUT_KEYS).forEach(key => localStorage.removeItem(key));
  pendingSave = pendingSave.then(async () => {
    try { await idbClear(); } catch {}
    mediaById.clear();
    mediaIdByData.clear();
    persistedMedia.clear();
  });
  await writeSnapshot();
}
export function storageUsed() {
  return measureSize(db.data);
}

export { seedData, ts, ago };
