import { db, save, activeRole, wordBankFor, moveWordBankToCard, removeWordBank } from '../store.js';
import { back } from '../../router.js';
import { toast, confirmDialog, emptyState } from '../../ui.js';
import { icon } from '../../icons.js';
import { esc } from '../../util.js';

function wbDate(ms) {
  const d = new Date(ms);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export default function WordbankView(root) {
  const role = activeRole();
  let manage = false;
  let keyword = '';
  let selected = new Set();

  root.innerHTML = `<div class="page v2-wordbank-page">
    <header class="appbar">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">造词夹</div>
      <button class="pill sm ${manage ? 'green' : ''}" id="btnManage">${manage ? '完成' : '管理'}</button>
    </header>
    <div class="v2-board-search"><label class="searchbar">${icon('search')}<input id="wbSearch" placeholder="搜索拼词内容" autocomplete="off"></label></div>
    <div class="v2-wordbank-scroll">
      <div class="v2-wordbank-head"><span id="wbCount"></span><span id="wbSort">按最新排序</span></div>
      <div id="wbList"></div>
    </div>
    <div class="v2-wb-selected" id="wbSelected" hidden></div>
    <div class="v2-manage-bar" id="manageBar" hidden>
      <button data-act="all">${icon('checkbox')}<b id="allLabel">全选</b></button>
      <button data-act="delete" class="danger">${icon('trash')}<span>删除</span></button>
      <button data-act="move">${icon('folderIn')}<span>移动到主字卡</span></button>
      <button data-act="block">${icon('lock')}<span>屏蔽</span></button>
    </div>
  </div>`;

  const list = root.querySelector('#wbList');
  const count = root.querySelector('#wbCount');
  const sort = root.querySelector('#wbSort');
  const selectedPill = root.querySelector('#wbSelected');
  const bar = root.querySelector('#manageBar');

  function items() {
    let arr = wordBankFor(role.id).filter(w => !w.blocked);
    if (keyword.trim()) {
      const k = keyword.trim().toLowerCase();
      arr = arr.filter(w => (w.text || '').toLowerCase().includes(k));
    }
    return arr;
  }
  function draw() {
    const arr = items();
    count.textContent = manage ? '选择拼词' : '全部拼词';
    sort.hidden = manage;
    if (!arr.length) {
      list.innerHTML = emptyState({ ic: 'text', title: keyword.trim() ? '没有找到' : '还没有造词', text: keyword.trim() ? '换个词试试。' : 'AI 关闭时，TA 用主字卡拼出的句子会出现在这里。' });
      bar.hidden = true;
      selectedPill.hidden = true;
      return;
    }
    list.innerHTML = arr.map(w => `<button class="v2-wb-card ${selected.has(w.id) ? 'on' : ''}" data-wb="${esc(w.id)}">
      ${manage ? `<span class="v2-wb-check">${selected.has(w.id) ? icon('check') : ''}</span>` : ''}
      <span class="v2-wb-main"><b>${esc(w.text)}</b><span>${esc(wbDate(w.createdAt))}</span></span>
      <span class="v2-wb-source">来源 ${esc(role.name)}</span>
    </button>`).join('');
    bar.hidden = !manage;
    selectedPill.hidden = !manage || !selected.size;
    selectedPill.textContent = `已选择 ${selected.size} 张拼词`;
    root.querySelector('#allLabel').textContent = arr.length && arr.every(w => selected.has(w.id)) ? '取消全选' : '全选';
    list.querySelectorAll('[data-wb]').forEach(b => b.onclick = () => {
      if (!manage) return;
      const id = b.dataset.wb;
      if (selected.has(id)) selected.delete(id); else selected.add(id);
      draw();
    });
  }
  function toggleManage() {
    manage = !manage; selected = new Set();
    root.querySelector('#btnManage').textContent = manage ? '完成' : '管理';
    root.querySelector('#btnManage').classList.toggle('green', manage);
    draw();
  }
  root.querySelector('#btnBack').onclick = () => back('/home');
  root.querySelector('#btnManage').onclick = toggleManage;
  root.querySelector('#wbSearch').addEventListener('input', e => { keyword = e.target.value; draw(); });
  bar.querySelectorAll('[data-act]').forEach(b => b.onclick = async () => {
    const arr = items();
    if (b.dataset.act === 'all') {
      if (arr.every(w => selected.has(w.id))) selected = new Set(); else selected = new Set(arr.map(w => w.id));
      draw(); return;
    }
    const ids = [...selected];
    if (!ids.length) { toast('先选择拼词', { ic: 'info' }); return; }
    if (b.dataset.act === 'delete') {
      if (!(await confirmDialog({ title: `删除选中的 ${ids.length} 条拼词？`, text: '删除后不可恢复。', ok: '删除', danger: true }))) return;
      removeWordBank(ids); selected = new Set(); draw(); toast('已删除', { ic: 'trash' });
    } else if (b.dataset.act === 'move') {
      ids.forEach(id => moveWordBankToCard(id));
      selected = new Set(); draw(); toast(`已移动 ${ids.length} 条到主字卡`, { ic: 'check' });
    } else if (b.dataset.act === 'block') {
      ids.forEach(id => { const w = db.data.wordBank.find(x => x.id === id); if (w) w.blocked = true; });
      save(); selected = new Set(); draw(); toast('已屏蔽', { ic: 'lock' });
    }
  });
  draw();
  return () => {};
}
