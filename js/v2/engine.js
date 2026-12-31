import {
  db, save, activeRole, displayRole, getKey, keyInfo, addMessage, addSystemEvent, addBoardEntry,
  addLetter, addWordBank, mainCards, actionCards, roleById, getMessage, getLetter, recordUsage, addFailure,
  updateFailure, addMemory, memoriesFor, wordCards, setRoleStatus, emojiCards, stickerCards,
} from './store.js';
import { chatCompletion, AiError, parseJsonLoose } from './ai-client.js';
import { bus } from '../bus.js';
import { toast } from '../ui.js';
import { rand, randInt, pick, shuffle, uid, ymd, hm, clamp } from '../util.js';

export const typingState = {};
const processingRoles = new Set();
let booted = false;
let ticking = false;
let tickingSince = 0;
let timer = null;
let lastBoardEnsure = 0;
const activeJobs = new Set();
// 连续发送的消息判定为一组：同一角色 5 秒内的消息共用一条回复任务
// 窗口必须小于「等待速度」下限，否则任务早就执行完了，补发的消息只能另起一组
const GROUP_WINDOW_MS = 5000;
// 「正在输入」只在回复真正临近时才亮：距离 task 到期不足 3 秒（或已在生成中）才显示，
// 之前一有排队任务就点亮，等待区间拉到 15–20 秒后会出现「一直正在输入却不回」的假动作
const TYPING_LEAD_MS = 3000;
// 后台冻结检测：正常 tick 间隔 1.5 秒；一次跳跃远超这个值，说明 App 期间被系统冻住/杀掉了。
// 恢复时不能把冻结期间的到期任务全部补跑（会一次性涌出一堆消息），要按类型分别处理。
const FREEZE_GAP_MS = 8000;
// "App 最后一次活着"的时刻单独存 localStorage，不写主快照，避免频繁落盘
const ALIVE_KEY = 'clip.lastAliveAt';
const meMsgGroup = new Map();
let lastTickAt = 0;
let lastAliveMarked = 0;

export const CHAT_FAILURE_REASONS = {
  NO_KEY: '未配置聊天 API 密钥',
  KEY_EXPIRED: '聊天密钥已过期',
  NO_MODEL: '未配置聊天模型',
  NO_URL: '未填写聊天接口地址',
  TIMEOUT: '请求超时',
  NETWORK: '网络连接失败，或接口不允许跨域请求',
  EMPTY: '模型没有返回内容',
  PARSE: '模型返回内容无法解析',
  BAD_JSON: '模型返回内容不是合法 JSON',
};

function now() { return Date.now(); }
function settings() { return db.data.settings; }
function failReason(err) {
  if (err instanceof AiError) return err.code && CHAT_FAILURE_REASONS[err.code] ? CHAT_FAILURE_REASONS[err.code] : err.message;
  return err && err.message ? err.message : '生成失败';
}
function emitMsg(msg) { bus.emit('msg:new', msg); }

function cardText(n) {
  const cards = mainCards();
  if (!cards.length) return '';
  const take = shuffle(cards).slice(0, Math.max(1, Math.min(n, cards.length)));
  const seps = ['，', '，', '。', '～', '，'];
  let out = '';
  take.forEach((c, i) => {
    let t = String(c.text || '').trim();
    if (!/[。！？!?～~…]$/.test(t) && i < take.length - 1) t += seps[randInt(0, seps.length - 1)];
    out += t;
  });
  if (!/[。！？!?～~…]$/.test(out)) out += '。';
  return out;
}
function composeLetterBody(n) {
  const cards = mainCards();
  if (!cards.length) return '';
  const take = shuffle(cards).slice(0, Math.max(1, Math.min(n, cards.length)));
  const clean = s => String(s || '').replace(/[。！？~～…\s]+$/g, '');
  const chunks = [];
  for (let i = 0; i < take.length; i += 3) chunks.push(take.slice(i, i + 3).map(c => clean(c.text)).join('。') + '。');
  const close = pick(['祝好。', '今天就写到这里。', '晚安。', '等你的回信。', '想说的话还有很多，下次再写。']);
  return `见字如面。\n\n${chunks.join('\n\n')}\n\n${close}`;
}
const LETTER_TITLES = ['今天也想和你说说话', '写给你的一封短信', '窗边的光很好', '一些没什么用的话', '见字如面', '在夜里写给你', '路过人间', '关于今天'];

export function sendMessage({ roleId = db.data.activeRoleId, text = '', kind = 'text', image = '', quoteId = null, meta = null } = {}) {
  const role = roleById(roleId);
  if (!role) return null;
  const msg = addMessage({ roleId, from: 'me', kind, text, image, quoteId, status: 'sending', meta });
  emitMsg(msg);
  setTimeout(() => {
    if (msg.status === 'sending') {
      msg.status = 'sent'; save(); bus.emit('msg:update', msg);
    }
  }, rand(240, 560));
  if (db.data.settings.chat.readReceipt) {
    setTimeout(() => {
      msg.status = 'read'; msg.read = true; save(); bus.emit('msg:update', msg);
    }, rand(1400, 3200));
  }
  scheduleReplyForMessage(msg);
  return msg;
}

export function sendEmoji(emoji, roleId = db.data.activeRoleId) {
  return sendMessage({ roleId, kind: 'emoji', text: emoji });
}
export function sendSticker(src, label, roleId = db.data.activeRoleId) {
  return sendMessage({ roleId, kind: 'sticker', text: label || '表情包', image: src });
}
export function sendAction(roleId, text, from = 'me') {
  const msg = addMessage({ roleId, from, kind: 'action', text, status: null, read: true });
  emitMsg(msg);
  if (from === 'me') scheduleReplyForMessage(msg);
  return msg;
}
export function pushPoke(roleId = db.data.activeRoleId, text = '戳了戳{target}') {
  return sendAction(roleId, text, 'me');
}

export function chatConfigReady() {
  const c = db.data.ai.chat || {};
  const model = String(c.customModelId || c.model || '').trim();
  if (!c.baseUrl) return { ok: false, reason: CHAT_FAILURE_REASONS.NO_URL, model };
  if (!model) return { ok: false, reason: CHAT_FAILURE_REASONS.NO_MODEL, model };
  const key = getKey('chat');
  if (!key) {
    const info = keyInfo('chat');
    return { ok: false, reason: info.expired ? CHAT_FAILURE_REASONS.KEY_EXPIRED : CHAT_FAILURE_REASONS.NO_KEY, model };
  }
  return { ok: true, model, baseUrl: c.baseUrl, apiKey: key };
}

// AI 智能体已开启但聊天配置不完整时，回复自动回退字卡；同时按 10 分钟节流提醒。
const AI_CONFIG_REMINDER_MS = 10 * 60 * 1000;
const AI_CONFIG_REMINDER_TEXT = '当前未配置聊天模型，如不使用关闭将不会触发提醒';
let aiConfigReminderTimer = null;
let aiConfigReminderAt = 0;

