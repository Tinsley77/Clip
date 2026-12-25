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
  if (st.readNoReply && msg.kind !== 'action' && Math.random() < 0.2) return;
  const replyCount = resolveReplyCount(st.replyCount);
  const waitSeconds = clamp(rand(Number(st.waitMin) || 3, Number(st.waitMax) || 7), 1, 600);
  const job = {
    id: uid('job'), type: 'chat_reply', roleId, dueAt: now() + waitSeconds * 1000,
    status: 'pending', createdAt: now(),
    payload: {
      messageId: msg.id, mode: useAi ? 'ai' : 'cards', replyCount,
      cardMin: clamp(Number(st.cardMin) || 1, 1, 6), cardMax: clamp(Number(st.cardMax) || 2, 1, 6),
      waitSeconds, quoteId: msg.quoteId || null,
    },
  };
  db.data.jobs.push(job);
  save();
  bus.emit('job:new', job);
}

function createChatFailure(roleId, msg, reason, detail = '', model = '', payload = {}) {
  const failure = addFailure({
    roleId, model, stage: '聊天输出', reason, detail,
    messageId: msg?.id || null, originalText: msg?.text || '', payload, status: 'failed',
  });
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
    memoryText ? `你记得这些长期信息：\n${memoryText}` : '',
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

async function extractMemories(roleId, userText, replyText) {
  try {
    const ready = chatConfigReady();
    if (!ready.ok) return;
    const sys = `你负责从一段聊天中提取关于用户的长期记忆。只返回 JSON：{"memories":[{"type":"偏好|习惯|关系|重要事项","text":"不超过50字"}]}。不要编造，不要提取一次性事件，不要重复已有记忆。`;
    const user = `已有记忆：\n${memoriesFor(roleId).map(m => m.text).join('\n') || '无'}\n\n用户说：${userText || ''}\n对方回复：${replyText || ''}`;
    const res = await chatCompletion({
      baseUrl: ready.baseUrl, apiKey: ready.apiKey, model: ready.model, temperature: 0.25,
      messages: [{ role: 'system', content: sys }, { role: 'user', content: user }], timeoutMs: 60000,
    });
    let parsed;
    try { parsed = parseJsonLoose(res.content); } catch { return; }
    const list = Array.isArray(parsed) ? parsed : (parsed?.memories || []);
    list.slice(0, 3).forEach(m => { if (m?.text) addMemory(roleId, m.type || '偏好', m.text); });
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
    if (msg) void extractMemories(roleId, msg.text || '', replies.join('\n'));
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
  if (result !== 'timeout') return;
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
function dueChatProactivePlan(planList, nowMs) {
  if (!planList.length) return null;
  const d = new Date(nowMs);
  const day = ymd(d);
  const minutes = d.getHours() * 60 + d.getMinutes();
  return planList.find(p => {
    if (p.lastFiredDate === day) return false;
    const start = chatProactiveTime(p.start), end = chatProactiveTime(p.end);
    return minutes >= start && minutes < end;
  }) || null;
}
function chatProactiveInWindow(planList, nowMs) {
  if (!planList.length) return false;
  const d = new Date(nowMs);
  const minutes = d.getHours() * 60 + d.getMinutes();
  return planList.some(p => {
    const start = chatProactiveTime(p.start), end = chatProactiveTime(p.end);
    return minutes >= start && minutes < end;
  });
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
        const plan = dueChatProactivePlan(plans, ts);
        if (plan) {
          const mode = chatProactiveSourceMode();
          if (chatProactiveSourceAvailable(mode)) {
            addProactiveChatReplyJob(role.id, mode, plan.id);
            plan.lastFiredDate = ymd(new Date());
            save();
          }
        } else if (!chatProactiveInWindow(plans, ts) && Math.random() < 0.03) {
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
    // 只要有排队的回复就显示「正在输入」，2 分钟还没动静才算卡住、自动熄灭。
    // （之前一直挂着的根因是等待区间被放大成 1 小时，不是这里的条件问题）
    const pending = enabled && db.data.jobs.some(j => j.type === 'chat_reply' && j.roleId === roleId && j.status === 'pending' && t - Number(j.createdAt || t) < 120000);
    const on = enabled && (pending || processingRoles.has(roleId));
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
