import {
  db, save, activeRole, cardsFor, mainCards, addCard, updateCard, deleteCards, setRoleStatus, statusCard, autoTagDims,
} from '../store.js';
import { go, back } from '../../router.js';
import { toast, openSheet, openMenu, confirmDialog, emptyState, openImageViewer, avatarHtml } from '../../ui.js';
import { bus } from '../../bus.js';
import { icon } from '../../icons.js';
import { esc, uid, fmtDateTime, normalizeStrict, hm, ymd } from '../../util.js';
import { actionText, sourceText, pickOneImage, pickImages } from './shared.js';
import { createCards, rewriteCards, toolReady } from '../tool-client.js';

const CATS = [
  ['main', '主字卡'], ['emoji', 'Emoji'], ['sticker', '表情包'], ['poke', '拍一拍'], ['status', '对方状态'],
];
const CAT_PLACEHOLDER = {
  main: '搜索主字卡内容', emoji: '搜索 Emoji 或含义', sticker: '搜索表情包或情绪', poke: '搜索拍一拍互动词', status: '搜索状态词',
};
const GROUP_CATS = ['main', 'sticker', 'poke'];
const MAX_STICKER_IMAGES = 20;
const EMOJI_LABELS = {
  '😊': '开心', '🥹': '委屈', '😴': '困了', '🌧️': '下雨', '☕️': '咖啡', '🍊': '橘子',
  '🌙': '晚安', '🫧': '泡泡', '🍞': '面包', '🐈': '猫', '🌿': '绿意', '✨': '星星',
};

function groupsWith(cat) {
  return (db.data.cardGroups || []).filter(g => (g.cat || 'main') === cat);
}
function groupName(id) {
  return (db.data.cardGroups || []).find(g => g.id === id)?.name || '';
}
function cardTag(c) { return sourceText(c.source); }
function actionLibraryText(text) {
  const body = String(text || '')
    .replace(/\{target\}/g, '你')
    .replace(/\{ta\}/g, '对方')
    .replace(/\{me\}/g, '你');
  return body.startsWith('对方') ? body : `对方${body}`;
}
function cardText(c, role) {
  if (c.cat === 'poke') return actionLibraryText(c.text);
  return c.text || '';
}

const ADD_META = {
  main: { title: '批量添加字卡', sub: '每行一条，入库时自动去重', label: '字卡内容', placeholder: '每行一条，例如：\n周末想去哪里走走？\n下个假期一起出门吧。' },
  emoji: { title: '批量添加 Emoji', sub: '每行一条，入库时自动去重', label: 'Emoji 内容', placeholder: '🌙\n☀️' },
  sticker: { title: '添加表情包', sub: '选择图片，可一次添加多张', label: '', placeholder: '' },
  poke: { title: '批量添加互动词', sub: '每行一条，创建后可按分组筛选', label: '互动词内容', placeholder: '每行一条，例如：\n对方轻轻拍了拍你的肩膀\n对方向你挥了挥手' },
  status: { title: '批量添加状态词', sub: '每行一条，入库时自动去重', label: '状态词内容', placeholder: '每行一条，例如：\n正在忙\n在看电影' },
};
const EMPTY_META = {
  main: { all: '还没有主字卡', title: '这个分组还没有字卡', text: '可以逐条添加，也可以批量粘贴文本；新增内容会直接进入分组。', allText: '添加第一张主字卡，TA 才有话可说。', action: '添加字卡' },
  emoji: { all: '还没有 Emoji', title: '这个分组还没有 Emoji', text: '点击添加 Emoji，聊天时可以直接发送。', allText: '点击添加 Emoji，聊天时可以直接发送。', action: '添加 Emoji' },
  sticker: { all: '还没有表情包', title: '这个分组还没有表情包', text: '点击添加表情包，选择图片载入。', allText: '点击添加表情包，选择图片载入。', action: '添加表情包' },
  poke: { all: '还没有互动词', title: '这个分组还没有互动词', text: '点击添加互动词，聊天时可以轻触一下。', allText: '点击添加互动词，聊天时可以轻触一下。', action: '添加互动词' },
  status: { all: '还没有状态词', title: '还没有状态词', text: '点击添加状态词，会显示在消息页名称下。', allText: '点击添加状态词，会显示在消息页名称下。', action: '添加状态词' },
};

function normalizePokeLine(value) {
  let t = String(value || '').trim();
  if (t.startsWith('对方')) {
    t = t.slice(2).trim();
    t = t.replace(/你的/g, '{target}的').replace(/你/g, '{target}');
  }
  return t;
}

function cardAddSheet({ cat: initialCat = 'main', groupId: initialGroup = null, onDone } = {}) {
  let cat = initialCat;
  let groupId = initialGroup;
  let selectedImages = [];
  openSheet({
    title: ADD_META[cat]?.title || '添加内容',
    body: `<div class="v2-edit-field" id="addTextField"><div class="v2-add-sub" id="addSub">${esc(ADD_META[cat]?.sub || '')}</div>
        <div class="v2-field-head"><span id="addLabel">${esc(ADD_META[cat]?.label || '内容')}</span><span id="addLineHint">每行一条</span></div>
        <textarea class="textarea v2-add-textarea" id="addText" placeholder="${esc(ADD_META[cat]?.placeholder || '')}"></textarea>
        <div class="v2-batch-hint"><span id="addCount">已识别 0 条</span><span>重复内容不会重复入库</span></div>
        ${cat === 'poke' ? `<div class="v2-info-box">${icon('check')} “对方 / 你”将在发送时替换为当前对话双方称呼</div>` : ''}
      </div>
      <div class="v2-edit-field" id="addImageField" hidden>
        <div class="v2-field-head"><span>图片</span><span>最多 ${MAX_STICKER_IMAGES} 张</span></div>
        <div class="v2-add-img-row"><button class="btn sm" id="addPickImg">${icon('image')}选择图片</button><span class="v2-add-img-count" id="addImgCount">未选择</span></div>
        <div class="v2-add-img-list" id="addImgPreview"></div>
      </div>
      <div class="v2-edit-field" id="addGroupField"><div class="v2-field-head"><span id="addGroupLabel">目标分组</span><span>选填</span></div><button class="v2-add-group-row" id="addGroupPick">${icon('folder')}<span>添加到分组</span><b id="addGroupText">${esc(groupName(groupId) || '不分组')}</b>${icon('right')}</button></div>`,
    footer: `<button class="btn" id="addCancel">取消</button><button class="btn green" id="addSave">添加</button>`,
    onMount(api) {
      const text = api.body.querySelector('#addText');
      const textField = api.body.querySelector('#addTextField');
      const imgField = api.body.querySelector('#addImageField');
      const preview = api.body.querySelector('#addImgPreview');
      const imgCount = api.body.querySelector('#addImgCount');
      const countEl = api.body.querySelector('#addCount');
      const label = api.body.querySelector('#addLabel');
      const hint = api.body.querySelector('#addLineHint');
      const sub = api.body.querySelector('#addSub');
      const groupLabel = api.body.querySelector('#addGroupLabel');
      const groupField = api.body.querySelector('#addGroupField');
      const groupText = api.body.querySelector('#addGroupText');
      const groupPick = api.body.querySelector('#addGroupPick');
      const save = api.el.querySelector('#addSave');
      const cancel = api.el.querySelector('#addCancel');
      const lines = () => text.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      const refreshCount = () => {
        const n = cat === 'sticker' ? selectedImages.length : lines().length;
        countEl.textContent = `已识别 ${n} 条`;
        if (imgCount) imgCount.textContent = cat === 'sticker' ? (n ? `已选 ${n} 张` : '未选择') : '';
        save.textContent = n ? `添加 ${n} ${cat === 'sticker' ? '张' : '条'}` : '添加';
      };
      const renderImages = () => {
        preview.innerHTML = selectedImages.map(src => `<img src="${esc(src)}" alt="表情包">`).join('');
      };
      const syncCat = () => {
        const meta = ADD_META[cat] || ADD_META.main;
        const sticker = cat === 'sticker';
        textField.hidden = sticker;
        imgField.hidden = !sticker;
        sub.textContent = meta.sub;
        label.textContent = meta.label;
        hint.textContent = '每行一条';
        text.placeholder = meta.placeholder;
        groupLabel.textContent = sticker ? '分组' : '目标分组';
        groupField.hidden = !GROUP_CATS.includes(cat);
        renderImages();
        refreshCount();
      };
      api.body.querySelector('#addPickImg').onclick = async () => {
        const room = MAX_STICKER_IMAGES - selectedImages.length;
        if (room <= 0) { toast(`最多添加 ${MAX_STICKER_IMAGES} 张表情包`, { ic: 'info' }); return; }
        const picked = await pickImages({ max: room, maxDim: 360, quality: 0.82 });
        if (!picked.length) return;
        for (const img of picked) {
          if (img && !selectedImages.includes(img)) selectedImages.push(img);
        }
        renderImages();
        refreshCount();
      };
      text.addEventListener('input', refreshCount);
      groupPick.onclick = () => {
        const items = [{ label: '不分组', icon: 'folder', onClick: () => { groupId = null; groupText.textContent = '不分组'; } }];
        groupsWith(cat).filter(g => !g.disabled).forEach(g => items.push({
          label: g.name, icon: 'folder', onClick: () => { groupId = g.id; groupText.textContent = g.name; },
        }));
        openMenu(groupPick, items, { align: 'left' });
      };
      cancel.onclick = () => api.close();
      save.onclick = () => {
        if (cat === 'sticker') {
          if (!selectedImages.length) { toast('先选择图片', { ic: 'info' }); return; }
          const seen = new Set(db.data.wordCards.filter(c => c.cat === 'sticker').map(c => c.image).filter(Boolean));
          let added = 0, skipped = 0;
          selectedImages.forEach(img => {
            if (!img || seen.has(img)) { skipped++; return; }
            seen.add(img);
            addCard('', 'handwrite', 'sticker', false, { groupId: groupId || null, image: img });
            added++;
          });
          if (!added) { toast('这些图片已经存在了', { ic: 'info' }); return; }
          toast(skipped ? `已添加 ${added} 张，跳过 ${skipped} 张重复` : `已添加 ${added} 张`, { ic: 'check' });
          api.close(() => onDone && onDone());
          return;
        }
        const list = lines();
        if (!list.length) { toast('先写点内容', { ic: 'info' }); return; }
        const seen = new Set(db.data.wordCards.filter(c => c.cat === cat).map(c => normalizeStrict(c.text)));
        let added = 0, skipped = 0;
        list.forEach(raw => {
          const line = cat === 'poke' ? normalizePokeLine(raw) : raw;
          const key = normalizeStrict(line);
          if (!key || seen.has(key)) { skipped++; return; }
          seen.add(key);
          addCard(line, 'handwrite', cat, cat === 'main', { groupId: groupId || null, image: '' });
          added++;
        });
        if (!added) { toast('这些内容已经存在了', { ic: 'info' }); return; }
        toast(skipped ? `已添加 ${added} 条，跳过 ${skipped} 条重复` : `已添加 ${added} 条`, { ic: 'check' });
        api.close(() => onDone && onDone());
      };
      syncCat();
      if (cat !== 'sticker') text.focus();
    },
  });
}