function aiConfigReminderNeeded() {
  if (!db.data.ai?.chat?.enabled) return false;
  return !chatConfigReady().ok;
}
function showAiConfigReminder() {
  if (!aiConfigReminderNeeded()) return;
  aiConfigReminderAt = Date.now();
  toast(AI_CONFIG_REMINDER_TEXT, { ic: 'alertCircle', ms: 5200 });
}
function armAiConfigReminder() {
  clearTimeout(aiConfigReminderTimer);
  aiConfigReminderTimer = null;
  if (!aiConfigReminderNeeded()) {
    aiConfigReminderAt = 0;
    return;
  }
  const wait = aiConfigReminderAt
    ? Math.max(1000, AI_CONFIG_REMINDER_MS - (Date.now() - aiConfigReminderAt))
    : 1000;
  aiConfigReminderTimer = setTimeout(() => {
    aiConfigReminderTimer = null;
    if (!aiConfigReminderNeeded()) {
      aiConfigReminderAt = 0;
      return;
    }
    if (!aiConfigReminderAt || Date.now() - aiConfigReminderAt >= AI_CONFIG_REMINDER_MS) {
      showAiConfigReminder();
    }
    armAiConfigReminder();
  }, wait);
}
export function refreshAiConfigReminder(showNow = false) {
  if (!aiConfigReminderNeeded()) {
    clearTimeout(aiConfigReminderTimer);
    aiConfigReminderTimer = null;
    aiConfigReminderAt = 0;
    return;
  }
  if (showNow || !aiConfigReminderAt || Date.now() - aiConfigReminderAt >= AI_CONFIG_REMINDER_MS) {
    showAiConfigReminder();
  }
  armAiConfigReminder();
}

function resolveReplyCount(v) {
  if (v === 'random' || !v) return randInt(1, 3);
  return clamp(Number(v) || 1, 1, 3);
}

function scheduleReplyForMessage(msg) {
  if (!msg || msg.from !== 'me') return;
  const roleId = msg.roleId;
  const st = db.data.settings.chat;
  const aiMode = !!db.data.ai.chat.enabled;
  let useAi = false;

  // 50 秒内连续发送视为同一组：只排一条回复，并以组内最后一条重新计时
  const at = now();
  const group = meMsgGroup.get(roleId) || {};
  const inGroup = Number(group.lastAt) > 0 && at - Number(group.lastAt) <= GROUP_WINDOW_MS;
  group.lastAt = at;

  if (inGroup) {
    const pending = db.data.jobs.find(j => j.type === 'chat_reply' && j.roleId === roleId && j.status === 'pending' && !j.payload?.proactive);
    if (pending) {
      meMsgGroup.set(roleId, group);
      const waitSeconds = clamp(rand(Number(st.waitMin) || 5, Number(st.waitMax) || 20), 5, 600);
      pending.payload = {
        ...pending.payload,
        messageId: msg.id,
        quoteId: msg.quoteId || pending.payload.quoteId || null,
        waitSeconds,
        groupCount: Number(pending.payload.groupCount || 1) + 1,
      };
      pending.dueAt = at + waitSeconds * 1000;
      // 让「正在输入」跟随最新一条，不被 2 分钟窗口提前掐断
      pending.createdAt = at;
      save();
      updateTyping();
      return;
    }
    // 这一组已经决定不回，就保持安静，不再对后续消息重新掷骰子
    if (group.noReply) { meMsgGroup.set(roleId, group); return; }
  }

  if (aiMode) {
    const ready = chatConfigReady();
    if (ready.ok) useAi = true;
    else refreshAiConfigReminder();
  }
  if (!useAi && !mainCards().length) {
    const ev = addSystemEvent(roleId, 'no_cards', { reason: '无字卡 · 主字卡为空或全部不可用' });
    emitMsg(ev); save();
    return;
  }
  if (st.readNoReply && msg.kind !== 'action' && Math.random() < 0.2) {
    group.noReply = true;
    meMsgGroup.set(roleId, group);
    return;
  }
  group.noReply = false;
  meMsgGroup.set(roleId, group);
  const replyCount = resolveReplyCount(st.replyCount);
  const waitSeconds = clamp(rand(Number(st.waitMin) || 5, Number(st.waitMax) || 20), 5, 600);
  const job = {
    id: uid('job'), type: 'chat_reply', roleId, dueAt: now() + waitSeconds * 1000,
    status: 'pending', createdAt: now(),
    payload: {
      messageId: msg.id, mode: useAi ? 'ai' : 'cards', replyCount,
      cardMin: clamp(Number(st.cardMin) || 1, 1, 6), cardMax: clamp(Number(st.cardMax) || 2, 1, 6),
      waitSeconds, quoteId: msg.quoteId || null, groupCount: 1,
    },
  };
  db.data.jobs.push(job);
  save();
  bus.emit('job:new', job);
}

function createChatFailure(roleId, msg, reason, detail = '', model = '', payload = {}) {
  // 重试再次失败时复用原记录：否则旧记录会永久停在 retrying，被一直算作「未解决」
  const prevId = payload && payload.retryOf ? payload.retryOf : '';
  const prev = prevId ? db.data.ai.failures.find(f => f.id === prevId) : null;
  let failure = null;
  if (prev && prev.status !== 'resolved') {
    failure = updateFailure(prevId, {
      status: 'failed', reason, detail, model: model || prev.model || '',
      messageId: msg?.id || prev.messageId || null,
      originalText: msg?.text || prev.originalText || '',
      retries: (Number(prev.retries) || 0) + 1, lastRetryAt: now(),
    });
  }
  if (!failure) {
    failure = addFailure({
      roleId, model, stage: '聊天输出', reason, detail,
      messageId: msg?.id || null, originalText: msg?.text || '', payload, status: 'failed',
    });
  }
  const ev = addSystemEvent(roleId, 'send_failed', { reason: `发送失败 · ${reason}`, failureId: failure.id });
  emitMsg(ev);
  bus.emit('ai:failure', failure);
  save();
  return failure;
}

function actionHistoryText(m, role) {
  const body = String(m.text || '')
    .replace(/\{target\}/g, m.from === 'me' ? role.name : '你')
    .replace(/\{ta\}/g, role.name)
    .replace(/\{me\}/g, db.data.profile.name);
  return m.from === 'me' ? `（我${body}）` : `（${role.name}${body}）`;
}

