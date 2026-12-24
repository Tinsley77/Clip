export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

export function esc(s = '') {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function uid(prefix = 'id') {
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const rand = (a, b) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export function parseYmd(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
export function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
export function startOfWeek(d) { const x = startOfDay(d); x.setDate(x.getDate() - x.getDay()); return x; }
export function sameDay(a, b) { return ymd(a) === ymd(b); }
export const todayStr = () => ymd(new Date());
export function monthKey(s) { return s.slice(0, 7); }

const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
export const weekName = d => WEEK[d.getDay()];
export function fmtDateCN(s) {
  const d = typeof s === 'string' ? parseYmd(s.slice(0, 10)) : (typeof s === 'number' ? new Date(s) : s);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}
export function fmtDateShort(s) {
  const d = typeof s === 'string' ? parseYmd(s.slice(0, 10)) : (typeof s === 'number' ? new Date(s) : s);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}
export function fmtDateTime(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${hm(d)}`;
}
export function fmtRelDay(ms) {
  const d = new Date(ms), n = startOfDay(new Date()), x = startOfDay(d);
  const diff = Math.round((n - x) / 864e5);
  if (diff === 0) return '今天';
  if (diff === 1) return '昨天';
  if (diff > 1 && diff < 7) return `${diff}天前`;
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}
export function relTime(ms) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return '刚刚';
  if (s < 3600) return `${Math.floor(s / 60)}分钟前`;
  if (s < 86400) return `${Math.floor(s / 3600)}小时前`;
  const d = Math.floor(s / 86400);
  if (d < 30) return `${d}天前`;
  return fmtRelDay(ms);
}
export function fmtBytes(n) {
  if (!n) return '0 KB';
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  return (n / 1048576).toFixed(1) + ' MB';
}
export function debounce(fn, ms = 300) {
  let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}
export function throttle(fn, ms = 100) {
  let last = 0; return (...a) => { const n = Date.now(); if (n - last > ms) { last = n; fn(...a); } };
}
export function hashStr(s) {
  let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}
export function haptic(ms = 8) {
  try { navigator.vibrate && navigator.vibrate(ms); } catch {}
}
export function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

export function normalizeStrict(s) {
  return String(s).replace(/[\s，。！？、,.!?~～…—\-"'“”‘’（）()【】\[\]]/g, '').toLowerCase();
}

export function escapeReg(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

export function highlight(text, kw) {
  if (!kw) return esc(text);
  try {
    const re = new RegExp('(' + escapeReg(kw) + ')', 'gi');
    return esc(text).replace(re, '<mark>$1</mark>');
  } catch { return esc(text); }
}

export function download(filename, text, type = 'application/json') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); return true; } catch { return false; }
    finally { ta.remove(); }
  }
}

export function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = reject;
    r.readAsText(file, 'utf-8');
  });
}

const AVA_BG = [
  ['#dce9ff', '#5b8def'], ['#ffe6d9', '#e08a56'], ['#dff7e6', '#3fae6a'],
  ['#eee4ff', '#8069dc'], ['#ffe4ef', '#d9678f'], ['#e2f4f8', '#3f9fb5'],
  ['#fdf0d4', '#c9932f'], ['#e8ebf2', '#64748b'],
];
export function avatarTone(id) {
  const t = AVA_BG[hashStr(String(id)) % AVA_BG.length];
  return { bg: t[0], fg: t[1] };
}
