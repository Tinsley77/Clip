/* 2.0 外壳：对话管理侧边栏、角色切换、通话浮窗 */
import {
  db, save, activeRole, setActiveRole, unreadBoard, unreadLetters, storageUsed, roleById, statusCard, keyInfo,
} from './store.js';
import { bus } from '../bus.js';
import { go, parseHash } from '../router.js';
import { toast, openSheet, avatarHtml } from '../ui.js';
import { icon } from '../icons.js';
import { esc, fmtBytes, fmtRelDay } from '../util.js';
import { exportSnapshotFile, backupToWebdav, openImportPicker } from './data.js';
import { getCall, hangupCall } from './call-session.js';

function modelName() {
  const c = db.data.ai.chat || {};
  return c.customModelId || c.model || '未设置';
}
function statusLabel(role) {
  return statusCard(role).text || '在线';
}

export function openRolePicker(after) {
  const roles = db.data.roles || [];
  const api = openSheet({
    title: '切换角色',
    body: `<div class="sheet-actions">${roles.map(r => `
      <button class="act" data-role="${esc(r.id)}">
        ${avatarHtml(r, 'sm')}
        <span style="flex:1;text-align:left">${esc(r.name)}${r.id === db.data.activeRoleId ? '<span class="tag green" style="margin-left:8px">当前</span>' : ''}</span>
        <span style="color:var(--muted);font-size:12px">${esc(statusLabel(r))}</span>
      </button>`).join('')}</div>
      <p style="font-size:12px;color:var(--muted);padding:12px 4px 0;line-height:1.7">切换后，消息、留言板、信封、收藏、造词库、当前状态、AI 人设与记忆都会跟随当前角色；字卡库、聊天设置、AI 模型和 API 模型保持全局。</p>`,
    onMount(a) {
      a.body.querySelectorAll('[data-role]').forEach(b => b.onclick = () => {
        const id = b.dataset.role;
        const curCall = getCall();
        if (curCall && curCall.roleId !== id) hangupCall();
        if (!setActiveRole(id)) return;
        const role = roleById(id);
        bus.emit('role:change', role);
        toast(`已切换到 ${role?.name || '角色'}`, { ic: 'users' });
        a.close(() => { if (after) after(); });
      });
    },
  });
  return api;
}

let closeDrawerFn = null;

export function closeDrawer() {
  if (closeDrawerFn) closeDrawerFn();
}

