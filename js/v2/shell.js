import {
  db, save, activeRole, setActiveRole, unreadBoard, unreadLetters, storageUsed, roleById, statusCard, keyInfo, clearAllData, flushSave,
  deleteRole, roleDeleteStats,
} from './store.js';
import { bus } from '../bus.js';
import { go, parseHash, render } from '../router.js';
import { toast, openSheet, avatarHtml, confirmDialog } from '../ui.js';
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
  const api = openSheet({
    title: '切换角色',
    body: '',
    onMount(a) {
      const draw = () => {
        const roles = db.data.roles || [];
        a.body.innerHTML = `<div class="sheet-actions v2-role-list">${roles.map(r => `
          <div class="v2-role-row">
            <button class="act" data-role="${esc(r.id)}">
              ${avatarHtml(r, 'sm')}
              <span style="flex:1;text-align:left;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.name)}${r.id === db.data.activeRoleId ? '<span class="tag green" style="margin-left:8px">当前</span>' : ''}</span>
              <span style="color:var(--muted);font-size:12px;flex:0 0 auto">${esc(statusLabel(r))}</span>
            </button>
            <button class="v2-role-del" data-del="${esc(r.id)}" aria-label="删除角色">${icon('trash')}</button>
          </div>`).join('')}</div>
          <p style="font-size:12px;color:var(--muted);padding:12px 4px 0;line-height:1.7">切换后，消息、留言板、信封、收藏、造词库、当前状态、AI 人设与记忆都会跟随当前角色；字卡库、聊天设置、AI 模型和 API 模型保持全局。</p>`;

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

        a.body.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
          const id = b.dataset.del;
          const role = roleById(id);
          if (!role) return;
          if (db.data.roles.length <= 1) { toast('至少要保留一个角色'); return; }
          const s = roleDeleteStats(id);
          const parts = [];
          if (s.messages) parts.push(`${s.messages} 条消息`);
          if (s.board) parts.push(`${s.board} 条留言`);
          if (s.letters) parts.push(`${s.letters} 封信`);
          if (s.collections) parts.push(`${s.collections} 条收藏`);
          if (s.wordBank) parts.push(`${s.wordBank} 个造词`);
          if (s.memories) parts.push(`${s.memories} 条记忆`);
          const detail = parts.length
            ? `将一并永久删除：${parts.join('、')}。`
            : '这个角色名下暂无消息、留言或信件。';
          const ok = await confirmDialog({
            title: `删除「${role.name}」？`,
            bodyHtml: `<p>${detail}</p><p style="margin-top:10px;font-size:12px;color:var(--muted);line-height:1.7">删除后无法恢复。想留底的话，先去「设置 · 数据」导出一份备份。字卡库、聊天设置和 AI 模型属于全局内容，不会被删除。</p>`,
            ok: '确认删除', danger: true, iconHtml: icon('trash'),
          });
          if (!ok) return;
          const curCall = getCall();
          if (curCall && curCall.roleId === id) hangupCall();
          const res = deleteRole(id);
          if (!res.ok) { toast(res.reason || '删除失败'); return; }
          if (res.wasActive) {
            bus.emit('role:change', activeRole());
            refreshViewAfterRoleChange();
          }
          toast(`已删除 ${role.name}`);
          // 停留在「切换角色」这一层，只把列表重画一遍，方便接着删下一个
          draw();
        });
      };
      draw();
    },
  });
  return api;
}

/** 当前角色被删后，把被 sheet 盖住的底层页面换掉；遇到详情页直接回首页，避免读到已删除的数据 */
function refreshViewAfterRoleChange() {
  const path = (parseHash().path || '/home');
  const isDetail = /^\/(letter|note|collections|board\/edit)\//.test(path);
  if (isDetail) { go('/home', { replace: true }); return; }
  render();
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
      <button class="v2-clear-data" id="drawerClearData">${icon('trash')}清除全部数据</button>
    </div>`;

  const close = () => {
    layerEl.classList.remove('open');
    setTimeout(() => { layerEl.hidden = true; closeDrawerFn = null; }, 300);
  };
  closeDrawerFn = close;
  layerEl.hidden = false;
  requestAnimationFrame(() => layerEl.classList.add('open'));

  const closeToHome = () => {
    if (parseHash().path === '/home') { close(); return; }
    close();
    go('/home');
  };
  drawer.querySelector('[data-close-drawer]').onclick = closeToHome;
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
  drawer.querySelector('#drawerClearData').onclick = async () => {
    const ok = await confirmDialog({
      title: '清除全部数据？',
      text: '将清空所有消息、留言、信封、收藏、字卡、造词、设置和密钥，且无法恢复。',
      ok: '确认清除', danger: true,
    });
    if (!ok) return;
    await clearAllData();
    await flushSave();
    close();
    toast('已清除数据，正在重新开始…', { ic: 'check' });
    setTimeout(() => location.reload(), 500);
  };
}

window.addEventListener('hashchange', () => { if (closeDrawerFn) closeDrawer(); });
window.addEventListener('clip:open-sidebar', () => openDrawer());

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
      <button class="v2-call-end" data-call-end aria-label="结束通话">${icon('phone')}</button>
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
