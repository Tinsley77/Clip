/* UI 基础：图层返回、Toast、面板、对话框、菜单、滚轮、长按 */
import { icon } from './icons.js';
import { esc, uid } from './util.js';

const overlayRoot = () => document.getElementById('overlayRoot');
const toastRoot = () => document.getElementById('toastRoot');

/* ---------------- 返回键图层 ---------------- */
const layers = [];
let layerSeq = 0;
export function pushLayer(close) {
  const layer = { close };
  layers.push(layer);
  layerSeq++;
  try { history.pushState({ __layer: layerSeq }, '', location.hash); } catch {}
  return layer;
}
export function closeLayer(after) {
  const layer = layers[layers.length - 1];
  if (!layer) { after && after(); return; }
  layer.after = after;
  history.back();
}
window.addEventListener('popstate', () => {
  const layer = layers.pop();
  if (layer) {
    try { layer.close(); } catch (e) { console.error(e); }
    if (layer.after) setTimeout(layer.after, 0);
  }
});
export const hasLayer = () => layers.length > 0;

/* ---------------- Toast ---------------- */
let toastTimer = null;
export function toast(msg, { ic = 'checkCircle', ms = 2200 } = {}) {
  const root = toastRoot();
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = (ic ? icon(ic) : '') + `<span>${esc(msg)}</span>`;
  root.innerHTML = '';
  root.appendChild(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 240);
  }, ms);
}

/* ---------------- 图片 / 头像放大 ---------------- */
export function openImageViewer({ src = '', emoji = '', name = '' } = {}) {
  const root = overlayRoot();
  root.classList.add('open');
  const wrap = document.createElement('div');
  wrap.className = 'image-viewer';
  wrap.innerHTML = `
    <button class="iv-close" aria-label="关闭">${icon('close')}</button>
    <div class="iv-stage">${src ? `<img src="${esc(src)}" alt="${esc(name)}">` : `<div class="iv-emoji">${esc(emoji || '·')}</div>`}</div>
    ${name ? `<div class="iv-name">${esc(name)}</div>` : ''}`;
  root.appendChild(wrap);
  const remove = () => {
    wrap.classList.remove('show');
    setTimeout(() => { wrap.remove(); if (!root.children.length) root.classList.remove('open'); }, 220);
  };
  const layer = pushLayer(remove);
  requestAnimationFrame(() => wrap.classList.add('show'));
  wrap.querySelector('.iv-close').onclick = () => closeLayer();
  wrap.addEventListener('click', e => {
    if (e.target === wrap || e.target.classList.contains('iv-stage')) closeLayer();
  });
  return { close: () => closeLayer() };
}

/* ---------------- 底部面板 ---------------- */
export function openSheet({ title = '', body = '', footer = '', className = '', headExtra = '', onMount, dismissible = true } = {}) {
  const root = overlayRoot();
  root.classList.add('open');
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end';
  wrap.innerHTML = `
    <div class="sheet-mask"></div>
    <section class="sheet ${className}">
      ${title ? `<header class="sheet-head"><div class="sheet-title">${title}</div>${headExtra}
        <button class="icon-btn sm flat" data-sheet-close aria-label="关闭">${icon('close')}</button></header>` : ''}
      <div class="sheet-body"></div>
      ${footer ? `<div class="sheet-foot">${footer}</div>` : ''}
    </section>`;
  wrap.querySelector('.sheet-body').innerHTML = body;
  root.appendChild(wrap);

  const sheet = wrap.querySelector('.sheet');
  const mask = wrap.querySelector('.sheet-mask');
  const remove = () => {
    mask.classList.remove('show'); sheet.classList.remove('show');
    setTimeout(() => { wrap.remove(); if (!root.children.length) root.classList.remove('open'); }, 260);
  };
  const layer = pushLayer(remove);
  requestAnimationFrame(() => { mask.classList.add('show'); sheet.classList.add('show'); });
  if (dismissible) mask.addEventListener('click', () => closeLayer());
  wrap.querySelectorAll('[data-sheet-close]').forEach(b => b.addEventListener('click', () => closeLayer()));
  const api = {
    el: sheet,
    body: sheet.querySelector('.sheet-body'),
    close(after) { closeLayer(after); },
  };
  if (onMount) onMount(api);
  return api;
}