export default function CardsView(root, ctx) {
  const role = activeRole();
  let cat = CATS.some(([k]) => k === ctx.query.cat) ? ctx.query.cat : 'main';
  let manage = ctx.query.manage === '1';
  let keyword = '';
  let groupId = null;
  let selected = new Set();

  root.innerHTML = `<div class="page v2-cards-page">
    <header class="appbar">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">${manage ? '管理字卡' : '字卡库'}</div>
      <button class="pill sm" id="btnManage">管理</button>
    </header>
    <div class="v2-board-search"><label class="searchbar">${icon('search')}<input id="cardSearch" placeholder="${esc(CAT_PLACEHOLDER[cat])}" autocomplete="off"></label></div>
    <div class="v2-card-scroll" id="cardScroll">
      <div class="v2-cat-tabs" id="catTabs">${CATS.map(([k, n]) => `<button data-cat="${k}">${n}</button>`).join('')}</div>
      <div class="v2-card-tools"><button id="goAuto">${icon('sparkles')}自动创造字卡</button><button id="goBatch">${icon('columns')}批量处理字卡</button></div>
      <div class="v2-card-section" id="cardSection"></div>
      <div class="v2-group-chips" id="groupChips"></div>
      <div class="v2-card-count" id="cardCount"></div>
      <div class="v2-card-list" id="cardList"></div>
      ${cat === 'status' ? '' : ''}
    </div>
    <button class="v2-fab" id="btnAdd" aria-label="添加内容">${icon('plus')}</button>
    <div class="v2-card-selected" id="cardSelected" hidden></div>
    <div class="v2-manage-bar" id="cardManageBar" hidden>
      <button data-act="all">${icon('checkbox')}<b id="cardAllLabel">全选</b></button>
      <button data-act="delete" class="danger">${icon('trash')}<span>删除</span></button>
      <button data-act="move">${icon('folderIn')}<span>移动</span></button>
      <button data-act="block">${icon('lock')}<span>屏蔽</span></button>
    </div>
  </div>`;

  const list = root.querySelector('#cardList');
  const count = root.querySelector('#cardCount');
  const chips = root.querySelector('#groupChips');
  const search = root.querySelector('#cardSearch');
  const selectedPill = root.querySelector('#cardSelected');

  function currentCards() {
    let arr = cardsFor(cat);
    if (keyword.trim()) {
      const k = keyword.trim().toLowerCase();
      arr = arr.filter(c => {
        const text = c.cat === 'sticker' ? (c.text || groupName(c.groupId) || '') : (c.text || '');
        return text.toLowerCase().includes(k) || (c.cat === 'emoji' && (EMOJI_LABELS[c.text] || '').toLowerCase().includes(k));
      });
    }
    if (groupId) arr = arr.filter(c => c.groupId === groupId);
    return arr.sort((a, b) => b.createdAt - a.createdAt);
  }
  function dedupeCurrent() {
    const arr = cardsFor(cat);
    const seen = new Set(); const remove = [];
    arr.forEach(c => {
      const k = c.cat === 'sticker' ? (c.image || '') : normalizeStrict(c.text);
      if (seen.has(k)) remove.push(c.id); else seen.add(k);
    });
    if (!remove.length) { toast('没有重复内容', { ic: 'check' }); return; }
    deleteCards(remove); toast(`已去重 ${remove.length} 条`, { ic: 'check' }); draw();
  }

  function drawSection() {
    const host = root.querySelector('#cardSection');
    const total = cardsFor(cat).length;
    if (cat === 'main') {
      host.innerHTML = `<div class="v2-card-section-title">我的分组</div>
        <div class="v2-card-section-actions"><button id="dedupe">${icon('filter')}去重</button><button id="manageGroups">${icon('folderIn')}管理分组</button></div>`;
    } else if (cat === 'sticker') {
      host.innerHTML = `<div class="v2-card-section-title">表情包字卡<small>${total} 张贴纸</small></div><div class="v2-card-section-actions"><button id="manageGroups">${icon('folderIn')}管理分组</button></div>`;
    } else if (cat === 'poke') {
      host.innerHTML = `<div class="v2-card-section-title">拍一拍互动词<small>${total} 条词卡 · 用于轻量互动</small></div><div class="v2-card-section-actions"><button id="manageGroups">${icon('folderIn')}管理分组</button></div>`;
    } else if (cat === 'emoji') {
      host.innerHTML = `<div class="v2-card-section-title">最近使用<small>${total} 张</small></div>`;
    } else {
      host.innerHTML = `<div class="v2-card-section-title">对方状态词<small>${total} 个状态 · 显示在消息页名称下</small></div>`;
    }
    const dedupe = host.querySelector('#dedupe');
    if (dedupe) dedupe.onclick = dedupeCurrent;
    const manageBtn = host.querySelector('#manageGroups');
    if (manageBtn) manageBtn.onclick = () => openGroupManager(cat, () => draw());
  }

  function drawGroups() {
    if (!GROUP_CATS.includes(cat)) {
      groupId = null; chips.hidden = true; chips.innerHTML = '';
      return;
    }
    chips.hidden = false;
    const groups = groupsWith(cat);
    if (groupId && !groups.some(g => g.id === groupId)) groupId = null;
    chips.innerHTML = `<button class="${!groupId ? 'on' : ''}" data-group="">全部 <span>${cardsFor(cat).length}</span></button>${groups.map(g => `<button class="${groupId === g.id ? 'on' : ''} ${g.disabled ? 'off' : ''}" data-group="${esc(g.id)}"><i class="v2-group-dot" style="background:${esc(g.color || '#8ED125')}"></i>${esc(g.name)} <span>${cardsFor(cat).filter(c => c.groupId === g.id).length}</span></button>`).join('')}`;
    chips.querySelectorAll('[data-group]').forEach(b => b.onclick = () => { groupId = b.dataset.group || null; draw(); });
  }
  function drawListHead(arr) {
    if (manage) { count.hidden = false; count.innerHTML = '<span>选择字卡</span>'; return; }
    const heads = {
      main: ['全部字卡', '按最新排序'],
      sticker: ['', '原创贴纸示例'],
      poke: ['互动词卡', '发送时自动替换称呼'],
      status: ['全部状态', '应用到当前角色'],
    };
    if (heads[cat]) { count.hidden = false; count.innerHTML = `<span>${heads[cat][0]}</span><span>${heads[cat][1]}</span>`; }
    else { count.hidden = true; count.innerHTML = ''; }
  }
  function drawList() {
    const arr = currentCards();
    drawListHead(arr);
    selectedPill.hidden = !manage || !selected.size;
    selectedPill.textContent = `已选择 ${selected.size} 张字卡`;
    root.querySelector('#catTabs').querySelectorAll('[data-cat]').forEach(b => b.classList.toggle('on', b.dataset.cat === cat));
    if (!arr.length) {
      const meta = EMPTY_META[cat];
      if (!keyword.trim() && meta) {
        const grouped = GROUP_CATS.includes(cat) && !!groupId;
        list.innerHTML = `<div class="v2-card-empty">
          <div class="v2-card-empty-ico">${icon('folder')}${icon('plus')}</div>
          <b>${grouped ? meta.title : meta.all}</b>
          <p>${grouped ? meta.text : meta.allText}</p>
          <button class="btn green" id="emptyAddCard">${icon('plus')}${meta.action}</button>
        </div>`;
        list.querySelector('#emptyAddCard').onclick = () => cardAddSheet({ cat, groupId, onDone: draw });
      } else {
        list.innerHTML = emptyState({
          ic: 'bookmark', title: keyword.trim() ? '没有找到' : '这里还没有内容',
          text: keyword.trim() ? '换个关键词试试。' : (cat === 'main' ? '添加第一张主字卡，TA 才有话可说。' : '添加第一张内容。'),
        });
      }
    } else if (cat === 'sticker') {
      list.innerHTML = `<div class="v2-sticker-library">${arr.map(c => `<button class="v2-library-sticker ${selected.has(c.id) ? 'on' : ''}" data-card="${esc(c.id)}">${c.image ? `<img src="${esc(c.image)}" alt="${esc(c.text || '表情')}" loading="lazy" decoding="async">` : `<span class="v2-sticker-ph">${icon('image')}</span>`}${c.text ? `<b>${esc(c.text)}</b>` : ''}<span>${esc(groupName(c.groupId) || cardTag(c))}</span></button>`).join('')}</div>`;
    } else if (cat === 'emoji') {
      list.innerHTML = `<div class="v2-emoji-library">${arr.map(c => `<button class="v2-library-emoji ${selected.has(c.id) ? 'on' : ''}" data-card="${esc(c.id)}"><span>${esc(c.text || '')}</span><small>${esc(EMOJI_LABELS[c.text] || cardTag(c))}</small></button>`).join('')}</div>`;
    } else {
      const statusColor = c => {
        const t = String(c.text || '');
        if (t === '在线') return '#8ED125';
        if (t === '工作中' || t === '忙碌中') return '#E25B45';
        return '#B0B0B5';
      };
      list.innerHTML = arr.map(c => {
        const sub = c.cat === 'status' ? '' : (groupName(c.groupId) || (c.cat === 'poke' ? '动作词' : '未分组'));
        const source = c.cat === 'main' ? `<span class="v2-card-source ${c.source === 'ai' ? 'ai' : ''}">${esc(cardTag(c))}</span>` : '';
        return `<button class="v2-card-row ${selected.has(c.id) ? 'on' : ''}" data-card="${esc(c.id)}">
          ${manage ? `<span class="v2-card-check">${selected.has(c.id) ? icon('check') : ''}</span>` : ''}
          ${c.cat === 'status' ? `<i class="v2-card-status-dot" style="background:${statusColor(c)}"></i>` : ''}
          <span class="v2-card-row-main">
            <b>${esc(cardText(c, role))}</b>
            ${sub ? `<span>${esc(sub)}</span>` : ''}
          </span>
          ${source}
        </button>`;
      }).join('');
    }
    if (cat === 'status') {
      list.insertAdjacentHTML('afterbegin', `<div class="v2-status-preview">
        <div class="v2-preview-head"><small>消息页效果预览</small><small>实时状态</small></div>
        <div class="v2-preview-role">${avatarHtml(role, 'sm')}<div><b>${esc(role.name)}</b><span><i class="v2-status-dot"></i>${esc(statusCard(role).text || '在线')}</span></div></div>
      </div>`);
    }
    if (cat === 'poke') {
      const preview = arr[0] ? actionText(arr[0].text, role, 'ta') : '还没有动作词';
      list.insertAdjacentHTML('afterbegin', `<div class="v2-status-preview poke-preview">
        <div class="v2-preview-head"><small>消息页效果预览</small><small>系统消息</small></div>
        <div class="v2-preview-bubble">${esc(preview)}</div>
      </div>`);
    }
    list.querySelectorAll('[data-card]').forEach(b => b.onclick = () => {
      const id = b.dataset.card;
      if (manage) { if (selected.has(id)) selected.delete(id); else selected.add(id); draw(); return; }
      const c = db.data.wordCards.find(x => x.id === id);
      if (!c) return;
      if (c.cat === 'status') {
        setRoleStatus(role.id, c.id);
        toast(`当前状态已设为“${c.text}”`, { ic: 'check' });
        draw();
      } else {
        openCardEdit(c, () => draw());
      }
    });
    root.querySelector('#cardManageBar').hidden = !manage;
    root.querySelector('#cardAllLabel').textContent = arr.length && arr.every(c => selected.has(c.id)) ? '取消全选' : '全选';
    if (manage) root.querySelector('#cardManageBar').querySelectorAll('[data-act]').forEach(b => b.onclick = () => manageAct(b.dataset.act));
  }
  function draw() {
    drawSection();
    drawGroups();
    drawList();
    const tools = root.querySelector('.v2-card-tools');
    if (tools) tools.hidden = cat !== 'main';
    const title = root.querySelector('.appbar-title');
    if (title) title.textContent = manage ? '管理字卡' : '字卡库';
    root.querySelector('#btnManage').textContent = manage ? '完成' : '管理';
    root.querySelector('#btnManage').classList.toggle('green', manage);
    root.querySelector('#btnAdd').hidden = manage;
  }

  function manageAct(act) {
    const arr = currentCards().filter(c => selected.has(c.id));
    if (act === 'all') {
      const all = currentCards();
      if (all.every(c => selected.has(c.id))) selected = new Set(); else selected = new Set(all.map(c => c.id));
      draw(); return;
    }
    if (!arr.length) { toast('先选择字卡', { ic: 'info' }); return; }
    if (act === 'delete') {
      confirmDialog({ title: `删除选中的 ${arr.length} 张字卡？`, text: '删除后不可恢复。', ok: '删除', danger: true }).then(ok => {
        if (!ok) return;
        deleteCards(arr.map(c => c.id)); selected = new Set(); draw(); toast('已删除', { ic: 'trash' });
      });
    } else if (act === 'block') {
      arr.forEach(c => { c.blocked = true; });
      save(); selected = new Set(); draw(); toast('已屏蔽', { ic: 'lock' });
    } else if (act === 'move') {
      openSheet({
        title: '移动到分组',
        body: `<div class="sheet-actions"><button class="act" data-g="">不分组</button>${(db.data.cardGroups || []).filter(g => (g.cat || 'main') === cat && !g.disabled).map(g => `<button class="act" data-g="${esc(g.id)}">${esc(g.name)}</button>`).join('')}</div>`,
        onMount(a) {
          a.body.querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
            arr.forEach(c => { c.groupId = b.dataset.g || null; });
            save(); selected = new Set(); a.close(() => draw()); toast('已移动', { ic: 'check' });
          });
        },
      });
    }
  }

  root.querySelector('#catTabs').querySelectorAll('[data-cat]').forEach(b => b.onclick = () => {
    cat = b.dataset.cat; groupId = null; selected = new Set(); keyword = ''; search.value = '';
    search.placeholder = CAT_PLACEHOLDER[cat];
    draw();
  });
  search.addEventListener('input', e => { keyword = e.target.value; drawList(); });
  root.querySelector('#btnManage').onclick = () => { manage = !manage; selected = new Set(); draw(); };
  root.querySelector('#btnBack').onclick = () => back('/home');
  root.querySelector('#btnAdd').onclick = () => cardAddSheet({ cat, onDone: draw });
  root.querySelector('#goAuto').onclick = () => go('/cards/auto');
  root.querySelector('#goBatch').onclick = () => go('/cards/batch');
  const offStatus = bus.on('role:status', r => {
    if (r && r.id === role.id && cat === 'status') draw();
  });
  draw();
  return () => { offStatus(); };
}

