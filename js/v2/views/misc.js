import { db, activeRole, messagesFor, lettersFor, boardFor } from '../store.js';
import { bus } from '../../bus.js';
import { go, back } from '../../router.js';
import { toast, emptyState, avatarHtml } from '../../ui.js';
import { icon } from '../../icons.js';
import { esc, highlight, fmtDateTime, ymd, hm } from '../../util.js';
import { startCall, hangupCall, getCall, setCallMinimized } from '../call-session.js';

export function SearchView(root) {
  const role = activeRole();
  let scope = 'all';
  let kw = '';
  let timer = null;

  root.innerHTML = `<div class="page v2-search-page">
    <header class="appbar">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">搜索当前对话</div>
    </header>
    <div class="v2-search-box"><label class="searchbar">${icon('search')}<input id="searchInput" placeholder="搜索消息、信封、留言" autocomplete="off"></label></div>
    <div class="v2-search-scopes"><button data-scope="all" class="on">全部</button><button data-scope="message">消息</button><button data-scope="letter">信封</button><button data-scope="note">留言</button></div>
    <div class="page-body pad" id="searchResults"></div>
  </div>`;
  const input = root.querySelector('#searchInput');
  const box = root.querySelector('#searchResults');
  root.querySelector('#btnBack').onclick = () => back('/home');
  root.querySelectorAll('[data-scope]').forEach(b => b.onclick = () => {
    scope = b.dataset.scope; root.querySelectorAll('[data-scope]').forEach(x => x.classList.toggle('on', x === b)); render();
  });
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { kw = input.value.trim(); render(); }, 220);
  });

  function collect() {
    const out = [];
    if (scope === 'all' || scope === 'message') {
      messagesFor(role.id).forEach(m => {
        if (m.kind === 'system' || m.kind === 'action') return;
        if (!(m.text || '').trim()) return;
        out.push({ type: 'message', id: m.id, text: m.text, at: m.at, from: m.from === 'me' ? '我' : role.name, title: '' });
      });
    }
    if (scope === 'all' || scope === 'letter') {
      lettersFor(role.id).forEach(l => {
        out.push({ type: 'letter', id: l.id, text: (l.title ? l.title + ' · ' : '') + (l.body || ''), at: l.at, from: l.direction === 'in' ? '来自 ' + role.name : '寄给 ' + role.name, title: l.title || '' });
      });
    }
    if (scope === 'all' || scope === 'note') {
      boardFor(role.id).forEach(n => {
        out.push({ type: 'note', id: n.id, text: n.text || '', at: n.at, from: n.author === 'me' ? '我' : role.name, title: '' });
      });
    }
    return out.sort((a, b) => b.at - a.at);
  }

  function render() {
    if (!kw) {
      box.innerHTML = emptyState({ ic: 'search', title: '找一句话', text: `只搜索当前角色「${esc(role.name)}」的消息、信封和留言。` });
      return;
    }
    const k = kw.toLowerCase();
    const items = collect().filter(x => x.text.toLowerCase().includes(k));
    if (!items.length) {
      box.innerHTML = emptyState({ ic: 'search', title: `没有找到「${esc(kw)}」`, text: '换个关键词，或者切换搜索范围试试。' });
      return;
    }
    const label = { message: '消息', letter: '信封', note: '留言' };
    box.innerHTML = `<div class="v2-search-count">找到 ${items.length} 条 · 点开跳到原文</div>${items.slice(0, 80).map(i => `<button class="v2-search-result" data-id="${esc(i.id)}" data-type="${i.type}">
      <div class="v2-search-meta"><span class="tag blue">${label[i.type]}</span><span>${esc(fmtDateTime(i.at))}</span><span>${esc(i.from)}</span></div>
      <div class="v2-search-text">${highlight(i.text, kw)}</div>
    </button>`).join('')}`;
    box.querySelectorAll('.v2-search-result').forEach(b => b.onclick = () => {
      if (b.dataset.type === 'note') go('/board?note=' + encodeURIComponent(b.dataset.id));
      else if (b.dataset.type === 'letter') go('/letter/' + b.dataset.id);
      else { sessionStorage.setItem('clip.focus', b.dataset.id); go('/home'); }
    });
  }
  render();
  input.focus();
  return () => clearTimeout(timer);
}

export function CallView(root) {
  const role = activeRole();
  if (!getCall()) startCall(role.id);
  let off = null;
  let backTimer = null;

  function draw(state) {
    const st = state || getCall();
    if (!st) {
      root.innerHTML = `<div class="v2-call-page"><div class="v2-call-top"><div class="v2-call-name">${esc(role.name)}</div><div class="v2-call-status">已结束</div></div></div>`;
      return;
    }
    const r = { ...role };
    const sec = st.seconds || 0;
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    const status = st.state === 'calling' ? '正在呼叫…' : st.state === 'connected' ? `${mm}:${ss}` : st.state === 'incoming' ? '来电' : st.state === 'rejected' ? '对方拒绝了通话' : st.state === 'missed' ? '未接听' : st.state === 'cancelled' ? '已取消' : '通话结束';
    const sub = st.state === 'calling' ? '等待对方接听，通话内容不会自动录音' : st.state === 'connected' ? '正在通话' : st.state === 'incoming' ? '接听或拒接这通来电' : '';
    const endLabel = st.state === 'calling' ? '取消呼叫' : '结束通话';
    root.innerHTML = `<div class="v2-call-page">
      <div class="v2-call-top">
        <button class="v2-call-min" id="callMin" aria-label="收起">${icon('minus')}</button>
        <div class="v2-call-kind">语音通话</div>
      </div>
      <div class="v2-call-center">
        ${avatarHtml(r, 'v2-call-avatar')}
        <div class="v2-call-name">${esc(r.name)}</div>
        <div class="v2-call-status ${st.state === 'connected' ? 'live' : ''}">${esc(status)}</div>
        <div class="v2-call-sub">${esc(sub)}</div>
      </div>
      <div class="v2-call-bottom">
        <button class="v2-call-hang" id="callHang" aria-label="${esc(endLabel)}">${icon('phone')}</button>
        <div class="v2-call-endlabel">${esc(endLabel)}</div>
      </div>
    </div>`;
    root.querySelector('#callMin').onclick = () => { setCallMinimized(true); back('/home'); };
    root.querySelector('#callHang').onclick = () => { hangupCall(); };
    if (['rejected', 'missed', 'ended', 'cancelled'].includes(st.state) && !backTimer) {
      backTimer = setTimeout(() => { if (location.hash.includes('/call')) back('/home'); }, 1100);
    }
  }
  off = bus.on('call:state', s => draw(s));
  draw(getCall());
  return () => {
    if (off) off();
    clearTimeout(backTimer);
  };
}