/* ---------------- 对话框 ---------------- */
export function confirmDialog({ title = '确认操作', text = '', ok = '确定', cancel = '取消', danger = false, hideCancel = false, iconHtml = '', bodyHtml = '' } = {}) {
  return new Promise(resolve => {
    const root = overlayRoot();
    root.classList.add('open');
    const wrap = document.createElement('div');
    wrap.className = 'sheet-wrap';
    wrap.innerHTML = `
      <div class="sheet-mask show"></div>
      <div class="dialog-wrap">
        <div class="dialog${iconHtml || bodyHtml ? ' rich' : ''}">
          ${iconHtml ? `<div class="dialog-icon">${iconHtml}</div>` : ''}
          <h3>${esc(title)}</h3>
          ${bodyHtml || (text ? `<p>${text}</p>` : '')}
          <div class="dlg-actions">
            ${hideCancel ? '' : `<button class="btn" data-no>${esc(cancel)}</button>`}
            <button class="btn ${danger ? 'danger' : 'primary'}" data-yes>${esc(ok)}</button>
          </div>
        </div>
      </div>`;
    root.appendChild(wrap);
    const dlg = wrap.querySelector('.dialog');
    let done = false;
    const finish = val => {
      if (done) return; done = true;
      dlg.classList.remove('show');
      wrap.querySelector('.sheet-mask').style.opacity = '0';
      setTimeout(() => { wrap.remove(); if (!root.children.length) root.classList.remove('open'); }, 220);
      resolve(val);
    };
    const layer = pushLayer(() => finish(false));
    requestAnimationFrame(() => dlg.classList.add('show'));
    wrap.querySelector('[data-yes]').onclick = () => { layer.close = () => {}; closeLayer(() => finish(true)); };
    const no = wrap.querySelector('[data-no]');
    if (no) no.onclick = () => { layer.close = () => {}; closeLayer(() => finish(false)); };
  });
}

/* ---------------- 锚点菜单 ---------------- */
export function openMenu(anchorEl, items, { align = 'left' } = {}) {
  const root = overlayRoot();
  root.classList.add('open');
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet-mask" style="background:rgba(12,20,35,.18);backdrop-filter:none"></div><div class="menu"></div>`;
  root.appendChild(wrap);
  const menu = wrap.querySelector('.menu');
  menu.innerHTML = items.map((it, i) => it === '-' ? '<hr>' :
    `<button data-i="${i}" class="${it.danger ? 'danger' : ''}">${icon(it.icon || 'dot')}<span>${esc(it.label)}</span></button>`).join('');

  const r = anchorEl.getBoundingClientRect();
  const app = document.getElementById('app').getBoundingClientRect();
  const mw = 186, mh = items.length * 41 + 12;
  let left = align === 'right' ? r.right - app.left - mw : r.left - app.left;
  left = Math.max(10, Math.min(left, app.width - mw - 10));
  let top = r.bottom - app.top + 6;
  if (top + mh > app.height - 20) top = Math.max(20, r.top - app.top - mh - 6);
  menu.style.left = left + 'px'; menu.style.top = top + 'px';

  const remove = () => {
    menu.classList.remove('show');
    wrap.querySelector('.sheet-mask').style.opacity = '0';
    setTimeout(() => { wrap.remove(); if (!root.children.length) root.classList.remove('open'); }, 180);
  };
  const layer = pushLayer(remove);
  requestAnimationFrame(() => menu.classList.add('show'));
  wrap.querySelector('.sheet-mask').addEventListener('click', () => closeLayer());
  menu.addEventListener('click', e => {
    const b = e.target.closest('button[data-i]');
    if (!b) return;
    const it = items[+b.dataset.i];
    closeLayer(() => { remove(); if (it.onClick) it.onClick(); });
  });
  return { close: () => closeLayer() };
}

