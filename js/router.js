const routes = [];
let current = null;
let cleanup = null;
let started = false;

export function route(pattern, loader) {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:[^/]+/g, m => { keys.push(m.slice(1)); return '([^/]+)'; }) + '$');
  routes.push({ re, keys, loader });
}

export function parseHash() {
  const raw = (location.hash || '').replace(/^#/, '') || '/home';
  const [path, qs] = raw.split('?');
  const query = {};
  if (qs) new URLSearchParams(qs).forEach((v, k) => { query[k] = v; });
  return { path: path || '/home', query, raw };
}

export async function render() {
  const { path, query, raw } = parseHash();
  let match = null;
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) { match = { r, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) }; break; }
  }
  const screen = document.getElementById('screen');
  if (!screen) return;
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  screen.innerHTML = '';
  if (!match) {
    location.replace('#/home');
    return;
  }
  current = { path, query, raw };
  if (!booted) { booted = true; resetStack(raw); } else { syncStack(raw); }
  const view = await match.r.loader();
  const page = document.createElement('div');
  page.className = 'route-page';
  page.style.cssText = 'height:100%;display:flex;flex-direction:column;min-height:0';
  screen.appendChild(page);
  cleanup = view(page, { query, params: match.params, path }) || null;
  document.dispatchEvent(new CustomEvent('clip:route', { detail: current, bubbles: true }));
  return view;
}

export function start() {
  if (started) return;
  started = true;
  window.addEventListener('hashchange', render);
  if (!location.hash) { history.replaceState(null, '', '#/home'); }
  return render();
}

export function go(path, { replace = false } = {}) {
  if (!path.startsWith('/')) path = '/' + path;
  const target = '#' + path;
  if (location.hash === target) { return render(); }
  if (replace) { replaceTop(path); history.replaceState(null, '', target); return render(); }
  location.hash = target;
}

export function back(fallback = '/home') {
  // 只要应用内还有上一页，就老老实实退一格
  if (navStack().length > 1) { history.back(); return; }
  if (!fallback) return;
  // 已经在消息页：返回手势等价于打开侧边栏（沿用原有交互）
  if (fallback === '/home') {
    if (current && current.path === '/home') { window.dispatchEvent(new CustomEvent('clip:open-sidebar')); return; }
    return go('/home', { replace: true });
  }
  return go(fallback, { replace: true });
}

/* ---- 导航栈：用于判断「能不能退回上一页」 ---- */
const STACK_KEY = 'clip.navStack';
let _stack = null;
let booted = false;

// 冷启动时把上一轮会话残留的栈清掉，只留当前这一页
function resetStack(raw) {
  _stack = [raw];
  persistStack();
}

function navStack() {
  if (_stack) return _stack;
  try {
    const raw = sessionStorage.getItem(STACK_KEY);
    const arr = raw ? JSON.parse(raw) : null;
    _stack = Array.isArray(arr) ? arr : [];
  } catch (e) { _stack = []; }
  return _stack;
}

function persistStack() {
  try { sessionStorage.setItem(STACK_KEY, JSON.stringify(navStack().slice(-50))); } catch (e) {}
}

// 每次渲染时同步：后退就出栈，前进就入栈，跳转已存在的页面就截断
function syncStack(raw) {
  const st = navStack();
  const last = st[st.length - 1];
  if (last === raw) return;
  if (st[st.length - 2] === raw) { st.pop(); persistStack(); return; }
  const idx = st.lastIndexOf(raw);
  if (idx >= 0) { st.length = idx + 1; persistStack(); return; }
  st.push(raw);
  persistStack();
}

export function replaceTop(raw) {
  const st = navStack();
  if (st.length) st[st.length - 1] = raw; else st.push(raw);
  persistStack();
}

export function currentRoute() { return current; }

export function rel(path) {
  return current ? current.raw : path;
}

export function setQuery(patch, { replace = true } = {}) {
  const { path, query } = parseHash();
  const q = { ...query, ...patch };
  Object.keys(q).forEach(k => { if (q[k] === null || q[k] === undefined || q[k] === '') delete q[k]; });
  const qs = Object.entries(q).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
  go(path + (qs ? '?' + qs : ''), { replace });
}
