import {
  db, save, activeRole, statusCard, messagesFor, collectionsFor, getMessage, actionCards, stickerCards,
  emojiCards, addRecentCard, roleById,
} from '../store.js';
import { sendMessage, sendEmoji, sendSticker, sendAction, pushPoke, getTyping } from '../engine.js';
import { openDrawer } from '../shell.js';
import { go, back } from '../../router.js';
import { bus } from '../../bus.js';
import {
  toast, openSheet, openMenu, confirmDialog, autoGrow, emptyState, openImageViewer, avatarHtml,
} from '../../ui.js';
import { icon } from '../../icons.js';
import { esc, hm, ymd, fmtDateCN, addDays, copyText, clamp } from '../../util.js';
import { actionText, statusText, pickOneImage, collect, collectionTypeText } from './shared.js';

const POKE_LABELS = {
  '拍了拍{target}的肩膀': '拍拍肩膀',
  '揉了揉{target}的脑袋': '揉揉脑袋',
  '轻轻抱住了{target}': '轻轻抱住',
  '递给{target}一杯热水': '递杯热水',
  '摸了摸{target}的头': '摸摸头',
  '和{target}拉钩约定': '拉钩约定',
  '向{target}举了举手': '举高手',
  '坐到{target}身边': '坐到身边',
};