function buildChatMessages(roleId, msg, replyCount, { proactive = false } = {}) {
  const role = roleById(roleId);
  const profile = db.data.profile;
  const aiRole = db.data.ai.roles?.[roleId] || {};
  const memories = memoriesFor(roleId);
  const memoryText = memories.map(m => `- ${m.type || ''}：${m.text}`).join('\n');
  const nicknames = (role.nicknames || []).join('、');
  const userNick = (profile.nicknames || []).join('、');
  const list = db.data.messages.filter(m => m.roleId === roleId && m.kind !== 'system').sort((a, b) => a.at - b.at).slice(-20);
  const system = [
    aiRole.personaPrompt || `你是${role.name}。`,
    `你叫 ${role.name}${nicknames ? '，用户也可能叫你：' + nicknames : ''}。`,
    `用户叫 ${profile.name}${userNick ? '，小名/爱称：' + userNick : ''}。`,
    memoryText ? `你记得这些长期信息（条目里「我」指你自己，「你」指对方）：\n${memoryText}` : '',
    proactive
      ? `请保持${role.name}的口吻，现在没有新的用户消息，请根据最近的聊天主动发消息给用户，可以延续之前的话题、关心日常、分享一件小事或自然开启新话题。不要假装用户刚说了什么，不要重复最近说过的话。${list.length ? '' : '最近还没有聊天记录，请主动向用户打个招呼。'}`
      : `请保持${role.name}的口吻，回应用户当前这条消息。`,
    `这次要回 ${replyCount} 条消息，只输出 JSON：{"messages":["第一条","第二条"]}。不要 Markdown，不要解释；每条短一点，像真实聊天。`,
  ].filter(Boolean).join('\n\n');
  const history = [];
  list.forEach(m => {
    if (m.kind === 'action') {
      history.push({ role: m.from === 'me' ? 'user' : 'assistant', content: actionHistoryText(m, role) });
      return;
    }
    let text = m.kind === 'image' ? '（发了一张照片）' : (m.kind === 'emoji' ? (m.text || '') : (m.text || ''));
    if (!text) return;
    history.push({ role: m.from === 'me' ? 'user' : 'assistant', content: text });
  });
  const quote = msg?.quoteId ? getMessage(msg.quoteId) : null;
  if (quote) history.push({ role: 'system', content: `用户引用了之前的话：${quote.text || ''}` });
  if (!proactive && msg?.kind !== 'action' && !history.some(x => x.role === 'user' && x.content === (msg?.kind === 'image' ? '（发了一张照片）' : (msg?.text || '')))) {
    history.push({ role: 'user', content: msg?.kind === 'image' ? '（发了一张照片）' : (msg?.text || '…') });
  }
  const messages = [{ role: 'system', content: system }, ...history];
  return messages;
}

function extractReplies(content, count) {
  let parsed;
  try { parsed = parseJsonLoose(content); } catch { parsed = null; }
  let list = [];
  if (Array.isArray(parsed)) list = parsed;
  else if (parsed && Array.isArray(parsed.messages)) list = parsed.messages;
  else if (parsed && Array.isArray(parsed.replies)) list = parsed.replies;
  else if (typeof parsed === 'string') list = [parsed];
  if (!list.length) {
    const raw = String(content || '').trim();
    list = raw.split(/\n{2,}/).map(x => x.trim()).filter(Boolean);
  }
  list = list.map(x => typeof x === 'string' ? x : (x?.text || x?.content || '')).map(x => String(x || '').trim()).filter(Boolean);
  if (!list.length) return [];
  return list.slice(0, count);
}

// —— 记忆提取：攒够轮次再总结，避免「每轮都产出一条习惯观察」 ——
// 计数看任务（卡片/AI 都算一轮），输入看消息（只捞用户说的话），两者解耦。
export function memCfg() {
  const c = db.data.settings.chat.memCfg || {};
  return {
    on: c.on !== false,
    everyN: clamp(Number(c.everyN) || 10, 1, 200),
    minGapMin: clamp(Number(c.minGapMin) || 5, 0, 1440),
    minChars: clamp(Number(c.minChars) || 8, 0, 500),
    maxMsgs: clamp(Number(c.maxMsgs) || 40, 1, 500),
    maxChars: clamp(Number(c.maxChars) || 2000, 100, 20000),
    maxItems: clamp(Number(c.maxItems) || 1, 1, 5),
    staleMs: clamp(Number(c.staleHours) || 24, 1, 720) * 3600 * 1000,
  };
}

function memCursor(roleId) {
  db.data.ai.memCursor = db.data.ai.memCursor || {};
  const c = db.data.ai.memCursor[roleId];
  if (!c || typeof c !== 'object') db.data.ai.memCursor[roleId] = { turns: 0, since: 0, lastAt: 0, lastMsgId: '' };
  return db.data.ai.memCursor[roleId];
}

export function memoryRounds(roleId) {
  const c = memCursor(roleId);
  return { turns: Number(c.turns) || 0, since: Number(c.since) || 0, lastAt: Number(c.lastAt) || 0 };
}

// 一轮结束：计数 +1；够数（或攒太久）就触发一次总结
function countMemoryRound(job) {
  if (!job || job.status !== 'done') return;
  if (job.payload?.proactive) return;
  const cfg = memCfg();
  if (!cfg.on) return;
  const mid = String(job.payload?.messageId || '');
  if (!mid) return;
  const src = getMessage(mid);
  if (!src || src.kind !== 'text') return;
  // 太短的消息（嗯、哈哈、好）不进轮次，否则「习惯」会被琐碎对话稀释
  if (String(src.text || '').trim().length < cfg.minChars) return;
  const cursor = memCursor(job.roleId);
  if (cursor.lastMsgId === mid) return;  // 重试任务复用同一条消息，不重复计数
  cursor.lastMsgId = mid;
  const wasEmpty = !(Number(cursor.turns) > 0);
  cursor.turns = (Number(cursor.turns) || 0) + 1;
  // 批次起点要取「这条消息的发送时间」，不能取当前时间：
  // 任务是在消息发出几秒后才完成的，用 now() 会把本批第一条永远挡在窗口外
  if (wasEmpty || !cursor.since) cursor.since = Number(src.at || 0) || now();
  save();
  maybeExtractMemories(job.roleId);
}

function memoryInputText(roleId, sinceTs) {
  const cfg = memCfg();
  const list = db.data.messages
    .filter(m => m.roleId === roleId && m.from === 'me' && m.kind === 'text'
      && String(m.text || '').trim() && Number(m.at || 0) >= Number(sinceTs || 0))
    .sort((a, b) => a.at - b.at)
    .slice(-cfg.maxMsgs);
  const lines = [];
  let total = 0;
  // 从最新往回取，超出预算就丢掉最早的
  for (let i = list.length - 1; i >= 0; i--) {
    const t = String(list[i].text || '').trim();
    if (total + t.length > cfg.maxChars) break;
    lines.unshift(t);
    total += t.length;
  }
  return lines.join('\n');
}

function memBigrams(s) {
  const chars = String(s || '').replace(/[\s\p{P}]/gu, '').toLowerCase();
  const set = new Set();
  if (chars.length === 1) set.add(chars);
  for (let i = 0; i < chars.length - 1; i++) set.add(chars.slice(i, i + 2));
  return set;
}

// 语义近似就算重复：同一层意思反复记，是「记忆一大堆」的主要来源
function isSameMemory(a, b) {
  const na = String(a || '').replace(/[\s\p{P}]/gu, '').toLowerCase();
  const nb = String(b || '').replace(/[\s\p{P}]/gu, '').toLowerCase();
  if (!na || !nb) return false;
  if (na === nb) return true;
  if (na.includes(nb) || nb.includes(na)) return Math.min(na.length, nb.length) >= 4;
  // 太短的句子（「喜欢猫」这类）用二元组算不可靠，只认完全一致或包含关系
  if (Math.min(na.length, nb.length) < 6) return false;
  const A = memBigrams(na), B = memBigrams(nb);
  if (!A.size || !B.size) return false;
  let hit = 0;
  A.forEach(x => { if (B.has(x)) hit++; });
  return hit / (A.size + B.size - hit) >= 0.5;
}

