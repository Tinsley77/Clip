import {
  db, save, activeRole, displayRole, boardFor, getBoardEntry, addBoardEntry, markBoardRead, boardDraft, setBoardDraft,
  mainCards,
} from '../store.js';
import { go, back } from '../../router.js';
import { toast, openSheet, confirmDialog, emptyState, openImageViewer, avatarHtml } from '../../ui.js';
import { icon, iconFill } from '../../icons.js';
import { esc, ymd, hm, fmtDateCN, startOfDay, highlight } from '../../util.js';
import { pickImages, collect, findCollection, renderImages } from './shared.js';

const WEEK = ['一', '二', '三', '四', '五', '六', '日'];
// 本次启动后第一次打开留言板时，日期一律回到当天；之后的切换照旧保留
let boardOpenedThisSession = false;

function startOfWeekMon(d) {
  const x = startOfDay(d);
  const w = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - w);
  return x;
}
function weekOfMonth(d) {
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  return Math.floor((d.getDate() + offset - 1) / 7) + 1;
}
function dateLabel(msOrDate) {
  const d = new Date(msOrDate);
  const today = ymd(new Date());
  const day = ymd(d);
  if (day === today) return '今天';
  const y = new Date(); y.setDate(y.getDate() - 1);
  if (day === ymd(y)) return '昨天';
  return fmtDateCN(day);
}
function authorOf(note) {
  return note.author === 'me' ? { ...db.data.profile, id: 'me' } : displayRole(note.author);
}
function noteAuthorName(note) {
  return note.author === 'me' ? db.data.profile.name : displayRole(note.author).name;
}

function renderImagesBlock(images = []) {
  const list = (images || []).filter(Boolean);
  if (!list.length) return '';
  return `<div class="v2-note-images">${list.map(src => `<button class="v2-note-img" data-full-image><img src="${esc(src)}" alt="留言图片" loading="lazy" decoding="async"></button>`).join('')}</div>`;
}

function noteCard(n, keyword = '') {
  const person = authorOf(n);
  const mine = n.author === 'me';
  return `<article class="v2-note ${mine ? 'me' : ''}" data-note="${esc(n.id)}">
    <div class="v2-note-side">${avatarHtml(person, 'sm')}</div>
    <div class="v2-note-main">
      <div class="v2-note-bubble">
        ${n.text ? `<div class="v2-note-text">${keyword ? highlight(n.text, keyword) : esc(n.text)}</div>` : ''}
        ${renderImagesBlock(n.images)}
      </div>
      <div class="v2-note-meta"><span>${esc(n.time || hm(new Date(n.at)))}</span></div>
    </div>
  </article>`;
}

function calendarHtml(roleId, selected, expanded, notes) {
  const sel = new Date(selected + 'T12:00:00');
  const y = sel.getFullYear(), m = sel.getMonth();
  const counts = {};
  notes.forEach(n => { counts[n.date] = (counts[n.date] || 0) + 1; });
  const monthLabel = `${y}年${m + 1}月`;
  const sub = expanded ? (y === new Date().getFullYear() && m === new Date().getMonth() ? '本月' : '按月') : `第${weekOfMonth(sel)}周`;
  const start = expanded ? new Date(y, m, 1) : startOfWeekMon(sel);
  const cells = [];
  if (expanded) {
    const firstMon = startOfWeekMon(new Date(y, m, 1));
    for (let i = 0; i < 42; i++) {
      const d = new Date(firstMon); d.setDate(d.getDate() + i);
      cells.push(d);
    }
  } else {
    for (let i = 0; i < 7; i++) { const d = new Date(start); d.setDate(d.getDate() + i); cells.push(d); }
  }
  return `<div class="v2-calendar ${expanded ? 'expanded' : ''}">
    <div class="v2-cal-head">
      <div class="v2-cal-title">${monthLabel} <span>${sub}</span></div>
      <div class="v2-cal-nav">
        <button data-cal="prev" aria-label="上个月">${icon('left')}</button>
        <button data-cal="next" aria-label="下个月">${icon('right')}</button>
      </div>
    </div>
    <div class="v2-cal-week">${WEEK.map(w => `<span>${w}</span>`).join('')}</div>
    <div class="v2-cal-grid">${cells.map(d => {
      const key = ymd(d);
      const out = d.getMonth() !== m;
      const isSel = key === selected;
      const count = counts[key] || 0;
      return `<button class="v2-cal-day ${out ? 'out' : ''} ${isSel ? 'on' : ''}" data-cal-day="${key}">
        <span>${d.getDate()}</span>${count ? `<i class="v2-cal-dot"></i>` : ''}
      </button>`;
    }).join('')}</div>
    <button class="v2-cal-toggle" data-cal="toggle">${expanded ? '收起' : '展开'}${icon(expanded ? 'up' : 'down')}</button>
  </div>`;
}