export function openDrawer() {
  const layerEl = document.getElementById('drawerLayer');
  const drawer = document.getElementById('drawer');
  if (!layerEl || !drawer) return;
  const role = activeRole();
  const aiOn = !!db.data.ai.chat.enabled;
  const chatModel = modelName();
  const lastBackup = db.data.settings.sidebar.lastBackupAt ? fmtRelDay(db.data.settings.sidebar.lastBackupAt) : '还没备份过';
  const u = storageUsed();
  const ub = unreadBoard(role.id);
  const ul = unreadLetters(role.id);

  drawer.innerHTML = `
    <div class="v2-drawer-head">
      <div>
        <div class="v2-drawer-title">对话管理</div>
        <div class="v2-role-line">
          <button class="v2-role-home" id="drawerGoHome"><span class="v2-dot"></span>${esc(role.name)} · 当前对话</button>
          <button class="v2-link" id="drawerRoleSwitch">切换</button>
        </div>
      </div>
      <button class="icon-btn flat" data-close-drawer aria-label="关闭">${icon('close')}</button>
    </div>
    <button class="v2-search" id="drawerSearch">${icon('search')}<span>搜索当前对话</span></button>
    <div class="v2-drawer-scroll">
      <div class="v2-group-label">沟通</div>
      <div class="v2-drawer-card">
        <button class="drawer-item" data-to="/board">${icon('message')}<span class="di-main"><span class="di-title">留言板</span><span class="di-sub">按自己的节奏回复</span></span>${ub ? `<span class="badge">${ub > 99 ? '99+' : ub}</span>` : ''}</button>
        <button class="drawer-item" data-to="/letters">${icon('mail')}<span class="di-main"><span class="di-title">信封</span><span class="di-sub">写一封更完整的长信</span></span>${ul ? `<span class="badge">${ul > 99 ? '99+' : ul}</span>` : ''}</button>
      </div>

      <div class="v2-drawer-card v2-ai-card">
        <div class="v2-ai-head">
          <span class="v2-ai-ico">${icon('ai')}</span>
          <span class="v2-ai-title">AI智能体</span>
          <button class="switch ${aiOn ? 'on' : ''}" id="drawerAiToggle" aria-label="AI智能体开关"></button>
        </div>
        <div class="v2-ai-model"><span>当前选择模型类型：</span><b>${esc(chatModel)}</b></div>
        <button class="btn sm block" id="drawerAiGo" style="margin-top:10px">前往设置</button>
      </div>

      <div class="v2-group-label">资料与内容</div>
      <div class="v2-quick-grid">
        <button data-to="/profile/ta">${icon('users')}<span>TA 资料</span></button>
        <button data-to="/profile/me">${icon('idCard')}<span>个人资料</span></button>
        <button data-to="/cards">${icon('cards')}<span>字卡库</span></button>
        <button data-to="/wordbank">${icon('fileText')}<span>造词夹</span></button>
      </div>

      <div class="v2-group-label">系统设置</div>
      <div class="v2-drawer-card">
        <button class="drawer-item" data-to="/settings/chat">${icon('message')}<span class="di-main"><span class="di-title">聊天设置</span></span><span class="chev">${icon('right')}</span></button>
        <button class="drawer-item" data-to="/settings/data">${icon('database')}<span class="di-main"><span class="di-title">数据设置</span></span><span class="chev">${icon('right')}</span></button>
        <button class="drawer-item" data-to="/api-model">${icon('chip')}<span class="di-main"><span class="di-title">API 模型</span><span class="di-sub">自动造字 / 批量处理</span></span><span class="chev">${icon('right')}</span></button>
        <button class="drawer-item" data-to="/api-model/token">${icon('grid')}<span class="di-main"><span class="di-title">Token 用量</span><span class="di-sub">聊天 + API 模型工具调用</span></span><span class="chev">${icon('right')}</span></button>
      </div>

      <div class="v2-drawer-card v2-backup-card">
        <div class="v2-backup-row">
          <div class="v2-backup-main">
            <div class="v2-backup-title">${icon('cloud')} 自动备份</div>
            <div class="v2-backup-sub">上次备份：${esc(lastBackup)} · 已用 ${esc(fmtBytes(u))}</div>
          </div>
          <button class="switch ${db.data.settings.sidebar.autoBackup ? 'on' : ''}" id="drawerAutoBackup" aria-label="自动备份"></button>
        </div>
        <div class="v2-storage-bar"><i style="width:${Math.min(100, Math.max(3, Math.round(u / (5 * 1024 * 1024) * 100)))}%"></i></div>
        <div class="v2-backup-actions">
          <button class="btn sm" id="drawerImport">${icon('upload')} 导入</button>
          <button class="btn sm" id="drawerExport">${icon('download')} 导出</button>
        </div>
      </div>
    </div>`;

  const close = () => {
    layerEl.classList.remove('open');
    setTimeout(() => { layerEl.hidden = true; closeDrawerFn = null; }, 300);
  };
  closeDrawerFn = close;
  layerEl.hidden = false;
  requestAnimationFrame(() => layerEl.classList.add('open'));

  drawer.querySelector('[data-close-drawer]').onclick = close;
  layerEl.querySelector('.drawer-mask').onclick = close;
  drawer.querySelector('#drawerGoHome').onclick = () => { close(); go('/home'); };
  drawer.querySelector('#drawerRoleSwitch').onclick = () => {
    openRolePicker(() => { close(); go('/home'); });
  };
  drawer.querySelector('#drawerSearch').onclick = () => { close(); go('/search'); };
  drawer.querySelectorAll('[data-to]').forEach(b => b.onclick = () => { close(); go(b.dataset.to); });
  drawer.querySelector('#drawerAiGo').onclick = () => { close(); go('/ai-agent'); };
  drawer.querySelector('#drawerAiToggle').onclick = () => {
    db.data.ai.chat.enabled = !db.data.ai.chat.enabled;
    save();
    const on = db.data.ai.chat.enabled;
    drawer.querySelector('#drawerAiToggle').classList.toggle('on', on);
    bus.emit('ai:toggle', on);
    toast(on ? 'AI 智能体已开启' : 'AI 智能体已关闭，消息回到主字卡', { ic: 'sparkles' });
    if (on) {
      const info = keyInfo('chat');
      if (!info.configured) toast('还没有配置聊天 API 密钥，AI 回复会失败', { ic: 'info', ms: 3200 });
    }
  };
  drawer.querySelector('#drawerImport').onclick = () => { close(); openImportPicker(); };
  drawer.querySelector('#drawerExport').onclick = () => { exportSnapshotFile(); };
  drawer.querySelector('#drawerAutoBackup').onclick = async () => {
    const s = db.data.settings;
    if (!s.data.webdav?.url) {
      toast('先填入备份接口', { ic: 'info' });
      close(); go('/settings/data');
      return;
    }
    const btn = drawer.querySelector('#drawerAutoBackup');
    if (s.sidebar.autoBackup) {
      s.sidebar.autoBackup = false; save(); btn.classList.remove('on'); toast('已关闭自动备份', { ic: 'check' });
      return;
    }
    btn.classList.add('on');
    try {
      await backupToWebdav();
      s.sidebar.autoBackup = true; save();
    } catch (e) {
      btn.classList.remove('on');
      s.sidebar.lastBackupResult = 'error'; save();
      toast(e.message || '备份失败', { ic: 'alert' });
    }
  };
}