function maybeExtractMemories(roleId) {
  const cfg = memCfg();
  if (!cfg.on) return;
  const cursor = memCursor(roleId);
  const turns = Number(cursor.turns) || 0;
  if (!turns) return;
  const t = now();
  const gapOk = !cfg.minGapMin || !cursor.lastAt || (t - Number(cursor.lastAt) >= cfg.minGapMin * 60000);
  const stale = !!cursor.since && (t - Number(cursor.since) >= cfg.staleMs);
  if (turns < cfg.everyN && !stale) return;   // 没攒够，继续等
  if (!gapOk) return;                          // 距上次总结太近，下一轮再看
  const text = memoryInputText(roleId, cursor.since || 0);
  const ok = text.trim().length >= cfg.minChars;
  cursor.turns = 0; cursor.since = 0; cursor.lastMsgId = '';
  // 只有真的发起总结才进入冷却；捞不到内容时不能顺手把 lastAt 写掉，否则白卡 5 分钟
  if (ok) cursor.lastAt = t;
  save();
  if (!ok) return;
  void extractMemories(roleId, text);
}

async function extractMemories(roleId, userText) {
  try {
    const ready = chatConfigReady();
    if (!ready.ok) return;
    const cfg = memCfg();
    const system = [
      '你负责从「对方」近期说过的话里，挑出值得你长期记住的信息。严格按 JSON 返回：{"memories":[{"type":"偏好|习惯|关系|重要事项","text":"不超过50字"}]}。',
      '视角规则（最重要，违反即视为错误）：',
      '0. text 用「你」这个角色的第一人称口吻来写，是你自己心里的记录：用「我」指你自己（聊天里的这个角色），用「你」指对方（聊天的用户）。',
     
      '规则：',
      '1. 多数情况下没有值得记的内容，这时必须返回 {"memories":[]}。空数组是常态，绝对不要为了完成任务而编造。',
      '2. 只从「对方说过的话」里提取。不要推测，不要从话题、情绪、提问里反推偏好。',
      '3. 必须有明确自述的证据，例如"我一般…""我习惯…""我不喜欢…""我叫…""我对…过敏"。只是提到某件事、感叹、反问、玩笑，都不算。',
      '4. 只记长期有效、以后还用得上的信息。今天吃了什么、此刻在做什么、临时情绪、一次性事件，一律不提取。',
      '5. 类型「习惯」必须带频率或时间线索（每天/总是/通常/每次/周末…），否则不许用这个类型。',
      '6. 只写对方能确认的事实句，改写时不要改变事实本身。禁止「倾向于」「似乎」「可能」「看起来」这类观察式措辞。',
      '7. 不要重复已有记忆；与已有记忆语义相同的一律不返回（忽略视角用词差异）。',
      '8. 一次最多返回 1 条。不确定就不要返回。',
      '反例（这些都不应提取）：',
      '- "今天好累啊" → 不提取',
      '- "你觉得呢" → 不提取',
      '- "刚吃完火锅" → 不提取（一次性事件）',
      '- "这个电影挺好看" → 不提取（对话题的评价，不是对用户的长期描述）',
      '- "我一般晚上十一点后才回消息" → 可以提取，写成「你说过你通常十一点后才回消息」',
    ].join('\n');
    const existing = memoriesFor(roleId);
    const user = `已有记忆：\n${existing.map(m => `- ${m.type || ''}：${m.text}`).join('\n') || '无'}\n\n用户近期说过的话：\n${userText || ''}`;    const res = await chatCompletion({
      baseUrl: ready.baseUrl, apiKey: ready.apiKey, model: ready.model, temperature: 0.25,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }], timeoutMs: 60000,
    });
    let parsed;
    try { parsed = parseJsonLoose(res.content); } catch { return; }
    const list = Array.isArray(parsed) ? parsed : (parsed?.memories || []);
    const pools = existing.slice();
    let kept = 0;
    for (const m of list.slice(0, 5)) {
      const t = String(m?.text || '').trim();
      if (!t) continue;
      if (pools.some(e => isSameMemory(e.text, t))) continue;   // 语义重复直接丢弃，不再堆同类观察
      const item = addMemory(roleId, m.type || '偏好', t);
      if (item) pools.push(item);
      if (++kept >= cfg.maxItems) break;
    }
    if (res.usage.input || res.usage.output) recordUsage({ roleId, model: ready.model, input: res.usage.input, output: res.usage.output, turns: 0, kind: 'memory' });
  } catch (e) { }
}

function decoratePartnerReply(text) {
  const st = db.data.settings.chat;
  const stickerPool = stickerCards().filter(c => c.image);
  const emojiPool = emojiCards().filter(c => String(c.text || '').trim());
  const shouldSticker = stickerPool.length > 0 && Math.random() < 0.2;
  const shouldEmoji = emojiPool.length > 0 && Math.random() < 0.2;
  let finalText = text;
  let separateEmoji = null;
  if (shouldEmoji) {
    const emoji = pick(emojiPool).text;
    if (st.emojiMixEnabled !== false) {
      finalText = Math.random() < 0.5 ? `${emoji} ${finalText}` : `${finalText} ${emoji}`;
    } else {
      separateEmoji = emoji;
    }
  }
  const sticker = shouldSticker ? pick(stickerPool) : null;
  return { text: finalText, separateEmoji, sticker };
}
function addPartnerReplyExtras(roleId, deco, baseAt, meta) {
  if (deco.separateEmoji) {
    const emojiMsg = addMessage({ roleId, from: 'ta', kind: 'emoji', text: deco.separateEmoji, at: baseAt + 1, status: null, read: true, meta });
    emitMsg(emojiMsg);
  }
  if (deco.sticker) {
    const stickerMsg = addMessage({ roleId, from: 'ta', kind: 'sticker', text: deco.sticker.text || '表情包', image: deco.sticker.image, at: baseAt + 2, status: null, read: true, meta });
    emitMsg(stickerMsg);
  }
}

function pushCardReplyMessages(roleId, job, meta = null) {
  const count = clamp(Number(job.payload.replyCount) || 1, 1, 3);
  let sent = 0;
  for (let i = 0; i < count; i++) {
    const n = randInt(clamp(Number(job.payload.cardMin) || 1, 1, 6), clamp(Number(job.payload.cardMax) || 2, 1, 6));
    const text = cardText(n);
    if (!text) continue;
    const deco = decoratePartnerReply(text);
    const at = now() + i * randInt(400, 1000);
    const ta = addMessage({ roleId, from: 'ta', text: deco.text, at, status: null, read: true, meta });
    emitMsg(ta);
    addPartnerReplyExtras(roleId, deco, at, meta);
    addWordBank(roleId, text);
    sent++;
  }
  return sent;
}