export default function Board(root, ctx) {
  const role = activeRole();
  const todayStr = ymd(new Date());
  // 首次打开默认当天日期，不沿用上次浏览留下的 selectedDate
  let selected = boardOpenedThisSession ? (db.data.board.meta.selectedDate || todayStr) : todayStr;
  if (!boardOpenedThisSession) {
    boardOpenedThisSession = true;
    db.data.board.meta.selectedDate = todayStr;
  }
  let expanded = !!db.data.board.meta.monthExpanded;
  let dayFilter = !!db.data.board.meta.dayFilter;
  let keyword = '';
  markBoardRead(role.id);

  root.innerHTML = `<div class="page v2-board-page">
    <header class="appbar v2-board-appbar">
      <button class="icon-btn flat" id="btnBack" aria-label="返回">${icon('back')}</button>
      <div class="appbar-title grow">留言板</div>
    </header>
    <div class="v2-board-search"><button class="searchbar v2-board-search-btn" id="openBoardSearch">${icon('search')}<span>搜索留言内容</span></button></div>
    <div class="v2-board-scroll" id="boardScroll">
      <div id="calendarHost"></div>
      <div class="v2-board-bar">
        <div class="v2-board-count" id="boardCount"></div>
        <div class="v2-seg"><button data-filter="all" class="${!dayFilter ? 'on' : ''}">全部</button><button data-filter="day" class="${dayFilter ? 'on' : ''}">当天</button></div>
      </div>
      <div id="noteList"></div>
    </div>
    <button class="v2-fab" id="btnAdd" aria-label="写留言">${icon('plus')}</button>
  </div>`;

  const scroll = root.querySelector('#boardScroll');
  const list = root.querySelector('#noteList');
  const calHost = root.querySelector('#calendarHost');
  const countEl = root.querySelector('#boardCount');

  function allNotes() { return boardFor(role.id); }
  function filtered() {
    let items = allNotes();
    if (keyword.trim()) {
      const k = keyword.trim().toLowerCase();
      items = items.filter(n => (n.text || '').toLowerCase().includes(k));
    } else if (dayFilter) {
      items = items.filter(n => n.date === selected);
    }
    return items;
  }

  function drawCalendar() {
    const notes = allNotes();
    calHost.innerHTML = calendarHtml(role.id, selected, expanded, notes);
    const c = calHost.querySelector('.v2-calendar');
    c.querySelectorAll('[data-cal]').forEach(b => b.onclick = () => {
      const k = b.dataset.cal;
      if (k === 'toggle') {
        expanded = !expanded;
        db.data.board.meta.monthExpanded = expanded; save();
      } else if (k === 'prev' || k === 'next') {
        const d = new Date(selected + 'T12:00:00');
        d.setMonth(d.getMonth() + (k === 'next' ? 1 : -1));
        selected = ymd(d);
        db.data.board.meta.selectedDate = selected; save();
        dayFilter = true;
        db.data.board.meta.dayFilter = true; save();
      }
      draw();
    });
    c.querySelectorAll('[data-cal-day]').forEach(b => b.onclick = () => {
      selected = b.dataset.calDay;
      dayFilter = true;
      db.data.board.meta.selectedDate = selected;
      db.data.board.meta.dayFilter = true;
      save();
      draw();
    });
  }

  function drawList() {
    const items = filtered();
    countEl.textContent = dayFilter && !keyword.trim()
      ? `${dateLabel(selected + 'T12:00:00')} · ${items.length} 条`
      : `全部留言 · ${items.length} 条`;
    if (!items.length) {
      list.innerHTML = emptyState({
        ic: 'message', title: keyword.trim() ? '没有找到' : '还没有留言',
        text: keyword.trim() ? '换个关键词试试。' : '写一条留言，或者等 TA 的第一条。',
        action: keyword.trim() ? '' : '<button class="btn primary" id="emptyWrite">写留言</button>',
      });
      const w = list.querySelector('#emptyWrite');
      if (w) w.onclick = () => go('/board/write');
      return;
    }
    const groups = {};
    items.forEach(n => { (groups[n.date] = groups[n.date] || []).push(n); });
    const days = Object.keys(groups).sort((a, b) => b.localeCompare(a));
    list.innerHTML = days.map(day => `<section class="v2-note-day">
      <div class="v2-note-daytitle"><span>${esc(dateLabel(day + 'T12:00:00'))} · ${esc(day.slice(5).replace('-', '月'))}日</span></div>
      ${groups[day].sort((a, b) => b.at - a.at).map(noteCard).join('')}
    </section>`).join('');
  }

  function draw() {
    drawCalendar();
    drawList();
    scroll.querySelectorAll('[data-filter]').forEach(b => b.classList.toggle('on', b.dataset.filter === (dayFilter ? 'day' : 'all')));
  }

  function openNote(id) {
    const n = getBoardEntry(id);
    if (!n) return;
    const p = authorOf(n);
    let noteCollected = !!findCollection({ type: 'note', sourceId: n.id, roleId: role.id });
    const api = openSheet({
      title: '留言详情',
      body: `<div class="v2-note-detail">
        <div class="v2-note-detail-date"><span>${esc(fmtDateCN(n.date))} · ${esc(n.time)}</span><button class="v2-note-collect${noteCollected ? ' is-collected' : ''}" id="noteCollect" aria-label="${noteCollected ? '已收藏' : '收藏'}">${noteCollected ? iconFill('bookmark') : icon('bookmark')}</button></div>
        <div class="v2-note-detail-head">${avatarHtml(p, 'sm')}<b>${esc(n.author === 'me' ? '我的留言' : p.name + '的留言')}</b></div>
        <div class="v2-paper">
          ${n.text ? `<div class="v2-note-detail-text">${esc(n.text)}</div>` : ''}
          ${renderImagesBlock(n.images)}
        </div>
        <div class="v2-note-detail-actions">
          <button class="btn danger" id="noteDelete">${icon('trash')}删除</button>
          <button class="btn green" id="noteEdit">编辑留言</button>
        </div>
      </div>`,
      onMount(a) {
        a.body.querySelector('#noteCollect').onclick = () => {
          const existed = noteCollected;
          collect({ type: 'note', item: n, roleId: role.id, author: n.author, text: n.text || '', sourceAt: n.at });
          if (!existed) {
            noteCollected = true;
            const btn = a.body.querySelector('#noteCollect');
            btn.classList.add('is-collected');
            btn.setAttribute('aria-label', '已收藏');
            btn.innerHTML = iconFill('bookmark');
          }
        };
        a.body.querySelector('#noteDelete').onclick = async () => {
          if (!(await confirmDialog({ title: '删除这条留言？', text: '删除后不可恢复，这条留言中的图片也会一并移除。', ok: '确认删除', danger: true }))) return;
          db.data.board.entries = db.data.board.entries.filter(x => x.id !== n.id);
          save(); a.close(() => draw());
        };
        a.body.querySelector('#noteEdit').onclick = () => { a.close(() => go('/board/edit/' + n.id)); };
      },
    });
    api.body.querySelectorAll('[data-full-image]').forEach(b => b.onclick = () => {
      const src = b.dataset.fullImage || b.querySelector('img')?.src || '';
      if (src) openImageViewer({ src, name: '留言图片' });
    });
  }

  function bind() {
    root.querySelector('#btnBack').onclick = () => back('/home');
    root.querySelector('#openBoardSearch').onclick = () => go('/board/search');
    root.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => {
      dayFilter = b.dataset.filter === 'day'; db.data.board.meta.dayFilter = dayFilter; save(); draw();
    });
    root.querySelector('#btnAdd').onclick = () => go('/board/write');
    list.addEventListener('click', e => {
      const im = e.target.closest('[data-full-image]');
      if (im) {
        const src = im.dataset.fullImage || im.querySelector('img')?.src || '';
        if (src) { e.stopPropagation(); openImageViewer({ src, name: '留言图片' }); }
        return;
      }
      const note = e.target.closest('[data-note]'); if (note) openNote(note.dataset.note);
    });
  }

  draw();
  bind();
  if (ctx?.query?.note) setTimeout(() => openNote(ctx.query.note), 80);
  return () => {};
}