const GROUP_COLORS = ['#8ED125', '#F5C94E', '#F5A623', '#FF7A7A', '#6E9BFF', '#B58CFF', '#F49AC1', '#2E2E2E'];
const GROUP_META = {
  main: { title: '新建主字卡分组', sub: '用于整理普通回复与长文本字卡' },
  emoji: { title: '新建 Emoji 分组', sub: '用于整理 Emoji 分组' },
  sticker: { title: '新建表情包分组', sub: '用于整理表情包分组' },
  poke: { title: '新建拍一拍分组', sub: '用于整理拍一拍互动词' },
  status: { title: '新建状态分组', sub: '用于整理对方状态词' },
};
function groupCount(cat, gid) {
  return db.data.wordCards.filter(c => c.cat === cat && c.groupId === gid).length;
}

function openGroupForm(cat, existing, onDone) {
  const meta = GROUP_META[cat] || GROUP_META.main;
  let color = existing?.color || GROUP_COLORS[0];
  const api = openSheet({
    title: existing ? '编辑分组' : meta.title,
    body: `<p class="v2-edit-hint" style="margin-bottom:14px">${esc(meta.sub)}</p>
      <div class="v2-edit-field"><div class="v2-field-head"><span>分组名称</span><span><span id="groupNameCount">${(existing?.name || '').length}</span> / 12</span></div><input class="input" id="groupName" maxlength="12" value="${esc(existing?.name || '')}" placeholder="输入分组名称"></div>
      <div class="v2-edit-field"><div class="v2-field-head"><span>分组颜色</span><span>用于分组标签与识别圆点</span></div>
        <div class="v2-color-swatches" id="groupColors">${GROUP_COLORS.map(c => `<button class="${c === color ? 'on' : ''}" data-color="${c}" style="background:${c}" aria-label="颜色 ${c}"></button>`).join('')}
          <label class="v2-color-wheel"><input type="color" id="groupColorPicker" value="${esc(color)}"><span>+</span></label>
        </div>
      </div>
      <div class="v2-color-preview-row"><span class="v2-color-preview" id="groupColorPreview" style="background:${color}"></span><b id="groupColorHex">${esc(color.toUpperCase())}</b><span>预览</span></div>`,
    footer: `<button class="btn" id="groupFormCancel">取消</button><button class="btn primary" id="groupFormSave" style="flex:1;margin-left:8px">${existing ? '保存修改' : '创建分组'}</button>`,
    onMount(a) {
      const name = a.body.querySelector('#groupName');
      const count = a.body.querySelector('#groupNameCount');
      const preview = a.body.querySelector('#groupColorPreview');
      const hex = a.body.querySelector('#groupColorHex');
      const syncColor = () => {
        a.body.querySelectorAll('[data-color]').forEach(b => b.classList.toggle('on', b.dataset.color === color));
        preview.style.background = color; hex.textContent = color.toUpperCase();
        a.body.querySelector('#groupColorPicker').value = color;
      };
      name.addEventListener('input', () => { count.textContent = name.value.length; });
      a.body.querySelectorAll('[data-color]').forEach(b => b.onclick = () => { color = b.dataset.color; syncColor(); });
      a.body.querySelector('#groupColorPicker').addEventListener('input', e => { color = e.target.value; syncColor(); });
      a.el.querySelector('#groupFormCancel').onclick = () => a.close();
      a.el.querySelector('#groupFormSave').onclick = () => {
        const val = name.value.trim();
        if (!val) { toast('先填分组名称', { ic: 'info' }); return; }
        const groups = db.data.cardGroups.filter(g => (g.cat || 'main') === cat);
        if (groups.some(g => g.name === val && g.id !== existing?.id)) { toast('这个模块里已经有同名分组', { ic: 'info' }); return; }
        if (existing) { existing.name = val; existing.color = color; }
        else {
          db.data.cardGroups.push({ id: uid('g'), name: val, color, disabled: false, cat });
        }
        save(); a.close(() => {
          toast(existing ? '分组已更新' : '分组已创建', { ic: 'check' });
          onDone && onDone(existing || db.data.cardGroups[db.data.cardGroups.length - 1]);
        });
      };
      syncColor();
      name.focus();
      name.selectionStart = name.selectionEnd = name.value.length;
    },
  });
  return api;
}

function openGroupManager(cat, after) {
  const meta = GROUP_META[cat] || GROUP_META.main;
  const api = openSheet({
    title: '分组管理',
    body: `<p class="v2-edit-hint" style="margin-bottom:12px">用于整理内容分组</p><div class="v2-group-manager" id="groupManager"></div>`,
    footer: `<button class="btn" id="groupManagerCancel">取消</button><button class="btn green" id="groupManagerNew" style="flex:1;margin-left:8px">新建分组</button>`,
    onMount(a) {
      const host = a.body.querySelector('#groupManager');
      const draw = () => {
        const groups = (db.data.cardGroups || []).filter(g => (g.cat || 'main') === cat);
        host.innerHTML = groups.length ? groups.map(g => `<div class="v2-gm-row">
          <span class="v2-gm-dot" style="background:${esc(g.color || '#8ED125')}"></span>
          <span class="v2-gm-main"><b>${esc(g.name)}</b><span>${groupCount(cat, g.id)} 条</span></span>
          <button class="v2-gm-act ${g.disabled ? 'on' : ''}" data-toggle="${esc(g.id)}" title="${g.disabled ? '取消屏蔽' : '屏蔽'}">${icon(g.disabled ? 'eyeOff' : 'eye')}<small>${g.disabled ? '取消屏蔽' : '屏蔽'}</small></button>
          <button class="v2-gm-act" data-edit="${esc(g.id)}" title="编辑">${icon('edit')}<small>编辑</small></button>
          <button class="v2-gm-act danger" data-del="${esc(g.id)}" title="删除">${icon('trash')}<small>删除</small></button>
        </div>`).join('') : '<div class="v2-empty-line">这个模块还没有分组。点击“新建分组”创建第一个。</div>';
        host.querySelectorAll('[data-toggle]').forEach(b => b.onclick = () => {
          const g = db.data.cardGroups.find(x => x.id === b.dataset.toggle); if (!g) return;
          g.disabled = !g.disabled; save(); draw(); after && after(); toast(g.disabled ? '分组已屏蔽' : '分组已恢复', { ic: g.disabled ? 'eyeOff' : 'eye' });
        });
        host.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => {
          const g = db.data.cardGroups.find(x => x.id === b.dataset.edit); if (!g) return;
          openGroupForm(cat, g, () => { draw(); after && after(); });
        });
        host.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
          const g = db.data.cardGroups.find(x => x.id === b.dataset.del); if (!g) return;
          if (!(await confirmDialog({ title: `删除“${g.name}”？`, text: '只删除分组，分组里的字卡会移到“未分组”，不会删除字卡。', ok: '删除', danger: true }))) return;
          db.data.cardGroups = db.data.cardGroups.filter(x => x.id !== g.id);
          db.data.wordCards.forEach(c => { if (c.groupId === g.id) c.groupId = null; });
          save(); draw(); after && after();
        });
      };
      a.el.querySelector('#groupManagerCancel').onclick = () => a.close();
      a.el.querySelector('#groupManagerNew').onclick = () => openGroupForm(cat, null, () => { draw(); after && after(); });
      draw();
    },
  });
  return api;
}

