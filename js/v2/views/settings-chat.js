import { db, save } from '../store.js';
import { onSettingsChanged, refreshBoardPlanJobs, refreshLetterProactiveJobs, chatConfigReady, refreshChatProactiveJobs } from '../engine.js';
import { refreshCallScheduler } from '../call-session.js';
import { go, back } from '../../router.js';
import { toast, openSheet, confirmDialog } from '../../ui.js';
import { icon } from '../../icons.js';
import { esc } from '../../util.js';

const REPLY_OPTIONS = [['1', '1 条'], ['2', '2 条'], ['3', '3 条'], ['random', '随机']];

function fmtWait(v) {
  const n = Number(v) || 0;
  if (n < 60) return `${n}秒`;
  if (n < 3600) return `${n % 60 === 0 ? n / 60 : (n / 60).toFixed(1)}分`;
  const h = n / 3600;
  return `${h % 1 === 0 ? h : h.toFixed(1)}小时`;
}

function fmtProactiveInterval(v) {
  const n = Math.max(1, Math.round(Number(v) || 1));
  if (n < 60) return `${n}秒`;
  const m = Math.floor(n / 60), s = n % 60;
  return s ? `${m}分${s}秒` : `${m}分钟`;
}

function dualRange({ key, min, max, value, unit, title, sub, fmt }) {
  const f = fmt === 'wait' ? fmtWait : (v => String(v));
  const [a, b] = value;
  const unitTag = fmt === 'wait' ? '' : ` <span class="v2-range-unit">${esc(unit)}</span>`;
  return `<div class="v2-range-card" data-range="${key}" data-min="${min}" data-max="${max}" data-fmt="${fmt || ''}">
    <div class="v2-range-head"><div><b>${esc(title)}</b><span>${esc(sub)}</span></div><em><span data-vmin>${esc(f(a))}</span>–<span data-vmax>${esc(f(b))}</span>${unitTag} <small data-mode>${a === b ? '固定' : '随机'}</small></em></div>
    <div class="v2-range-values"><span>${esc(f(min))}</span><span>${esc(f(max))}</span></div>
    <div class="v2-range"><input type="range" min="${min}" max="${max}" value="${a}" data-r1><input type="range" min="${min}" max="${max}" value="${b}" data-r2><div class="v2-range-track"></div></div>
  </div>`;
}