window.addEventListener('hashchange', () => { if (closeDrawerFn) closeDrawer(); });
window.addEventListener('clip:open-sidebar', () => openDrawer());

/* ---------------- 通话浮窗 ---------------- */
let callOverlayMounted = false;
export function mountCallOverlay() {
  if (callOverlayMounted) return;
  callOverlayMounted = true;
  const app = document.getElementById('app');
  if (!app) return;
  let host = document.getElementById('callOverlayRoot');
  if (!host) {
    host = document.createElement('div');
    host.id = 'callOverlayRoot';
    host.className = 'call-overlay-root';
    app.appendChild(host);
  }
  const render = state => {
    const route = parseHash().path;
    if (!state || !['calling', 'connected'].includes(state.state) || route === '/call') {
      host.innerHTML = '';
      host.hidden = true;
      return;
    }
    host.hidden = false;
    const role = roleById(state.roleId) || { name: 'TA', emoji: '·', color: '#8a94a6' };
    const sec = state.seconds || 0;
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    host.innerHTML = `<div class="v2-call-overlay" data-call-open>
      <div class="v2-call-overlay-top"><span></span></div>
      ${avatarHtml(role, 'v2-call-overlay-avatar')}
      <div class="v2-call-overlay-name">${esc(role.name)}</div>
      <div class="v2-call-overlay-time ${state.state === 'calling' ? 'calling' : ''}">${state.state === 'calling' ? '正在呼叫…' : `${mm}:${ss}`}</div>
      <div class="v2-call-overlay-status">${state.state === 'calling' ? '等待对方接听' : '正在通话'}</div>
      <button class="v2-call-end" data-call-end aria-label="结束通话">${icon('phoneOff')}</button>
    </div>`;
    host.querySelector('[data-call-open]').onclick = e => {
      if (e.target.closest('[data-call-end]')) return;
      go('/call');
    };
    host.querySelector('[data-call-end]').onclick = e => {
      e.stopPropagation();
      hangupCall();
    };
  };
  bus.on('call:state', render);
  window.addEventListener('clip:route', () => render(getCall()));
  render(getCall());
}
