import {
  db, save, activeRole, setActiveRole, unreadBoard, unreadLetters, storageUsed, roleById, statusCard, clearAllData, flushSave,
  deleteRole, roleDeleteStats,
} from './store.js';
import { bus } from '../bus.js';
import { go, parseHash, render } from '../router.js';
import { toast, openSheet, avatarHtml, confirmDialog } from '../ui.js';
import { icon } from '../icons.js';
import { esc, fmtBytes, fmtRelDay } from '../util.js';
import { exportSnapshotFile, backupToWebdav, openImportPicker } from './data.js';
import { getCall, hangupCall, setCallMinimized, acceptIncomingCall, rejectIncomingCall } from './call-session.js';
import { refreshAiConfigReminder } from './engine.js';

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
    refreshAiConfigReminder(on);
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
  host.hidden = false;
  host.innerHTML = `
    <div class="v2-call-float" id="callFloat" hidden>
      <div class="v2-call-float-head" id="callFloatHead">
        <span class="v2-call-float-badge"><i></i><span id="callFloatTimer">呼叫中</span></span>
        <div class="v2-call-float-tools">
          <button class="v2-call-float-tool" id="callFloatMin" aria-label="最小化">${icon('minus')}</button>
          <button class="v2-call-float-tool" id="callFloatFull" aria-label="全屏通话">${icon('scan')}</button>
        </div>
      </div>
      <div class="v2-call-float-body" id="callFloatBody">
        <div class="v2-call-float-ava" id="callFloatAva"></div>
        <div class="v2-call-float-name" id="callFloatName"></div>
        <div class="v2-call-float-status" id="callFloatStatus"></div>
      </div>
      <button class="v2-call-float-end" id="callFloatEnd" aria-label="结束通话">${icon('phone')}</button>
      <div class="v2-call-float-resize" id="callFloatResize" aria-label="拖动调整窗口大小" role="presentation"></div>
    </div>
    <div class="v2-call-pill" id="callPill" hidden>
      <div class="v2-call-pill-main" id="callPillMain" role="button" tabindex="0">
        <span class="v2-call-pill-ava" id="callPillAva"></span>
        <span class="v2-call-pill-info"><b id="callPillName"></b><small id="callPillTimer"></small></span>
      </div>
      <span class="v2-call-pill-dot"></span>
      <button class="v2-call-pill-end" id="callPillEnd" aria-label="结束通话">${icon('phoneOff')}</button>
    </div>
    <div class="v2-call-incoming" id="callIncoming" hidden>
      <div class="v2-call-incoming-card">
        <div class="v2-call-incoming-ring"><div class="v2-call-incoming-ava" id="callIncomingAva"></div></div>
        <div class="v2-call-incoming-title">语音来电</div>
        <div class="v2-call-incoming-name" id="callIncomingName"></div>
        <div class="v2-call-incoming-sub">正在呼叫你</div>
        <div class="v2-call-incoming-actions">
          <button class="v2-call-incoming-btn decline" id="callDecline" aria-label="拒接"><span class="v2-call-incoming-circle">${icon('phoneOff')}</span><span>拒接</span></button>
          <button class="v2-call-incoming-btn accept" id="callAccept" aria-label="接听"><span class="v2-call-incoming-circle">${icon('phone')}</span><span>接听</span></button>
        </div>
      </div>
    </div>`;

  const floatEl = host.querySelector('#callFloat');
  const pillEl = host.querySelector('#callPill');
  const incomingEl = host.querySelector('#callIncoming');
  const floatTimer = host.querySelector('#callFloatTimer');
  const floatAva = host.querySelector('#callFloatAva');
  const floatName = host.querySelector('#callFloatName');
  const floatStatus = host.querySelector('#callFloatStatus');
  const pillAva = host.querySelector('#callPillAva');
  const pillName = host.querySelector('#callPillName');
  const pillTimer = host.querySelector('#callPillTimer');
  const incomingAva = host.querySelector('#callIncomingAva');
  const incomingName = host.querySelector('#callIncomingName');
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const hostW = () => host.clientWidth || app.clientWidth || 390;
  const hostH = () => host.clientHeight || app.clientHeight || 844;
  const WIN_KEY = 'clip.call.float.v1';
  const PILL_KEY = 'clip.call.pill.v1';
  const readGeom = (key, fallback) => {
    try {
      const v = JSON.parse(localStorage.getItem(key) || 'null');
      if (v && typeof v === 'object') return { ...fallback, ...v };
    } catch {}
    return { ...fallback };
  };
  const writeGeom = (key, geom) => { try { localStorage.setItem(key, JSON.stringify(geom)); } catch {} };
  const winGeom = readGeom(WIN_KEY, { x: null, y: null, w: 280, h: 440 });
  const pillGeom = readGeom(PILL_KEY, { x: null, y: null });
  const winLimit = () => {
    const W = hostW(), H = hostH();
    return {
      minW: Math.min(160, W - 16), maxW: Math.max(160, Math.min(600, W - 16)),
      minH: Math.min(240, H - 16), maxH: Math.max(240, Math.min(800, H - 16)),
    };
  };
  const applyWin = () => {
    const W = hostW(), H = hostH();
    const { minW, maxW, minH, maxH } = winLimit();
    winGeom.w = clamp(Number(winGeom.w) || 280, minW, maxW);
    winGeom.h = clamp(Number(winGeom.h) || 440, minH, maxH);
    if (winGeom.x === null || winGeom.x === undefined || winGeom.x === '' || !Number.isFinite(Number(winGeom.x))) winGeom.x = W - winGeom.w - 12;
    if (winGeom.y === null || winGeom.y === undefined || winGeom.y === '' || !Number.isFinite(Number(winGeom.y))) winGeom.y = 74;
    winGeom.x = clamp(Number(winGeom.x), 8, Math.max(8, W - winGeom.w - 8));
    winGeom.y = clamp(Number(winGeom.y), 8, Math.max(8, H - winGeom.h - 8));
    floatEl.style.width = `${winGeom.w}px`;
    floatEl.style.height = `${winGeom.h}px`;
    floatEl.style.left = `${winGeom.x}px`;
    floatEl.style.top = `${winGeom.y}px`;
  };
  const applyPill = () => {
    const W = hostW(), H = hostH();
    const pw = pillEl.offsetWidth || 198;
    const ph = pillEl.offsetHeight || 54;
    if (pillGeom.x === null || pillGeom.x === undefined || pillGeom.x === '' || !Number.isFinite(Number(pillGeom.x))) pillGeom.x = W - pw - 14;
    if (pillGeom.y === null || pillGeom.y === undefined || pillGeom.y === '' || !Number.isFinite(Number(pillGeom.y))) pillGeom.y = H - ph - 92;
    pillGeom.x = clamp(Number(pillGeom.x), 8, Math.max(8, W - pw - 8));
    pillGeom.y = clamp(Number(pillGeom.y), 8, Math.max(8, H - ph - 8));
    pillEl.style.left = `${pillGeom.x}px`;
    pillEl.style.top = `${pillGeom.y}px`;
  };
  const callRole = state => roleById(state.roleId) || activeRole() || { name: 'TA', emoji: '·', color: '#8a94a6' };
  const callClock = state => {
    const sec = state.seconds || 0;
    return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  };

  // 悬浮通话窗口：拖动标题、拖右下角或双指捏合调整大小
  const pointers = new Map();
  let gesture = null;
  let suppressClickUntil = 0;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const capture = id => { try { floatEl.setPointerCapture(id); } catch {} };
  const onDown = e => {
    if (e.target.closest('button')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const arr = [...pointers.values()];
      gesture = { type: 'pinch', startDist: distance(arr[0], arr[1]), w: winGeom.w, h: winGeom.h };
      suppressClickUntil = Date.now() + 300;
      for (const id of pointers.keys()) capture(id);
      e.preventDefault();
      return;
    }
    if (pointers.size !== 1) return;
    if (e.target.closest('#callFloatHead')) {
      gesture = { type: 'drag', id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: winGeom.x, oy: winGeom.y, moved: false };
      capture(e.pointerId);
    } else if (e.target.closest('#callFloatResize')) {
      gesture = { type: 'resize', id: e.pointerId, sx: e.clientX, sy: e.clientY, w: winGeom.w, h: winGeom.h, moved: false };
      capture(e.pointerId);
    }
  };
  const onMove = e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (gesture && gesture.type === 'pinch') {
      if (pointers.size < 2) return;
      const arr = [...pointers.values()];
      const scale = distance(arr[0], arr[1]) / (gesture.startDist || 1);
      const { minW, maxW, minH, maxH } = winLimit();
      winGeom.w = clamp(gesture.w * scale, minW, maxW);
      winGeom.h = clamp(gesture.h * scale, minH, maxH);
      suppressClickUntil = Date.now() + 260;
      applyWin();
      e.preventDefault();
      return;
    }
    if (!gesture || gesture.id !== e.pointerId) return;
    const dx = e.clientX - gesture.sx;
    const dy = e.clientY - gesture.sy;
    if (Math.abs(dx) + Math.abs(dy) > 4) {
      gesture.moved = true;
      suppressClickUntil = Date.now() + 240;
    }
    if (gesture.type === 'drag') {
      winGeom.x = gesture.ox + dx;
      winGeom.y = gesture.oy + dy;
      applyWin();
    } else if (gesture.type === 'resize') {
      winGeom.w = gesture.w + dx;
      winGeom.h = gesture.h + dy;
      applyWin();
    }
  };
  const onUp = e => {
    pointers.delete(e.pointerId);
    if (gesture && gesture.type === 'pinch') {
      if (pointers.size < 2) { writeGeom(WIN_KEY, winGeom); gesture = null; }
      return;
    }
    if (gesture && gesture.id === e.pointerId) {
      if (gesture.moved) writeGeom(WIN_KEY, winGeom);
      suppressClickUntil = Date.now() + 180;
      gesture = null;
    }
  };
  floatEl.addEventListener('pointerdown', onDown);
  floatEl.addEventListener('pointermove', onMove);
  floatEl.addEventListener('pointerup', onUp);
  floatEl.addEventListener('pointercancel', onUp);

  // 胶囊拖动
  let pillDrag = null;
  let pillMoved = false;
  const applyPillNow = () => { applyPill(); writeGeom(PILL_KEY, pillGeom); };
  pillEl.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pillDrag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: pillGeom.x, oy: pillGeom.y };
    pillMoved = false;
    try { pillEl.setPointerCapture(e.pointerId); } catch {}
  });
  pillEl.addEventListener('pointermove', e => {
    if (!pillDrag || pillDrag.id !== e.pointerId) return;
    const dx = e.clientX - pillDrag.sx;
    const dy = e.clientY - pillDrag.sy;
    if (Math.abs(dx) + Math.abs(dy) > 3) {
      pillMoved = true;
      suppressClickUntil = Date.now() + 240;
    }
    if (pillMoved) {
      pillGeom.x = pillDrag.ox + dx;
      pillGeom.y = pillDrag.oy + dy;
      applyPill();
    }
  });
  const pillUp = e => {
    if (!pillDrag || pillDrag.id !== e.pointerId) return;
    if (pillMoved) applyPillNow();
    pillDrag = null;
  };
  pillEl.addEventListener('pointerup', pillUp);
  pillEl.addEventListener('pointercancel', pillUp);

  host.querySelector('#callFloatMin').onclick = e => { e.stopPropagation(); setCallMinimized(true); };
  host.querySelector('#callFloatEnd').onclick = e => { e.stopPropagation(); hangupCall(); };
  host.querySelector('#callFloatFull').onclick = e => { e.stopPropagation(); go('/call'); };
  floatEl.addEventListener('click', e => {
    if (e.target.closest('button') || e.target.closest('#callFloatResize') || e.target.closest('#callFloatHead')) return;
    if (Date.now() < suppressClickUntil) return;
    go('/call');
  });
  pillEl.addEventListener('click', e => {
    if (e.target.closest('#callPillEnd')) return;
    if (Date.now() < suppressClickUntil) return;
    setCallMinimized(false);
  });
  host.querySelector('#callPillEnd').onclick = e => { e.stopPropagation(); hangupCall(); };
  host.querySelector('#callAccept').onclick = e => { e.stopPropagation(); acceptIncomingCall(); };
  host.querySelector('#callDecline').onclick = e => { e.stopPropagation(); rejectIncomingCall(); };

  const render = state => {
    const s = state || getCall();
    const route = parseHash().path;
    const incoming = !!s && s.state === 'incoming';
    incomingEl.hidden = !incoming;
    if (incoming) {
      floatEl.hidden = true;
      pillEl.hidden = true;
      const role = callRole(s);
      incomingName.textContent = role.name;
      incomingAva.innerHTML = avatarHtml(role, '');
      return;
    }
    const active = !!s && ['calling', 'connected'].includes(s.state);
    if (!active || route === '/call') {
      floatEl.hidden = true;
      pillEl.hidden = true;
      return;
    }
    const role = callRole(s);
    const calling = s.state === 'calling';
    const clock = calling ? '呼叫中' : callClock(s);
    floatEl.hidden = !!s.minimized;
    pillEl.hidden = !s.minimized;
    if (s.minimized) {
      pillName.textContent = role.name;
      pillTimer.textContent = clock;
      pillAva.innerHTML = avatarHtml(role, '');
      applyPill();
    } else {
      floatName.textContent = role.name;
      floatTimer.textContent = clock;
      floatStatus.textContent = calling ? '等待对方接听' : '正在通话';
      floatAva.innerHTML = avatarHtml(role, '');
      applyWin();
    }
  };
  window.addEventListener('resize', () => {
    if (!floatEl.hidden) applyWin();
    if (!pillEl.hidden) applyPill();
  });
  bus.on('call:state', render);
  window.addEventListener('clip:route', () => render(getCall()));
  render(getCall());
}
