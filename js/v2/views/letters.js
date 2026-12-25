import {
  db, save, activeRole, displayRole, lettersFor, getLetter, markLettersRead, emojiCards, mainCards, actionCards, stickerCards, addRecentCard,
} from '../store.js';
import { sendLetter } from '../engine.js';
import { go, back } from '../../router.js';
import { toast, openSheet, confirmDialog, emptyState, openImageViewer, avatarHtml, autoGrow } from '../../ui.js';
import { icon, iconFill } from '../../icons.js';
import { esc, ymd, hm, fmtDateTime } from '../../util.js';
import { pickImages, collect, findCollection, renderImages } from './shared.js';

let composeDraft = null;

function letterAuthor(l, role) {
  return l.direction === 'in' ? role : { ...db.data.profile };
}

function monthDayWeek(value) {
  const d = new Date(value);
  const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
  return `${d.getMonth() + 1}月${d.getDate()}日 · ${week}`;
}

function letterListDate(value) {
  const d = new Date(value);
  const now = new Date();
  if (ymd(d) === ymd(now)) return `今天 ${hm(d)}`;
  if (d.getFullYear() === now.getFullYear()) return `${d.getMonth() + 1} 月 ${String(d.getDate()).padStart(2, '0')} 日`;
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
}

function originText(letter) {
  const body = String(letter.body || '').replace(/\s+/g, ' ').trim();
  return [letter.title || '', body].filter(Boolean).join('，').slice(0, 80);
}

function letterCard(l, role) {
  const who = l.direction === 'in' ? role : { ...db.data.profile };
  const name = l.direction === 'in' ? `${role.name}写给我` : `我写给${role.name}`;
  const hasImg = (l.images || []).length;
  return `<button class="v2-letter-card" data-letter="${esc(l.id)}">
    <div class="v2-letter-top">
      ${avatarHtml(who, 'sm')}
      <div class="v2-letter-who"><b>${esc(name)}</b><span>${esc(letterListDate(l.at))}</span></div>
      ${l.direction === 'in' && !l.read ? `<i class="v2-unread-dot"></i>` : `<span class="v2-letter-chev">${icon('right')}</span>`}
    </div>
    <div class="v2-letter-title">${esc(l.title || '无题')}</div>
    <div class="v2-letter-excerpt">${esc((l.body || '').replace(/\s+/g, ' ').slice(0, 84))}</div>
    <div class="v2-letter-meta"><span>${hasImg ? `含 ${hasImg} 张照片` : '文字信件'}</span><span class="v2-letter-pill ${l.direction === 'in' && !l.read ? 'unread' : ''}">${l.direction === 'out' ? '已写入信封' : (l.read ? '已读' : '未读')}</span></div>
  </button>`;
}

export function LettersView(root, ctx) {
  const role = activeRole();
  let tab = ['in', 'out'].includes(ctx.query.tab) ? ctx.query.tab : 'in';
  let readTimer = null;

  root.innerHTML = `<div class="page v2-letters-page">
    <header class="appbar v2-letter-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">信封</div>
    </header>
    <div class="v2-seg v2-letter-tabs">
      <button data-tab="out">写信</button><button data-tab="in">收信</button>
    </div>
    <div class="v2-letters-scroll" id="letterScroll">
      <div class="v2-letter-sub"><span id="letterSub"></span><span id="letterSort"></span></div>
      <div id="letterList"></div>
    </div>
    <button class="v2-letter-compose-btn" id="btnCompose"><span>写一封信</span></button>
  </div>`;

  const scroll = root.querySelector('#letterScroll');
  const list = root.querySelector('#letterList');
  const sub = root.querySelector('#letterSub');

  function draw() {
    root.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    const items = lettersFor(role.id).filter(l => l.direction === (tab === 'in' ? 'in' : 'out'));
    sub.textContent = tab === 'in' ? '最近收到' : '最近写下';
    root.querySelector('#letterSort').textContent = tab === 'in' ? '按收信时间排序' : '按时间排序';
    root.querySelector('#btnCompose').hidden = tab !== 'out';
    list.innerHTML = items.length ? items.map(l => letterCard(l, role)).join('') : emptyState({
      ic: 'mail', title: tab === 'in' ? '还没有收到信' : '还没有写过信',
      text: tab === 'in' ? '等 TA 写来，或者先寄一封。' : '写一封长信，把想说的话慢慢说完。',
      action:'',
    });
  
    list.querySelectorAll('[data-letter]').forEach(b => b.onclick = () => go('/letter/' + b.dataset.letter));
  }

  root.querySelector('#btnBack').onclick = () => back('/home');
  root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; draw(); });
  root.querySelector('#btnCompose').onclick = () => go('/compose');
  draw();
  clearTimeout(readTimer);
  if (tab === 'in') readTimer = setTimeout(() => {
    const before = lettersFor(role.id).filter(l => l.direction === 'in' && !l.read).length;
    markLettersRead(role.id);
    if (before) draw();
  }, 1600);
  return () => clearTimeout(readTimer);
}