export default function Home(root) {
  const role = activeRole();
  const now = new Date();
  let quote = null;
  let panel = null;
  let panelTab = '最近';
  const offs = [];

  root.innerHTML = `
    <div class="page chat-page v2-chat-page">
      <header class="v2-chat-header">
        <button class="icon-btn flat" id="btnMenu" aria-label="对话管理">${icon('more')}</button>
        <div class="v2-chat-title">
          <div class="v2-chat-name">${esc(role.name)}</div>
          <div class="v2-chat-status"><span class="v2-status-dot"></span>${esc(statusText(role))}</div>
        </div>
        <button class="icon-btn flat" id="btnCall" aria-label="语音通话">${icon('phone')}</button>
      </header>
      <div class="v2-chat-body" id="chatBody"></div>
      <div class="v2-composer-wrap">
        <div id="panelHost"></div>
        <div class="v2-typing-lane" id="typingLane" aria-live="polite">
          <span class="v2-typing-ava" id="typingAva"></span>
          <span class="v2-typing-text" id="typingText"></span>
          <span class="v2-typing-dots"><i></i><i></i><i></i></span>
        </div>
        <div class="v2-composer" id="composer">
          <div class="v2-quote-bar" id="quoteBar" hidden>
            <span class="v2-quote-icon">${icon('reply')}</span>
            <span class="v2-quote-copy"><strong id="quoteTitle">回复</strong><span class="v2-quote-text" id="quoteText"></span></span>
            <button id="quoteClose" aria-label="取消引用">${icon('close')}</button>
          </div>
          <div class="v2-input-row">
            <textarea id="input" rows="1" placeholder="发条消息吧..." maxlength="1000"></textarea>
            <button class="v2-expand" id="btnExpand" aria-label="展开输入">${icon('scan')}</button>
          </div>
          <div class="v2-tools">
            <button class="v2-poke" data-tool="poke">${icon('tap')}戳一戳</button>
            <button class="v2-tool" data-tool="emoji" aria-label="表情">${icon('smile')}</button>
            <button class="v2-tool" data-tool="more" aria-label="更多">${icon('plusSquare')}</button>
            <button class="v2-send" id="btnSend" disabled>发送${icon('send')}</button>
          </div>
        </div>
      </div>
    </div>`;

  const body = root.querySelector('#chatBody');
  const input = root.querySelector('#input');
  const sendBtn = root.querySelector('#btnSend');
  const panelHost = root.querySelector('#panelHost');
  const quoteBar = root.querySelector('#quoteBar');
  const quoteText = root.querySelector('#quoteText');

  function atBottom() { return body.scrollHeight - body.scrollTop - body.clientHeight < 100; }
  function scrollBottom(smooth = false) { body.scrollTo({ top: body.scrollHeight, behavior: smooth ? 'smooth' : 'auto' }); }

  // 输入框上方的「正在输入」提示条：只切 class，不重渲染消息列表
  const typingLane = root.querySelector('#typingLane');
  const typingAva = root.querySelector('#typingAva');
  const typingText = root.querySelector('#typingText');
  let typingAvaPainted = false;
  function paintTyping() {
    const on = getTyping(role.id);
    typingLane.classList.toggle('on', on);
    if (!on) return;
    if (typingText.textContent !== `${role.name} 正在输入`) typingText.textContent = `${role.name} 正在输入`;
    if (!typingAvaPainted) { typingAva.innerHTML = avatarHtml(role, 'sm'); typingAvaPainted = true; }
  }

  function renderQuoteBlock(message) {
    if (!message.quoteId) return '';
    const q = getMessage(message.quoteId);
    if (!q) return '';
    const quoted = q.text || (q.kind === 'image' ? '图片' : (q.kind === 'sticker' ? '表情包' : '（内容）'));
    return `<div class="v2-quote-block"><div class="v2-quote-body">${esc(String(quoted).slice(0, 140))}</div></div>`;
  }

  function statusHtml(m) {
    if (m.from !== 'me' || m.kind === 'action' || m.kind === 'system') return '';
    if (m.status === 'sending') return `<span class="v2-msg-status">发送中</span>`;
    if (m.status === 'read' && db.data.settings.chat.readReceipt) {
      return db.data.settings.chat.receiptStyle === 'icon'
        ? `<span class="v2-msg-status read">✓✓</span>`
        : `<span class="v2-msg-status read">已读</span>`;
    }
    return '';
  }

  // 消息时间：今天只显示时分，跨天补上日期，避免只看到 00:10 分不清哪天
  function msgTimeLabel(at) {
    const d = new Date(at);
    if (!Number.isFinite(d.getTime())) return '';
    const day = ymd(d);
    if (day === ymd(new Date())) return hm(d);
    if (day === ymd(addDays(new Date(), -1))) return `昨天 ${hm(d)}`;
    const sameYear = d.getFullYear() === new Date().getFullYear();
    return `${sameYear ? '' : d.getFullYear() + '年'}${d.getMonth() + 1}月${d.getDate()}日 ${hm(d)}`;
  }

  function renderBubble(m) {
    if (m.kind === 'system' || m.kind === 'call') {
      const type = m.eventType || (String(m.text || '').includes('未接听') ? 'call_missed' : 'call_ended');
      const eventIcon = String(type).startsWith('call') ? 'phone' : (type === 'no_cards' ? 'cards' : 'alertCircle');
      return `<div class="v2-event-time">${esc(hm(new Date(m.at)))}</div><div class="v2-system-event ${esc(type || '')}">${icon(eventIcon)}<span>${esc(m.reason || m.text || '')}</span></div>`;
    }
    if (m.kind === 'action') {
      return `<div class="v2-action-event">${esc(actionText(m.text, role, m.from))}</div>`;
    }
    const isMe = m.from === 'me';
    const who = isMe ? db.data.profile : role;
    const quoteHtml = renderQuoteBlock(m);
    let inner = '';
    if (m.kind === 'image') {
      inner = `${quoteHtml}<div class="v2-image-message">${m.image ? `<button class="v2-image-bubble" data-full-image data-full-name="${esc(m.text || '照片')}"><img src="${esc(m.image)}" alt="照片" loading="lazy" decoding="async"></button>` : `<div class="v2-image-ph">照片</div>`}${m.text && m.text !== '照片' ? `<div class="v2-image-caption">${esc(m.text)}</div>` : ''}</div>`;
    } else if (m.kind === 'sticker') {
      inner = `${quoteHtml}${m.image ? `<button class="v2-sticker-bubble" data-full-image data-full-name="${esc(m.text || '表情包')}"><img src="${esc(m.image)}" alt="${esc(m.text || '表情包')}" loading="lazy" decoding="async"></button>` : `<span>${esc(m.text || '表情包')}</span>`}`;
    } else if (m.kind === 'emoji') {
      inner = `${quoteHtml}<div class="v2-emoji-bubble">${esc(m.text)}</div>`;
    } else {
      inner = `<div class="v2-bubble">${quoteHtml}<div class="v2-bubble-text">${esc(m.text || '')}</div></div>`;
    }
    return `<div class="msg-group ${isMe ? 'me' : 'ta'} v2-msg-group" data-mid="${m.id}">
      <button class="msg-avatar v2-msg-avatar" data-profile="${isMe ? 'me' : role.id}" aria-label="查看资料">${avatarHtml(who, `sm ${isMe ? 'me-avatar' : 'role-avatar'}`)}</button>
      <div class="msg-stack v2-msg-stack">
        ${inner}
        <div class="v2-msg-time">${esc(msgTimeLabel(m.at))}${statusHtml(m)}</div>
      </div>
    </div>`;
  }

  // 一次只渲染最近 RENDER_STEP 条，避免上万条消息（尤其带图）撑爆 DOM
  const RENDER_STEP = 300;
  let renderCount = RENDER_STEP;
  let renderRoleId = null;

  let lastMessageFp = '';
  let lastRenderedDay = '';
  function messageFingerprint() {
    const list = db.data.messages;
    let count = 0;
    let lastId = '';
    let lastAt = -Infinity;
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (m.roleId !== role.id) continue;
      count++;
      if (Number(m.at) >= lastAt) { lastAt = Number(m.at); lastId = m.id; }
    }
    return `${count}:${lastId}`;
  }
  function daySeparatorHtml(at) {
    const day = ymd(new Date(at));
    const label = day === ymd(new Date()) ? '今天' : (day === ymd(addDays(new Date(), -1)) ? '昨天' : fmtDateCN(day));
    return `<div class="v2-day-sep"><span>${esc(label)} ${esc(hm(new Date(at)))}</span></div>`;
  }

  function renderList({ keepScroll = false } = {}) {
    if (renderRoleId !== role.id) { renderRoleId = role.id; renderCount = RENDER_STEP; }
    const top = body.scrollTop;
    const all = messagesFor(role.id);
    const start = Math.max(0, all.length - renderCount);
    const list = start > 0 ? all.slice(start) : all;
    let html = '';
    if (start > 0) {
      html += `<div class="v2-load-earlier" data-load-earlier="1"><span class="v2-load-earlier-btn">加载更早的 ${start} 条消息</span></div>`;
    }
    let lastDay = '';
    list.forEach(m => {
      const day = ymd(new Date(m.at));
      if (day !== lastDay) {
        lastDay = day;
        html += daySeparatorHtml(m.at);
      }
      html += renderBubble(m);
    });
    if (!all.length) {
      html += emptyState({
        ic: 'message', title: '还没有消息记录',
        text: '这段对话的记录为空。可以从一句问候开始，重新写下你们的第一条消息。<br><span class="v2-empty-hint">对话与字卡仍会保留</span>',
      });
    }
    body.innerHTML = html;
    if (keepScroll) body.scrollTop = top;
    lastRenderedDay = lastDay;
    lastMessageFp = messageFingerprint();
  }

  // 新消息只追加当前气泡，避免每来一条回复就重建 300 条消息和图片 DOM
  function appendMessage(m) {
    if (!m || m.roleId !== role.id) return false;
    if (body.querySelector(`[data-mid="${CSS.escape(String(m.id))}"]`)) return false;
    const empty = body.querySelector('.empty');
    if (empty) empty.remove();
    const day = ymd(new Date(m.at));
    let html = '';
    if (day !== lastRenderedDay) {
      html += daySeparatorHtml(m.at);
      lastRenderedDay = day;
    }
    html += renderBubble(m);
    body.insertAdjacentHTML('beforeend', html);
    renderCount += 1;
    lastMessageFp = messageFingerprint();
    return true;
  }

  // 滚到顶部自动加载更早的消息；点击顶部提示条也能触发（兜底）
  let loadingEarlier = false;
  function loadEarlier() {
    if (loadingEarlier) return;
    const allNow = messagesFor(role.id);
    if (allNow.length <= renderCount) return;
    loadingEarlier = true;
    const prevH = body.scrollHeight;
    const prevTop = body.scrollTop;
    renderCount += RENDER_STEP;
    renderList();
    body.scrollTop = prevTop + (body.scrollHeight - prevH);
    setTimeout(() => { loadingEarlier = false; }, 150);
  }
  body.addEventListener('scroll', () => {
    if (body.scrollTop > 60) return;
    loadEarlier();
  }, { passive: true });
  body.addEventListener('click', e => {
    if (!e.target.closest('[data-load-earlier]')) return;
    loadEarlier();
  });

  renderList();
  paintTyping();

  const SCROLL_KEY = 'clip.chatScroll.' + role.id;
  const savedScroll = sessionStorage.getItem(SCROLL_KEY);
  requestAnimationFrame(() => {
    if (savedScroll) body.scrollTop = Number(savedScroll) || 0;
    else scrollBottom();
  });

  const focusId = sessionStorage.getItem('clip.focus');
  if (focusId) {
    sessionStorage.removeItem('clip.focus');
    // 目标消息可能落在未渲染的更早区间，先按需扩大渲染窗口（有上限，避免一次画爆）
    const focusAll = messagesFor(role.id);
    const focusIdx = focusAll.findIndex(x => x.id === focusId);
    const focusNeed = focusIdx >= 0 ? focusAll.length - focusIdx : 0;
    if (focusNeed > renderCount && Math.ceil(focusNeed / RENDER_STEP) * RENDER_STEP <= 2000) {
      renderCount = Math.ceil(focusNeed / RENDER_STEP) * RENDER_STEP;
      renderList();
    }
    setTimeout(() => {
      const node = body.querySelector(`[data-mid="${focusId}"]`);
      if (!node) return;
      node.scrollIntoView({ block: 'center', behavior: 'smooth' });
      node.classList.add('v2-focus');
      setTimeout(() => node.classList.remove('v2-focus'), 1800);
    }, 260);
  }

  function refreshSend() {
    sendBtn.disabled = !input.value.trim();
  }
  autoGrow(input);
  input.addEventListener('input', refreshSend);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault(); doSend();
    }
  });
  refreshSend();

  function setQuote(q) {
    quote = q;
    quoteBar.hidden = !q;
    if (q) {
      quoteText.textContent = q.text || '';
      root.querySelector('#quoteTitle').textContent = `回复 ${q.name || role.name}`;
    }
  }

  function closePanel() {
    panel = null;
    panelHost.innerHTML = '';
    root.querySelectorAll('[data-tool]').forEach(b => b.classList.remove('on'));
  }

  function doSend() {
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    input.style.height = 'auto';
    closePanel();
    sendMessage({ roleId: role.id, text, quoteId: quote?.id || null });
    setQuote(null);
    refreshSend();
    scrollBottom(true);
  }
  sendBtn.addEventListener('click', doSend);
  root.querySelector('#quoteClose').addEventListener('click', () => setQuote(null));

  function openBigComposer() {
    const q = quote;
    const sheet = openSheet({
      title: '半屏输入',
      className: 'v2-big-input-sheet',
      headExtra: `<button class="v2-big-head-toggle" id="bigToggle"><span id="bigToggleLabel">适合较长内容</span>${icon('scan')}</button>`,
      body: `<div class="v2-big-input-wrap"><textarea id="bigInput" maxlength="1000" placeholder="请输入内容...">${esc(input.value)}</textarea></div>
        <div class="v2-big-input-status"><span id="bigStatus">${q ? `引用：${esc((q.text || '').slice(0, 24))}` : '继续输入'}</span><span id="bigCount">${input.value.length} 字</span></div>`,
      footer: `<button class="btn" id="bigCancel">取消</button><button class="btn green" id="bigSend">${icon('send')}发送消息</button>`,
      onMount(api) {
        api.el.insertAdjacentHTML('afterbegin', '<div class="v2-sheet-grab" id="bigGrab" aria-hidden="true"><i></i></div>');
        const ta = api.body.querySelector('#bigInput');
        const toggle = api.el.querySelector('#bigToggle');
        const toggleLabel = api.el.querySelector('#bigToggleLabel');
        const title = api.el.querySelector('.sheet-title');
        const status = api.body.querySelector('#bigStatus');
        const count = api.body.querySelector('#bigCount');
        const send = api.el.querySelector('#bigSend');
        const setCount = () => { count.textContent = `${ta.value.length} 字`; };
        const syncTitle = () => {
          const expanded = api.el.classList.contains('expanded');
          title.textContent = expanded ? '拉长输入框' : '半屏输入';
          toggleLabel.textContent = expanded ? '大面积编辑' : '适合较长内容';
          status.textContent = q ? `引用：${(q.text || '').slice(0, 24)}` : (expanded ? '下滑可还原半屏' : '上滑可拉长');
        };
        const setExpanded = value => {
          api.el.classList.toggle('expanded', !!value);
          syncTitle();
        };
        ta.addEventListener('input', () => {
          input.value = ta.value;
          autoGrow(input);
          refreshSend();
          setCount();
        });
        toggle.onclick = () => {
          setExpanded(!api.el.classList.contains('expanded'));
        };

        // 顶部拖动条和标题区都支持上滑拉长、下滑还原
        const grab = api.el.querySelector('#bigGrab');
        const head = api.el.querySelector('.sheet-head');
        let drag = null;
        const dragStart = e => {
          if (e.target.closest('button, a, input, textarea, select')) return;
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          drag = { id: e.pointerId, y: e.clientY };
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
        };
        const dragMove = e => {
          if (!drag || e.pointerId !== drag.id) return;
          const dy = e.clientY - drag.y;
          if (dy < -36 && !api.el.classList.contains('expanded')) {
            setExpanded(true);
            drag.y = e.clientY;
          } else if (dy > 36 && api.el.classList.contains('expanded')) {
            setExpanded(false);
            drag.y = e.clientY;
          }
        };
        const dragEnd = e => {
          if (!drag || e.pointerId !== drag.id) return;
          drag = null;
          try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
        };
        for (const el of [grab, head]) {
          if (!el) continue;
          el.addEventListener('pointerdown', dragStart);
          el.addEventListener('pointermove', dragMove);
          el.addEventListener('pointerup', dragEnd);
          el.addEventListener('pointercancel', dragEnd);
        }
        ta.addEventListener('keydown', e => {
          if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send.click(); }
        });
        api.el.querySelector('#bigCancel').onclick = () => api.close();
        send.onclick = () => {
          const text = ta.value.trim();
          if (!text) return;
          input.value = '';
          input.style.height = 'auto';
          refreshSend();
          setQuote(null);
          sendMessage({ roleId: role.id, text, quoteId: q?.id || null });
          api.close(() => { scrollBottom(true); });
        };
        syncTitle();

        // 软键盘适配：按可视视口把面板抬到键盘上方，避免输入框和底部按钮被挤压/遮挡
        const vv = window.visualViewport;
        const applyKb = () => {
          if (!vv) return;
          const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
          api.el.style.setProperty('--kb-h', kb + 'px');
        };
        applyKb();
        const onKb = () => applyKb();
        if (vv) { vv.addEventListener('resize', onKb); vv.addEventListener('scroll', onKb); }
        window.addEventListener('resize', onKb);
        const obs = new MutationObserver(() => {
          if (!document.body.contains(api.el)) {
            obs.disconnect();
            if (vv) { vv.removeEventListener('resize', onKb); vv.removeEventListener('scroll', onKb); }
            window.removeEventListener('resize', onKb);
          }
        });
        obs.observe(document.body, { childList: true, subtree: true });

        ta.focus();
        ta.selectionStart = ta.selectionEnd = ta.value.length;
        setCount();
      },
    });
    return sheet;
  }
  root.querySelector('#btnExpand').addEventListener('click', openBigComposer);

  function recentCards() {
    const ids = db.data.ui.recentCards || [];
    return ids.map(id => db.data.wordCards.find(c => c.id === id && !c.blocked)).filter(Boolean);
  }

  function openEmojiPanel() {
    const tabs = ['最近', '动作词', '表情包', 'Emoji'];
    const api = openSheet({
      title: '表情',
      className: 'v2-emoji-sheet',
      headExtra: `<button class="v2-card-lib" id="panelCardLib">${icon('cards')}字卡库</button>`,
      body: `<div class="v2-panel-tabs">${tabs.map(t => `<button class="${t === panelTab ? 'on' : ''}" data-tab="${t}">${t}</button>`).join('')}</div>
        <div class="v2-emoji-sort"><span>${icon('clock')}按最近使用排序</span><span>最新在前</span></div>
        <div class="v2-panel-grid" id="panelGrid"></div>
        <button class="v2-emoji-add" id="panelAdd">${icon('cards')}<div><b>去字卡库添加新内容</b><small>动作词、表情包和 Emoji 都可继续补充</small></div>${icon('right')}</button>`,
      onMount(a) {
        const grid = a.body.querySelector('#panelGrid');
        const drawTab = tab => {
          panelTab = tab;
          a.body.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
          let items = [];
          if (tab === '最近') items = recentCards();
          if (tab === '动作词') items = actionCards();
          if (tab === '表情包') items = stickerCards();
          if (tab === 'Emoji') items = emojiCards();
          if (!items.length && tab === '最近') items = [...actionCards(), ...emojiCards()].slice(0, 12);
          if (!items.length) {
            grid.innerHTML = `<div class="v2-panel-empty">这里还没有内容，去字卡库添加</div>`;
            return;
          }
          if (tab === '最近') {
            grid.className = 'v2-panel-grid recent';
            grid.innerHTML = items.map(c => {
              if (c.cat === 'sticker') return `<button class="v2-recent-cell" data-card="${esc(c.id)}"><img src="${esc(c.image || '')}" alt="${esc(c.text || '')}" loading="lazy" decoding="async"><small>表情包</small></button>`;
              if (c.cat === 'poke') return `<button class="v2-recent-cell action" data-card="${esc(c.id)}"><span>${esc(c.label || POKE_LABELS[c.text] || String(c.text || '').replace(/\{target\}/g, role.name))}</span><small>动作词</small></button>`;
              return `<button class="v2-recent-cell emoji" data-card="${esc(c.id)}"><span>${esc(c.text || '')}</span><small>Emoji</small></button>`;
            }).join('');
          } else {
            grid.className = 'v2-panel-grid' + (tab === '动作词' ? ' actions' : (tab === '表情包' ? ' stickers' : (tab === 'Emoji' ? ' emojis' : '')));
            grid.innerHTML = items.map(c => {
              if (tab === '表情包' || c.cat === 'sticker') return `<button class="v2-sticker-cell" data-card="${esc(c.id)}"><img src="${esc(c.image || '')}" alt="${esc(c.text || '')}" loading="lazy" decoding="async"><span>${esc(c.text || '')}</span></button>`;
              if (tab === '动作词' || c.cat === 'poke') return `<button class="v2-action-cell" data-card="${esc(c.id)}">${esc(c.label || POKE_LABELS[c.text] || String(c.text || '').replace(/\{target\}/g, role.name))}</button>`;
              return `<button class="v2-emoji-cell" data-card="${esc(c.id)}">${esc(c.text || '')}</button>`;
            }).join('');
          }
        };
        drawTab(panelTab);
        a.body.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => drawTab(b.dataset.tab));
        // 从哪个分类点进来，就落到字卡库对应的分类页；「最近」没有对应分类，走默认
        const catOfTab = { '动作词': 'poke', '表情包': 'sticker', 'Emoji': 'emoji' };
        const toCardLib = () => {
          const c = catOfTab[panelTab];
          go(c ? '/cards?cat=' + c : '/cards');
        };
        a.el.querySelector('#panelCardLib').onclick = () => a.close(toCardLib);
        a.el.querySelector('#panelAdd').onclick = () => a.close(toCardLib);
        grid.addEventListener('click', e => {
          const b = e.target.closest('[data-card]'); if (!b) return;
          const c = db.data.wordCards.find(x => x.id === b.dataset.card); if (!c) return;
          addRecentCard(c.id);
          if (c.cat === 'poke') sendAction(role.id, c.text, 'me');
          else if (c.cat === 'sticker') sendSticker(c.image, c.text, role.id);
          else if (c.cat === 'emoji') sendEmoji(c.text, role.id);
          a.close(() => { scrollBottom(true); });
        });
      },
    });
    return api;
  }

  function openSendCollectionSheet() {
    const list = collectionsFor(role.id);
    if (!list.length) { toast('还没有收藏内容', { ic: 'bookmark' }); return; }
    let selected = list[0].id;
    const api = openSheet({
      title: '发送收藏',
      body: `<div class="v2-fav-pick-list">${list.map(c => `
        <button class="v2-fav-pick ${c.id === selected ? 'on' : ''}" data-pick="${esc(c.id)}">
          <span class="v2-fav-pick-type">${esc(collectionTypeText(c.type))}</span>
          <span class="v2-fav-pick-main"><b>${esc(c.title || c.text || '')}</b><span>${esc(c.author === 'me' ? '我写的' : role.name + '写的')} · ${esc(new Date(c.collectedAt).toLocaleDateString('zh-CN'))}</span></span>
        </button>`).join('')}</div>`,
      footer: `<button class="btn primary block" id="sendFav">发送到当前聊天</button>`,
      onMount(a) {
        a.body.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
          selected = b.dataset.pick;
          a.body.querySelectorAll('[data-pick]').forEach(x => x.classList.toggle('on', x === b));
        });
        a.body.parentElement.querySelector('#sendFav').onclick = () => {
          const c = list.find(x => x.id === selected);
          if (!c) return;
          sendMessage({
            roleId: role.id, kind: 'text', text: c.text || c.title || '',
            meta: { collection: { id: c.id, type: c.type, title: c.title, author: c.author, text: c.text } },
          });
          a.close(() => { scrollBottom(true); });
        };
      },
    });
  }

  function openMorePanel() {
    const api = openSheet({
      title: '更多内容',
      body: `<div class="v2-more-grid">
        <button data-more="camera"><span>${icon('camera')}</span><b>拍照</b><small>拍摄当前画面</small></button>
        <button data-more="photo"><span>${icon('image')}</span><b>照片</b><small>从相册选择</small></button>
        <button data-more="favorite"><span>${icon('bookmark')}</span><b>收藏</b><small>发送已收藏内容</small></button>
      </div>`,
      onMount(a) {
        a.body.querySelectorAll('[data-more]').forEach(b => b.onclick = async () => {
          const k = b.dataset.more;
          if (k === 'favorite') { a.close(() => go('/home/send-collection')); return; }
          const image = await pickOneImage();
          if (!image) return;
          a.close(() => {
            sendMessage({ roleId: role.id, kind: 'image', text: '照片', image });
            scrollBottom(true);
          });
        });
      },
    });
    return api;
  }

  function togglePanel(kind) {
    if (kind === 'emoji') openEmojiPanel();
    else openMorePanel();
  }

  root.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.tool === 'poke') {
      pushPoke(role.id);
      scrollBottom(true);
      return;
    }
    togglePanel(b.dataset.tool);
  }));

  let pressTimer = null, pressStart = null, pressEl = null;
  function openMsgMenu(g) {
    const id = g.dataset.mid;
    const m = getMessage(id);
    if (!m || m.kind === 'system' || m.kind === 'call' || m.kind === 'action') return;
    const mine = m.from === 'me';
    const items = [];
    if (db.data.settings.chat.quote) {
      items.push({ label: '引用', icon: 'reply', onClick: () => { setQuote({ id: m.id, text: m.text || '', name: mine ? '我' : role.name }); input.focus(); } });
    }
    items.push({ label: '复制', icon: 'copy', onClick: async () => { await copyText(m.text || ''); toast('已复制', { ic: 'check' }); } });
    items.push({ label: '收藏', icon: 'bookmark', onClick: () => collect({ type: 'message', item: m, roleId: role.id, author: mine ? 'me' : role.id, text: m.text || '', sourceAt: m.at }) });
    items.push({ label: '删除', icon: 'trash', danger: true, onClick: async () => {
      if (!(await confirmDialog({ title: '删除这条消息？', text: '只在本机删除，不会撤回。', ok: '删除', danger: true }))) return;
      db.data.messages = db.data.messages.filter(x => x.id !== m.id);
      save();
      renderList();
    } });
    openMenu(g, items, { align: 'right', variant: 'message' });
  }
  body.addEventListener('pointerdown', e => {
    const g = e.target.closest('.v2-msg-group');
    if (!g) return;
    pressEl = g; pressStart = { x: e.clientX, y: e.clientY };
    clearTimeout(pressTimer);
    pressTimer = setTimeout(() => { if (pressEl) openMsgMenu(pressEl); }, 360);
  });
  body.addEventListener('pointermove', e => {
    if (!pressStart) return;
    if (Math.abs(e.clientX - pressStart.x) > 10 || Math.abs(e.clientY - pressStart.y) > 10) clearTimeout(pressTimer);
  });
  body.addEventListener('pointerup', () => { clearTimeout(pressTimer); pressStart = null; });
  body.addEventListener('pointercancel', () => { clearTimeout(pressTimer); pressStart = null; });
  body.addEventListener('contextmenu', e => { if (e.target.closest('.v2-msg-group')) e.preventDefault(); });

  body.addEventListener('click', e => {
    const av = e.target.closest('.msg-avatar');
    if (av) {
      const who = av.dataset.profile;
      go(who === 'me' ? '/profile/me' : '/profile/ta');
      return;
    }
    const im = e.target.closest('[data-full-image]');
    if (im) {
      const src = im.dataset.fullImage || im.querySelector('img')?.src || '';
      if (src) openImageViewer({ src, name: im.dataset.fullName || '' });
    }
  });
  root.querySelector('#btnMenu').addEventListener('click', openDrawer);
  root.querySelector('#btnCall').addEventListener('click', () => go('/call'));

  let edgeX = 0, edgeY = 0, edgeT = 0;
  root.addEventListener('touchstart', e => { const t = e.touches[0]; edgeX = t.clientX; edgeY = t.clientY; edgeT = Date.now(); }, { passive: true });
  root.addEventListener('touchend', e => {
    const t = e.changedTouches[0];
    if (edgeX < 30 && t.clientX - edgeX > 64 && Math.abs(t.clientY - edgeY) < 50 && Date.now() - edgeT < 600) openDrawer();
  }, { passive: true });

  offs.push(bus.on('msg:new', m => {
    if (m.roleId !== role.id) return;
    const stick = atBottom() || m.from === 'me';
    appendMessage(m);
    if (stick) scrollBottom(true);
  }));
  offs.push(bus.on('msg:update', m => {
    if (m.roleId !== role.id) return;
    const group = body.querySelector(`[data-mid="${CSS.escape(String(m.id))}"]`);
    const timeNode = group && group.querySelector('.v2-msg-time');
    if (timeNode) timeNode.innerHTML = `${esc(msgTimeLabel(m.at))}${statusHtml(m)}`;
  }));
  offs.push(bus.on('typing', d => {
    if (d.roleId !== role.id) return;
    // 先量在不在底部，再改高度：提示条展开会让聊天区变矮，量晚了就不准了
    const stick = atBottom();
    paintTyping();
    if (stick) { scrollBottom(); setTimeout(() => { if (stick) scrollBottom(); }, 210); }
  }));
  offs.push(bus.on('ai:toggle', () => {
    renderList({ keepScroll: true });
  }));
  offs.push(bus.on('role:status', r => {
    if (!r || r.id !== role.id) return;
    const el = root.querySelector('.v2-chat-status');
    if (el) el.innerHTML = `<span class="v2-status-dot"></span>${esc(statusText(role))}`;
  }));

  function flushMissedMessages() {
    if (document.hidden) return;
    if (messageFingerprint() === lastMessageFp) return;
    const stick = atBottom();
    renderList({ keepScroll: !stick });
    if (stick) scrollBottom();
  }
  const messageSyncTimer = setInterval(flushMissedMessages, 1000);
  document.addEventListener('visibilitychange', flushMissedMessages);
  window.addEventListener('focus', flushMissedMessages);

  return () => {
    offs.forEach(f => f());
    clearTimeout(pressTimer);
    clearInterval(messageSyncTimer);
    document.removeEventListener('visibilitychange', flushMissedMessages);
    window.removeEventListener('focus', flushMissedMessages);
    try { sessionStorage.setItem(SCROLL_KEY, String(body.scrollTop)); } catch {}
  };
}