function openCardEdit(c, after) {
  let image = c.image || '';
  const isSticker = c.cat === 'sticker';
  const groupField = GROUP_CATS.includes(c.cat) ? `<div class="v2-edit-field"><div class="v2-field-head"><span>分组</span><span>选填</span></div><select class="input" id="editCardGroup"><option value="">不分组</option>${(db.data.cardGroups || []).filter(g => (g.cat || 'main') === c.cat && !g.disabled).map(g => `<option value="${esc(g.id)}" ${g.id === c.groupId ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></div>` : '';
  const contentField = isSticker ? '' : `<div class="v2-edit-field"><div class="v2-field-head"><span>内容</span><span>${esc(sourceText(c.source))}</span></div><textarea class="textarea" id="editCardText" maxlength="200">${esc(c.text || '')}</textarea></div>`;
  const imageField = isSticker ? `<div class="v2-edit-field"><div class="v2-field-head"><span>图片</span><span>可替换</span></div><div class="v2-add-img-row"><button class="btn sm" id="editPickImg">${icon('image')}选择图片</button><span id="editImgPreview">${c.image ? `<img src="${esc(c.image)}" alt="表情包">` : ''}</span></div></div>` : '';
  openSheet({
    title: isSticker ? '编辑表情包' : '编辑字卡',
    body: `${contentField}${imageField}${groupField}
      <div class="form-actions" style="display:flex;gap:8px"><button class="btn danger" id="editDelete">删除</button><button class="btn primary" id="editSave" style="flex:1">保存</button></div>`,
    onMount(a) {
      a.body.querySelector('#editPickImg')?.addEventListener('click', async () => {
        image = await pickOneImage();
        a.body.querySelector('#editImgPreview').innerHTML = image ? `<img src="${esc(image)}" alt="表情包">` : '';
      });
      a.body.querySelector('#editSave').onclick = () => {
        let text = isSticker ? '' : (a.body.querySelector('#editCardText')?.value.trim() || '');
        if (!isSticker && !text) { toast('先写点内容', { ic: 'info' }); return; }
        if (isSticker && !image) { toast('先选择图片', { ic: 'info' }); return; }
        if (c.cat === 'poke') text = normalizePokeLine(text);
        const groupEl = a.body.querySelector('#editCardGroup');
        updateCard(c.id, { text, groupId: groupEl ? (groupEl.value || null) : (c.groupId || null), image });
        toast('已保存', { ic: 'check' }); a.close(() => after && after());
      };
      a.body.querySelector('#editDelete').onclick = async () => {
        if (!(await confirmDialog({ title: '删除这张字卡？', text: '删除后不可恢复。', ok: '删除', danger: true }))) return;
        deleteCards([c.id]); toast('已删除', { ic: 'trash' }); a.close(() => after && after());
      };
    },
  });
}

function tagChips(dim, selected, mode = 'manual') {
  return `<div class="v2-auto-chips">${['无', ...dim.options].map(opt => {
    let on = false;
    if (opt === '无') on = mode === 'manual' && !selected.length;
    else on = selected.includes(opt);
    return `<button class="${on ? 'on' : ''}" data-opt="${esc(opt)}">${esc(opt)}</button>`;
  }).join('')}</div>`;
}

export function AutoCardsView(root, ctx) {
  const role = activeRole();
  let mode = ctx.path.endsWith('/history') ? 'history' : ['manual', 'auto', 'history'].includes(ctx.query.tab) ? ctx.query.tab : 'manual';
  const selectedTags = Object.create(null);
  function pruneSelectedTags() {
    const dims = autoTagDims();
    const byId = new Map(dims.map(d => [d.id, d]));
    for (const id of Object.keys(selectedTags)) {
      const dim = byId.get(id);
      if (!dim) { delete selectedTags[id]; continue; }
      const allowed = new Set(dim.options);
      const kept = (selectedTags[id] || []).filter(x => allowed.has(x));
      if (kept.length) selectedTags[id] = kept;
      else delete selectedTags[id];
    }
  }
  function selectedLabels() {
    const labels = {};
    for (const dim of autoTagDims()) {
      const picked = selectedTags[dim.id] || [];
      labels[dim.name] = picked.length ? [...picked] : ['无'];
    }
    return labels;
  }
  let prompt = db.data.ai.cardPrompt || '';
  let result = [];
  let resultAt = 0;
  let error = '';
  let loading = false;
  let selectedGroup = (db.data.cardGroups || []).find(g => (g.cat || 'main') === 'main')?.id || '';
  let usedTags = {};
  let history = db.data.ai.autoHistory || [];
  const histBase = history[0] ? new Date(history[0].at) : new Date();
  let histSelected = /^\d{4}-\d{2}-\d{2}$/.test(ctx.query.day || '') ? ctx.query.day : ymd(histBase);
  const histSelDate = new Date(`${histSelected}T00:00:00`);
  let histMonth = new Date(histSelDate.getFullYear(), histSelDate.getMonth(), 1);
  let histManage = false;

  function openHistoryDetail(h, refresh) {
    const items = (h.items || []).map(it => {
      const c = it.cardId ? db.data.wordCards.find(x => x.id === it.cardId) : null;
      return { text: c?.text || it.text, groupId: c?.groupId ?? it.groupId, deleted: !c };
    });
    openSheet({
      title: '生成批次',
      body: `<div class="v2-ai-hero small">
          <small>${esc(h.mode === 'auto' ? '自动模式' : '手动模式')} · ${esc(fmtDateTime(h.at))}</small>
          <h2>本批 ${esc(String(h.count || 0))} 条，成功填入 ${esc(String(h.filled || 0))} 条。</h2>
          <div class="v2-ai-hero-tags">${Object.entries(h.tags || {}).map(([k, v]) => `<span>${esc(k)}：${esc(Array.isArray(v) ? v.join(' + ') : v)}</span>`).join('')}</div>
        </div>
        <div class="v2-auto-prompt"><div class="v2-field-head"><span>当次情绪提示词</span><span>参数快照</span></div><div class="v2-history-prompt">${esc(h.prompt || '')}</div></div>
        <div class="v2-section-label">字卡与当前位置 <span>随主字卡库同步</span></div>
        <div class="v2-history-items">${items.length ? items.map(it => `<div class="v2-card-row ${it.deleted ? 'deleted' : ''}">
          <span class="v2-card-row-main"><b>${esc(it.text)}</b><span>${it.deleted ? '已删除' : '生成于 ' + esc(fmtDateTime(h.at))}</span></span>
          <span class="v2-card-source">${it.deleted ? '已删除' : esc(groupName(it.groupId) || '未分组')}</span>
        </div>`).join('') : '<div class="v2-empty-line">这个批次没有保存字卡明细（旧记录）。</div>'}</div>
        <button class="btn danger block" id="histDetailDelete" style="margin-top:14px">删除这个批次</button>`,
      onMount(a) {
        a.body.querySelector('#histDetailDelete').onclick = async () => {
          if (!(await confirmDialog({ title: '删除这个批次记录？', text: '只删除生成记录，已经填入的字卡不会删除。', ok: '删除', danger: true }))) return;
          db.data.ai.autoHistory = db.data.ai.autoHistory.filter(x => x.id !== h.id); save();
          a.close(() => refresh && refresh());
        };
      },
    });
  }

  function openPromptSheet() {
    const refs = [
      ['温柔陪伴', `语气温和、真诚，像${role.name}在认真回应用户。保留生活感和牵挂，不使用机械客服语气，不刻意煽情。`],
      ['轻快俏皮', '语气轻快、俏皮，偶尔开个小玩笑，但不要喧宾夺主。'],
      ['安静克制', '语气安静克制，句子简短，留一点空白，不急着给建议。'],
    ];
    openSheet({
      title: '字卡情绪提示词',
      body: `<div class="v2-auto-default-note">${icon('fileText')}<div><b>全局默认提示词</b><span>每次生成自动携带，当次调整不会覆盖这里</span></div></div>
        <div class="v2-auto-prompt-sheet"><div class="v2-field-head"><span>情绪与人设要求</span><span id="promptSheetCount">${prompt.length} / 300</span></div><textarea class="textarea v2-auto-prompt-input" id="autoPromptSheet" maxlength="300">${esc(prompt)}</textarea></div>
        <div class="v2-section-label">快速参考 <span>点击只会替换编辑内容</span></div>
        <div class="v2-auto-refs">${refs.map(([name], i) => `<button data-ref="${i}">${name}</button>`).join('')}</div>
        <div class="v2-auto-ai-note">${icon('sparkles')}<div><b>与标签一起交给 AI</b><p>标签负责内容条件，提示词负责情感和人设，两者共同影响本批 5 条字卡。</p></div></div>`,
      footer: `<button class="btn" id="promptUse">使用本次</button><button class="btn green" id="promptSaveDefault" style="flex:1;margin-left:8px">保存默认提示词</button>`,
      onMount(a) {
        const ta = a.body.querySelector('#autoPromptSheet');
        const count = a.body.querySelector('#promptSheetCount');
        ta.addEventListener('input', () => { count.textContent = `${ta.value.length} / 300`; });
        a.body.querySelectorAll('[data-ref]').forEach(b => b.onclick = () => {
          ta.value = refs[+b.dataset.ref][1]; count.textContent = `${ta.value.length} / 300`; ta.focus();
        });
        a.el.querySelector('#promptUse').onclick = () => { prompt = ta.value; a.close(() => draw()); };
        a.el.querySelector('#promptSaveDefault').onclick = () => {
          prompt = ta.value; db.data.ai.cardPrompt = prompt; save();
          a.close(() => { draw(); toast('已保存默认提示词', { ic: 'check' }); });
        };
      },
    });
  }

  function openTagManager() {
    if (!Array.isArray(db.data.ai.autoTagDims)) db.data.ai.autoTagDims = autoTagDims();
    pruneSelectedTags();
    const managerHtml = () => {
      const dims = autoTagDims();
      return `<div class="v2-auto-tag-manager">
        <div class="v2-auto-default-note">${icon('fileText')}<div><b>标签负责内容条件</b><span>每个大标签是一组条件；自动模式每组随机抽 1 个小标签，没有小标签时抽到「无」。</span></div></div>
        ${dims.length ? dims.map(dim => `<section class="v2-auto-tag-group" data-dim="${esc(dim.id)}">
          <header class="v2-auto-tag-head">
            <div><b>${esc(dim.name)}</b><span>抽取池 ${dim.options.length + 1} 项</span></div>
            <div class="v2-auto-tag-ops">
              <button data-tag-rename="${esc(dim.id)}" aria-label="重命名大标签">${icon('edit')}</button>
              <button data-tag-delete-group="${esc(dim.id)}" aria-label="删除大标签">${icon('trash')}</button>
            </div>
          </header>
          <div class="v2-auto-chips v2-auto-tag-chips">
            <span class="v2-auto-tag-chip default">无</span>
            ${dim.options.map((opt, i) => `<span class="v2-auto-tag-chip">${esc(opt)}<button data-tag-remove="${i}" data-dim="${esc(dim.id)}" aria-label="删除标签 ${esc(opt)}">${icon('close')}</button></span>`).join('')}
          </div>
          <button class="v2-auto-add-tag" data-add-tags="${esc(dim.id)}">${icon('plus')}添加标签</button>
        </section>`).join('') : `<div class="v2-auto-tag-empty">还没有大标签。点击下方按钮创建第一组，再添加小标签。</div>`}
        <button class="btn block v2-auto-tag-addgroup" id="autoTagAddGroup">${icon('plus')}新增大标签</button>
      </div>`;
    };
    openSheet({
      title: '自动创造标签',
      className: 'v2-auto-tag-sheet',
      body: '<div id="autoTagManager"></div>',
      footer: `<button class="btn green block" id="autoTagDone">完成</button>`,
      onMount(a) {
        const host = a.body.querySelector('#autoTagManager');
        const commit = () => { save(); pruneSelectedTags(); refresh(); draw(); };
        const refresh = () => {
          host.innerHTML = managerHtml();
          bind();
        };
        const addTags = id => {
          const dim = autoTagDims().find(d => d.id === id);
          if (!dim) return;
          openSheet({
            title: `添加标签 · ${esc(dim.name)}`,
            body: `<p class="v2-edit-hint" style="margin:0 0 12px">每行一条；空行、重复标签和内置「无」会自动跳过。</p>
              <div class="v2-edit-field" style="margin:0"><div class="v2-field-head"><span>小标签</span><span>每行一条</span></div><textarea class="textarea v2-add-textarea" id="autoTagBatchInput" placeholder="例如：\n加班\n旅行"></textarea></div>`,
            footer: `<button class="btn" id="autoTagBatchCancel">取消</button><button class="btn green" id="autoTagBatchSave" style="flex:1;margin-left:8px">添加标签</button>`,
            onMount(b) {
              const ta = b.body.querySelector('#autoTagBatchInput');
              ta.focus();
              b.el.querySelector('#autoTagBatchCancel').onclick = () => b.close();
              b.el.querySelector('#autoTagBatchSave').onclick = () => {
                const seen = new Set(dim.options.map(normalizeStrict));
                const lines = String(ta.value || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
                let added = 0;
                for (const line of lines) {
                  const key = normalizeStrict(line);
                  if (!key || key === '无' || seen.has(key)) continue;
                  seen.add(key);
                  dim.options.push(line);
                  added++;
                }
                if (!added) { toast('没有可添加的新标签', { ic: 'info' }); return; }
                b.close(() => { commit(); toast(`已添加 ${added} 个标签`, { ic: 'check' }); });
              };
            },
          });
        };
        const renameDim = id => {
          const dim = autoTagDims().find(d => d.id === id);
          if (!dim) return;
          openSheet({
            title: '重命名大标签',
            body: `<div class="v2-edit-field" style="margin:0"><div class="v2-field-head"><span>大标签名称</span><span>最多 12 字</span></div><input class="input" id="autoTagDimName" maxlength="12" value="${esc(dim.name)}" placeholder="填写大标签名称"></div>`,
            footer: `<button class="btn" id="autoTagDimCancel">取消</button><button class="btn green" id="autoTagDimSave" style="flex:1;margin-left:8px">保存修改</button>`,
            onMount(b) {
              const input = b.body.querySelector('#autoTagDimName');
              const saveRename = () => {
                const name = input.value.trim();
                if (!name) { toast('先填写大标签名称', { ic: 'info', ms: 2000 }); return; }
                if (autoTagDims().some(d => d.id !== id && normalizeStrict(d.name) === normalizeStrict(name))) { toast('已经有同名的大标签', { ic: 'info' }); return; }
                dim.name = name;
                b.close(() => { commit(); toast('大标签已重命名', { ic: 'check' }); });
              };
              input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); saveRename(); } });
              input.focus();
              b.el.querySelector('#autoTagDimCancel').onclick = () => b.close();
              b.el.querySelector('#autoTagDimSave').onclick = saveRename;
            },
          });
        };
        const addDim = () => {
          openSheet({
            title: '新增大标签',
            body: `<p class="v2-edit-hint" style="margin:0 0 12px">大标签是一组内容条件；新建后再为它添加小标签。</p>
              <div class="v2-edit-field" style="margin:0"><div class="v2-field-head"><span>大标签名称</span><span>最多 12 字</span></div><input class="input" id="autoTagNewDim" maxlength="12" placeholder="例如：话题"></div>`,
            footer: `<button class="btn" id="autoTagNewCancel">取消</button><button class="btn green" id="autoTagNewSave" style="flex:1;margin-left:8px">创建大标签</button>`,
            onMount(b) {
              const input = b.body.querySelector('#autoTagNewDim');
              const create = () => {
                const name = input.value.trim();
                if (!name) { toast('先填写大标签名称', { ic: 'info' }); return; }
                if (autoTagDims().some(d => normalizeStrict(d.name) === normalizeStrict(name))) { toast('已经有同名的大标签', { ic: 'info' }); return; }
                db.data.ai.autoTagDims.push({ id: uid('tag'), name, options: [] });
                b.close(() => { commit(); toast('大标签已创建', { ic: 'check' }); });
              };
              input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); create(); } });
              input.focus();
              b.el.querySelector('#autoTagNewCancel').onclick = () => b.close();
              b.el.querySelector('#autoTagNewSave').onclick = create;
            },
          });
        };
        const bind = () => {
          host.querySelectorAll('[data-tag-rename]').forEach(b => b.onclick = () => renameDim(b.dataset.tagRename));
          host.querySelectorAll('[data-tag-delete-group]').forEach(b => b.onclick = async () => {
            const dim = autoTagDims().find(d => d.id === b.dataset.tagDeleteGroup);
            if (!dim) return;
            const ok = await confirmDialog({ title: `删除「${dim.name}」？`, text: '这个条件组和其中的小标签会被删除；已有字卡、生成结果和历史记录不受影响。', ok: '删除大标签', danger: true });
            if (!ok) return;
            db.data.ai.autoTagDims = autoTagDims().filter(d => d.id !== dim.id);
            delete selectedTags[dim.id];
            commit();
            toast('大标签已删除', { ic: 'trash' });
          });
          host.querySelectorAll('[data-tag-remove]').forEach(b => b.onclick = () => {
            const dim = autoTagDims().find(d => d.id === b.dataset.dim);
            if (!dim) return;
            const [removed] = dim.options.splice(Number(b.dataset.tagRemove), 1);
            commit();
            toast(`已删除标签「${removed || ''}」`, { ic: 'trash' });
          });
          host.querySelectorAll('[data-add-tags]').forEach(b => b.onclick = () => addTags(b.dataset.addTags));
          host.querySelector('#autoTagAddGroup').onclick = addDim;
        };
        refresh();
        a.el.querySelector('#autoTagDone').onclick = () => a.close();
      },
    });
  }

  function openResultEdit(i) {
    const r = result[i];
    openSheet({
      title: '编辑生成字卡',
      body: `<p class="v2-edit-hint" style="margin:0 0 14px">保存后才会写入最终生成结果</p>
        <div class="v2-edit-field"><div class="v2-field-head"><span>字卡内容</span><span><span id="resultEditCount">${r.text.length}</span> / 200</span></div><textarea class="v2-auto-prompt-input" id="resultEditText" maxlength="200">${esc(r.text)}</textarea></div>`,
      footer: `<button class="btn" id="resultEditCancel">取消</button><button class="btn green" id="resultEditSave">保存修改</button>`,
      onMount(a) {
        const ta = a.body.querySelector('#resultEditText');
        ta.addEventListener('input', () => { a.body.querySelector('#resultEditCount').textContent = ta.value.length; });
        a.el.querySelector('#resultEditCancel').onclick = () => a.close();
        a.el.querySelector('#resultEditSave').onclick = () => {
          const text = ta.value.trim(); if (!text) { toast('先写点内容', { ic: 'info' }); return; }
          r.text = text; a.close(() => draw());
        };
      },
    });
  }

  function openResultGroupPicker(i) {
    const r = result[i];
    let picked = r.groupId || null;
    const rows = () => `<button class="v2-group-opt ${picked === null ? 'on' : ''}" data-pickgroup=""><span class="v2-batch-radio">${picked === null ? icon('check') : ''}</span><span class="v2-group-opt-main"><b>未分组</b><small>先填入，之后再整理</small></span>${icon('folder')}</button>
      ${(db.data.cardGroups || []).filter(g => (g.cat || 'main') === 'main' && !g.disabled).map(g => `<button class="v2-group-opt ${picked === g.id ? 'on' : ''}" data-pickgroup="${esc(g.id)}"><span class="v2-batch-radio">${picked === g.id ? icon('check') : ''}</span><span class="v2-group-opt-main"><b>${esc(g.name)}</b><small>已有 ${mainCards().filter(c => c.groupId === g.id).length} 条字卡</small></span>${icon('folder')}</button>`).join('')}`;
    openSheet({
      title: '选择填入分组',
      body: `<p class="v2-edit-hint" style="margin-bottom:12px">为当前字卡选择主字卡库中的位置</p><div class="v2-group-picker" id="resultGroupRows">${rows()}</div><button class="btn block" id="pickNewGroup" style="margin-top:12px">${icon('plus')}新建分组</button>`,
      footer: `<button class="btn" id="groupCancel">取消</button><button class="btn green" id="groupConfirm">确认分组</button>`,
      onMount(a) {
        const bind = () => {
          a.body.querySelectorAll('[data-pickgroup]').forEach(x => x.onclick = () => {
            picked = x.dataset.pickgroup || null;
            a.body.querySelector('#resultGroupRows').innerHTML = rows();
            bind();
          });
        };
        bind();
        a.el.querySelector('#groupCancel').onclick = () => a.close();
        a.el.querySelector('#groupConfirm').onclick = () => { r.groupId = picked; a.close(() => draw()); };
        a.body.querySelector('#pickNewGroup').onclick = () => {
          a.close(() => openGroupForm('main', null, g => { if (!g) return; r.groupId = g.id; save(); draw(); }));
        };
      },
    });
  }

  async function confirmResultDelete(i) {
    const r = result[i];
    const ok = await confirmDialog({
      title: '删除这条生成结果？',
      iconHtml: icon('trash'),
      bodyHtml: `<p>它还没有填入主字卡库，删除后不会进入历史记录，也不影响其他 ${Math.max(0, result.length - 1)} 条结果。</p>
        <div class="v2-result-del-quote">${esc(r.text)}</div>
        <div class="v2-result-del-meta">本批第 ${i + 1} 条 · ${r.groupId ? esc(groupName(r.groupId)) : '尚未选择分组'}</div>`,
      ok: '确认删除', cancel: '保留', danger: true,
    });
    if (!ok) return;
    result.splice(i, 1);
    if (!result.length) { resultAt = 0; }
    draw();
    toast('已删除生成结果', { ic: 'trash' });
  }

  async function generateCardsNow() {
    loading = true; error = ''; result = []; resultAt = 0; draw();
    try {
      pruneSelectedTags();
      const tags = {};
      for (const dim of autoTagDims()) {
        if (mode === 'auto') {
          const pool = ['无', ...dim.options];
          tags[dim.name] = [pool[Math.floor(Math.random() * pool.length)]];
        } else {
          const list = selectedTags[dim.id] || [];
          tags[dim.name] = list.length ? [...list] : ['无'];
        }
      }
      usedTags = JSON.parse(JSON.stringify(tags));
      const out = await createCards({ tags, prompt, count: 5, mode });
      result = (out.cards || []).map(text => ({ text, selected: true, groupId: selectedGroup || null }));
      resultAt = Date.now();
    } catch (e) {
      error = e.message || '生成失败';
    }
    loading = false; draw();
  }

  function historyCalendarHtml() {
    const counts = {};
    history.forEach(h => {
      const key = ymd(new Date(h.at));
      counts[key] = (counts[key] || 0) + (Number(h.filled) || 0);
    });
    const y = histMonth.getFullYear();
    const m = histMonth.getMonth();
    const first = new Date(y, m, 1);
    const start = new Date(y, m, 1 - ((first.getDay() + 6) % 7));
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const key = ymd(d);
      const other = d.getMonth() !== m;
      const count = counts[key] || 0;
      cells.push(`<button class="v2-history-day ${other ? 'other' : ''} ${key === histSelected ? 'on' : ''}" data-day="${key}"><span>${d.getDate()}</span>${count ? `<i>${count}</i>` : ''}</button>`);
    }
    return `<div class="v2-history-cal">
      <div class="v2-history-cal-head"><b>${y} 年 ${m + 1} 月</b><div class="v2-history-cal-nav"><button id="histPrev" aria-label="上个月">${icon('left')}</button><button id="histNext" aria-label="下个月">${icon('right')}</button></div></div>
      <div class="v2-history-week">${['一', '二', '三', '四', '五', '六', '日'].map(d => `<span>${d}</span>`).join('')}</div>
      <div class="v2-history-days">${cells.join('')}</div>
    </div>`;
  }

  function historyListHtml() {
    const rows = history.filter(h => ymd(new Date(h.at)) === histSelected);
    if (!history.length) {
      return `<div class="v2-history-empty"><div class="v2-history-empty-ico">${icon('fileText')}<i></i></div><b>还没有字卡历史</b><p>成功填入分组的生成字卡，才会出现在这里。普通生成结果不会一直占用记录空间。</p></div>
        <button class="btn green block" id="histCreate">${icon('sparkles')}去创造字卡</button>`;
    }
    const [yy, mm, dd] = histSelected.split('-').map(Number);
    const total = rows.reduce((n, h) => n + (Number(h.filled) || 0), 0);
    const cards = rows.map(h => {
      const tags = Object.entries(h.tags || {}).map(([k, v]) => `${k}：${Array.isArray(v) ? v.join(' + ') : v}`).join(' · ');
      return `<div class="v2-history-card" data-hist="${esc(h.id)}">
        <div class="v2-history-top"><b>${esc(hm(new Date(h.at)))}</b><div class="v2-history-top-right"><span class="v2-history-mode">${h.mode === 'auto' ? '自动' : '手动'}</span>${histManage ? `<button class="v2-history-del" data-hist-del="${esc(h.id)}" aria-label="删除历史">${icon('trash')}</button>` : icon('right')}</div></div>
        <div class="v2-history-tags">${esc(tags)}</div>
        <div class="v2-history-meta"><span>${esc(String(h.filled || 0))} 条成功填入</span><span>查看批次详情</span></div>
      </div>`;
    }).join('');
    return `<div class="v2-history-day-head"><b>${mm} 月 ${dd} 日</b><span>${rows.length} 个批次 · 共 ${total} 条</span></div>
      ${rows.length ? cards : '<div class="v2-history-day-empty">这一天还没有生成记录。</div>'}`;
  }

  function draw() {
    const resultView = result.length > 0;
    const failureView = !!error && !result.length;
    root.innerHTML = `<div class="page v2-auto-page">
      <header class="appbar">
        <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
        <div class="appbar-title grow">${resultView ? '生成结果' : (failureView ? '生成未完成' : '自动创造字卡')}</div>
        <div class="v2-top-links">
          <button class="v2-top-link" id="autoTagsTop">标签</button>
          <button class="v2-top-link" id="autoPromptTop">提示词</button>
        </div>
      </header>
      ${resultView || failureView ? '' : `<div class="v2-seg v2-auto-tabs"><button data-mode="manual" class="${mode === 'manual' ? 'on' : ''}">手动</button><button data-mode="auto" class="${mode === 'auto' ? 'on' : ''}">自动</button><button data-mode="history" class="${mode === 'history' ? 'on' : ''}">历史记录</button></div>`}
      <div class="v2-auto-scroll page-body pad" id="autoScroll"></div>
    </div>`;
    const box = root.querySelector('#autoScroll');
    root.querySelector('#btnBack').onclick = () => {
      if (result.length) { result = []; resultAt = 0; error = ''; draw(); return; }
      if (error) { error = ''; draw(); return; }
      back('/cards');
    };
    const topLinks = root.querySelector('.v2-top-links');
    const topTags = root.querySelector('#autoTagsTop');
    const topPrompt = root.querySelector('#autoPromptTop');
    if (topLinks) topLinks.hidden = resultView || failureView || (mode === 'history' && !history.length);
    if (topTags) {
      topTags.hidden = mode === 'history';
      topTags.onclick = () => openTagManager();
    }
    if (topPrompt) {
      topPrompt.hidden = mode === 'history' && !history.length;
      topPrompt.textContent = mode === 'history' ? (histManage ? '完成' : '管理') : '提示词';
      topPrompt.onclick = () => {
        if (mode === 'history') { histManage = !histManage; draw(); }
        else openPromptSheet();
      };
    }
    root.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
      const next = b.dataset.mode;
      // 历史记录用独立路由，详情返回时才能准确回到历史列表，不会在二级/三级之间来回跳
      if (next === 'history' && !ctx.path.endsWith('/history')) { go('/cards/auto/history'); return; }
      if (next !== 'history' && ctx.path.endsWith('/history')) { go('/cards/auto?tab=' + next); return; }
      mode = next; error = ''; result = []; resultAt = 0; usedTags = {}; histManage = false;
      if (mode === 'history') {
        history = db.data.ai.autoHistory || [];
        const base = history[0] ? new Date(history[0].at) : new Date();
        histMonth = new Date(base.getFullYear(), base.getMonth(), 1);
        histSelected = ymd(base);
      }
      draw();
    });
    if (mode === 'history') {
      box.innerHTML = `<div class="v2-history-view">${historyCalendarHtml()}${historyListHtml()}</div>`;
      const goMonth = delta => {
        const d = new Date(histMonth.getFullYear(), histMonth.getMonth() + delta, 1);
        const inMonth = history.filter(h => {
          const x = new Date(h.at);
          return x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth();
        });
        histMonth = d;
        histSelected = inMonth[0] ? ymd(new Date(inMonth[0].at)) : ymd(d);
        draw();
      };
      const prev = box.querySelector('#histPrev'); if (prev) prev.onclick = () => goMonth(-1);
      const next = box.querySelector('#histNext'); if (next) next.onclick = () => goMonth(1);
      box.querySelectorAll('[data-day]').forEach(b => b.onclick = () => {
        histSelected = b.dataset.day;
        const [y, m] = histSelected.split('-').map(Number);
        histMonth = new Date(y, m - 1, 1);
        draw();
      });
      const create = box.querySelector('#histCreate');
      if (create) create.onclick = () => { mode = 'manual'; draw(); };
      box.querySelectorAll('[data-hist-del]').forEach(b => b.onclick = async e => {
        e.stopPropagation();
        if (!(await confirmDialog({ title: '删除这条生成记录？', text: '只删除历史记录，已经填入的字卡不会删除。', ok: '删除', danger: true }))) return;
        db.data.ai.autoHistory = db.data.ai.autoHistory.filter(h => h.id !== b.dataset.histDel); save();
        history = db.data.ai.autoHistory; draw();
      });
      box.querySelectorAll('[data-hist]').forEach(card => card.onclick = e => {
        if (e.target.closest('[data-hist-del]')) return;
        const h = history.find(x => x.id === card.dataset.hist);
        if (h) go(`/cards/auto/history/${encodeURIComponent(h.id)}?day=${histSelected}`);
      });
      return;
    }
    if (result.length) {
      const selectedCount = result.filter(r => r.selected).length;
      box.innerHTML = `<div class="v2-result-view">
        <div class="v2-auto-result-head"><b>本批生成 ${result.length} 条</b><span>${mode === 'auto' ? '自动模式' : '手动模式'} · ${hm(new Date(resultAt || Date.now()))}</span></div>
        <div class="v2-result-selectbar"><span>已选择 ${selectedCount} 条</span><span>可分别选择分组</span><button id="resultAll">${icon('check')} 全选</button></div>
        ${result.map((r, i) => `<div class="v2-result-card ${r.selected ? 'on' : ''}" data-ri="${i}">
          <span class="v2-result-check">${r.selected ? icon('check') : ''}</span>
          <div class="v2-result-card-main">
            <div class="v2-result-text">${esc(r.text)}</div>
            <div class="v2-result-card-foot">
              <button class="v2-result-group" data-rg="${i}">${icon('folder')}<span>${esc(r.groupId ? groupName(r.groupId) : '未选择分组')}</span>${icon('right')}</button>
              <div class="v2-result-actions"><button data-re="${i}" aria-label="编辑">${icon('edit')}</button><button data-rdel="${i}" aria-label="删除">${icon('trash')}</button></div>
            </div>
          </div>
        </div>`).join('')}
        <div class="v2-result-footnote">只有成功填入的字卡才会进入历史记录</div>
        <button class="btn green block" id="fillCards">${icon('sparkles')}填入已选 ${selectedCount} 条</button>
      </div>`;
      box.querySelectorAll('[data-ri]').forEach(card => card.addEventListener('click', e => {
        if (e.target.closest('[data-rg]') || e.target.closest('[data-re]') || e.target.closest('[data-rdel]')) return;
        const i = +card.dataset.ri; result[i].selected = !result[i].selected; draw();
      }));
      box.querySelectorAll('[data-re]').forEach(b => b.onclick = e => { e.stopPropagation(); openResultEdit(+b.dataset.re); });
      box.querySelectorAll('[data-rdel]').forEach(b => b.onclick = e => { e.stopPropagation(); confirmResultDelete(+b.dataset.rdel); });
      box.querySelectorAll('[data-rg]').forEach(b => b.onclick = e => { e.stopPropagation(); openResultGroupPicker(+b.dataset.rg); });
      box.querySelector('#resultAll').onclick = () => { const all = result.every(r => r.selected); result.forEach(r => r.selected = !all); draw(); };
      box.querySelector('#fillCards').onclick = () => {
        const picked = result.filter(r => r.selected && r.text.trim());
        if (!picked.length) { toast('先选择要填入的字卡', { ic: 'info' }); return; }
        const items = picked.map(r => {
          const card = addCard(r.text.trim(), 'ai', 'main', true, { groupId: r.groupId || null });
          return { cardId: card?.id || null, text: r.text.trim(), groupId: r.groupId || null, at: Date.now() };
        });
        const batchTags = mode === 'auto' && Object.keys(usedTags || {}).length ? usedTags : selectedLabels();
        const batch = { id: uid('auto'), at: Date.now(), mode, tags: JSON.parse(JSON.stringify(batchTags)), prompt, count: result.length, filled: picked.length, items, groupIds: [...new Set(picked.map(r => r.groupId || ''))] };
        db.data.ai.autoHistory.unshift(batch); save();
        result = []; resultAt = 0; error = ''; draw();
        toast(`已填入 ${picked.length} 条字卡`, { ic: 'check' });
      };
      return;
    }
    if (failureView) {
      const tags = Object.keys(usedTags || {}).length ? usedTags : selectedLabels();
      box.innerHTML = `<div class="v2-generate-fail">
        <div class="v2-generate-fail-ico">${icon('fileText')}<i></i></div>
        <h2>这次没有生成成功</h2>
        <p>标签和当次提示词都已保留，<br>不需要重新选择，可以直接重试。</p>
        <div class="v2-generate-fail-card">
          ${Object.entries(tags || {}).map(([k, v]) => `<div class="v2-generate-fail-tag"><i></i><span>${esc(k)}：${esc(Array.isArray(v) ? v.join(' + ') : v)}</span></div>`).join('')}
          <div class="v2-generate-fail-tag error"><i></i><span>${esc(error)}</span></div>
        </div>
        <button class="btn green block" id="retryGenerate">${icon('refresh')}重新生成 5 条</button>
      </div>`;
      box.querySelector('#retryGenerate').onclick = () => generateCardsNow();
      return;
    }
    const intro = mode === 'manual'
      ? '每个大标签可不选、单选或多选；「无」表示不限制这个维度。'
      : '自动模式：系统会从每个大标签下随机抽取 1 个小标签，「无」也会参与；你只需要填写提示词。';
    const dims = autoTagDims();
    box.innerHTML = `<div class="v2-auto-intro">${intro}</div>
      ${dims.length ? dims.map(dim => `<div class="v2-auto-dim ${mode === 'auto' ? 'readonly' : ''}" data-dim="${esc(dim.id)}"><div class="v2-auto-dim-head"><b>${esc(dim.name)}</b><span>${mode === 'auto' ? `系统随机 · 抽取池 ${dim.options.length + 1} 个` : `已选 ${(selectedTags[dim.id] || []).length} 个`}</span></div>${mode === 'auto'
        ? `<div class="v2-auto-chips readonly">${['无', ...dim.options].map(opt => `<button class="on" disabled>${esc(opt)}</button>`).join('')}</div>`
        : tagChips(dim, selectedTags[dim.id] || [], 'manual')}</div>`).join('') : `<div class="v2-auto-tag-empty">还没有大标签。点击右上角「标签」添加条件组和标签。</div>`}
      <button class="v2-auto-prompt-row" id="openPromptRow">${icon('fileText')}<span><b>字卡情绪提示词</b><small>${esc(prompt || '填写字卡的情绪与人设要求')}</small></span>${icon('right')}</button>
      <div class="v2-auto-footnote">标签可自由组合，生成后再修改和分组</div>
      ${error ? `<div class="v2-error-box">${icon('alert')} ${esc(error)}</div>` : ''}
      <button class="btn green block" id="autoGen" ${loading ? 'disabled' : ''}>${loading ? '正在生成…' : `生成 5 条字卡`}</button>`;
    box.querySelectorAll('.v2-auto-dim').forEach(el => {
      el.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => {
        const dim = dims.find(d => d.id === el.dataset.dim);
        if (!dim) return;
        const opt = b.dataset.opt;
        const list = selectedTags[dim.id] || [];
        if (opt === '无') {
          if (mode === 'auto') return;
          delete selectedTags[dim.id];
        } else if (list.includes(opt)) {
          const next = list.filter(x => x !== opt);
          if (next.length) selectedTags[dim.id] = next;
          else delete selectedTags[dim.id];
        } else {
          selectedTags[dim.id] = [...list, opt];
        }
        draw();
      });
    });
    box.querySelector('#openPromptRow').onclick = () => openPromptSheet();
    box.querySelector('#autoGen').onclick = generateCardsNow;
  }
  draw();
  return () => {};
}

export function AutoHistoryDetailView(root, ctx) {
  const h = (db.data.ai.autoHistory || []).find(x => x.id === ctx.params.id);
  const day = h ? ymd(new Date(h.at)) : ymd(new Date());
  if (!h) {
    root.innerHTML = `<div class="page v2-auto-page">
      <header class="appbar">
        <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
        <div class="appbar-title grow">生成批次</div>
      </header>
      <div class="page-body pad">${emptyState({ ic: 'archive', title: '记录不见了', text: '这个生成批次可能已经被删除。' })}</div>
    </div>`;
    root.querySelector('#btnBack').onclick = () => back('/cards/auto/history');
    return () => {};
  }
  const items = (h.items || []).map(it => {
    const c = it.cardId ? db.data.wordCards.find(x => x.id === it.cardId) : null;
    return { text: c?.text || it.text, groupId: c?.groupId ?? it.groupId, deleted: !c };
  });
  root.innerHTML = `<div class="page v2-auto-page">
    <header class="appbar">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">生成批次</div>
      <button class="v2-top-link" id="histDetailDelete">删除</button>
    </header>
    <div class="page-body pad">
      <div class="v2-ai-hero small">
        <small>${esc(h.mode === 'auto' ? '自动模式' : '手动模式')} · ${esc(fmtDateTime(h.at))}</small>
        <h2>本批 ${esc(String(h.count || 0))} 条，<br>成功填入 ${esc(String(h.filled || 0))} 条。</h2>
        <div class="v2-ai-hero-tags">${Object.entries(h.tags || {}).map(([k, v]) => `<span>${esc(k)}：${esc(Array.isArray(v) ? v.join(' + ') : v)}</span>`).join('')}</div>
      </div>
      <div class="v2-history-detail-prompt">${icon('fileText')}<div><b>当次情绪提示词</b><p>${esc(h.prompt || '没有保存提示词')}</p></div></div>
      <div class="v2-section-label">字卡与当前位置 <span>随主字卡库同步</span></div>
      <div class="v2-history-detail-items">${items.length ? items.map(it => `<div class="v2-history-detail-item ${it.deleted ? 'deleted' : ''}">
        <b>${esc(it.text)}</b>
        <div class="v2-history-detail-meta"><span>生成于 ${esc(hm(new Date(h.at)))}</span>${it.deleted ? `<span class="deleted">${icon('trash')}已删除</span>` : `<span>${icon('folder')}${esc(groupName(it.groupId) || '未分组')}</span>`}</div>
      </div>`).join('') : '<div class="v2-empty-line">这个批次没有保存字卡明细。</div>'}</div>
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => back(`/cards/auto/history?day=${day}`);
  root.querySelector('#histDetailDelete').onclick = async () => {
    if (!(await confirmDialog({ title: '删除这个批次记录？', text: '只删除生成记录，已经填入的字卡不会删除。', ok: '删除', danger: true }))) return;
    db.data.ai.autoHistory = db.data.ai.autoHistory.filter(x => x.id !== h.id);
    save(); toast('已删除生成记录', { ic: 'trash' });
    back(`/cards/auto/history?day=${day}`);
  };
  return () => {};
}

export function BatchCardsView(root) {
  // 单批上限。模型必须把每条字卡原样或改后回吐一遍，
  // 条数一多就会撑爆「120 秒超时」或服务商的输出长度上限，所以按批切分串行处理。
  const BATCH_SIZE = 30;
  let groupId = '';
  let prompt = '';
  let stage = 'pick';
  let result = [];
  let batchShowAll = false;
  let done = null;
  let error = '';
  let loading = false;
  let alive = true;
  let progress = null;
  const groups = (db.data.cardGroups || []).filter(g => (g.cat || 'main') === 'main').map(g => ({ ...g, count: mainCards().filter(c => c.groupId === g.id).length }));
  const cardsOf = gid => mainCards().filter(c => (gid ? c.groupId === gid : !c.groupId));
  const groupLabel = gid => gid ? (db.data.cardGroups.find(g => g.id === gid)?.name || '分组') : '未分组';
  // 历史处理提示词：存最近用过的要求，下次点一下就能套回去
  const HIST_MAX = 20;
  const HIST_SHOW = 3;
  const histList = () => (Array.isArray(db.data.batchPrompts) ? db.data.batchPrompts : []).filter(x => x && typeof x.text === 'string' && x.text.trim());
  function histPush(text) {
    const t = String(text || '').trim();
    if (!t) return;
    const rest = histList().filter(x => x.text !== t);
    rest.unshift({ id: uid('bp'), text: t, at: Date.now() });
    db.data.batchPrompts = rest.slice(0, HIST_MAX);
    save();
  }
  function histRemove(id) {
    db.data.batchPrompts = histList().filter(x => x.id !== id);
    save();
  }
  const chunkOf = arr => {
    const out = [];
    for (let i = 0; i < arr.length; i += BATCH_SIZE) out.push(arr.slice(i, i + BATCH_SIZE));
    return out.length ? out : [[]];
  };
  // 只更新进度条那几处，不整体重绘，避免动画和滚动位置反复重置
  function paintProgress() {
    if (!progress) return;
    const t = root.querySelector('#batchProgText');
    const s = root.querySelector('#batchProgSub');
    const b = root.querySelector('#batchProgBar');
    if (t) t.textContent = `第 ${progress.cur} / ${progress.total} 批`;
    if (s) s.textContent = `已完成 ${progress.doneCount} / ${progress.totalCount} 条`;
    if (b) b.style.width = (progress.totalCount ? (progress.doneCount / progress.totalCount) * 100 : 0) + '%';
  }
  async function runBatch() {
    const all = cardsOf(groupId);
    const chunks = chunkOf(all);
    progress = { total: chunks.length, cur: 0, doneCount: 0, totalCount: all.length };
    const merged = [];
    let stopped = '';
    for (let i = 0; i < chunks.length; i++) {
      if (!alive) return;
      progress.cur = i + 1;
      paintProgress();
      try {
        const out = await rewriteCards({
          groupName: groupLabel(groupId),
          cards: chunks[i],
          prompt,
          // 每条给 6 秒预算，慢模型也不至于被判超时
          timeoutMs: Math.max(120000, chunks[i].length * 6000),
        });
        if (!alive) return;
        merged.push(...out.items);
        progress.doneCount += chunks[i].length;
        paintProgress();
      } catch (e) {
        stopped = (e && e.message) || '处理失败';
        break;
      }
    }
    if (!alive) return;
    loading = false;
    // 一条都没拿到才退回填写页；部分成功仍然进入对比页，别让前面的功夫白费
    if (!merged.length) { error = stopped || '处理失败'; stage = 'prompt'; draw(); return; }
    result = merged.map(it => ({ ...it, selected: it.text !== it.original }));
    batchShowAll = false;
    error = stopped ? `第 ${progress.cur} 批中断：${stopped}。已完成的 ${merged.length} 条仍可确认覆盖。` : '';
    stage = 'result';
    draw();
  }

  function draw() {
    root.innerHTML = `<div class="page v2-batch-page">
      <header class="appbar v2-center-head">
        <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
        <div class="appbar-title grow">${stage === 'confirm' ? '确认处理' : (stage === 'result' ? '处理结果' : (stage === 'done' ? '覆盖完成' : '批量处理'))}</div>
      </header>
      <div class="v2-auto-scroll page-body pad" id="batchBox"></div>
    </div>`;
    const box = root.querySelector('#batchBox');
    root.querySelector('#btnBack').onclick = () => {
      if (stage === 'processing') return;
      if (stage === 'prompt') { stage = 'pick'; draw(); return; }
      if (stage === 'confirm') { stage = 'prompt'; draw(); return; }
      if (stage === 'result') { stage = 'prompt'; draw(); return; }
      if (stage === 'done') { back('/cards'); return; }
      back('/cards');
    };
    if (stage === 'pick') {
      box.innerHTML = `<div class="v2-batch-step"><small>步骤 01 / 03 · 选择范围</small><h2>选择要处理的字卡组</h2><p>每次处理一个组，AI 只读取组内字卡正文。</p></div>
        <div class="sheet-actions v2-batch-groups">${groups.map(g => `<button class="act ${g.id === groupId ? 'on' : ''}" data-group="${esc(g.id)}" ${g.count ? '' : 'disabled'}><span class="v2-batch-radio">${g.id === groupId ? icon('check') : ''}</span><span class="v2-batch-group-main"><b>${esc(g.name)}</b>${g.count ? '' : '<small>空组暂不能进行批量处理</small>'}</span><span>${g.count} 条</span></button>`).join('')}</div>
        ${!groups.some(g => g.count) ? '<div class="v2-info-box">还没有可处理的主字卡组。</div>' : ''}
        <button class="btn green block" id="batchNext" ${groupId ? '' : 'disabled'}>预览组内 ${groupId ? cardsOf(groupId).length : 0} 条字卡</button>`;
      box.querySelectorAll('[data-group]').forEach(b => b.onclick = () => { if (b.disabled) return; groupId = b.dataset.group; draw(); });
      box.querySelector('#batchNext').onclick = () => {
        const previewCards = cardsOf(groupId);
        openSheet({
          title: `预览组内 ${previewCards.length} 条字卡`,
          body: `<div class="v2-batch-preview-list">${previewCards.map((c, i) => `<div class="v2-batch-preview-row"><span>${i + 1}</span><p>${esc(c.text)}</p></div>`).join('')}</div>`,
          footer: `<button class="btn" id="previewClose">返回</button><button class="btn green" id="previewNext" style="flex:1;margin-left:8px">下一步：填写处理提示词</button>`,
          onMount(a) {
            a.el.querySelector('#previewClose').onclick = () => a.close();
            a.el.querySelector('#previewNext').onclick = () => a.close(() => { stage = 'prompt'; error = ''; draw(); });
          },
        });
      };
      return;
    }
    if (stage === 'prompt') {
      const cards = cardsOf(groupId);
      const hist = histList().slice(0, HIST_SHOW);
      box.innerHTML = `<div class="v2-batch-step"><small>步骤 02 / 03 · 填写提示词</small></div>
        <div class="v2-batch-group-card">${icon('folder')}<div><b>${esc(groupLabel(groupId))}</b><span>处理范围已确认</span></div><strong>${cards.length} 条</strong></div>
        <div class="v2-batch-title-row"><h2>想怎么处理这组字卡？</h2><span>必填</span></div>
        <div class="v2-batch-prompt-card">
          <textarea class="v2-batch-prompt-input" id="batchPrompt" maxlength="300" placeholder="例如：把语气改得更温和自然，减少命令式表达；每条不超过 24 字。">${esc(prompt)}</textarea>
          <div class="v2-batch-prompt-count" id="batchPromptCount">${prompt.length} / 300</div>
        </div>
        ${hist.length ? `<div class="v2-batch-history">
          <div class="v2-batch-history-head">${icon('clock')}<span>历史提示词</span><em>点一下填入</em></div>
          ${hist.map(h => `<div class="v2-batch-history-row" data-hp="${esc(h.id)}"><p>${esc(h.text)}</p><button class="v2-batch-history-del" data-hpd="${esc(h.id)}" aria-label="删除这条提示词">${icon('trash')}</button></div>`).join('')}
        </div>` : ''}
        <div class="v2-section-label">本次处理边界 <span>避免误改</span></div>
        <div class="v2-batch-boundaries">
          <div>${icon('fileText')}<span>处理内容</span><b>仅字卡正文</b></div>
          <div>${icon('folder')}<span>所属分组</span><b>保持不变</b></div>
          <div>${icon('sort')}<span>组内顺序</span><b>保持不变</b></div>
        </div>
        ${error ? `<div class="v2-error-box">${icon('alert')} ${esc(error)}</div>` : ''}
        <div class="v2-batch-footnote">AI 先给出修改建议，不会直接覆盖</div>
        <button class="btn green block" id="batchRun" ${loading ? 'disabled' : ''}>${icon('sparkles')}${loading ? '正在分析…' : '生成前后对比'}</button>`;
      const ta = box.querySelector('#batchPrompt');
      ta.addEventListener('input', () => {
        prompt = ta.value;
        box.querySelector('#batchPromptCount').textContent = `${prompt.length} / 300`;
      });
      box.querySelectorAll('[data-hp]').forEach(el => el.addEventListener('click', e => {
        if (e.target.closest('[data-hpd]')) return;
        const hit = histList().find(x => x.id === el.dataset.hp);
        if (hit) { prompt = hit.text; draw(); }
      }));
      box.querySelectorAll('[data-hpd]').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation();
        histRemove(b.dataset.hpd);
        draw();
      }));
      box.querySelector('#batchRun').onclick = () => {
        if (!prompt.trim()) { error = '先写处理要求'; draw(); return; }
        histPush(prompt);
        error = ''; stage = 'confirm'; draw();
      };
      return;
    }
    if (stage === 'confirm') {
      const cards = cardsOf(groupId);
      const batches = Math.ceil(cards.length / BATCH_SIZE) || 1;
      box.innerHTML = `<div class="v2-batch-confirm-hero">
        <span>本次处理范围</span>
        <div class="v2-batch-confirm-top"><h2>${esc(groupLabel(groupId))}</h2><div><b>${cards.length}</b><small>条字卡</small></div></div>
        <p>AI 将逐条分析并返回新正文，同时说明每一条具体改了什么。</p>
      </div>
      <div class="v2-batch-confirm-card"><b>处理提示词</b><p>${esc(prompt)}</p></div>
      ${batches > 1 ? `<div class="v2-batch-confirm-tip">${icon('alert')}<div><b>将分为 ${batches} 批依次处理</b><p>每批 ${BATCH_SIZE} 条，全程约 ${Math.ceil(batches * 0.7)}–${Math.ceil(batches * 1.6)} 分钟。处理期间请不要离开本页。</p></div></div>` : ''}
      <div class="v2-batch-confirm-tip">${icon('eye')}<div><b>先预览，再决定是否覆盖</b><p>此步只生成对比结果。只有你最终确认后，原文才会被替换。</p></div></div>
      <div class="v2-batch-confirm-steps">
        <div class="v2-batch-confirm-step"><i>1</i><span>读取 ${cards.length} 条</span></div>
        <em>${icon('right')}</em>
        <div class="v2-batch-confirm-step"><i>2</i><span>生成对比${batches > 1 ? ` · ${batches} 批` : ''}</span></div>
        <em>${icon('right')}</em>
        <div class="v2-batch-confirm-step"><i>3</i><span>等待确认</span></div>
      </div>
      <div class="v2-batch-confirm-note">此步仍不会修改主字卡</div>
      <button class="btn v2-batch-start" id="batchStart">${icon('sparkles')}开始 AI 处理</button>`;
      box.querySelector('#batchStart').onclick = () => {
        loading = true; error = '';
        // 先按将要切分的批次数预置进度，否则首次渲染 processing 时 progress 还是 null，
        // 进度条整块不会输出，之后 paintProgress 找不到节点就成了空转。
        const allCards = cardsOf(groupId);
        progress = { total: chunkOf(allCards).length, cur: 1, doneCount: 0, totalCount: allCards.length };
        stage = 'processing';
        draw();
        runBatch();
      };
      return;
    }
    if (stage === 'processing') {
      const cards = cardsOf(groupId);
      const multi = !!progress && progress.total > 1;
      box.innerHTML = `<div class="v2-batch-processing">
        <div class="v2-batch-processing-orb"></div>
        <h2>正在处理「${esc(groupLabel(groupId))}」</h2>
        <p>共 ${cards.length} 条字卡${multi ? `，已自动分成 ${progress.total} 批依次处理。` : '，正在逐条生成新正文与修改说明。'}</p>
        ${multi ? `<div class="v2-batch-progress">
          <div class="v2-batch-progress-head"><b id="batchProgText">第 ${progress.cur} / ${progress.total} 批</b><span id="batchProgSub">已完成 ${progress.doneCount} / ${progress.totalCount} 条</span></div>
          <div class="v2-batch-progress-track"><i id="batchProgBar" style="width:${progress.totalCount ? (progress.doneCount / progress.totalCount) * 100 : 0}%"></i></div>
        </div>` : ''}
        <div class="v2-batch-processing-list">
          <div class="done"><i></i>读取组内 ${cards.length} 条字卡</div>
          <div class="done"><i></i>${multi ? `按每批 ${BATCH_SIZE} 条自动切分` : '应用处理提示词与字数约束'}</div>
          <div class="active"><i></i>生成新正文与修改说明</div>
          <div><i></i>汇总前后对比结果</div>
        </div>
        <div class="v2-batch-processing-foot">处理完成前，主字卡保持原样${multi ? '；请勿离开此页面' : ''}</div>
      </div>`;
      return;
    }
    if (stage === 'done' && done) {
      box.innerHTML = `<div class="v2-batch-done">
        <div class="v2-batch-done-check">${icon('check')}</div>
        <h2>已覆盖 ${done.updated} 条字卡</h2>
        <p>「${esc(done.groupName)}」已更新为本次确认的新正文，<br>另外 ${done.unchanged} 条无需修改的字卡保持原样。</p>
        <div class="v2-batch-done-stats"><div><b>${done.updated}</b><span>成功更新</span></div><div><b>${done.unchanged}</b><span>保持原文</span></div></div>
        ${done.firstText ? `<div class="v2-batch-done-card"><span>更新后的字卡 01</span><p>${esc(done.firstText)}</p></div>` : ''}
        <div class="v2-batch-done-note">${icon('check')}<div><b>分组与排序均未改变</b><p>本次仅替换字卡正文，仍可在「${esc(done.groupName)}」中查看。</p></div></div>
      </div>
      <button class="btn primary block" id="batchDoneBack" style="margin-top:auto;flex:none">${icon('folder')}返回「${esc(done.groupName)}」</button>`;
      box.querySelector('#batchDoneBack').onclick = () => back('/cards');
      return;
    }
    const changed = result.filter(r => r.text !== r.original);
    const unchanged = result.length - changed.length;
    const entries = changed.map((r, idx) => ({ r, i: result.indexOf(r), n: idx + 1 }));
    const shown = batchShowAll ? entries : entries.slice(0, 3);
    const selectedChanged = changed.filter(r => r.selected && r.text.trim()).length;
    const allChangedSelected = changed.length > 0 && changed.every(r => r.selected);
    box.innerHTML = `<div class="v2-batch-step"><small>步骤 03 / 03 · 编辑处理结果</small></div>
      <div class="v2-batch-summary"><div><b>${result.length}</b><span>已分析</span></div><div><b>${changed.length}</b><span>建议修改</span></div><div><b>${unchanged}</b><span>保持原文</span></div></div>
      <div class="v2-batch-changes"><b>本批处理改了什么</b>
        <div><span>建议修改</span><em>${changed.length} 条已按提示词调整表达</em></div>
        <div><span>保持原文</span><em>${unchanged} 条无需修改</em></div>
        <div><span>处理边界</span><em>仅字卡正文，分组与顺序不变</em></div>
      </div>
      <div class="v2-batch-suggestions-head"><b>逐条修改建议</b><span>点击词条修改</span><span>共 ${changed.length} 条</span></div>
      <div class="v2-batch-list">${shown.map(({ r, i, n }) => `<div class="v2-batch-item ${r.selected ? 'on' : ''}" data-r="${i}">
        <span class="v2-batch-num">${String(n).padStart(2, '0')}</span>
        <div class="v2-batch-suggestion">
          <div class="v2-batch-original"><span>原文</span>${esc(r.original)}</div>
          <div class="v2-batch-new-row"><span>新文</span><textarea class="v2-batch-new" data-ri="${i}">${esc(r.text)}</textarea></div>
        </div>
      </div>`).join('')}</div>
      ${changed.length > 3 ? `<button class="v2-batch-more" id="batchMore">${batchShowAll ? '收起修改建议' : `查看其余 ${changed.length - 3} 条修改建议`}</button>` : ''}
      ${error ? `<div class="v2-error-box">${icon('alert')} ${esc(error)}</div>` : ''}
      <div class="v2-batch-warning">覆盖后原文无法恢复；${unchanged} 条无需修改的字卡不变</div>
      <button class="btn v2-batch-cover" id="batchApply" ${selectedChanged ? '' : 'disabled'}>${icon('alert')}${allChangedSelected ? `覆盖全部 ${changed.length} 条修改` : `覆盖已选 ${selectedChanged} 条修改`}</button>`;
    box.querySelectorAll('[data-r]').forEach(el => el.addEventListener('click', e => {
      if (e.target.closest('textarea')) return;
      const i = +el.dataset.r; result[i].selected = !result[i].selected; draw();
    }));
    box.querySelectorAll('[data-ri]').forEach(ta => ta.addEventListener('input', () => { result[+ta.dataset.ri].text = ta.value; }));
    const more = box.querySelector('#batchMore');
    if (more) more.onclick = () => { batchShowAll = !batchShowAll; draw(); };
    box.querySelector('#batchApply').onclick = async () => {
      const list = result.filter(r => r.selected && r.text.trim() && r.text !== r.original);
      if (!list.length) { toast('先选择要覆盖的字卡', { ic: 'info' }); return; }
      const remain = result.length - list.length;
      const allChanged = changed.length > 0 && changed.every(r => r.selected);
      const ok = await confirmDialog({
        title: `确认覆盖 ${list.length} 条字卡？`,
        iconHtml: icon('alertCircle'),
        bodyHtml: `<p>将把${allChanged ? '全部' : '已选'} ${list.length} 条修改建议写回「${esc(groupLabel(groupId))}」，原有正文会被新内容替换。</p>
          <div class="v2-del-warning"><b>覆盖后无法回到上一版</b><p>本次操作不保留旧版本。若仍需原文，请先取消并返回对比页查看。</p></div>
          <div class="v2-del-meta"><span>替换 ${list.length} 条有修改的字卡</span><span>${remain} 条保持不变</span></div>`,
        ok: '确认覆盖', danger: true,
      });
      if (!ok) return;
      list.forEach(r => { const c = db.data.wordCards.find(x => x.id === r.id); if (c) c.text = r.text.trim(); });
      done = { groupName: groupLabel(groupId), updated: list.length, unchanged: result.length - list.length, firstText: list[0].text.trim() };
      save(); toast(`已覆盖 ${list.length} 条字卡`, { ic: 'check' });
      stage = 'done'; result = []; batchShowAll = false; prompt = ''; error = ''; draw();
    };
  }
  draw();
  // 离开页面时停掉后续批次，避免在后台继续发请求、跑完又往已卸载的视图里写字
  return () => { alive = false; };
}