export default function ChatSettings(root, ctx) {
  let tab = ['msg', 'board', 'letter'].includes(ctx.query.tab) ? ctx.query.tab : 'msg';
  root.innerHTML = `<div class="page v2-settings-page">
    <header class="appbar">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">聊天设置</div>
      <button class="icon-btn flat" id="btnHelp">${icon('help')}</button>
    </header>
    <div class="v2-settings-tabs"><button data-tab="msg">消息页</button><button data-tab="board">留言板</button><button data-tab="letter">信封</button></div>
    <div class="page-body pad" id="settingsBody"></div>
  </div>`;
  const body = root.querySelector('#settingsBody');
  root.querySelector('#btnBack').onclick = () => back('/home');
  root.querySelector('#btnHelp').onclick = () => openSheet({
    title: '聊天设置怎么理解',
    body: `<div class="v2-help-text">
      <p><b>消息页</b>：即时聊天。每条用户消息独立触发回复；AI 开启时回复数量、等待区间生效，单条字卡数量不生效。对方每条文本回复独立有 20% 概率附带表情包、20% 概率附带 Emoji；表情混入开启时 Emoji 与文字同条发送，关闭则单独发送。主动回复按固定间隔检查；计划时间段内首次检查 100% 触发，每条计划每天一次；不在任何计划时间段内时，每次检查有 3% 概率触发；仅发送给当前对话角色。</p>
      <p><b>留言板</b>：每天固定 1 条，额外计划是可增加的异步留言；每条留言独立抽主字卡。到默认发送时间时，也会为每个角色随机切换一次对方状态。</p>
      <p><b>信封</b>：完成即寄出；回信等待从用户寄出后开始；主动写信与回信等待互不替代。</p>
      <p>滑块的总区间由用户设置；当前显示的是区间内的示例值。</p>
    </div>`,
  });

  function draw() {
    root.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    if (tab === 'msg') drawMsg();
    else if (tab === 'board') drawBoard();
    else drawLetter();
  }

  function drawMsg() {
    const st = db.data.settings.chat;
    const aiOn = !!db.data.ai.chat.enabled && chatConfigReady().ok;
    body.innerHTML = `<div class="v2-set-card">
        ${toggleRow('引用回复', '', st.quote, 'quote')}
        ${toggleRow('已读回执', '', st.readReceipt, 'readReceipt')}
        <div class="v2-sub-choice"><span>回执样式</span><div class="v2-seg"><button data-style="text" class="${st.receiptStyle === 'text' ? 'on' : ''}">文字</button><button data-style="icon" class="${st.receiptStyle === 'icon' ? 'on' : ''}">图形</button></div></div>
        ${toggleRow('已读不回', '', st.readNoReply, 'readNoReply')}
        ${toggleRow('正在输入', '', st.typing, 'typing')}
        ${toggleRow('表情混入消息', '开启后对方的表情会与文字同条发送；关闭则单独发送', st.emojiMixEnabled !== false, 'emojiMixEnabled')}
        ${toggleRow('随机来电', '每隔一段时间有概率主动来电', st.callIncoming !== false, 'callIncoming')}
      </div>
      <div class="v2-section-label">回复节奏 <span>针对每次触发</span></div>
      <div class="v2-set-card">
        <div class="v2-choice-row"><div><b>消息回复数量</b></div></div>
        <div class="v2-choice-row" style="margin-top:10px">${REPLY_OPTIONS.map(([v, n]) => `<button class="${String(st.replyCount) === v ? 'on' : ''}" data-reply="${v}">${n}</button>`).join('')}</div>
        ${aiOn ? '' : dualRange({ key: 'chatCard', min: 1, max: 6, value: [st.cardMin, st.cardMax], unit: '条', title: '单条字卡拼接数量', sub: '' })}
        ${dualRange({ key: 'chatWait', min: 1, max: 600, value: [st.waitMin, st.waitMax], unit: '秒', title: '等待速度区间', sub: '', fmt: 'wait' })}
      </div>
      <div class="v2-section-label">主动回复 <span>仅当前对话</span></div>
      <div class="v2-set-card">
        ${toggleRow('主动回复', '开启后 TA 会按间隔主动发消息', st.proactive, 'proactive')}
        <div class="v2-range-card" id="chatProactiveIntervalCard">
          <div class="v2-range-head"><div><b>主动回复间隔</b><span>固定间隔，每次到期检查一次</span></div><em><span id="chatProactiveIntervalValue">${fmtProactiveInterval(st.proactiveInterval)}</span></em></div>
          <div class="v2-range-values"><span>1秒</span><span>120分钟</span></div>
          <div class="v2-range" id="chatProactiveRange"><input type="range" min="1" max="7200" step="1" value="${Math.min(7200, Math.max(1, Number(st.proactiveInterval) || 300))}" aria-label="主动回复间隔"><div class="v2-range-track"></div></div>
        </div>
        <div class="v2-plan-head"><span>定时计划</span><span>${(st.proactivePlans || []).length} / 3</span></div>
        ${(st.proactivePlans || []).length ? st.proactivePlans.map((p, i) => `<button class="v2-plan-row" data-chat-plan="${i}"><span class="v2-plan-main"><b>${esc(p.name || '主动回复计划')}</b><span>${esc(p.start)} – ${esc(p.end)}</span></span><span class="v2-plan-side"><span class="v2-plan-max">每天</span><span>时段内 100%</span></span></button>`).join('') : '<div class="v2-empty-line">还没有计划。每次间隔按 3% 概率随机触发；添加计划后，时段内首次检查 100%，时段外仍按 3% 概率。</div>'}
        <button class="v2-add-plan" id="addChatProactivePlan" ${(st.proactivePlans || []).length >= 3 ? 'disabled' : ''}>${icon('plus')}新建计划</button>
      </div>
      <div class="v2-letter-note">计划时间段内，首次间隔检查 100% 触发，每条计划每天一次；不在任何计划时间段内时，每次间隔有 3% 概率触发。计划按当前对话角色发送。</div>`;
    bindMsg();
  }
  function bindMsg() {
    const st = db.data.settings.chat;
    body.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => {
      const k = b.dataset.sw;
      if (!(k in st)) return;
      st[k] = !st[k]; save(); b.classList.toggle('on', st[k]);
      if (k === 'quote' || k === 'readReceipt' || k === 'readNoReply' || k === 'typing') { onSettingsChanged(); }
      if (k === 'callIncoming') refreshCallScheduler();
      if (k === 'proactive') refreshChatProactiveJobs();
    });
    body.querySelectorAll('[data-style]').forEach(b => b.onclick = () => {
      st.receiptStyle = b.dataset.style; save();
      body.querySelectorAll('[data-style]').forEach(x => x.classList.toggle('on', x === b));
    });
    body.querySelectorAll('[data-reply]').forEach(b => b.onclick = () => {
      st.replyCount = b.dataset.reply; save();
      body.querySelectorAll('[data-reply]').forEach(x => x.classList.toggle('on', x === b));
    });
    bindRange('chatCard', (a, b) => { st.cardMin = a; st.cardMax = b; });
    bindRange('chatWait', (a, b) => { st.waitMin = a; st.waitMax = b; });
    const proactiveRange = body.querySelector('#chatProactiveRange input[type="range"]');
    if (proactiveRange) {
      const label = body.querySelector('#chatProactiveIntervalValue');
      const setValue = value => {
        const v = Math.min(7200, Math.max(1, Math.round(Number(value) || 300)));
        proactiveRange.value = String(v);
        st.proactiveInterval = v;
        save();
        if (label) label.textContent = fmtProactiveInterval(v);
      };
      proactiveRange.addEventListener('input', () => setValue(proactiveRange.value));
      proactiveRange.addEventListener('change', () => refreshChatProactiveJobs());
      const wrap = proactiveRange.closest('.v2-range');
      if (wrap) {
        wrap.addEventListener('click', e => {
          if (e.target.closest('input[type="range"]')) return;
          const rect = wrap.getBoundingClientRect();
          if (!rect.width) return;
          const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
          setValue(1 + ratio * 7199);
          refreshChatProactiveJobs();
        });
      }
    }
    body.querySelectorAll('[data-chat-plan]').forEach(b => b.onclick = () => editChatProactivePlan(+b.dataset.chatPlan));
    const add = body.querySelector('#addChatProactivePlan');
    if (add) add.onclick = () => { if ((st.proactivePlans || []).length >= 3) return; editChatProactivePlan(-1); };
  }

  function editChatProactivePlan(index) {
    const st = db.data.settings.chat;
    if (!Array.isArray(st.proactivePlans)) st.proactivePlans = [];
    const existing = index >= 0 ? st.proactivePlans[index] : null;
    const draft = existing ? { ...existing } : { name: '', start: '09:00', end: '10:00' };
    openSheet({
      title: existing ? '编辑主动回复计划' : '新建主动回复计划',
      body: `<div class="v2-edit-field"><div class="v2-field-head"><span>计划名称</span><span>最多 12 字</span></div><input class="input" id="chatPlanName" maxlength="12" value="${esc(draft.name)}" placeholder="例如：午间空隙"></div>
        <div class="v2-edit-field"><div class="v2-field-head"><span>每天时间段</span><span>时段内首次检查 100%</span></div><div class="v2-time-row"><input type="time" id="chatPlanStart" value="${esc(draft.start)}"><span>至</span><input type="time" id="chatPlanEnd" value="${esc(draft.end)}"></div></div>
        <p class="v2-edit-hint">计划时段内首次检查 100%；不在任何计划时段内时按 3% 随机触发。实际触发时刻仍受主动回复间隔影响。</p>
        <div class="form-actions" style="display:flex;gap:8px;margin-top:14px">${existing ? '<button class="btn danger" id="chatPlanDel">删除</button>' : '<button class="btn" id="chatPlanCancel">取消</button>'}<button class="btn primary" id="chatPlanSave" style="flex:1">${existing ? '保存修改' : '创建计划'}</button></div>`,
      onMount(a) {
        a.body.querySelector('#chatPlanCancel')?.addEventListener('click', () => a.close());
        a.body.querySelector('#chatPlanSave').onclick = () => {
          const name = a.body.querySelector('#chatPlanName').value.trim() || '主动回复计划';
          const start = a.body.querySelector('#chatPlanStart').value || '09:00';
          const end = a.body.querySelector('#chatPlanEnd').value || '10:00';
          if (start >= end) { toast('结束时间要晚于开始时间', { ic: 'info' }); return; }
          if (existing) Object.assign(existing, { name, start, end });
          else st.proactivePlans.push({ id: 'pp' + Date.now(), name, start, end, lastFiredDate: '' });
          save(); a.close(() => { refreshChatProactiveJobs(); drawMsg(); }); toast(existing ? '计划已更新' : '计划已添加', { ic: 'check' });
        };
        a.body.querySelector('#chatPlanDel')?.addEventListener('click', async () => {
          if (!(await confirmDialog({ title: '删除这个主动回复计划？', text: '删除后不再按这个时段发送。', ok: '删除', danger: true }))) return;
          st.proactivePlans.splice(index, 1); save(); a.close(() => { refreshChatProactiveJobs(); drawMsg(); });
        });
      },
    });
  }

  function drawBoard() {
    const st = db.data.settings.board;
    body.innerHTML = `<div class="v2-section-label">每日留言 <span>始终保留</span></div>
      <div class="v2-set-card">
        <div class="v2-read-row"><div><b>每天 1 条</b></div><span class="tag green">默认</span></div>
        <div class="v2-read-row"><div><b>默认发送时间</b></div><input type="time" id="boardDailyTime" value="${esc(st.dailyTime || '21:30')}"></div>
      </div>
      <div class="v2-letter-note">每天到达默认发送时间时，也会从「对方状态」里为每个角色随机抽一个可用状态；没有可用状态时保持原样。</div>
      <div class="v2-section-label">额外主动发送 <span>最多 3 个计划</span></div>
      <div class="v2-set-card">
        ${toggleRow('主动发送', '在每日留言之外，按计划额外发送', st.proactiveExtra, 'boardProactiveExtra')}
        <div class="v2-plan-head"><span>定时计划</span><span>${st.plans.length} / 3</span></div>
        ${st.plans.length ? st.plans.map((p, i) => `<button class="v2-plan-row" data-plan="${i}"><span class="v2-plan-main"><b>${esc(p.name)}</b><span>${esc(p.start)} – ${esc(p.end)}</span></span><span class="v2-plan-side"><span class="v2-plan-max">最多 ${p.maxCount} 条</span><span>时间段内随机</span></span></button>`).join('') : '<div class="v2-empty-line">还没有计划。开启主动发送后，可以按时间段增加留言。</div>'}
        <button class="v2-add-plan" id="addPlan" ${st.plans.length >= 3 ? 'disabled' : ''}>${icon('plus')}新建计划</button>
      </div>
      <div class="v2-section-label">内容组成 <span>每条留言</span></div>
      <div class="v2-set-card">${dualRange({ key: 'boardCard', min: 1, max: 20, value: [st.cardMin, st.cardMax], unit: '条', title: '单条字卡拼接数量', sub: '' })}</div>`;
    body.querySelector('#boardDailyTime').onchange = e => {
      st.dailyTime = e.target.value || '21:30'; save(); onSettingsChanged(); toast('默认留言时间已保存', { ic: 'check' });
    };
    body.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => {
      st.proactiveExtra = !st.proactiveExtra; save(); b.classList.toggle('on', st.proactiveExtra);
      onSettingsChanged(); refreshBoardPlanJobs(); drawBoard();
    });
    body.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => editPlan(+b.dataset.plan));
    const add = body.querySelector('#addPlan');
    if (add) add.onclick = () => { if (st.plans.length >= 3) return; editPlan(-1); };
    bindRange('boardCard', (a, b) => { st.cardMin = a; st.cardMax = b; });
  }

  function drawLetter() {
    const st = db.data.settings.letter;
    body.innerHTML = `<div class="v2-section-label">寄信与回复 <span>长期节奏</span></div>
      <div class="v2-set-card">${dualRange({ key: 'letterWait', min: 4, max: 24, value: [st.waitMin, st.waitMax], unit: '小时', title: '寄信后的回信等待', sub: '' })}</div>
      <div class="v2-section-label">主动写信 <span>无需用户先寄信</span></div>
      <div class="v2-set-card">
        ${toggleRow('主动写信', '到达设定周期后，系统自动写一封', st.proactive, 'letterProactive')}
        <div class="v2-choice-row"><div><b>写信间隔</b></div></div>
        <div class="v2-choice-row" style="margin-top:10px">${[1, 3, 7, 14, 30].map(d => `<button class="${Number(st.interval) === d ? 'on' : ''}" data-interval="${d}">${d} 天</button>`).join('')}</div>
        <div class="v2-info-box">${icon('info')} 当前每 ${st.interval} 天触发一封；寄信后的回信等待规则不受影响。</div>
      </div>
      <div class="v2-section-label">内容组成 <span>每封信</span></div>
      <div class="v2-set-card">${dualRange({ key: 'letterCard', min: 1, max: 20, value: [st.cardMin, st.cardMax], unit: '条', title: '单条字卡拼接数量', sub: '' })}</div>
      <div class="v2-letter-note">信封不追求即时回复，等待从用户寄出信件后开始计算。</div>`;
    body.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => {
      st.proactive = !st.proactive; save(); b.classList.toggle('on', st.proactive); onSettingsChanged(); refreshLetterProactiveJobs(); drawLetter();
    });
    body.querySelectorAll('[data-interval]').forEach(b => b.onclick = () => {
      st.interval = +b.dataset.interval; save(); body.querySelectorAll('[data-interval]').forEach(x => x.classList.toggle('on', x === b)); onSettingsChanged(); refreshLetterProactiveJobs();
    });
    bindRange('letterWait', (a, b) => { st.waitMin = a; st.waitMax = b; });
    bindRange('letterCard', (a, b) => { st.cardMin = a; st.cardMax = b; });
  }

  function bindRange(key, apply) {
    const card = body.querySelector(`[data-range="${key}"]`); if (!card) return;
    const r1 = card.querySelector('[data-r1]'), r2 = card.querySelector('[data-r2]');
    const vmin = card.querySelector('[data-vmin]'), vmax = card.querySelector('[data-vmax]'), mode = card.querySelector('[data-mode]');
    const f = card.dataset.fmt === 'wait' ? fmtWait : (v => String(v));
    const paint = () => {
      let a = +r1.value, b = +r2.value;
      vmin.textContent = f(a); vmax.textContent = f(b); mode.textContent = a === b ? '固定' : '随机';
    };
    const saveRange = which => {
      let a = +r1.value, b = +r2.value;
      if (a > b) { if (which === 'min') { b = a; r2.value = b; } else { a = b; r1.value = a; } }
      paint(); apply(a, b);
    };
    r1.addEventListener('input', () => { saveRange('min'); save(); });
    r2.addEventListener('input', () => { saveRange('max'); save(); });
    const wrap = r1.closest('.v2-range');
    if (wrap) {
      wrap.addEventListener('click', e => {
        if (e.target.closest('input[type="range"]')) return;
        const rect = wrap.getBoundingClientRect();
        if (!rect.width) return;
        const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        const min = Number(r1.min), max = Number(r1.max), step = Number(r1.step) || 1;
        let v = min + ratio * (max - min);
        v = Math.min(max, Math.max(min, Math.round((v - min) / step) * step + min));
        const a = Number(r1.value), b = Number(r2.value);
        if (Math.abs(v - a) <= Math.abs(v - b)) {
          r1.value = String(Math.min(v, b));
          r1.dispatchEvent(new Event('input', { bubbles: true }));
        } else {
          r2.value = String(Math.max(v, a));
          r2.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
    }
    paint();
  }

  function editPlan(index) {
    const st = db.data.settings.board;
    const existing = index >= 0 ? st.plans[index] : null;
    const draft = existing ? { ...existing } : { name: '', start: '09:00', end: '10:00', maxCount: 1 };
    const api = openSheet({
      title: existing ? '编辑定时计划' : '新建定时计划',
      body: `<div class="v2-edit-field"><div class="v2-field-head"><span>计划名称</span><span>最多 12 字</span></div><input class="input" id="planName" maxlength="12" value="${esc(draft.name)}" placeholder="例如：午间空隙"></div>
        <div class="v2-edit-field"><div class="v2-field-head"><span>发送时间段</span><span>该时间段内随机发送</span></div><div class="v2-time-row"><input type="time" id="planStart" value="${esc(draft.start)}"><span>至</span><input type="time" id="planEnd" value="${esc(draft.end)}"></div></div>
        <div class="v2-edit-field"><div class="v2-field-head"><span>允许发送条数</span><span>最多不超过所选条数</span></div><div class="v2-choice-row" id="planCounts">${[1, 2, 3].map(n => `<button class="${draft.maxCount === n ? 'on' : ''}" data-n="${n}">${n} 条</button>`).join('')}</div></div>
        <p class="v2-edit-hint">每天在该时间段内随机发送；实际发送可少于上限。</p>
        <div class="form-actions" style="display:flex;gap:8px;margin-top:14px">${existing ? '<button class="btn danger" id="planDel">删除</button>' : '<button class="btn" id="planCancel">取消</button>'}<button class="btn primary" id="planSave" style="flex:1">${existing ? '保存修改' : '创建计划'}</button></div>`,
      onMount(a) {
        let count = draft.maxCount;
        a.body.querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
          count = +b.dataset.n; a.body.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', x === b));
        });
        a.body.querySelector('#planCancel')?.addEventListener('click', () => a.close());
        a.body.querySelector('#planSave').onclick = () => {
          const name = a.body.querySelector('#planName').value.trim() || '新计划';
          const start = a.body.querySelector('#planStart').value || '09:00';
          const end = a.body.querySelector('#planEnd').value || '10:00';
          if (start >= end) { toast('结束时间要晚于开始时间', { ic: 'info' }); return; }
          if (existing) Object.assign(existing, { name, start, end, maxCount: count });
          else st.plans.push({ id: 'p' + Date.now(), name, start, end, maxCount: count });
          save(); a.close(() => { onSettingsChanged(); refreshBoardPlanJobs(); drawBoard(); }); toast(existing ? '计划已更新' : '计划已添加', { ic: 'check' });
        };
        a.body.querySelector('#planDel')?.addEventListener('click', async () => {
          if (!(await confirmDialog({ title: '删除这个计划？', text: '删除后不再按这个时段发送。', ok: '删除', danger: true }))) return;
          st.plans.splice(index, 1); save(); a.close(() => { onSettingsChanged(); refreshBoardPlanJobs(); drawBoard(); });
        });
      },
    });
    return api;
  }

  function toggleRow(title, sub, on, key) {
    return `<div class="v2-set-row"><div><b>${esc(title)}</b><span>${esc(sub)}</span></div><button class="switch ${on ? 'on' : ''}" data-sw="${key}"></button></div>`;
  }

  root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; draw(); });
  draw();
  return () => {};
}