async function processChatJob(job) {
  const roleId = job.roleId;
  const role = roleById(roleId);
  if (!role) { job.status = 'failed'; save(); return; }
  const msg = getMessage(job.payload.messageId);
  const proactive = !!job.payload.proactive;
  const messageMeta = proactive ? { proactive: true, planId: job.payload.planId || null } : null;
  if (proactive && !db.data.settings.chat.proactive) { job.status = 'done'; job.doneAt = now(); save(); return; }
  // 每次执行有自己的 runId：被 tick 强制复位重排后，旧的那次即使晚到也不许再写消息
  const runId = uid('run');
  job.runId = runId;
  processingRoles.add(roleId);
  activeJobs.add(job.id);
  job.status = 'running';
  save();
  updateTyping();
  let mode = job.payload.mode === 'cards' ? 'cards' : 'ai';
  let ready = null;
  let aiTried = false;
  try {
    if (!proactive && Math.random() < 0.03) {
      const pokeCards = actionCards();
      if (pokeCards.length) {
        const poke = pick(pokeCards);
        const back = addMessage({ roleId, from: 'ta', kind: 'action', text: poke.text, status: null, read: true });
        emitMsg(back);
        if (job.payload.retryOf) updateFailure(job.payload.retryOf, { status: 'resolved', resolvedAt: now() });
        job.status = 'done'; job.doneAt = now(); save();
        return;
      }
    }
    if (mode === 'ai') {
      ready = chatConfigReady();
      if (!ready.ok) {
        refreshAiConfigReminder();
        mode = 'cards';
        job.payload.mode = 'cards';
      }
    }
    if (mode === 'cards') {
      if (!mainCards().length) {
        if (proactive) { job.status = 'done'; job.doneAt = now(); save(); return; }
        const ev = addSystemEvent(roleId, 'no_cards', { reason: '无字卡 · 主字卡为空或全部不可用' });
        emitMsg(ev); save(); job.status = 'failed'; return;
      }
      const sent = pushCardReplyMessages(roleId, job, messageMeta);
      if (proactive && !sent) { job.status = 'done'; job.doneAt = now(); save(); return; }
      if (job.payload.retryOf) updateFailure(job.payload.retryOf, { status: 'resolved', resolvedAt: now() });
      job.status = 'done'; job.doneAt = now(); save();
      return;
    }
    const messages = buildChatMessages(roleId, msg, job.payload.replyCount, { proactive });
    const aiRole = db.data.ai.roles?.[roleId] || {};
    aiTried = true;
    const res = await chatCompletion({
      baseUrl: ready.baseUrl, apiKey: ready.apiKey, model: ready.model,
      messages, temperature: typeof aiRole.temperature === 'number' ? aiRole.temperature : 0.7, timeoutMs: 45000,
    });
    const replies = extractReplies(res.content, clamp(Number(job.payload.replyCount) || 1, 1, 3));
    if (!replies.length) throw new AiError('模型没有生成有效回复', { detail: res.content.slice(0, 300), code: 'EMPTY' });
    if (job.runId !== runId) return;
    if (proactive && !db.data.settings.chat.proactive) { job.status = 'done'; job.doneAt = now(); save(); return; }
    replies.forEach((text, i) => {
      const deco = decoratePartnerReply(text);
      const at = now() + i * randInt(400, 900);
      const ta = addMessage({ roleId, from: 'ta', text: deco.text, at, status: null, read: true, meta: messageMeta });
      emitMsg(ta);
      addPartnerReplyExtras(roleId, deco, at, messageMeta);
    });
    if (res.usage.input || res.usage.output) {
      recordUsage({ roleId, model: ready.model, input: res.usage.input, output: res.usage.output, turns: 1, kind: 'chat' });
    }
    if (job.payload.retryOf) updateFailure(job.payload.retryOf, { status: 'resolved', resolvedAt: now() });
    // 记忆提取不再在这里做：改为按「轮次」攒够后统一总结（见 countMemoryRound）
    job.status = 'done'; job.doneAt = now(); save();
  } catch (e) {
    // 已被硬超时收尾的那次执行，不许再补一条失败提示
    if (job.runId !== runId) return;
    if (proactive) {
      if (!db.data.settings.chat.proactive) { job.status = 'done'; job.doneAt = now(); save(); return; }
      if (aiTried && mainCards().length) {
        const sent = pushCardReplyMessages(roleId, job, messageMeta);
        if (sent) { job.status = 'done'; job.doneAt = now(); save(); return; }
      }
      job.status = 'done'; job.doneAt = now(); save();
      return;
    }
    const reason = failReason(e);
    const ready = chatConfigReady();
    createChatFailure(roleId, msg, reason, e instanceof AiError ? e.detail || '' : String(e?.message || e), ready.model || '', job.payload);
    job.status = 'failed'; job.doneAt = now(); save();
  } finally {
    // 只有「当前这次执行」才有权清理；被复位重排后旧执行不能删掉新一轮的标记
    if (job.runId === runId) {
      activeJobs.delete(job.id);
      processingRoles.delete(roleId);
      updateTyping();
    }
  }
}

// 一条回复最多允许占用的时间。底层请求再怎么挂住，到点也必须给用户一个结果，
// 否则界面上就是「时间到了但什么都不出现」，只能靠刷新才能捡回来。
const JOB_HARD_TIMEOUT = 50000;

async function processChatJobSafe(job) {
  let timerId = null;
  const timeout = new Promise(resolve => { timerId = setTimeout(() => resolve('timeout'), JOB_HARD_TIMEOUT); });
  const work = processChatJob(job).then(() => 'ok').catch(e => { console.warn('processChatJob', e); return 'ok'; });
  const result = await Promise.race([work, timeout]);
  clearTimeout(timerId);
  if (result !== 'timeout') {
    // 轮次在这里统一计数：卡片/AI 两种模式都算一轮，开关智能体不清零
    try { countMemoryRound(job); } catch (e) { console.warn('countMemoryRound', e); }
    return;
  }
  console.warn('回复任务超过硬超时，强制收尾', job.id);
  // 换掉 runId，晚到的旧执行既不会写消息，也不会再补一条失败提示
  job.runId = 'aborted:' + now();
  if (job.status !== 'running') return;
  job.status = 'failed';
  job.doneAt = now();
  processingRoles.delete(job.roleId);
  activeJobs.delete(job.id);
  if (job.payload?.proactive) {
    // 主动回复没有用户原消息可重试，超时后改用主字卡兜底；没有字卡或已关闭则静默结束。
    if (db.data.settings.chat.proactive && mainCards().length) {
      db.data.jobs.push({
        id: uid('job'), type: 'chat_reply', roleId: job.roleId, dueAt: now() + 300, status: 'pending', createdAt: now(),
        payload: { ...(job.payload || {}), mode: 'cards', proactive: true, retryOf: null },
      });
    }
  } else {
    createChatFailure(
      job.roleId, getMessage(job.payload?.messageId), CHAT_FAILURE_REASONS.TIMEOUT,
      `处理超过 ${Math.round(JOB_HARD_TIMEOUT / 1000)} 秒仍未返回`, '', job.payload,
    );
  }
  save();
  updateTyping();
}

