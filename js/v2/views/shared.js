import {
  db, activeRole, roleById, addCollection, displayRole, statusCard, mainCards,
} from '../store.js';
import { avatarHtml, toast } from '../../ui.js';
import { go } from '../../router.js';
import { esc, uid, fmtDateTime, ymd, hm } from '../../util.js';

export { avatarHtml, go, esc, fmtDateTime, ymd, hm };

export function role(roleId) { return roleId ? roleById(roleId) : activeRole(); }
export function me() { return db.data.profile; }

export function actionText(text, roleObj, from = 'ta') {
  const r = roleObj || activeRole();
  const p = db.data.profile;
  // 呈现为「发送者名字 + 动作词 + 接收者名字」，统一用双方真实称呼，不再用「你」
  const meName = String(p.name || '').trim() || '我';
  const taName = String(r.name || '').trim() || 'TA';
  const sender = from === 'me' ? meName : taName;
  const target = from === 'me' ? taName : meName;
  const body = String(text || '')
    .replace(/\{target\}/g, target)
    .replace(/\{ta\}/g, taName)
    .replace(/\{me\}/g, meName);
  return `${sender}${body}`;
}

export function statusText(roleObj) { return statusCard(roleObj || activeRole()).text || '在线'; }

export function sourceText(src) {
  return ({ handwrite: '手写', wordbank: '造词', ai: 'AI 生成', system: '系统', chat: '对话' })[src] || src || '手写';
}
export function collectionTypeText(type) {
  return ({ message: '消息', letter: '信封', note: '留言' })[type] || type;
}

export function compressImage(file, max = 900, quality = 0.78) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        const g = c.getContext('2d');
        g.drawImage(img, 0, 0, c.width, c.height);
        try { resolve(c.toDataURL('image/jpeg', quality)); } catch { resolve(''); }
      };
      img.onerror = () => resolve('');
      img.src = String(reader.result || '');
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

export function pickImages({ max = 1, multiple = max > 1, maxDim = 900, quality = 0.78 } = {}) {
  return new Promise(resolve => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = multiple;
    inp.onchange = async () => {
      const files = Array.from(inp.files || []).slice(0, max);
      const out = [];
      for (const f of files) {
        const data = await compressImage(f, maxDim, quality);
        if (data) out.push(data);
      }
      resolve(out);
    };
    inp.click();
  });
}

export function pickOneImage() {
  return pickImages({ max: 1, multiple: false }).then(a => a[0] || '');
}

export function renderImages(images = [], cls = '') {
  return images.filter(Boolean).map(src => `<button class="v2-thumb ${cls}" data-full-image><img src="${esc(src)}" alt="图片" loading="lazy" decoding="async"></button>`).join('');
}

export function findCollection({ type, sourceId, roleId }) {
  const rid = roleId || db.data.activeRoleId;
  return (db.data.collections || []).find(c => c.roleId === rid && c.type === type && c.sourceId === sourceId) || null;
}

export function collect({ type, item, roleId, author, text, title, sourceAt }) {
  if (!item) return;
  const res = addCollection({
    roleId: roleId || db.data.activeRoleId, type, sourceId: item.id, author: author || 'me',
    text: text || item.text || item.body || '', title: title || item.title || '', sourceAt: sourceAt || item.at || Date.now(),
  });
  if (res.existed) toast('这条内容已经收藏过了', { ic: 'bookmark' });
  else toast(`已收藏到「${collectionTypeText(type)}」 · 可在个人资料-收藏查看`, { ic: 'bookmark' });
}

export function imageViewer(root) {
  root.addEventListener('click', e => {
    const img = e.target.closest('[data-full-image]');
    if (!img) return;
    const src = img.dataset.fullImage || img.querySelector('img')?.src || '';
    if (!src) return;
    import('../../ui.js').then(m => m.openImageViewer({ src, name: img.dataset.fullName || '图片' }));
  });
}

export function openCollection(id) { go('/collections/' + id); }

export function timeLabel(ms) {
  const d = new Date(ms);
  const today = ymd(new Date());
  const day = ymd(d);
  if (day === today) return '今天 ' + hm(d);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${hm(d)}`;
}

export function roleName(id) {
  if (!id || id === 'me') return db.data.profile.name;
  return displayRole(id).name;
}
