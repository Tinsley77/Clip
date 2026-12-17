/* 夹子 2.0 数据层：v20 schema、迁移、角色上下文、密钥分离 */
import { ymd, hm, uid, startOfDay, normalizeStrict, clamp, randInt, pick } from '../util.js';
import { STICKERS, QUICK_EMOJIS } from '../stickers.js';

export const KEY = 'clip.v20';
export const META_KEY = 'clip.v20.meta';
const OLD_KEY = 'clip.v11';
const SECRET_KEY = 'clip.v20.secrets';
export const SCOPES = [
  ['chat', '聊天消息'],
  ['letter', '信封'],
  ['board', '留言'],
  ['collection', '收藏'],
  ['meta', '资料与设置'],
];

const listeners = new Set();

/* ---------------- 密钥库：不进入 db.data，也不进入备份 ---------------- */
function emptySecrets() {
  return { chat: { key: '', expiresAt: 0, expired: false }, tools: { key: '', expiresAt: 0, expired: false }, webdav: { pass: '' } };
}
export function loadSecrets() {
  try {
    const raw = localStorage.getItem(SECRET_KEY);
    if (!raw) return emptySecrets();
    const s = JSON.parse(raw);
    return { ...emptySecrets(), ...s, chat: { ...emptySecrets().chat, ...(s.chat || {}) }, tools: { ...emptySecrets().tools, ...(s.tools || {}) }, webdav: { ...emptySecrets().webdav, ...(s.webdav || {}) } };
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
export function setKey(kind, key, days) {
  const s = loadSecrets();
  const now = Date.now();
  s[kind] = { key: String(key || '').trim(), expiresAt: days ? now + days * 864e5 : 0, expired: false, days: days || 0 };
  saveSecrets(s);
}
export function setKeyRetention(kind, days) {
  const s = loadSecrets();
  const x = s[kind];
  if (!x || !x.key) return;
  x.expiresAt = days ? Date.now() + days * 864e5 : 0;
  x.expired = false;
  x.days = days || 0;
  saveSecrets(s);
}
export function clearKey(kind) {
  const s = loadSecrets();
  s[kind] = { key: '', expiresAt: 0, expired: false };
  saveSecrets(s);
}
export function getWebdavPass() { return loadSecrets().webdav.pass || ''; }
export function setWebdavPass(pass) {
  const s = loadSecrets();
  s.webdav.pass = String(pass || '');
  saveSecrets(s);
}

/* ---------------- 工具 ---------------- */
const DAY = 864e5;
const nowMs = () => Date.now();
const ts = (date, time) => {
  const [Y, M, D] = date.split('-').map(Number);
  const [h, m] = (time || '12:00').split(':').map(Number);
  return new Date(Y, M - 1, D, h, m, 0, 0).getTime();
};
const ago = (n, h = 12, m = 0) => { const d = startOfDay(new Date()); d.setDate(d.getDate() - n); d.setHours(h, m, 0, 0); return d.getTime(); };
const mainGroup = (i) => i % 3 === 0 ? 'g_daily' : (i % 3 === 1 ? 'g_care' : 'g_night');

function baseStatusCards() {
  return [
    ['online', '在线'], ['work', '工作中'], ['busy', '忙碌中'],
    ['rest', '休息中'], ['out', '外出中'], ['offline', '离线'],
  ].map(([k, text], i) => ({
    id: 'w_status_' + k, text, cat: 'status', source: 'system', joinable: false,
    blocked: false, groupId: null, createdAt: ago(90 - i, 12, 0),
  }));
}

function baseCards() {
  const mains = [
    '今天也要好好吃饭', '外面下雨了，记得带伞', '我把窗台的灯留着', '有点想你，但不多',
    '路过便利店，看到你爱喝的汽水', '今天的云像被揉皱的纸', '早点睡，别熬了', '刚刚看到一只很胖的猫',
    '我这边也降温了', '把想说的话都存在这里了', '你要好好的', '今天过得怎么样',
    '突然想起你上次说的那句话', '这周好像过得特别快', '咖啡喝到第三杯了', '不知道为什么有点低落',
    '但看到你的消息就好了', '晚安，明天见', '我最近在学做饭', '第一次煎蛋没糊',
    '你要不要来尝尝', '把窗帘换成了浅色', '早上被阳光叫醒', '楼下的桂花开了',
    '风里有秋天的味道', '今天什么也没做', '也没有很愧疚', '你会不会觉得我太懒了',
    '想和你一起散步', '不说话也可以', '走很久很久', '你会不会也在想我',
    '算了，不问了', '我把这句话删了又写', '写了又删', '最后还是没有发出去',
    '你大概不会看到', '看到也没关系', '我挺好的', '真的',
    '就是偶尔会想起你', '想起的时候会笑一下', '然后继续过日子', '今天做了个很长的梦',
  ];
  const cards = [];
  mains.forEach((text, i) => cards.push({
    id: 'w_main_' + i, text, cat: 'main', source: 'handwrite', joinable: true,
    blocked: false, groupId: i < 16 ? 'g_daily' : (i < 30 ? 'g_care' : null), createdAt: ago(200 - i, 10, 0),
  }));
  (QUICK_EMOJIS || []).forEach((text, i) => cards.push({
    id: 'w_emoji_' + i, text, cat: 'emoji', source: 'system', joinable: false,
    blocked: false, groupId: null, createdAt: ago(90 - i, 12, 0),
  }));
  (STICKERS || []).forEach((s, i) => cards.push({
    id: 'w_sticker_' + i, text: s.label || '表情', image: s.src || '', cat: 'sticker', source: 'system', joinable: false,
    blocked: false, groupId: 'g_sticker', createdAt: ago(80 - i, 12, 0),
  }));
  ['拍了拍{target}的肩膀', '揉了揉{target}的脑袋', '轻轻抱住了{target}', '递给{target}一杯热水', '摸了摸{target}的头', '和{target}拉钩约定', '向{target}举了举手', '坐到{target}身边'].forEach((text, i) => cards.push({
    id: 'w_action_' + i, text, cat: 'poke', source: 'system', joinable: false,
    blocked: false, groupId: 'g_action', createdAt: ago(70 - i, 12, 0),
  }));
  return cards.concat(baseStatusCards());
}

function seedAi(roles) {
  const profiles = {
    r_adao: '你是阿岛，语气温和、真诚，像熟悉的人在认真回应。保留一点生活感和牵挂，不使用机械客服语气，不刻意煽情。尊重用户的表达节奏，不连续追问，不替用户做决定。',
    r_xiaodao: '你是小岛，慢热、爱吃，说话像在写便签。语气轻一点，别急着给建议。',
    r_azhou: '你是阿昼，作息混乱的自由职业者，永远在赶稿。语气有点困，但会认真听人说话。',
  };
  return {
    chat: { enabled: false, model: 'Kimi K2', customModelId: '', baseUrl: 'https://api.moonshot.cn/v1' },
    tools: { model: 'DeepSeek V3', customModelId: '', baseUrl: 'https://api.deepseek.com/v1' },
    roles: Object.fromEntries(roles.map(r => [r.id, { personaPrompt: profiles[r.id] || `你是${r.name}。`, temperature: 0.7 }])),
    memories: [
      { id: 'mem_1', roleId: 'r_adao', type: '偏好', text: '用户不喜欢被催促，回复时避免连续追问。', createdAt: ago(6, 12, 0), updatedAt: ago(2, 12, 0) },
      { id: 'mem_2', roleId: 'r_adao', type: '关系', text: '称呼用户为“沫沫”，称呼 TA 为“阿岛”。', createdAt: ago(10, 12, 0), updatedAt: ago(3, 12, 0) },
      { id: 'mem_3', roleId: 'r_xiaodao', type: '习惯', text: '用户通常在晚上十一点后准备休息。', createdAt: ago(8, 12, 0), updatedAt: ago(4, 12, 0) },
    ],
    tokenUsage: [],
    failures: [],
    autoHistory: [],
    cardPrompt: '语气温和、真诚，像 TA 在认真回应用户。保留一点生活感和牵挂，不使用机械客服语气，不刻意煽情。',
  };
}

function seedData() {
  const now = new Date();
  const today = ymd(now);
  const yesterday = ymd(new Date(Date.now() - DAY));
  const activeRoleId = 'r_adao';
  const roles = [
    { id: 'r_adao', name: '阿岛', emoji: '🌿', color: '#8ED125', nicknames: ['岛岛', '阿岛同学', '岛老师'], statusCardId: 'w_status_online', createdAt: ago(420, 10, 0) },
    { id: 'r_xiaodao', name: '小岛', emoji: '🍊', color: '#F5A623', nicknames: ['小岛'], statusCardId: 'w_status_work', createdAt: ago(300, 15, 20) },
    { id: 'r_azhou', name: '阿昼', emoji: '☀️', color: '#EDA43C', nicknames: ['阿昼'], statusCardId: 'w_status_out', createdAt: ago(180, 9, 30) },
  ];
  const profile = { name: '林沫', emoji: '🌙', color: '#6f8fc9', nicknames: ['沫沫'] };

  const messages = [
    { roleId: 'r_adao', from: 'ta', text: '周六桌游局，我订好位置了。这次试试新到的合作桌游？', at: ago(0, 14, 20) },
    { roleId: 'r_adao', from: 'me', text: '好呀，我带一副适合新手的。六点半到？', at: ago(0, 14, 22) },
    { roleId: 'r_adao', from: 'ta', text: '没问题，我会提前十分钟到。', at: ago(0, 14, 24) },
    { roleId: 'r_xiaodao', from: 'ta', text: '刚刚路过面包店，买了一个可颂。给你留了一半。', at: ago(0, 13, 10) },
    { roleId: 'r_xiaodao', from: 'me', text: '等我，十分钟后到。', at: ago(0, 13, 12) },
    { roleId: 'r_azhou', from: 'ta', text: '稿子终于交了。我现在只想睡十二个小时。', at: ago(1, 23, 10) },
    { roleId: 'r_azhou', from: 'me', text: '恭喜，醒来记得吃饭。', at: ago(1, 23, 12) },
  ].map(m => ({
    id: uid('m'), roleId: m.roleId, from: m.from, kind: 'text', text: m.text, image: '',
    at: m.at, status: m.from === 'me' ? 'read' : null, read: true, quoteId: null,
  }));

  const boardEntries = [
    { roleId: 'r_adao', author: 'r_adao', text: '今天路过银杏道，风把叶子吹得满地都是。突然很想把这条小路分给你。', images: [], date: today, time: '08:40', at: ts(today, '08:40'), source: 'seed' },
    { roleId: 'r_adao', author: 'me', text: '那就把它留在今天。下次我们一起走一遍。', images: [], date: today, time: '14:47', at: ts(today, '14:47'), source: 'user' },
    { roleId: 'r_adao', author: 'r_adao', text: '今天的云很好看，替你多看了一眼。', images: [], date: yesterday, time: '18:45', at: ts(yesterday, '18:45'), source: 'seed' },
    { roleId: 'r_xiaodao', author: 'r_xiaodao', text: '楼下的桂花开了，风里有秋天的味道。', images: [], date: today, time: '09:15', at: ts(today, '09:15'), source: 'seed' },
    { roleId: 'r_azhou', author: 'r_azhou', text: '赶稿赶到凌晨，窗外的天都泛白了。', images: [], date: yesterday, time: '02:18', at: ts(yesterday, '02:18'), source: 'seed' },
  ].map(e => ({ ...e, id: uid('n'), likes: 0 }));

  const letters = [
    { roleId: 'r_adao', direction: 'in', title: '如果这周太累', body: '如果把周末空下来，我们哪也不去，只好好吃顿饭。\n\n不用安排得太满，随便走走、说说话就很好。', images: [], sign: '阿岛', read: false, at: ago(0, 19, 42), replyToId: null, source: 'user' },
    { roleId: 'r_adao', direction: 'out', title: '给周末的阿岛', body: '这周过得有点快，忙完回头看，记住的反而是几件很小的事。\n\n下周也想留一个这样的下午给你。不用安排得太满，随便走走、说说话就很好。', images: [], sign: '林沫', read: true, at: ago(1, 20, 18), replyToId: null, source: 'user' },
    { roleId: 'r_xiaodao', direction: 'in', title: '关于那家面馆', body: '上次说的那家面馆，我终于去吃了。\n\n汤是清的，面很细，老板会在上面放一小勺猪油。下次一起去吧。', images: [], sign: '小岛', read: true, at: ago(5, 20, 32), replyToId: null, source: 'user' },
    { roleId: 'r_azhou', direction: 'in', title: '凌晨三点的窗外', body: '又熬夜了。\n\n稿子写到一半，脑子像被掏空。窗外的天从墨蓝变成灰白。', images: [], sign: '阿昼', read: true, at: ago(2, 2, 18), replyToId: null, source: 'user' },
  ].map(l => ({ ...l, id: uid('l'), readAt: l.read ? l.at + 3600000 : 0 }));

  const wordBank = [];
  const bankTexts = [
    ['r_adao', ['早上好，今天也想和你聊聊。', '周六有空吗？一起去试试新桌游好吗？', '我在，慢慢来就好。', '晚安，今天辛苦了。']],
    ['r_xiaodao', ['刚出炉的面包，给你留了一半。', '楼下的桂花开了。']],
    ['r_azhou', ['稿子交了，现在只想睡十二个小时。', '如果你也醒着，我们就隔着两盏灯互相陪着吧。']],
  ];
  bankTexts.forEach(([roleId, list]) => list.forEach((text, i) => wordBank.push({
    id: uid('wb'), roleId, text, source: 'chat', blocked: false, movedCardId: null, createdAt: ago(1, 22, 48 + i),
  })));

  const allCards = baseCards();
  const cardGroups = [
    { id: 'g_daily', name: '日常问候', color: '#8ED125', disabled: false, cat: 'main' },
    { id: 'g_care', name: '情绪回应', color: '#F5A623', disabled: false, cat: 'main' },
    { id: 'g_night', name: '深夜牵挂', color: '#8a7cf0', disabled: false, cat: 'main' },
    { id: 'g_sticker', name: '阿夹日常', color: '#8ED125', disabled: false, cat: 'sticker' },
    { id: 'g_action', name: '轻拍互动', color: '#F5A623', disabled: false, cat: 'poke' },
  ];

  const collections = [];
  const seedMsg = messages.find(m => m.roleId === 'r_adao' && m.from === 'ta');
  const seedLetter = letters.find(l => l.roleId === 'r_adao' && l.direction === 'in');
  if (seedMsg) collections.push({
    id: uid('c'), roleId: 'r_adao', type: 'message', sourceId: seedMsg.id, author: 'ta',
    text: seedMsg.text, title: '', sourceAt: seedMsg.at, collectedAt: ago(1, 23, 18),
  });
  if (seedLetter) collections.push({
    id: uid('c'), roleId: 'r_adao', type: 'letter', sourceId: seedLetter.id, author: 'ta',
    text: seedLetter.body, title: seedLetter.title, sourceAt: seedLetter.at, collectedAt: ago(2, 9, 42),
  });

  return {
    version: 20,
    createdAt: nowMs(),
    profile,
    roles,
    activeRoleId,
    messages,
    board: {
      entries: boardEntries,
      meta: {
        selectedDate: today,
        view: 'week',
        monthExpanded: false,
        dayFilter: false,
        lastReadAt: Object.fromEntries(roles.map(r => [r.id, ago(1, 23, 59)])),
      },
    },
    letters,
    collections,
    wordCards: allCards,
    cardGroups,
    wordBank,
    ai: seedAi(roles),
    settings: {
      chat: {
        quote: true, readReceipt: true, receiptStyle: 'text', readNoReply: true, typing: true,
        replyCount: 'random', cardMin: 1, cardMax: 2, waitMin: 1, waitMax: 15,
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
      recentCards: ['w_action_0', 'w_emoji_0', 'w_sticker_0', 'w_action_1', 'w_emoji_1', 'w_sticker_1'], boardDrafts: {}, recentMemories: [],
    },
  };
}

/* ---------------- 迁移 ---------------- */
function migrateV11(old) {
  const base = seedData();
  const activeRoleId = old.activeRoleId && (old.roles || []).some(r => r.id === old.activeRoleId) ? old.activeRoleId : (old.roles?.[0]?.id || 'r_adao');
  const statusCards = baseStatusCards();
  const statusFallback = statusCards[0].id;
  const roles = (old.roles || []).map(r => ({
    id: r.id, name: r.name || 'TA', emoji: r.emoji || '', color: r.color || '#8a94a6',
    nicknames: Array.isArray(r.nicknames) ? r.nicknames : [],
    statusCardId: statusFallback, createdAt: r.createdAt || nowMs(),
  }));
  if (!roles.length) roles.push(...base.roles);
  const profile = {
    name: old.profile?.name || '我', emoji: old.profile?.emoji || '🌙', color: old.profile?.color || '#6f8fc9',
    nicknames: Array.isArray(old.profile?.nicknames) ? old.profile.nicknames : [],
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
  // 保留迁移后的状态卡，避免角色的当前状态丢失
  baseStatusCards().forEach(c => {
    if (!wordCards.some(x => x.id === c.id)) wordCards.push(c);
  });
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
    tools: { ...baseAi.tools, model: oldAi.model || baseAi.tools.model, baseUrl: oldAi.baseUrl || baseAi.tools.baseUrl, customModelId: '' },
    roles: Object.fromEntries(roles.map(r => [r.id, {
      personaPrompt: old.roles?.find(x => x.id === r.id)?.persona || baseAi.roles?.[r.id]?.personaPrompt || `你是${r.name}。`,
      temperature: typeof oldAi.temperature === 'number' ? oldAi.temperature : 0.7,
    }])),
  };
  const settings = {
    chat: {
      quote: oldChat.quote !== false, readReceipt: oldChat.readReceipt !== false, receiptStyle: oldChat.receiptStyle === 'icon' ? 'icon' : 'text',
      readNoReply: oldChat.readNoReply !== false, typing: oldChat.typing !== false,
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

/* ---------------- 加载 / 保存 ---------------- */
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && d.version >= 20) {
        return normalizeLoaded(d);
      }
    }
  } catch (e) { console.warn('读取 v20 数据失败', e); }
  // v11 迁移
  try {
    const oldRaw = localStorage.getItem(OLD_KEY);
    if (oldRaw) {
      const old = JSON.parse(oldRaw);
      if (old && old.version >= 11) {
        const migrated = migrateV11(old);
        localStorage.setItem(KEY, JSON.stringify(migrated.data));
        if (migrated.oldToolKey) {
          const s = loadSecrets();
          s.tools = { key: migrated.oldToolKey, expiresAt: nowMs() + 30 * DAY, expired: false };
          saveSecrets(s);
        }
        return migrated.data;
      }
    }
  } catch (e) { console.warn('迁移 v11 失败', e); }
  const d = seedData();
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {}
  return d;
}

function normalizeLoaded(d) {
  d.version = 20;
  d.roles = Array.isArray(d.roles) ? d.roles : [];
  d.messages = Array.isArray(d.messages) ? d.messages : [];
  d.letters = Array.isArray(d.letters) ? d.letters : [];
  d.collections = Array.isArray(d.collections) ? d.collections : [];
  d.wordCards = Array.isArray(d.wordCards) ? d.wordCards : baseCards();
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
  d.settings.chat = { ...{ quote: true, readReceipt: true, receiptStyle: 'text', readNoReply: true, typing: true, replyCount: 'random', cardMin: 1, cardMax: 2, waitMin: 1, waitMax: 15 }, ...(d.settings.chat || {}) };
  d.settings.board = { ...{ dailyTime: '21:30', cardMin: 1, cardMax: 3, proactiveExtra: false, plans: [] }, ...(d.settings.board || {}) };
  d.settings.letter = { ...{ cardMin: 2, cardMax: 4, waitMin: 4, waitMax: 12, proactive: false, interval: 3 }, ...(d.settings.letter || {}) };
  d.settings.data = d.settings.data || { webdav: { url: '', user: '', path: '/Clip/' }, scopes: SCOPES.map(s => s[0]), reminder: { on: true, freq: 'weekly', day: 0, time: '20:00', lastAt: 0 }, backupRecords: [] };
  d.settings.sidebar = d.settings.sidebar || { autoBackup: false, lastBackupAt: 0, lastBackupResult: '' };
  d.ai = d.ai || seedAi(d.roles);
  d.ai.chat = { ...{ enabled: false, model: 'Kimi K2', customModelId: '', baseUrl: 'https://api.moonshot.cn/v1' }, ...(d.ai.chat || {}) };
  d.ai.tools = { ...{ model: 'DeepSeek V3', customModelId: '', baseUrl: 'https://api.deepseek.com/v1' }, ...(d.ai.tools || {}) };
  d.ai.roles = d.ai.roles || {};
  d.ai.memories = Array.isArray(d.ai.memories) ? d.ai.memories : [];
  d.ai.tokenUsage = Array.isArray(d.ai.tokenUsage) ? d.ai.tokenUsage : [];
  d.ai.failures = Array.isArray(d.ai.failures) ? d.ai.failures : [];
  d.ai.autoHistory = Array.isArray(d.ai.autoHistory) ? d.ai.autoHistory : [];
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
db.data = load();

let saveTimer = null;
export function save(immediate = false) {
  const write = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(db.data));
      localStorage.setItem(META_KEY, JSON.stringify({ savedAt: Date.now(), version: db.data.version }));
    } catch (e) { console.warn('保存失败', e); }
  };
  clearTimeout(saveTimer);
  if (immediate) write(); else saveTimer = setTimeout(write, 80);
}