export function retryFailure(id) {
  const f = db.data.ai.failures.find(x => x.id === id);
  if (!f) return false;
  const msg = f.messageId ? getMessage(f.messageId) : null;
  if (!msg) return false;
  const st = db.data.settings.chat;
  const payload = { ...(f.payload || {}), messageId: msg.id, mode: 'ai', retryOf: f.id };
  if (!payload.replyCount) payload.replyCount = resolveReplyCount(st.replyCount);
  if (!payload.cardMin) payload.cardMin = clamp(Number(st.cardMin) || 1, 1, 6);
  if (!payload.cardMax) payload.cardMax = clamp(Number(st.cardMax) || 2, 1, 6);
  const job = { id: uid('job'), type: 'chat_reply', roleId: f.roleId, dueAt: now() + 300, status: 'pending', createdAt: now(), payload: { ...payload, messageId: msg.id } };
  db.data.jobs.push(job);
  f.status = 'retrying'; save();
  tick();
  return true;
}

function addJob(job) { db.data.jobs.push(job); }
function hasPending(pred) { return db.data.jobs.some(j => j.status === 'pending' && pred(j)); }
function hasBoardJob(pred) { return db.data.jobs.some(j => (j.type === 'board_daily' || j.type === 'board_plan') && pred(j)); }

export function ensureBoardJobs(force = false) {
  if (!force && now() - lastBoardEnsure < 15000) return;
  lastBoardEnsure = now();
  const st = db.data.settings.board;
  const date = ymd(new Date());
  let changed = false;
  db.data.roles.forEach(role => {
    const roleId = role.id;
    const dailyExists = db.data.board.entries.some(e => e.roleId === roleId && e.date === date && e.source === 'daily');
    if (!dailyExists && !hasBoardJob(j => j.type === 'board_daily' && j.roleId === roleId && j.payload?.date === date)) {
      let dueAt = (() => {
        const [h, m] = String(st.dailyTime || '21:30').split(':').map(Number);
        const d = new Date(); d.setHours(h, m, 0, 0); return d.getTime();
      })();
      if (dueAt < now()) dueAt = now() + 700;
      addJob({ id: uid('job'), type: 'board_daily', roleId, dueAt, status: 'pending', createdAt: now(), payload: { roleId, date, source: 'daily' } });
      changed = true;
    }
    if (st.proactiveExtra) {
      (st.plans || []).forEach(plan => {
        const planExists = db.data.board.entries.some(e => e.roleId === roleId && e.date === date && e.source === 'plan' && e.planId === plan.id);
        const planPending = hasBoardJob(j => j.type === 'board_plan' && j.roleId === roleId && j.payload?.date === date && j.payload?.planId === plan.id);
        if (!planExists && !planPending) {
          const count = randInt(1, clamp(Number(plan.maxCount) || 1, 1, 3));
          const [sh, sm] = String(plan.start || '09:00').split(':').map(Number);
          const [eh, em] = String(plan.end || '10:00').split(':').map(Number);
          const start = new Date(); start.setHours(sh, sm, 0, 0);
          const end = new Date(); end.setHours(eh, em, 0, 0);
          if (end <= start) end.setTime(start.getTime() + 60000);
          for (let i = 0; i < count; i++) {
            let dueAt = rand(start.getTime(), end.getTime());
            if (dueAt < now()) dueAt = now() + 900 + i * 1300;
            addJob({ id: uid('job'), type: 'board_plan', roleId, dueAt, status: 'pending', createdAt: now(), payload: { roleId, date, source: 'plan', planId: plan.id } });
          }
          changed = true;
        }
      });
    }
  });
  if (changed) save();
}

function autoUpdateRoleStatus(roleId, date) {
  const role = roleById(roleId);
  if (!role || (role.statusAutoDate && role.statusAutoDate >= date)) return null;
  role.statusAutoDate = date;
  const pool = wordCards('status').filter(c => String(c.text || '').trim());
  if (!pool.length) { save(); return null; }
  const card = pick(pool);
  setRoleStatus(roleId, card.id);
  bus.emit('role:status', role);
  return card;
}

function processBoardJob(job) {
  const roleId = job.roleId;
  const role = roleById(roleId);
  if (!role) { job.status = 'failed'; return; }
  const st = db.data.settings.board;
  const p = job.payload || {};
  if (p.source === 'plan') {
    const plan = (st.plans || []).find(x => x.id === p.planId);
    if (!plan) { job.status = 'done'; return; }
    if (!st.proactiveExtra) { job.status = 'done'; return; }
  }
  const date = p.date || ymd(new Date());
  if (job.type === 'board_daily') autoUpdateRoleStatus(roleId, date);
  if (!mainCards().length) { job.status = 'failed'; return; }
  const n = randInt(clamp(Number(st.cardMin) || 1, 1, 20), clamp(Number(st.cardMax) || 3, 1, 20));
  const text = cardText(n);
  if (!text) { job.status = 'failed'; return; }
  const time = p.source === 'daily' ? String(st.dailyTime || '21:30') : hm(new Date(job.dueAt || Date.now()));
  const entry = addBoardEntry({
    roleId, author: roleId, text, images: [], date, time, at: new Date(date + 'T' + time + ':00').getTime(), source: p.source || 'daily', planId: p.planId || null,
  });
  bus.emit('board:new', entry);
  job.status = 'done'; job.doneAt = now();
  save();
}

export function sendLetter({ roleId = db.data.activeRoleId, title = '', body = '', images = [], sign = '', replyToId = null } = {}) {
  const role = roleById(roleId);
  if (!role) return null;
  const st = db.data.settings.letter;
  const letter = addLetter({
    roleId, direction: 'out', title: String(title || '').trim() || '无题', body: String(body || '').trim(),
    images: Array.isArray(images) ? images : [], sign: sign || db.data.profile.name, replyToId, source: 'user',
  });
  const waitHours = clamp(rand(Number(st.waitMin) || 4, Number(st.waitMax) || 12), 4, 24);
  const job = {
    id: uid('job'), type: 'letter_reply', roleId, dueAt: now() + waitHours * 3600000, status: 'pending', createdAt: now(),
    payload: { roleId, letterId: letter.id, cardMin: clamp(Number(st.cardMin) || 2, 1, 20), cardMax: clamp(Number(st.cardMax) || 4, 1, 20) },
  };
  db.data.jobs.push(job); save();
  bus.emit('letter:new', letter);
  return letter;
}

function addProactiveJob(roleId) {
  const st = db.data.settings.letter;
  if (!st.proactive) return;
  if (hasPending(j => j.type === 'letter_proactive' && j.roleId === roleId)) return;
  const days = clamp(Number(st.interval) || 3, 1, 30);
  addJob({ id: uid('job'), type: 'letter_proactive', roleId, dueAt: now() + days * 864e5, status: 'pending', createdAt: now(), payload: { roleId } });
}

