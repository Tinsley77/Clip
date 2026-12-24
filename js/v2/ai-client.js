export class AiError extends Error {
  constructor(message, { status = 0, detail = '', code = '' } = {}) {
    super(message);
    this.name = 'AiError';
    this.status = status;
    this.detail = detail;
    this.code = code;
  }
}

function endpoint(baseUrl) {
  const base = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (!base) throw new AiError('未填写接口地址', { code: 'NO_URL' });
  if (/\/chat\/completions$/.test(base)) return base;
  return base + '/chat/completions';
}

function textOf(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map(x => {
      if (typeof x === 'string') return x;
      if (x && typeof x.text === 'string') return x.text;
      return '';
    }).join('');
  }
  return '';
}

function classify(status) {
  if (status === 401 || status === 403) return '密钥无效或已过期';
  if (status === 429) return '请求过于频繁，请稍后再试';
  if (status >= 500) return '模型服务暂时不可用';
  if (status === 400 || status === 404) return '接口或模型配置不正确';
  return `模型服务返回错误（HTTP ${status}）`;
}

export async function chatCompletion({ baseUrl, apiKey, model, messages, temperature, timeoutMs = 60000 }) {
  if (!apiKey) throw new AiError('未配置 API 密钥', { code: 'NO_KEY' });
  if (!model) throw new AiError('未配置模型', { code: 'NO_MODEL' });
  const url = endpoint(baseUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res, raw;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        ...(typeof temperature === 'number' ? { temperature } : {}),
        stream: false,
      }),
      signal: controller.signal,
    });
    // 响应头到 ≠ 响应体到。读 body 也必须待在同一个超时里，
    // 否则服务端吐完响应头就挂住（中转站、长连接）时这里会永久 await，
    // 把整个引擎的 tick 一起拖死，那条回复就永远不出现在界面上。
    raw = await res.text();
  } catch (e) {
    clearTimeout(timer);
    if (controller.signal.aborted || (e && e.name === 'AbortError')) throw new AiError('请求超时', { code: 'TIMEOUT' });
    throw new AiError('网络连接失败，或接口不允许跨域请求', { detail: String(e && e.message || e), code: 'NETWORK' });
  }
  clearTimeout(timer);
  if (!res.ok) {
    throw new AiError(classify(res.status), { status: res.status, detail: raw.slice(0, 500), code: 'HTTP' });
  }
  let json;
  try { json = JSON.parse(raw); } catch { throw new AiError('模型返回内容不是合法 JSON', { detail: raw.slice(0, 300), code: 'BAD_JSON' }); }
  const content = textOf(json?.choices?.[0]?.message?.content);
  if (!content.trim()) throw new AiError('模型没有返回内容', { detail: raw.slice(0, 300), code: 'EMPTY' });
  const usage = json.usage || {};
  return {
    content: content.trim(),
    usage: {
      input: Number(usage.prompt_tokens || usage.input_tokens || 0),
      output: Number(usage.completion_tokens || usage.output_tokens || 0),
    },
    raw: json,
  };
}

export function parseJsonLoose(text) {
  const raw = String(text || '').trim();
  const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try { return JSON.parse(cleaned); } catch {}
  const first = cleaned.indexOf('{');
  const last = cleaned.lastIndexOf('}');
  if (first >= 0 && last > first) {
    try { return JSON.parse(cleaned.slice(first, last + 1)); } catch {}
  }
  const a = cleaned.indexOf('[');
  const b = cleaned.lastIndexOf(']');
  if (a >= 0 && b > a) {
    try { return JSON.parse(cleaned.slice(a, b + 1)); } catch {}
  }
  throw new AiError('模型返回内容无法解析为 JSON', { detail: cleaned.slice(0, 300), code: 'PARSE' });
}