/* ---------------- 滚轮选择器 ---------------- */
const ITEM_H = 63;
export function openPicker({ title = '选择', columns = [], ok = '确定' } = {}) {
  return new Promise(resolve => {
    const body = `<div class="wheels">${columns.map((c, ci) => `
      <div class="wheel" data-col="${ci}">
        ${c.items.map((it, i) => `<div class="wheel-item" data-i="${i}">${esc(it.label ?? it)}</div>`).join('')}
      </div>`).join('')}
      <div class="wheel-band"></div>
      ${columns.length === 2 ? '<div class="wheel-colon">:</div>' : ''}
    </div>
    <div class="picker-actions">
      <button class="btn" data-cancel>取消</button>
      <button class="btn primary" data-ok>${esc(ok)}</button>
    </div>`;
    const sheet = openSheet({ title: esc(title), body, className: 'picker-sheet' });
    const wheels = Array.from(sheet.el.querySelectorAll('.wheel'));
    const indexes = columns.map(c => Math.max(0, c.items.findIndex(it => (it.value ?? it) === c.value)));

    const setIndex = (w, i, smooth = false) => {
      const items = Array.from(w.children);
      items.forEach((it, k) => it.classList.toggle('on', k === i));
      w.scrollTo({ top: i * ITEM_H, behavior: smooth ? 'smooth' : 'auto' });
    };
    wheels.forEach((w, ci) => {
      setIndex(w, indexes[ci] || 0);
      let t = null;
      const settle = () => {
        const idx = Math.max(0, Math.min(w.children.length - 1, Math.round(w.scrollTop / ITEM_H)));
        indexes[ci] = idx;
        setIndex(w, idx);
      };
      w.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(settle, 90); }, { passive: true });
      w.querySelectorAll('.wheel-item').forEach((it, i) => it.addEventListener('click', () => { indexes[ci] = i; setIndex(w, i, true); }));
    });

    sheet.el.querySelector('[data-cancel]').onclick = () => { sheet.close(() => resolve(null)); };
    sheet.el.querySelector('[data-ok]').onclick = () => {
      const values = columns.map((c, i) => c.items[indexes[i]]?.value ?? c.items[indexes[i]]);
      sheet.close(() => resolve(values));
    };
  });
}

/* ---------------- 长按 ---------------- */
export function longPress(el, handler, ms = 360) {
  let timer = null, startX = 0, startY = 0, fired = false;
  const clear = () => { clearTimeout(timer); timer = null; };
  el.addEventListener('pointerdown', e => {
    if (e.button !== undefined && e.button !== 0) return;
    fired = false;
    startX = e.clientX; startY = e.clientY;
    timer = setTimeout(() => {
      fired = true;
      el.classList.add('longpress-active');
      setTimeout(() => el.classList.remove('longpress-active'), 180);
      try { navigator.vibrate && navigator.vibrate(10); } catch {}
      handler(e);
    }, ms);
  });
  el.addEventListener('pointermove', e => {
    if (Math.abs(e.clientX - startX) > 12 || Math.abs(e.clientY - startY) > 12) clear();
  });
  el.addEventListener('pointerup', clear);
  el.addEventListener('pointercancel', clear);
  el.addEventListener('contextmenu', e => e.preventDefault());
  return () => fired;
}

/* ---------------- 头像 ---------------- */
function hexToRgba(hex, a) {
  const h = hex.replace('#', '');
  const n = h.length === 3 ? h.split('').map(x => x + x).join('') : h;
  const r = parseInt(n.slice(0, 2), 16), g = parseInt(n.slice(2, 4), 16), b = parseInt(n.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}
export function avatarHtml(person = {}, cls = '', extraStyle = '') {
  let color = person.color || '#7f93b3';
  if (!/^#[0-9a-fA-F]{3,8}$/.test(color)) color = '#7f93b3';
  const name = person.name || '?';
  const emoji = person.emoji || person.avatarEmoji;
  const img = person.avatar || person.avatarImg;
  const style = `background:${hexToRgba(color, .16)};color:${color};${extraStyle}`;
  if (img) return `<span class="avatar ${cls}" style="${extraStyle}"><img src="${esc(img)}" alt="${esc(name)}"></span>`;
  return `<span class="avatar ${cls}" style="${style}">${emoji ? esc(emoji) : esc(name.slice(0, 1))}</span>`;
}

/* ---------------- 其他 ---------------- */
export function autoGrow(ta) {
  const fit = () => { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; };
  ta.addEventListener('input', fit);
  setTimeout(fit, 0);
  return fit;
}

export function spin(btn) {
  btn.dataset.spin = '1';
}

export function emptyState({ ic = 'mail', title = '这里还是空的', text = '', action = '' }) {
  return `<div class="empty"><div class="empty-ico">${icon(ic)}</div><h3>${esc(title)}</h3>${text ? `<p>${text}</p>` : ''}${action}</div>`;
}

export function sectionTitle(t, extra = '') {
  return `<div class="section-head"><div class="section-title">${esc(t)}</div>${extra}</div>`;
}

export function safeId(id) { return String(id).replace(/[^\w-]/g, ''); }
export { uid };