export function ensureLetterJobs() {
  db.data.roles.forEach(role => {
    if (db.data.settings.letter.proactive) addProactiveJob(role.id);
  });
}

function deliverReplyLetter(job) {
  const original = getLetter(job.payload?.letterId);
  if (!original) { job.status = 'done'; return; }
  const role = roleById(job.roleId);
  if (!role || !mainCards().length) { job.status = 'failed'; return; }
  const n = randInt(clamp(Number(job.payload.cardMin) || 2, 1, 20), clamp(Number(job.payload.cardMax) || 4, 1, 20));
  const body = composeLetterBody(n);
  if (!body) { job.status = 'failed'; return; }
  const letter = addLetter({
    roleId: job.roleId, direction: 'in', title: 'Re: ' + (original.title || '你的来信'), body,
    images: [], sign: role.name, replyToId: original.id, source: 'reply',
  });
  bus.emit('letter:new', letter);
  job.status = 'done'; job.doneAt = now();
  save();
}

function deliverProactiveLetter(job) {
  const st = db.data.settings.letter;
  if (!st.proactive) { job.status = 'done'; return; }
  const role = roleById(job.roleId);
  if (!role || !mainCards().length) { job.status = 'done'; return; }
  const n = randInt(clamp(Number(st.cardMin) || 2, 1, 20), clamp(Number(st.cardMax) || 4, 1, 20));
  const body = composeLetterBody(n);
  if (body) {
    const letter = addLetter({ roleId: job.roleId, direction: 'in', title: pick(LETTER_TITLES), body, images: [], sign: role.name, source: 'proactive' });
    bus.emit('letter:new', letter);
  }
  job.status = 'done'; job.doneAt = now();
  addProactiveJob(job.roleId);
  save();
}

export function onSettingsChanged() {
  if (!db.data.settings.board.proactiveExtra) {
    db.data.jobs = db.data.jobs.filter(j => !(j.type === 'board_plan' && j.status === 'pending'));
  }
  if (!db.data.settings.letter.proactive) {
    db.data.jobs = db.data.jobs.filter(j => !(j.type === 'letter_proactive' && j.status === 'pending'));
  }
  lastBoardEnsure = 0;
  ensureBoardJobs(true);
  ensureLetterJobs();
  ensureChatProactiveJobs();
  save();
  tick();
}

export function refreshBoardPlanJobs() {
  db.data.jobs = db.data.jobs.filter(j => !(j.type === 'board_plan' && j.status === 'pending'));
  lastBoardEnsure = 0;
  ensureBoardJobs(true);
  save();
  tick();
}
export function refreshLetterProactiveJobs() {
  db.data.jobs = db.data.jobs.filter(j => !(j.type === 'letter_proactive' && j.status === 'pending'));
  ensureLetterJobs();
  save();
  tick();
}

function chatProactiveIntervalMs() {
  return clamp(Number(db.data.settings.chat.proactiveInterval) || 300, 1, 7200) * 1000;
}
function chatProactiveTime(v) {
  const m = String(v || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return -1;
  const h = Number(m[1]), min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return -1;
  return h * 60 + min;
}
function validChatProactivePlans() {
  return (Array.isArray(db.data.settings.chat.proactivePlans) ? db.data.settings.chat.proactivePlans : []).filter(p => {
    if (!p || typeof p !== 'object') return false;
    const start = chatProactiveTime(p.start), end = chatProactiveTime(p.end);
    return start >= 0 && end > start;
  });
}
function activeChatProactivePlan(planList, nowMs) {
  if (!planList.length) return null;
  const d = new Date(nowMs);
  const minutes = d.getHours() * 60 + d.getMinutes();
  return planList.find(p => {
    const start = chatProactiveTime(p.start), end = chatProactiveTime(p.end);
    return minutes >= start && minutes < end;
  }) || null;
}
function chatProactiveSourceMode() {
  if (db.data.ai.chat.enabled) {
    if (chatConfigReady().ok) return 'ai';
    refreshAiConfigReminder();
  }
  return 'cards';
}
function chatProactiveSourceAvailable(mode) {
  return mode === 'ai' || mainCards().length > 0;
}
function hasProactiveChatPending() {
  return db.data.jobs.some(j => j.type === 'chat_reply' && j.payload?.proactive && (j.status === 'pending' || j.status === 'running'));
}
function addProactiveChatReplyJob(roleId, mode, planId = null) {
  const st = db.data.settings.chat;
  const job = {
    id: uid('job'), type: 'chat_reply', roleId, dueAt: now() + 200, status: 'pending', createdAt: now(),
    payload: {
      messageId: null, proactive: true, planId: planId || null, mode,
      replyCount: resolveReplyCount(st.replyCount),
      cardMin: clamp(Number(st.cardMin) || 1, 1, 6), cardMax: clamp(Number(st.cardMax) || 2, 1, 6),
      waitSeconds: 0, quoteId: null,
    },
  };
  addJob(job);
  save();
  bus.emit('job:new', job);
  return job;
}
function addChatProactiveCheck() {
  const job = {
    id: uid('job'), type: 'chat_proactive_check', roleId: db.data.activeRoleId || null,
    dueAt: now() + chatProactiveIntervalMs(), status: 'pending', createdAt: now(), payload: {},
  };
  addJob(job);
  save();
  return job;
}
export function ensureChatProactiveJobs() {
  const st = db.data.settings.chat;
  if (!st.proactive) {
    const before = db.data.jobs.length;
    db.data.jobs = db.data.jobs.filter(j => !(
      (j.type === 'chat_proactive_check' && j.status === 'pending') ||
      (j.type === 'chat_reply' && j.status === 'pending' && j.payload?.proactive)
    ));
    if (db.data.jobs.length !== before) save();
    return;
  }
  if (db.data.jobs.some(j => j.type === 'chat_proactive_check' && (j.status === 'pending' || j.status === 'running'))) return;
  addChatProactiveCheck();
}
export function refreshChatProactiveJobs() {
  const st = db.data.settings.chat;
  db.data.jobs = db.data.jobs.filter(j => !(j.type === 'chat_proactive_check' && j.status === 'pending'));
  if (!st.proactive) {
    db.data.jobs = db.data.jobs.filter(j => !(j.type === 'chat_reply' && j.status === 'pending' && j.payload?.proactive));
    save();
  } else {
    ensureChatProactiveJobs();
  }
  tick();
}
function processChatProactiveCheck(job) {
  const st = db.data.settings.chat;
  try {
    if (st.proactive) {
      const role = activeRole();
      if (role && !hasProactiveChatPending()) {
        const plans = validChatProactivePlans();
        const ts = now();
        const plan = activeChatProactivePlan(plans, ts);
        if (plan) {
          const mode = chatProactiveSourceMode();
          if (chatProactiveSourceAvailable(mode)) addProactiveChatReplyJob(role.id, mode, plan.id);
        } else if (Math.random() < 0.03) {
          const mode = chatProactiveSourceMode();
          if (chatProactiveSourceAvailable(mode)) addProactiveChatReplyJob(role.id, mode, null);
        }
      }
    }
  } finally {
    job.status = 'done'; job.doneAt = now();
    if (st.proactive) addChatProactiveCheck();
    save();
  }
}

function updateTyping() {
  // 设置里关掉「正在输入」后，不再上抛 typing 状态（否则开关无效）
  const enabled = db.data?.settings?.chat?.typing !== false;
  const roleIds = new Set(db.data.roles.map(r => r.id));
  const t = now();
  roleIds.forEach(roleId => {
    // 有排队中的回复时，只在到期前 3 秒内才亮「正在输入」；
    // 2 分钟还没动静的任务视为卡住，不再点亮（避免红灯常亮）
    const imminent = enabled && db.data.jobs.some(j => {
      if (j.type !== 'chat_reply' || j.roleId !== roleId || j.status !== 'pending') return false;
      if (t - Number(j.createdAt || t) >= 120000) return false;
      const due = Number(j.dueAt || 0);
      return due - t <= TYPING_LEAD_MS;
    });
    const on = imminent || (enabled && processingRoles.has(roleId));
    if (typingState[roleId] !== on) {
      typingState[roleId] = on;
      bus.emit('typing', { roleId, on });
    }
  });
}

function processBoardOrLetter(job) {
  try {
    if (job.type === 'board_daily' || job.type === 'board_plan') processBoardJob(job);
    else if (job.type === 'letter_reply') deliverReplyLetter(job);
    else if (job.type === 'letter_proactive') deliverProactiveLetter(job);
    else if (job.type === 'chat_proactive_check') processChatProactiveCheck(job);
    else job.status = 'done';
  } catch (e) {
    console.warn('job error', job.type, e);
    job.status = 'failed'; job.error = String(e?.message || e);
  }
}

function markAlive(force = false) {
  const t = now();
  if (!force && t - lastAliveMarked < 10000) return;
  lastAliveMarked = t;
  try { localStorage.setItem(ALIVE_KEY, String(t)); } catch (e) {}
}

function readLastAlive() {
  try { return Number(localStorage.getItem(ALIVE_KEY)) || 0; } catch (e) { return 0; }
}

/**
 * 冻结恢复：把「App 不在的那段时间」里到期的任务按类型分别处理。
 * - 聊天回复：重新开始等待（TA 看到你回来才回你），避免一次性涌出一堆旧消息
 * - 主动回复：直接作废（它只该在 App 开着的时候发生）
 * - 主动轮询：立刻重新评估
 * - 留言 / 信封：保持原样照常补投（每天有上限，不会堆积）
 */
function reconcileFrozenGap(fromMs, toMs) {
  if (!db.data || !Array.isArray(db.data.jobs)) return;
  let dropped = 0, rearmed = 0, kept = 0;
  db.data.jobs.forEach(job => {
    if (job.status !== 'pending') return;
    const due = Number(job.dueAt || 0);
    if (!due || due > toMs) return;
    if (job.type === 'chat_reply') {
      if (job.payload && job.payload.proactive) {
        job.status = 'expired';
        job.doneAt = toMs;
        job.reason = 'offline';
        dropped++;
      } else {
        const wait = clamp(Number(job.payload && job.payload.waitSeconds) || rand(5, 20), 5, 600);
        job.dueAt = toMs + wait * 1000;
        job.createdAt = toMs;
        rearmed++;
      }
    } else if (job.type === 'chat_proactive_check') {
      job.dueAt = toMs + 2000;
      rearmed++;
    } else {
      kept++;
    }
  });
  if (dropped || rearmed) save();
  if (dropped || rearmed || kept) {
    console.log(`[resume] 离线约 ${Math.round((toMs - fromMs) / 1000)}s：重整 ${rearmed} 条，作废 ${dropped} 条，照常补投 ${kept} 条`);
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') markAlive(true);
  });
  window.addEventListener('pagehide', () => markAlive(true));
}

