import { db, getKey, keyInfo, recordUsage } from './store.js';
import { chatCompletion, parseJsonLoose, AiError } from './ai-client.js';

function toolConfig() {
  const c = db.data.ai.tools || {};
  const model = String(c.customModelId || c.model || '').trim();
  if (!model) throw new AiError('未配置工具模型', { code: 'NO_MODEL' });
  if (!c.baseUrl) throw new AiError('未填写工具接口地址', { code: 'NO_URL' });
  const key = getKey('tools');
  if (!key) {
    const info = keyInfo('tools');
    throw new AiError(info.expired ? '工具密钥已过期' : '未配置工具 API 密钥', { code: info.expired ? 'KEY_EXPIRED' : 'NO_KEY' });
  }
  return { baseUrl: c.baseUrl, apiKey: key, model };
}

function extractCards(content, count = 5) {
  let parsed;
  try { parsed = parseJsonLoose(content); } catch { parsed = null; }
  let list = [];
  if (Array.isArray(parsed)) list = parsed;
  else if (parsed && Array.isArray(parsed.cards)) list = parsed.cards;
  else if (parsed && Array.isArray(parsed.items)) list = parsed.items;
  else if (parsed && Array.isArray(parsed.texts)) list = parsed.texts;
  if (!list.length) {
    list = String(content || '').split(/\n+/).map(x => x.replace(/^\s*[-*\d.、]+\s*/, '').trim()).filter(Boolean);
  }
  return list.map(x => typeof x === 'string' ? x : (x?.text || x?.content || '')).map(x => String(x).trim()).filter(Boolean).slice(0, count);
}

export async function createCards({ tags = {}, prompt = '', count = 5, mode = 'manual' } = {}) {
  const cfg = toolConfig();
  const tagText = Object.entries(tags).map(([k, v]) => `${k}：${Array.isArray(v) ? (v.length ? v.join('、') : '不限') : v}`).join('\n');
  const sys = `你在为关系模拟应用生成主字卡。只返回 JSON，格式为：{"cards":["..."]}。不要解释，不要 Markdown。`;
  const user = [
    '请生成 ' + count + ' 条主字卡，每条是一句自然、克制、有生活感的话，使用第一人称或直接对对方说。',
    tagText ? '标签条件：\n' + tagText : '',
    prompt ? '情绪与人设要求：\n' + prompt : '',
    mode === 'auto' ? '这些标签由系统在池中抽取；「无」表示不限制。' : '这些标签由用户手动选择；「无」表示不限制。',
    '每条不超过 30 字。不要编号，不要重复。',
  ].filter(Boolean).join('\n\n');
  const res = await chatCompletion({
    ...cfg,
    messages: [{ role: 'system', content: sys }, { role: 'user', content: user }],
    temperature: 0.9,
    timeoutMs: 90000,
  });
  if (res.usage.input || res.usage.output) {
    recordUsage({ roleId: null, model: cfg.model, input: res.usage.input, output: res.usage.output, turns: 0, kind: 'tool' });
  }
  const cards = extractCards(res.content, count);
  if (!cards.length) throw new AiError('没有生成有效字卡', { detail: res.content.slice(0, 300), code: 'EMPTY' });
  return { cards, usage: res.usage, raw: res.content };
}

export async function rewriteCards({ groupName = '', cards = [], prompt = '', timeoutMs } = {}) {
  if (!cards.length) throw new AiError('这个分组没有字卡', { code: 'EMPTY_GROUP' });
  const cfg = toolConfig();
  const payload = cards.map((c, i) => ({ id: c.id, index: i + 1, text: c.text }));
  const sys = `你在批量改写关系模拟应用的主字卡。只返回 JSON，格式为：{"items":[{"id":"...","text":"..."}]}。保留每条卡片的 id，不要增删条数，不要解释，不要 Markdown。`;
  const user = [
    `分组：${groupName || '未命名'}`,
    `共 ${cards.length} 条字卡。只改字卡正文，保持原来的分组和顺序。`,
    '处理要求：\n' + (prompt || '让语气更自然、温和、有生活感，不改变原意。'),
    '原文：\n' + JSON.stringify(payload),
  ].join('\n\n');
  const res = await chatCompletion({
    ...cfg,
    messages: [{ role: 'system', content: sys }, { role: 'user', content: user }],
    temperature: 0.5,
    timeoutMs: Number(timeoutMs) > 0 ? Number(timeoutMs) : 120000,
  });
  if (res.usage.input || res.usage.output) {
    recordUsage({ roleId: null, model: cfg.model, input: res.usage.input, output: res.usage.output, turns: 0, kind: 'tool' });
  }
  let parsed;
  try { parsed = parseJsonLoose(res.content); } catch { throw new AiError('模型返回内容无法解析', { detail: res.content.slice(0, 300), code: 'PARSE' }); }
  const items = Array.isArray(parsed) ? parsed : (parsed?.items || parsed?.cards || []);
  const byId = new Map(items.map(x => [x.id, x.text || x.content || '']));
  const out = cards.map((c, i) => {
    const text = byId.get(c.id) || items[i]?.text || items[i]?.content || c.text;
    return { id: c.id, text: String(text || '').trim(), original: c.text };
  });
  return { items: out, usage: res.usage, raw: res.content };
}

export function toolReady() {
  try {
    const c = db.data.ai.tools || {};
    return !!(c.baseUrl && (c.customModelId || c.model) && getKey('tools'));
  } catch { return false; }
}
