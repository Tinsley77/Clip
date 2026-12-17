/* 极简哈希路由 */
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
  if (replace) { history.replaceState(null, '', target); return render(); }
  location.hash = target;
}

export function back(fallback = '/home') {
  // 2.0：二级页面（侧边栏入口页）的返回 = 直接在当前页上展开侧边栏，不再跳去消息页。
  // 三级页面仍返回各自父级；返回按钮不依赖浏览器历史。
  if (fallback === '/home') {
    window.dispatchEvent(new CustomEvent('clip:open-sidebar'));
    return;
  }
  return go(fallback, { replace: true });
}

export function currentRoute() { return current; }

export function rel(path) {
  // 当前路径 + 查询，用于返回后恢复
  return current ? current.raw : path;
}

export function setQuery(patch, { replace = true } = {}) {
  const { path, query } = parseHash();
  const q = { ...query, ...patch };
  Object.keys(q).forEach(k => { if (q[k] === null || q[k] === undefined || q[k] === '') delete q[k]; });
  const qs = Object.entries(q).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
  go(path + (qs ? '?' + qs : ''), { replace });
}