export async function tick() {
  // 上一次 tick 卡在 await 里（网络挂起、请求不返回）时，强制复位，否则后面所有回复都不会执行
  if (ticking) {
    if (now() - tickingSince < 120000) return;
    console.warn('engine tick 卡住超过 120 秒，强制复位');
    ticking = false;
    activeJobs.clear();
    processingRoles.clear();
    // 卡住的那条回复还停在 running，不放回队列就永远不会再被取到，
    // 界面上表现为「时间到了但一直不出现」，只有刷新靠 bootEngine 自愈才补回来
    let revived = 0;
    db.data.jobs.forEach(j => {
      if (j.status === 'running' && j.type === 'chat_reply') { j.status = 'pending'; j.dueAt = now() + 800; revived++; }
    });
    if (revived) { save(); console.warn(`复位 ${revived} 个卡住的回复任务`); }
  }
  ticking = true;
  tickingSince = now();
  const tickAt = now();
  const gap = lastTickAt ? tickAt - lastTickAt : 0;
  lastTickAt = tickAt;
  if (gap > FREEZE_GAP_MS) reconcileFrozenGap(tickAt - gap, tickAt);
  markAlive();
  try {
    ensureBoardJobs();
    ensureLetterJobs();
    ensureChatProactiveJobs();
    updateTyping();
    const due = db.data.jobs.filter(j => j.status === 'pending' && j.dueAt <= now()).sort((a, b) => a.dueAt - b.dueAt).slice(0, 20);
    for (const job of due) {
      if (job.status !== 'pending') continue;
      if (job.type === 'chat_reply') {
        await processChatJobSafe(job);
      } else {
        processBoardOrLetter(job);
      }
      save();
    }
    updateTyping();
  } finally {
    ticking = false;
  }
}

export function bootEngine() {
  if (booted) return;
  booted = true;
  // 上次进程死掉前"最后活着的时刻"，用来识别这次启动是不是一次"冻结恢复"
  lastTickAt = readLastAlive();
  // 上次刷新或崩溃时正在生成的那条回复会永远停在 running，这里把它放回队列重跑
  let revived = 0;
  db.data.jobs.forEach(j => {
    if (j.status === 'running') { j.status = 'pending'; revived++; }
  });
  if (revived) { console.warn(`恢复 ${revived} 个卡住的回复任务`); save(); }
  ensureBoardJobs(true);
  ensureLetterJobs();
  ensureChatProactiveJobs();
  updateTyping();
  tick();
  timer = setInterval(() => { tick().catch(e => console.warn('engine tick', e)); }, 1500);
}
export function stopEngine() { if (timer) clearInterval(timer); timer = null; booted = false; }

export function fastForward(minutes = 0) {
  if (!minutes) return;
  const delta = minutes * 60000;
  db.data.jobs.forEach(job => {
    if (job.status === 'pending') {
      job.dueAt -= delta;
      if (job.dueAt < now()) job.dueAt = now() + 100;
    }
  });
  save();
  tick();
}
export function getTyping(roleId = db.data.activeRoleId) { return !!typingState[roleId]; }
export function getJobs() { return db.data.jobs; }