export function ComposeView(root, ctx) {
  const role = activeRole();
  const replyTo = ctx.query.replyTo ? getLetter(ctx.query.replyTo) : null;
  const draft = composeDraft && composeDraft.roleId === role.id && composeDraft.replyToId === (replyTo?.id || null) ? composeDraft : null;
  let images = draft?.images?.slice() || [];
  let sending = false;

  root.innerHTML = `<div class="page v2-compose-page">
    <header class="appbar v2-letter-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">写信</div>
      <button class="v2-top-link" id="btnDone">完成</button>
    </header>
    <div class="page-body pad v2-compose-scroll">
      <div class="v2-compose-writer">
        ${avatarHtml({ ...db.data.profile }, '')}
        <div><div class="v2-compose-label">写信人</div><div class="v2-compose-name">${esc(db.data.profile.name)}</div><div class="v2-compose-sub">写给${esc(role.name)} · ${esc(letterListDate(new Date()))}</div></div>
      </div>
      ${replyTo ? `<div class="v2-origin-quote"><div class="v2-origin-label">回复${esc(role.name)}的来信</div><div class="v2-origin-text">“${esc(originText(replyTo))}”</div></div>` : ''}
      <div class="v2-letter-paper">
        <div class="v2-letter-date">${esc(monthDayWeek(new Date()))}</div>
        <input class="v2-letter-title-input" id="letterTitle" maxlength="80" placeholder="给这封信起个标题" value="${esc(replyTo ? '' : '')}">
        <textarea class="v2-letter-body-input" id="letterBody" maxlength="800" placeholder="这周过得怎么样？慢慢写，不着急。"></textarea>
        <div id="composeImages"></div>
        <div class="v2-letter-sign">—— ${esc(db.data.profile.name)}</div>
        <div class="v2-letter-count"><span id="letterCount">0 / 800</span></div>
      </div>
      <div class="v2-compose-tools">
        <button data-tool="photo">${icon('image')}<span>照片</span></button>
        <button data-tool="camera">${icon('camera')}<span>拍照</span></button>
        <button data-tool="emoji">${icon('smile')}<span>表情</span></button>
      </div>
    </div>
  </div>`;

  const body = root.querySelector('#letterBody');
  const title = root.querySelector('#letterTitle');
  const count = root.querySelector('#letterCount');
  const imgHost = root.querySelector('#composeImages');
  if (draft) { title.value = draft.title || ''; body.value = draft.body || ''; }
  const refresh = () => {
    count.textContent = `${body.value.length} / 800`;
    imgHost.innerHTML = images.map((src, i) => `<div class="v2-letter-img"><img src="${esc(src)}" alt="照片"><button data-rm="${i}">${icon('close')}</button></div>`).join('');
  };
  body.addEventListener('input', refresh);
  root.querySelector('#btnBack').onclick = () => { composeDraft = null; back('/letters'); };
  root.querySelector('#btnDone').onclick = () => {
    if (sending) return;
    const t = title.value.trim();
    const b = body.value.trim();
    if (!b) { toast('写点内容再寄出吧', { ic: 'info' }); return; }
    sending = true;
    if (!mainCards().length) toast('主字卡为空，TA 的回信可能无法生成', { ic: 'info', ms: 3000 });
    const l = sendLetter({
      roleId: role.id, title: t || `写给${role.name}`, body: b, images: images.slice(),
      sign: db.data.profile.name, replyToId: replyTo?.id || null,
    });
    toast('已寄出', { ic: 'check' });
    composeDraft = null;
    go('/letter/' + l.id, { replace: true });
  };
  root.querySelectorAll('[data-tool]').forEach(b => b.onclick = async () => {
    if (b.dataset.tool === 'emoji') {
      const tabs = ['最近', '动作词', '表情包', 'Emoji'];
      let tab = '最近';
      const recent = () => {
        const ids = db.data.ui.recentCards || [];
        return ids.map(id => db.data.wordCards.find(c => c.id === id && !c.blocked)).filter(Boolean);
      };
      const insertText = (text) => {
        const start = body.selectionStart || body.value.length;
        const end = body.selectionEnd || body.value.length;
        body.value = body.value.slice(0, start) + text + body.value.slice(end);
        body.focus(); body.selectionStart = body.selectionEnd = start + text.length;
        refresh();
      };
      openSheet({
        title: '表情',
        className: 'v2-letter-emoji-sheet',
        headExtra: `<span class="v2-insert-note">插入到当前信件</span>`,
        body: `<div class="v2-panel-tabs">${tabs.map(t => `<button class="${t === tab ? 'on' : ''}" data-tab="${t}">${t}</button>`).join('')}</div>
          <div class="v2-emoji-picker" id="letterEmojiGrid"></div>
          <div class="v2-letter-emoji-note">选择后插入光标位置，不会单独发送。</div>`,
        onMount(a) {
          const grid = a.body.querySelector('#letterEmojiGrid');
          const drawTab = name => {
            tab = name;
            a.body.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x.dataset.tab === name));
            let items = [];
            if (name === '最近') {
              items = recent().filter(c => c.cat === 'emoji');
              if (items.length < 12) {
                const seen = new Set(items.map(c => c.id));
                items = items.concat(emojiCards().filter(c => !seen.has(c.id))).slice(0, 12);
              }
            }
            if (name === '动作词') items = actionCards();
            if (name === '表情包') items = stickerCards();
            if (name === 'Emoji') items = emojiCards();
            if (!items.length && name === '最近') items = emojiCards().slice(0, 12);
            if (!items.length) { grid.innerHTML = `<div class="v2-panel-empty">这里还没有内容，去字卡库添加</div>`; return; }
            grid.className = 'v2-emoji-picker' + (name === '动作词' ? ' actions' : '');
            grid.innerHTML = items.map(c => {
              if (c.cat === 'sticker') return `<button class="v2-letter-emoji-cell" data-card="${esc(c.id)}"><img src="${esc(c.image || '')}" alt="${esc(c.text || '')}" loading="lazy" decoding="async"></button>`;
              if (c.cat === 'poke') {
                const label = c.label || String(c.text || '').replace(/\{target\}/g, role.name);
                return `<button class="v2-letter-emoji-cell text" data-card="${esc(c.id)}">${esc(label)}</button>`;
              }
              return `<button class="v2-letter-emoji-cell" data-card="${esc(c.id)}">${esc(c.text || '')}</button>`;
            }).join('');
          };
          drawTab('最近');
          a.body.querySelectorAll('[data-tab]').forEach(x => x.onclick = () => drawTab(x.dataset.tab));
          grid.addEventListener('click', e => {
            const btn = e.target.closest('[data-card]'); if (!btn) return;
            const c = db.data.wordCards.find(x => x.id === btn.dataset.card); if (!c) return;
            addRecentCard(c.id);
            if (c.cat === 'sticker') {
              if (images.length >= 9) { toast('最多添加 9 张照片', { ic: 'info' }); return; }
              images = images.concat([c.image]).slice(0, 9);
              refresh(); a.close();
              return;
            }
            const text = c.cat === 'poke' ? (c.label || String(c.text || '').replace(/\{target\}/g, role.name)) : (c.text || '');
            insertText(text); a.close();
          });
        },
      });
      return;
    }
    if (b.dataset.tool === 'photo') {
      composeDraft = { roleId: role.id, replyToId: replyTo?.id || null, title: title.value, body: body.value, images: images.slice() };
      go('/compose/photos');
      return;
    }
    const picked = await pickImages({ max: 9 - images.length });
    images = images.concat(picked).slice(0, 9);
    refresh();
  });
  imgHost.addEventListener('click', e => {
    const b = e.target.closest('[data-rm]'); if (!b) return;
    images.splice(+b.dataset.rm, 1); refresh();
  });
  refresh();
  return () => {};
}

