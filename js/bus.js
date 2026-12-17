/* 轻量事件总线 */
const target = new EventTarget();
export const bus = {
  on(name, fn) { const h = e => fn(e.detail); target.addEventListener(name, h); return () => target.removeEventListener(name, h); },
  off(name, fn) { target.removeEventListener(name, fn); },
  emit(name, detail) { target.dispatchEvent(new CustomEvent(name, { detail })); },
};
