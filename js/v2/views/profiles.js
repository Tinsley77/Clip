import {
  db, save, activeRole, roleById, collectionsFor, getCollection, removeCollection, getMessage, getLetter, getBoardEntry,
} from '../store.js';
import { go, back } from '../../router.js';
import {
  toast, openSheet, confirmDialog, emptyState, avatarHtml, openImageViewer,
} from '../../ui.js';
import { icon } from '../../icons.js';
import { esc, fmtDateCN, fmtDateTime, hm, ymd } from '../../util.js';
import { openRolePicker } from '../shell.js';
import { pickOneImage, collectionTypeText, timeLabel } from './shared.js';

function fmtSlashDateTime(ms) {
  const d = new Date(ms);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function nameChips(names = [], isMe = false) {
  if (!names.length) return `<span class="v2-muted">还没有填写</span>`;
  const text = names.join(' · ');
  return `<span class="v2-name-chip">${isMe ? '小名 / 爱称：' : ''}${esc(text)}</span>`;
}

let profileDraft = null;
let profileDraftIsMe = null;

function profileData(isMe) {
  return isMe ? db.data.profile : activeRole();
}
function startProfileEdit(isMe) {
  const role = activeRole();
  const data = profileData(isMe);
  profileDraft = {
    name: data.name || '',
    emoji: data.emoji || (isMe ? '🌙' : role.emoji) || '🌙',
    color: data.color || role.color || '#7f93b3',
    avatar: data.avatar || '',
    nicknames: (data.nicknames || []).slice(),
  };
  profileDraftIsMe = isMe;
}

function profileShell(root, ctx) {
  const isMe = ctx.path === '/profile/me';
  const role = activeRole();
  const data = isMe ? db.data.profile : role;
  const displayName = data.name || (isMe ? '我' : role.name);
  const nicknames = data.nicknames || [];
  const who = { ...data, name: displayName, emoji: data.emoji || role.emoji, color: data.color || role.color };

  root.innerHTML = `<div class="page v2-profile-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">${isMe ? '个人资料' : 'TA 资料'}</div>
      ${isMe
        ? `<button class="pill sm" id="btnCollections">收藏</button>`
        : `<button class="v2-top-link" id="btnSwitchRole">切换角色</button>`}
    </header>
    <div class="page-body pad">
      <div class="v2-profile-hero">
        <button class="v2-profile-avatar" id="avatarView">${avatarHtml(who, 'xl')}</button>
        <div class="v2-profile-name">${esc(displayName)}</div>
        <div class="v2-profile-sub">${isMe ? '这是你自己的个人资料' : '由你填写的 TA 人设信息'}</div>
        <div class="v2-name-chips">${nameChips(nicknames, isMe)}</div>
      </div>
      <div class="v2-profile-card">
        <div class="v2-profile-row"><span>头像</span><span>${data.avatar ? `<span class="v2-profile-mini">${avatarHtml(who, 'sm')}</span>已设置` : '未设置'}</span></div>
        <div class="v2-profile-row"><span>名称</span><span>${esc(displayName)}</span></div>
        <div class="v2-profile-row"><span>小名 / 爱称</span><span>${nicknames.length ? (isMe ? `${esc(nicknames.join(' · '))} · 选填` : `${nicknames.length} 个 · 选填`) : '选填'}</span></div>
      </div>
      <div class="v2-profile-note">${icon(isMe ? 'user' : 'sparkles')}<div><b>${isMe ? '与 TA 资料完全独立' : '接入 AI 时使用'}</b><p>${isMe ? '这里只保存你的头像、名称和小名/爱称，不会自动同步到 TA 的人设信息。' : '小名 / 爱称会作为 TA 的人设信息提供给 AI，帮助保持称呼一致。不填写也不影响基本使用。'}</p></div></div>
      <button class="v2-profile-edit" id="btnEdit">${icon('edit')}编辑${isMe ? '个人资料' : ' TA 资料'}</button>
    </div>
  </div>`;

  root.querySelector('#btnBack').onclick = () => back('/home');
  root.querySelector('#avatarView').onclick = () => openImageViewer({ src: data.avatar || '', emoji: data.emoji || '', name: displayName });
  root.querySelector('#btnEdit').onclick = () => {
    startProfileEdit(isMe);
    go(isMe ? '/profile/me/edit' : '/profile/ta/edit');
  };
  const col = root.querySelector('#btnCollections');
  if (col) col.onclick = () => go('/collections');
  const sw = root.querySelector('#btnSwitchRole');
  if (sw) sw.onclick = () => openRolePicker(() => go('/profile/ta', { replace: true }));
  return () => {};
}

function openAvatarSheet(isMe, draft, redraw) {
  const label = draft.name || (isMe ? '个人资料' : 'TA');
  openSheet({
    title: isMe ? '设置个人头像' : '设置 TA 头像',
    body: `<p class="v2-edit-hint" style="margin:0 0 12px">只更新${isMe ? '你的个人资料头像' : ' TA 的人设头像'}。</p>
      <div class="v2-avatar-sheet-current">${avatarHtml({ ...draft, name: label }, 'xl')}<div><b>当前头像</b><span>${esc(label)} · ${isMe ? '个人资料' : 'TA 资料'}</span></div></div>
      <div class="v2-avatar-options">
        <button data-avatar="camera"><span>${icon('camera')}</span>拍照</button>
        <button data-avatar="album"><span>${icon('image')}</span>从相册选择</button>
        <button data-avatar="default"><span>${icon('user')}</span>默认头像</button>
      </div>`,
    onMount(a) {
      const choose = async () => {
        const img = await pickOneImage();
        if (!img) return;
        draft.avatar = img; redraw(); a.close();
      };
      a.body.querySelector('[data-avatar="camera"]').onclick = choose;
      a.body.querySelector('[data-avatar="album"]').onclick = choose;
      a.body.querySelector('[data-avatar="default"]').onclick = () => { draft.avatar = ''; redraw(); a.close(); };
    },
  });
}

export function ProfileEditView(root, ctx) {
  const isMe = ctx.path.startsWith('/profile/me');
  if (!profileDraft || profileDraftIsMe !== isMe) startProfileEdit(isMe);
  const draft = profileDraft;
  const who = { ...draft, name: draft.name || (isMe ? '我' : activeRole().name) };
  const redrawAvatar = () => {
    const btn = root.querySelector('#editAvatarBtn');
    if (btn) btn.innerHTML = `${avatarHtml({ ...draft, name: draft.name || '头像' }, 'xl')}<span class="v2-avatar-camera">${icon('camera')}</span>`;
  };
  const drawNicks = () => {
    const host = root.querySelector('#editNicknames');
    host.innerHTML = draft.nicknames.length ? draft.nicknames.map((n, i) => `<span class="v2-name-chip">${esc(n)}<button data-rn="${i}" aria-label="删除">${icon('close')}</button></span>`).join('') : '<span class="v2-muted">还没有添加小名 / 爱称</span>';
    host.querySelectorAll('[data-rn]').forEach(b => b.onclick = () => { draft.nicknames.splice(+b.dataset.rn, 1); drawNicks(); });
  };
  root.innerHTML = `<div class="page v2-profile-page v2-profile-edit-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">${isMe ? '编辑个人资料' : '编辑 TA 资料'}</div>
    </header>
    <div class="page-body pad">
      <div class="v2-profile-edit-card">
        <button class="v2-profile-avatar-edit" id="editAvatarBtn" aria-label="更换头像">${avatarHtml(who, 'xl')}<span class="v2-avatar-camera">${icon('camera')}</span></button>
        <div class="v2-edit-field"><div class="v2-field-head"><span>名称</span><span>必填</span></div><input class="v2-model-input" id="editName" maxlength="12" value="${esc(draft.name)}" placeholder="${isMe ? '你的名字' : 'TA 的名字'}"></div>
        <div class="v2-edit-field"><div class="v2-field-head"><span>小名 / 爱称</span><span>选填 · 可添加多个</span></div>
          <div class="v2-edit-nicknames" id="editNicknames"></div>
          <button class="v2-add-nick-btn" id="goNames">${icon('plus')} 添加</button>
          <p class="v2-edit-hint">每个爱称单独保存，AI 会把它们理解为同一个${isMe ? '人' : ' TA '}的不同称呼。</p>
        </div>
      </div>
      ${isMe ? '' : `<div class="v2-profile-note">${icon('sparkles')}<div><b>只修改 TA 的人设资料</b><p>这里的内容不会写入你的个人资料。</p></div></div>`}
      <button class="btn green block v2-persona-save" id="saveProfile">${icon('check')} 保存${isMe ? '个人资料' : ' TA 资料'}</button>
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => { profileDraft = null; profileDraftIsMe = null; go(isMe ? '/profile/me' : '/profile/ta'); };
  root.querySelector('#editName').addEventListener('input', e => { draft.name = e.target.value; redrawAvatar(); });
  root.querySelector('#editAvatarBtn').onclick = () => openAvatarSheet(isMe, draft, redrawAvatar);
  root.querySelector('#goNames').onclick = () => go(isMe ? '/profile/me/names?from=edit' : '/profile/ta/names?from=edit');
  root.querySelector('#saveProfile').onclick = () => {
    const name = root.querySelector('#editName').value.trim();
    if (!name) { toast('先起个名字', { ic: 'info' }); return; }
    draft.name = name;
    if (isMe) {
      db.data.profile.name = name;
      db.data.profile.avatar = draft.avatar;
      db.data.profile.nicknames = draft.nicknames.slice();
    } else {
      const role = activeRole();
      role.name = name;
      role.avatar = draft.avatar;
      role.nicknames = draft.nicknames.slice();
    }
    save(); profileDraft = null; profileDraftIsMe = null;
    toast('已保存', { ic: 'check' });
    go(isMe ? '/profile/me' : '/profile/ta', { replace: true });
  };
  drawNicks();
  return () => {};
}

export function ProfileNamesView(root, ctx) {
  const isMe = ctx.path.startsWith('/profile/me');
  const fromEdit = ctx.query.from === 'edit' && profileDraft && profileDraftIsMe === isMe;
  const target = fromEdit ? profileDraft : profileData(isMe);
  let names = (target.nicknames || []).slice();
  const commit = () => {
    target.nicknames = names.slice();
    if (!fromEdit) save();
    draw();
  };
  const openAdd = () => {
    openSheet({
      title: '添加小名 / 爱称',
      body: `<div class="v2-edit-field" style="margin:0"><div class="v2-field-head"><span>小名 / 爱称</span><span>${names.length} / 12</span></div><input class="v2-model-input" id="newNickName" maxlength="12" placeholder="填写一个称呼"></div>`,
      footer: `<button class="btn" id="nickCancel">取消</button><button class="btn green" id="nickConfirm" style="flex:1;margin-left:8px">添加</button>`,
      onMount(a) {
        const inp = a.body.querySelector('#newNickName');
        const add = () => {
          const v = inp.value.trim();
          if (!v) { toast('先填写一个称呼', { ic: 'info' }); return; }
          if (names.includes(v)) { toast('这个称呼已经存在', { ic: 'info' }); return; }
          names.push(v); commit(); a.close();
        };
        inp.focus();
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
        a.el.querySelector('#nickCancel').onclick = () => a.close();
        a.el.querySelector('#nickConfirm').onclick = add;
      },
    });
  };
  const draw = () => {
    const host = root.querySelector('#nameList');
    if (!host) return;
    host.innerHTML = names.length ? names.map((n, i) => `<div class="v2-name-row"><span class="v2-name-index">${String(i + 1).padStart(2, '0')}</span><b>${esc(n)}</b><button data-nick-del="${i}" aria-label="删除">${icon('trash')}</button></div>`).join('') : '<div class="v2-names-empty">还没有添加小名 / 爱称</div>';
    host.querySelectorAll('[data-nick-del]').forEach(b => b.onclick = () => { names.splice(+b.dataset.nickDel, 1); commit(); });
    root.querySelector('#nameCount').textContent = `已添加 ${names.length} 个`;
  };
  root.innerHTML = `<div class="page v2-names-page v2-persona-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">小名</div>
    </header>
    <div class="page-body pad">
      <div class="v2-names-info">${icon('sparkles')}<div><b>多个称呼，指向同一个${isMe ? '你' : ' TA '}</b><p>这些小名 / 爱称会随${isMe ? '个人资料' : ' TA 资料'}一起提供给 AI。可以只保留一个，也可以全部不填。</p></div></div>
      <div class="v2-names-head"><b id="nameCount">已添加 ${names.length} 个</b><span>选填</span></div>
      <div class="v2-names-list" id="nameList"></div>
      <button class="v2-name-add-row" id="addNameRow">${icon('plus')} 添加另一个小名 / 爱称</button>
      <button class="btn green block v2-persona-save" id="addNameBottom">${icon('plus')} 添加小名 / 爱称</button>
    </div>
  </div>`;
  draw();
  root.querySelector('#btnBack').onclick = () => go(fromEdit ? (isMe ? '/profile/me/edit' : '/profile/ta/edit') : (isMe ? '/profile/me' : '/profile/ta'));
  root.querySelector('#addNameRow').onclick = openAdd;
  root.querySelector('#addNameBottom').onclick = openAdd;
  return () => {};
}

export default function Profile(root, ctx) {
  return profileShell(root, ctx);
}

const TYPE_ICON = { message: 'message', letter: 'mail', note: 'fileText' };
function collectionCard(c, role) {
  const who = c.author === 'me' ? '我写的' : role.name + '写的';
  return `<button class="v2-collection-card" data-collection="${esc(c.id)}">
    <div class="v2-collection-top"><span class="v2-collection-type">${icon(TYPE_ICON[c.type] || 'bookmark')}${esc(collectionTypeText(c.type))}</span><span class="v2-collection-who">${esc(who)}</span></div>
    ${c.title ? `<div class="v2-collection-title">${esc(c.title)}</div>` : ''}
    <div class="v2-collection-text">${esc(c.text || '')}</div>
    <div class="v2-collection-time">${icon('clock')}收藏于 ${esc(fmtSlashDateTime(c.collectedAt))}</div>
  </button>`;
}

export function CollectionsView(root, ctx) {
  const role = activeRole();
  let tab = ['all', 'message', 'letter', 'note'].includes(ctx.query.type) ? ctx.query.type : 'all';
  root.innerHTML = `<div class="page v2-collections-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">收藏</div>
    </header>
    <div class="v2-seg v2-collection-tabs">
      <button data-type="all">全部</button><button data-type="message">消息</button><button data-type="letter">信封</button><button data-type="note">留言</button>
    </div>
    <div class="v2-collections-scroll" id="collectionScroll">
      <div class="v2-collection-count" id="collectionCount"></div>
      <div id="collectionList"></div>
    </div>
  </div>`;
  const list = root.querySelector('#collectionList');
  const count = root.querySelector('#collectionCount');
  const draw = () => {
    root.querySelectorAll('[data-type]').forEach(b => b.classList.toggle('on', b.dataset.type === tab));
    const all = collectionsFor(role.id);
    const items = tab === 'all' ? all : all.filter(c => c.type === tab);
    const label = { all: '全部收藏', message: '消息收藏', letter: '信封收藏', note: '留言收藏' }[tab];
    count.innerHTML = `<span>${esc(label)}</span><span>共 ${items.length} 条</span>`;
    list.innerHTML = items.length ? items.map(c => collectionCard(c, role)).join('') : emptyState({
      ic: 'bookmark', title: '还没有收藏',
      text: '在消息、信封或留言里点「收藏」，就会出现在这里。',
    });
    list.querySelectorAll('[data-collection]').forEach(b => b.onclick = () => go('/collections/' + b.dataset.collection));
  };
  root.querySelector('#btnBack').onclick = () => back('/profile/me');
  root.querySelectorAll('[data-type]').forEach(b => b.onclick = () => { tab = b.dataset.type; draw(); });
  draw();
  return () => {};
}

export function CollectionView(root, ctx) {
  const c = getCollection(ctx.params.id);
  if (!c) {
    root.innerHTML = `<div class="page">${emptyState({ ic: 'bookmark', title: '这条收藏不见了', text: '可能已经被删除。', action: '<button class="btn primary" id="b">回收藏</button>' })}</div>`;
    root.querySelector('#b').onclick = () => go('/collections', { replace: true });
    return () => {};
  }
  const role = roleById(c.roleId) || activeRole();
  const who = c.author === 'me' ? '我' : role.name;
  root.innerHTML = `<div class="page v2-collection-detail-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">收藏详情</div>
    </header>
    <div class="page-body pad">
      <div class="v2-collection-detail-tag"><span class="v2-collection-type-pill">${icon(TYPE_ICON[c.type] || 'bookmark')}${esc(collectionTypeText(c.type))}</span><span>${esc(who)}写的</span></div>
      <div class="v2-collection-paper">
        <div class="v2-collection-paper-head"><span class="v2-collection-paper-ico">${icon(TYPE_ICON[c.type] || 'bookmark')}</span><span class="v2-collection-ring"></span></div>
        ${c.title ? `<div class="v2-collection-title big">${esc(c.title)}</div>` : ''}
        <div class="v2-collection-detail-text">${esc(c.text || '')}</div>
        <div class="v2-collection-source">${esc(who)} · 写于 ${esc(fmtSlashDateTime(c.sourceAt || c.collectedAt))}</div>
      </div>
      <div class="v2-profile-card">
        <div class="v2-profile-row"><span>谁写的</span><span>${esc(who)}</span></div>
        <div class="v2-profile-row"><span>收藏时间</span><span>${esc(fmtSlashDateTime(c.collectedAt))}</span></div>
        <div class="v2-profile-row"><span>内容类型</span><span>${esc(collectionTypeText(c.type))}</span></div>
      </div>
      <div class="v2-collection-actions">
        <button class="v2-collection-original" id="viewOriginal">${icon(c.type === 'letter' ? 'mail' : (c.type === 'note' ? 'message' : 'message'))}查看原${c.type === 'letter' ? '信封' : (c.type === 'note' ? '留言' : '消息')}</button>
        <button class="btn danger block" id="removeCollection">取消收藏</button>
      </div>
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => back('/collections');
  root.querySelector('#viewOriginal').onclick = () => {
    if (c.type === 'letter') {
      if (!getLetter(c.sourceId)) { toast('原信封已经不在了', { ic: 'info' }); return; }
      go('/letter/' + c.sourceId);
    } else if (c.type === 'note') {
      if (!getBoardEntry(c.sourceId)) { toast('原留言已经不在了', { ic: 'info' }); return; }
      go('/board?note=' + encodeURIComponent(c.sourceId));
    } else {
      if (!getMessage(c.sourceId)) { toast('原消息已经不在了', { ic: 'info' }); return; }
      if (c.roleId !== db.data.activeRoleId) { db.data.activeRoleId = c.roleId; save(); }
      sessionStorage.setItem('clip.focus', c.sourceId);
      go('/home');
    }
  };
  root.querySelector('#removeCollection').onclick = async () => {
    if (!(await confirmDialog({ title: '取消收藏？', text: '只会移除收藏记录，不会删除原内容。', ok: '取消收藏', danger: true }))) return;
    removeCollection(c.id); toast('已取消收藏', { ic: 'bookmark' }); go('/collections');
  };
  return () => {};
}