export function PhotoPickView(root) {
  const draft = composeDraft;
  if (!draft) { go('/compose', { replace: true }); return () => {}; }
  const role = activeRole();
  const max = 9;
  let selected = (draft.images || []).slice(0, max);
  const recent = [];
  const add = (src, at) => { if (src) recent.push({ src, at: at || 0 }); };
  (db.data.letters || []).filter(l => l.roleId === role.id).forEach(l => (l.images || []).forEach(src => add(src, l.at)));
  (db.data.board.entries || []).filter(n => n.roleId === role.id).forEach(n => (n.images || []).forEach(src => add(src, n.at)));
  Object.values(db.data.messages || {}).forEach(list => {
    if (!Array.isArray(list)) return;
    list.filter(m => m.roleId === role.id && m.image).forEach(m => add(m.image, m.at));
  });
  recent.sort((a, b) => b.at - a.at);
  const seen = new Set();
  let candidates = [...selected, ...recent.map(x => x.src)].filter(src => !seen.has(src) && seen.add(src));
  const list = () => {
    const s = new Set();
    return candidates.filter(src => !s.has(src) && s.add(src));
  };
  root.innerHTML = `<div class="page v2-photo-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="photoBack" aria-label="返回">${icon('back')}</button>
      <div class="appbar-title grow">选择照片</div>
      <button class="v2-top-link" id="photoDone">完成</button>
    </header>
    <div class="page-body pad v2-photo-scroll">
      <div class="v2-photo-owner">${avatarHtml({ ...db.data.profile }, 'sm')}<div><b>添加到${esc(db.data.profile.name)}的信</b><span id="photoCount">已选择 ${selected.length} 张，最多 ${max} 张</span></div></div>
      <div class="v2-photo-row"><span>最近照片</span><span>按拍摄时间排序</span></div>
      <div class="v2-photo-grid" id="photoGrid"></div>
      <div class="v2-photo-note">照片只会在这封信完成写入后一并保存。</div>
    </div>
    <div class="v2-photo-foot"><button class="btn green block" id="photoAddDone"><span id="photoAddLabel">添加 ${selected.length} 张照片</span></button></div>
  </div>`;
  const grid = root.querySelector('#photoGrid');
  const draw = () => {
    root.querySelector('#photoCount').textContent = `已选择 ${selected.length} 张，最多 ${max} 张`;
    root.querySelector('#photoAddLabel').textContent = `添加 ${selected.length} 张照片`;
    root.querySelector('#photoAddDone').disabled = selected.length === 0;
    const addBtn = `<button class="v2-photo-tile v2-photo-add" id="photoAdd" ${selected.length >= max ? 'disabled' : ''}>${icon('plus')}<span>从设备选择</span></button>`;
    grid.innerHTML = addBtn + list().map(src => {
      const idx = selected.indexOf(src);
      return `<button class="v2-photo-tile ${idx >= 0 ? 'on' : ''}" data-photo="${esc(src)}"><img src="${esc(src)}" alt="照片" loading="lazy" decoding="async">${idx >= 0 ? `<i>${idx + 1}</i>` : ''}</button>`;
    }).join('');
    const addTile = grid.querySelector('#photoAdd');
    if (addTile) addTile.onclick = async () => {
      const picked = await pickImages({ max: max - selected.length });
      if (!picked.length) return;
      picked.forEach(src => { if (!candidates.includes(src)) candidates.unshift(src); if (!selected.includes(src)) selected.push(src); });
      candidates = [...new Set(candidates)];
      draw();
    };
    grid.querySelectorAll('[data-photo]').forEach(b => b.onclick = () => {
      const src = b.dataset.photo;
      const idx = selected.indexOf(src);
      if (idx >= 0) selected.splice(idx, 1);
      else if (selected.length >= max) { toast('最多添加 9 张照片', { ic: 'info' }); return; }
      else selected.push(src);
      draw();
    });
  };
  const commit = () => {
    if (!composeDraft) return;
    composeDraft.images = selected.slice();
    back('/compose' + (composeDraft.replyToId ? '?replyTo=' + encodeURIComponent(composeDraft.replyToId) : ''));
  };
  root.querySelector('#photoBack').onclick = () => back('/compose' + (draft.replyToId ? '?replyTo=' + encodeURIComponent(draft.replyToId) : ''));
  root.querySelector('#photoDone').onclick = commit;
  root.querySelector('#photoAddDone').onclick = commit;
  draw();
  return () => {};
}