export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function emit() { listeners.forEach(fn => { try { fn(db.data); } catch (e) { console.error(e); } }); }
export const get = () => db.data;

/* ---------------- 角色 / 查询 ---------------- */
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

/* ---------------- 写入 ---------------- */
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
  if (!t) return null;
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

/* ---------------- 备份 / 导入 ---------------- */
export function snapshot() {
  const copy = JSON.parse(JSON.stringify(db.data));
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
    data.meta = meta;
  }
  return { app: '夹子', version: '2.0', schema: 20, exportedAt: new Date().toISOString(), scopes: [...set], data };
}
export function importData(obj, mode = 'merge') {
  const src = obj && obj.data ? obj.data : obj;
  if (!src || typeof src !== 'object') throw new Error('文件格式不正确');
  let incoming;
  if (src.version >= 20 || src.meta || src.messages || src.letters || src.board) {
    incoming = src;
    if (src.meta) {
      // 导出时 2.0 资料与设置放在 meta 里；拼回数据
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
    if (incoming.collections) { const seen = new Set(cur.collections.map(x => x.id)); incoming.collections.forEach(x => { if (!seen.has(x.id)) cur.collections.push(x); }); }
    if (incoming.meta) {
      const m = incoming.meta;
      ['roles', 'wordCards', 'cardGroups', 'wordBank', 'collections', 'messages', 'letters'].forEach(k => {
        if (Array.isArray(m[k])) {
          const target = k === 'collections' ? cur.collections : (k === 'messages' ? cur.messages : (k === 'letters' ? cur.letters : cur[k]));
          const seen = new Set(target.map(x => x.id));
          m[k].forEach(x => { if (!seen.has(x.id)) target.push(x); });
        }
      });
      if (m.profile) cur.profile = { ...cur.profile, ...m.profile };
      if (m.settings) cur.settings = { ...cur.settings, ...m.settings };
      if (m.ai) cur.ai = { ...cur.ai, ...m.ai };
      if (m.ui) cur.ui = { ...cur.ui, ...m.ui };
    }
  }
  save(true);
}
export function resetDemo() {
  db.data = seedData(); save(true);
}
export function storageUsed() {
  try {
    let bytes = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      bytes += (k.length + (localStorage.getItem(k) || '').length) * 2;
    }
    return bytes;
  } catch { return 0; }
}

export { seedData, ts, ago };