export function BoardSearchView(root) {
  const role = activeRole();
  let keyword = '';
  root.innerHTML = `<div class="page v2-board-page">
    <header class="appbar">
      <button class="icon-btn flat" id="btnBack" aria-label="返回">${icon('back')}</button>
      <div class="appbar-title grow">搜索留言</div>
    </header>
    <div class="v2-board-search">
      <div class="searchbar v2-searchbar-wrap">${icon('search')}<input id="searchBoardInput" placeholder="搜索留言内容" autocomplete="off"><button class="v2-search-cancel" id="searchCancel">取消</button></div>
    </div>
    <div class="v2-board-scroll v2-board-search-scroll" id="searchScroll"><div id="searchBody"></div></div>
  </div>`;
  const input = root.querySelector('#searchBoardInput');
  const body = root.querySelector('#searchBody');
  const draw = () => {
    const kw = keyword.trim();
    if (!kw) {
      body.innerHTML = `<div class="v2-search-hint">输入关键词，搜索当前角色的留言内容。</div>`;
      return;
    }
    const notes = boardFor(role.id).filter(n => (n.text || '').toLowerCase().includes(kw.toLowerCase())).sort((a, b) => b.at - a.at);
    if (!notes.length) {
      body.innerHTML = emptyState({ ic: 'search', title: '没有找到相关留言', text: '换个关键词试试。' });
      return;
    }
    const groups = {};
    notes.forEach(n => { (groups[n.date] = groups[n.date] || []).push(n); });
    const days = Object.keys(groups).sort((a, b) => b.localeCompare(a));
    body.innerHTML = `<div class="v2-search-count"><b>找到 ${notes.length} 条相关留言</b><span>按时间倒序</span></div>
      ${days.map(day => {
        const d = new Date(day + 'T12:00:00');
        const label = `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
        return `<section class="v2-search-day"><div class="v2-search-date"><span>${label}</span></div>${groups[day].sort((a, b) => b.at - a.at).map(n => noteCard(n, kw)).join('')}</section>`;
      }).join('')}`;
  };
  root.querySelector('#btnBack').onclick = () => back('/board');
  root.querySelector('#searchCancel').onclick = () => back('/board');
  input.addEventListener('input', e => { keyword = e.target.value; draw(); });
  body.addEventListener('click', e => {
    const im = e.target.closest('[data-full-image]');
    if (im) {
      const src = im.dataset.fullImage || im.querySelector('img')?.src || '';
      if (src) { e.stopPropagation(); openImageViewer({ src, name: '留言图片' }); }
      return;
    }
    const note = e.target.closest('[data-note]');
    if (note) go('/board?note=' + encodeURIComponent(note.dataset.note));
  });
  draw();
  setTimeout(() => input.focus(), 60);
  return () => {};
}

function boardForm(root, existing) {
  const role = activeRole();
  const isEdit = !!existing;
  let images = Array.isArray(existing?.images) ? existing.images.slice() : [];
  const draft = !isEdit ? boardDraft(role.id) : null;
  let date = existing?.date || draft?.date || ymd(new Date());
  let time = existing?.time || draft?.time || hm(new Date());
  let text = existing?.text || draft?.text || '';
  if (draft?.images && !isEdit) images = draft.images.slice();

  root.innerHTML = `<div class="page v2-write-page ${isEdit ? 'is-edit' : ''}">
    <header class="appbar">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">${isEdit ? '编辑留言' : '写留言'}</div>
      ${isEdit ? '<button class="pill sm green" id="btnTopSave">保存</button>' : '<button class="pill sm" id="btnDraft">草稿</button>'}
    </header>
    <div class="page-body pad">
      <div class="v2-field-head"><span>留言内容</span><span id="charCount">${text.length} / 500</span></div>
      <textarea class="textarea v2-note-input" id="noteText" maxlength="500" placeholder="写点想留下的内容...">${esc(text)}</textarea>
      <div class="v2-write-tools">
        <button class="btn sm" id="btnAddImage">${icon('image')}添加图片</button>
        <button class="btn sm" id="btnAddCard">${icon('plus')}添加字卡</button>
      </div>
      <div class="v2-write-images">
        <div class="v2-field-head" id="imageHead" hidden><span>已添加图片</span><span id="imageCount"></span></div>
        <div id="imageList"></div>
        <button class="v2-write-photo" id="btnPhotoCard" type="button">
          <span class="v2-write-photo-thumb">${icon('image')}</span>
          <span class="v2-write-photo-text"><b>可添加一张现场照片</b><small>支持 JPG、PNG，最多 9 张</small></span>
        </button>
      </div>
      <div class="v2-write-section">
        <div class="v2-field-head"><span>留言时间</span><span>${isEdit ? '修改后按新时间归档' : '用于日期筛选'}</span></div>
        <div class="v2-picker-card">
          <label class="v2-picker-row">
            <span class="v2-picker-ico">${icon('calendar')}</span><b>留言日期</b>
            <span class="v2-picker-value" id="noteDateText"></span>
            <span class="v2-picker-chev">${icon('right')}</span>
            <input type="date" id="noteDate" value="${esc(date)}" aria-label="留言日期">
          </label>
          <label class="v2-picker-row">
            <span class="v2-picker-ico">${icon('clock')}</span><b>具体时间</b>
            <span class="v2-picker-value" id="noteTimeText"></span>
            <span class="v2-picker-chev">${icon('right')}</span>
            <input type="time" id="noteTime" value="${esc(time)}" aria-label="留言时间">
          </label>
        </div>
      </div>
      <div class="v2-info-box">${icon('info')} ${isEdit ? '编辑只修改这条留言，不会影响其他日期或聊天页中的即时消息。' : '留言不会触发即时回复。TA会按照聊天设置中的时间与节奏，自由查看并回应。'}</div>
      <button class="btn green block v2-write-submit" id="btnSubmit">${isEdit ? '保存修改' : '写入留言'}</button>
    </div>
  </div>`;

  const ta = root.querySelector('#noteText');
  const imgList = root.querySelector('#imageList');
  const imageHead = root.querySelector('#imageHead');
  const imageCount = root.querySelector('#imageCount');
  const photoCard = root.querySelector('#btnPhotoCard');
  const dateText = root.querySelector('#noteDateText');
  const timeText = root.querySelector('#noteTimeText');
  const dateInput = root.querySelector('#noteDate');
  const timeInput = root.querySelector('#noteTime');
  const fmtPickerDate = value => {
    const parts = String(value || '').split('-');
    if (parts.length !== 3) return value || '';
    return `${Number(parts[0])} 年 ${Number(parts[1])} 月 ${Number(parts[2])} 日`;
  };
  const syncPickerText = () => {
    dateText.textContent = fmtPickerDate(date);
    timeText.textContent = time || '';
  };
  const saveDraft = () => {
    if (isEdit) return;
    setBoardDraft(role.id, { text: ta.value, images, date, time });
  };
  const drawImages = () => {
    imageHead.hidden = !images.length;
    imageCount.textContent = `${images.length} 张`;
    photoCard.hidden = !!images.length;
    imgList.innerHTML = images.map((src, i) => `<div class="v2-write-img-card">
      <img src="${esc(src)}" alt="现场照片">
      <div class="v2-write-img-meta"><b>现场照片 ${i + 1}</b><span>保留原图，可重新选择或移除</span></div>
      <button class="v2-write-img-remove" data-rmimg="${i}" aria-label="移除图片">${icon('close')}</button>
    </div>`).join('');
  };
  const addImages = async () => {
    const picked = await pickImages({ max: 9 - images.length });
    images = images.concat(picked).slice(0, 9);
    drawImages(); saveDraft();
  };
  const refresh = () => {
    root.querySelector('#charCount').textContent = `${ta.value.length} / 500`;
    saveDraft();
  };
  ta.addEventListener('input', refresh);
  root.querySelector('#btnAddImage').onclick = addImages;
  photoCard.onclick = addImages;
  imgList.addEventListener('click', e => {
    const b = e.target.closest('[data-rmimg]'); if (!b) return;
    images.splice(+b.dataset.rmimg, 1); drawImages(); saveDraft();
  });
  root.querySelector('#btnBack').onclick = () => back('/board');
  dateInput.onchange = e => { date = e.target.value; syncPickerText(); saveDraft(); };
  timeInput.onchange = e => { time = e.target.value; syncPickerText(); saveDraft(); };
  drawImages();
  syncPickerText();
  const submit = () => {
    const textValue = ta.value.trim();
    if (!textValue && !images.length) { toast('写点什么再留言吧', { ic: 'info' }); return; }
    if (isEdit) {
      existing.text = textValue; existing.images = images; existing.date = date; existing.time = time;
      const [Y, M, D] = date.split('-').map(Number); const [hh, mm] = time.split(':').map(Number);
      existing.at = new Date(Y, M - 1, D, hh, mm).getTime();
      save(); toast('留言已保存', { ic: 'check' }); back('/board');
    } else {
      addBoardEntry({ roleId: role.id, author: 'me', text: textValue, images, date, time, source: 'user' });
      setBoardDraft(role.id, null);
      toast('已写入留言', { ic: 'check' }); back('/board');
    }
  };
  root.querySelector('#btnSubmit').onclick = submit;
  const topSave = root.querySelector('#btnTopSave');
  if (topSave) topSave.onclick = submit;
  const draftBtn = root.querySelector('#btnDraft');
  if (draftBtn) draftBtn.onclick = () => { saveDraft(); toast('草稿已保存', { ic: 'check' }); };
  const addCard = root.querySelector('#btnAddCard');
  if (addCard) addCard.onclick = () => {
    const cards = mainCards();
    if (!cards.length) { toast('主字卡为空', { ic: 'info' }); return; }
    openSheet({
      title: '添加字卡',
      body: `<div class="sheet-actions">${cards.slice(0, 100).map(c => `<button class="act" data-cardtext="${esc(c.text)}">${esc(c.text)}</button>`).join('')}</div>`,
      onMount(a) {
        a.body.querySelectorAll('[data-cardtext]').forEach(b => b.onclick = () => {
          ta.value = (ta.value.trim() ? ta.value.trim() + ' ' : '') + b.dataset.cardtext;
          refresh(); a.close();
        });
      },
    });
  };
}
export function BoardWriteView(root) { boardForm(root, null); return () => {}; }
export function BoardEditView(root, ctx) {
  const note = getBoardEntry(ctx.params.id);
  if (!note) { toast('这条留言不见了', { ic: 'info' }); back('/board'); return () => {}; }
  boardForm(root, note); return () => {};
}
export function NoteRedirect(root, ctx) { go('/board?note=' + encodeURIComponent(ctx.params.id), { replace: true }); return () => {}; }