function favDate(ms) {
  const d = new Date(ms);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function SendCollectionView(root) {
  const role = activeRole();
  const list = collectionsFor(role.id);
  let selected = list[0]?.id || '';
  root.innerHTML = `<div class="page v2-send-fav-page">
    <header class="appbar">
      <button class="icon-btn flat" id="btnBack" aria-label="返回">${icon('back')}</button>
      <div class="appbar-title grow">发送收藏</div>
    </header>
    <div class="page-body pad v2-send-fav-scroll">
      ${list.length ? `<div class="v2-send-fav-head"><b>选择收藏内容</b><span>单选</span></div>
        <div class="v2-send-fav-list">${list.map(c => {
          const isLetter = c.type === 'letter';
          return `<button class="v2-fav-send-item ${c.id === selected ? 'on' : ''}" data-pick="${esc(c.id)}">
            <span class="v2-fav-radio"></span>
            <span class="v2-fav-send-card">
              <span class="v2-fav-send-top"><span class="v2-fav-type">${icon(c.type === 'letter' ? 'mail' : 'message')}${esc(collectionTypeText(c.type))}</span><span class="v2-fav-author">${esc(c.author === 'me' ? '我写的' : role.name + '写的')}</span></span>
              <b>${esc(isLetter ? (c.title || c.text || '') : (c.text || ''))}</b>
              ${isLetter && c.text ? `<p class="v2-fav-excerpt">${esc(c.text)}</p>` : ''}
              <span class="v2-fav-date">${icon('clock')}收藏于 ${favDate(c.collectedAt)}</span>
            </span>
          </button>`;
        }).join('')}</div>` : emptyState({ ic: 'bookmark', title: '还没有收藏内容', text: '先在消息、信封或留言中收藏，再从这里发送给 TA。' })}
    </div>
    ${list.length ? `<div class="v2-send-fav-foot"><button class="btn green block" id="sendFav">${icon('send')}发送到当前聊天</button></div>` : ''}
  </div>`;
  root.querySelector('#btnBack').onclick = () => back('/home');
  root.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
    selected = b.dataset.pick;
    root.querySelectorAll('[data-pick]').forEach(x => x.classList.toggle('on', x === b));
  });
  const send = root.querySelector('#sendFav');
  if (send) send.onclick = () => {
    const c = list.find(x => x.id === selected);
    if (!c) return;
    sendMessage({
      roleId: role.id, kind: 'text', text: c.text || c.title || '',
      meta: { collection: { id: c.id, type: c.type, title: c.title, author: c.author, text: c.text } },
    });
    back('/home');
  };
  return () => {};
}