export function LetterView(root, ctx) {
  const letter = getLetter(ctx.params.id);
  if (!letter) {
    root.innerHTML = `<div class="page">${emptyState({ ic: 'mail', title: '这封信不见了', text: '可能已经被删除。', action: '<button class="btn primary" id="b">回信封</button>' })}</div>`;
    root.querySelector('#b').onclick = () => back('/letters');
    return () => {};
  }
  const role = activeRole();
  const incoming = letter.direction === 'in';
  const who = incoming ? role : { ...db.data.profile };
  const orig = letter.replyToId ? getLetter(letter.replyToId) : null;
  let isCollected = !!findCollection({ type: 'letter', sourceId: letter.id, roleId: role.id });
  const collectMarkup = () => `${isCollected ? iconFill('bookmark') : icon('bookmark')}<span>${isCollected ? '已收藏' : '收藏'}</span>`;
  if (incoming && !letter.read) { letter.read = true; save(); }

  root.innerHTML = `<div class="page v2-compose-page">
    <header class="appbar v2-letter-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">${incoming ? '收信详情' : '写信详情'}</div>
      ${incoming ? '<button class="v2-top-link" id="btnDone">完成</button>' : ''}
    </header>
    <div class="page-body pad v2-compose-scroll">
      <div class="v2-compose-writer">
        ${avatarHtml(who, '')}
        <div><div class="v2-compose-label">写信人</div><div class="v2-compose-name">${esc(who.name)}</div><div class="v2-compose-sub">${orig ? `回复${esc(incoming ? db.data.profile.name : role.name)} · 保留原信引用` : (incoming ? `写于 ${esc(fmtDateTime(letter.at))} · 寄给${esc(db.data.profile.name)}` : `写给${esc(role.name)} · ${esc(fmtDateTime(letter.at))}`)}</div></div>
      </div>
      ${orig ? `<div class="v2-origin-quote"><div class="v2-origin-label">回复${esc(incoming ? db.data.profile.name : role.name)}的来信</div><div class="v2-origin-text">“${esc(originText(orig))}”</div></div>` : ''}
      <div class="v2-letter-paper">
        <div class="v2-letter-date">${esc(monthDayWeek(letter.at))}</div>
        <div class="v2-letter-title">${esc(letter.title || '无题')}</div>
        <div class="v2-letter-body">${esc(letter.body || '')}</div>
        ${renderImages(letter.images || [], 'v2-letter-img')}
        <div class="v2-letter-sign">—— ${esc(letter.sign || '')}</div>
      </div>
      <div class="v2-letter-actions ${incoming ? 'incoming' : ''}">
        <button class="btn light${isCollected ? ' is-collected' : ''}" id="btnCollect">${collectMarkup()}</button>
        ${incoming ? `<button class="btn green" id="btnReply">回信</button>` : `<button class="btn danger" id="btnDelete">${icon('trash')}删除</button>`}
      </div>
      ${incoming ? '<button class="v2-letter-delete-link" id="btnDelete">删除这封来信</button>' : ''}
    </div>
  </div>`;

  root.querySelector('#btnBack').onclick = () => back('/letters');
  const done = root.querySelector('#btnDone');
  if (done) done.onclick = () => back('/letters');
  root.querySelector('#btnCollect').onclick = () => {
    const existed = isCollected;
    collect({
      type: 'letter', item: letter, roleId: role.id, author: incoming ? role.id : 'me',
      text: letter.body || '', title: letter.title || '', sourceAt: letter.at,
    });
    if (!existed) {
      isCollected = true;
      const btn = root.querySelector('#btnCollect');
      btn.classList.add('is-collected');
      btn.innerHTML = collectMarkup();
    }
  };
  const reply = root.querySelector('#btnReply');
  if (reply) reply.onclick = () => go('/compose?replyTo=' + letter.id);
  root.querySelector('#btnDelete').onclick = async () => {
    if (!(await confirmDialog({ title: incoming ? '删除这封来信？' : '删除这封信？', text: incoming ? '将删除这封信和其中的图片，无法恢复。' : '这封信将从本地移除，无法恢复。', ok: '确认删除', danger: true }))) return;
    db.data.letters = db.data.letters.filter(l => l.id !== letter.id);
    save(); toast('已删除', { ic: 'trash' }); back('/letters');
  };
  root.querySelectorAll('[data-full-image]').forEach(b => b.onclick = () => {
    const src = b.dataset.fullImage || b.querySelector('img')?.src || '';
    if (src) openImageViewer({ src, name: '信件图片' });
  });
  return () => {};
}
