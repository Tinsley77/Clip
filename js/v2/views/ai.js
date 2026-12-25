import {
  db, save, activeRole, memoriesFor, updateMemory, deleteMemory, roleById, keyInfo,
  activateModel, modelKeyInfo, getModelKey, setModelKey, setModelKeyRetention, clearModelKey,
} from '../store.js';
import { retryFailure, refreshAiConfigReminder } from '../engine.js';
import { chatCompletion } from '../ai-client.js';
import { go, back } from '../../router.js';
import { toast, openSheet, confirmDialog, emptyState, avatarHtml } from '../../ui.js';
import { icon } from '../../icons.js';
import { esc, fmtDateCN, ymd, uid } from '../../util.js';

const MEMORY_TYPES = ['偏好', '习惯', '关系', '重要事项'];

function modelName(config) {
  return config?.customModelId || config?.model || '未设置';
}
function failureCount() {
  return (db.data.ai.failures || []).filter(f => f.status !== 'resolved').length;
}
function retentionDefault(kind) { return kind === 'chat' ? 15 : 30; }
function retentionLabel(days) {
  if (!days) return '永久';
  return days === 30 ? '1 个月' : `${days} 天`;
}
function maskKey(key) {
  if (!key) return '';
  if (key.length <= 8) return '••••••';
  return `${key.slice(0, 3)}••••••••${key.slice(-4)}`;
}
function openRetentionPicker(kind, initial, after) {
  let chosen = initial;
  const options = [
    [3, '3 天', '适合临时调试或短期使用'],
    [15, '15 天', '兼顾便利与定期更换'],
    [30, '1 个月', '适合相对稳定的使用周期'],
    [0, '永久', '持续保留，直到手动删除'],
  ];
  const draw = host => {
    host.innerHTML = options.map(([days, label, desc]) => `<button class="v2-retention-option ${chosen === days ? 'on' : ''}" data-days="${days}">
      <span class="v2-batch-radio">${chosen === days ? '<i></i>' : ''}</span>
      <span class="v2-retention-main"><b${days === 0 ? ' style="color:var(--red)"' : ''}>${label}</b><small>${desc}</small></span>
      ${chosen === days ? icon('check') : ''}
    </button>`).join('');
    host.querySelectorAll('[data-days]').forEach(b => b.onclick = () => {
      chosen = Number(b.dataset.days);
      draw(host);
    });
  };
  openSheet({
    title: kind === 'chat' ? '聊天密钥保存多久？' : 'API 密钥保存多久？',
    body: `<p class="v2-edit-hint" style="margin:0 0 10px">从本次保存时起计算，到期后需要重新填写</p>
      <div class="v2-retention-options" id="retentionOptions"></div>
      <p class="v2-edit-hint" style="margin:12px 0 0">永久保留会增加密钥泄露后的风险。与 ${kind === 'chat' ? 'API' : '聊天'} 密钥的保存时长互不影响。</p>`,
    footer: `<button class="btn" id="retCancel">取消</button><button class="btn green" id="retConfirm" style="flex:1;margin-left:8px">确认时长</button>`,
    onMount(a) {
      const host = a.body.querySelector('#retentionOptions');
      draw(host);
      a.el.querySelector('#retCancel').onclick = () => a.close();
      a.el.querySelector('#retConfirm').onclick = () => {
        a.close(() => {
          toast(`保存时长已设为${retentionLabel(chosen)}`, { ic: 'check' });
          after && after(chosen);
        });
      };
    },
  });
}

export function AiAgentView(root) {
  const role = activeRole();
  const c = db.data.ai.chat;
  const key = keyInfo('chat');
  const aiRole = db.data.ai.roles?.[role.id] || {};
  const fail = failureCount();
  const mem = memoriesFor(role.id).length;

  root.innerHTML = `<div class="page v2-ai-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">AI 智能体</div>
    </header>
    <div class="page-body pad">
      <div class="v2-ai-hero">
        <small>CHAT OUTPUT ONLY</small>
        <h2>AI 智能体</h2>
        <p>这里的模型与连接设置只影响聊天回复，不控制软件内工具。</p>
        <div class="v2-ai-hero-tags"><span>聊天输出</span><span>人设与记忆</span><span>失败记录</span></div>
      </div>
      <div class="v2-ai-switch-row">
        <div><b>AI 智能体开关</b><span>当前角色：${esc(role.name)} · 开启后优先使用聊天模型；未配置时仍走主字卡</span></div>
        <button class="switch ${c.enabled ? 'on' : ''}" id="aiPageToggle" aria-label="AI 智能体开关"></button>
      </div>
      <div class="v2-section-label">聊天模型</div>
      <div class="v2-ai-links">
        <button data-to="/ai-agent/model">${icon('chip')}<span><b>模型与连接</b><small>当前模型、密钥保存时长与地址</small></span><em>${esc(modelName(c))} ›</em></button>
        <button data-to="/ai-agent/failures">${icon('alertCircle')}<span><b>生成失败记录</b><small>查看原因、时间与处理建议</small></span><em>${fail} 条 ›</em></button>
      </div>
      <div class="v2-section-label">人设与记忆</div>
      <div class="v2-ai-links">
        <button data-to="/ai-agent/persona">${icon('brain')}<span><b>人设设置</b><small>TA 信息、人设提示词与温度</small></span><em>${Number(aiRole.temperature ?? 0.7).toFixed(2)} ›</em></button>
        <button data-to="/ai-agent/memory">${icon('memoryChip')}<span><b>记忆管理</b><small>修改或删除用于聊天的记忆</small></span><em>${mem} 条 ›</em></button>
      </div>
      <div class="v2-info-box">${icon('shield')}<div>模型和密钥在聊天、API 两个入口共用，只有「当前使用」各自独立。${key.expired ? `<br><span style="color:var(--red)">聊天密钥已过期，请重新填写。</span>` : (!key.configured ? `<br><span style="color:var(--orange)">还没有配置聊天 API 密钥。</span>` : '')}</div></div>
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => back('/home');
  root.querySelectorAll('[data-to]').forEach(b => b.onclick = () => go(b.dataset.to));
  root.querySelector('#aiPageToggle').onclick = () => {
    db.data.ai.chat.enabled = !db.data.ai.chat.enabled; save();
    root.querySelector('#aiPageToggle').classList.toggle('on', db.data.ai.chat.enabled);
    const on = db.data.ai.chat.enabled;
    toast(on ? 'AI 智能体已开启' : 'AI 智能体已关闭', { ic: 'sparkles' });
    refreshAiConfigReminder(on);
  };
  return () => {};
}

function modelRoutes(kind) {
  const isChat = kind === 'chat';
  return {
    isChat,
    list: isChat ? '/ai-agent/model' : '/api-model',
    edit: isChat ? '/ai-agent/model/connection' : '/api-model/connection',
    parent: isChat ? '/ai-agent' : '/home',
  };
}

function modelListPage(root, kind) {
  const isChat = kind === 'chat';
  const c = isChat ? db.data.ai.chat : db.data.ai.tools;
  const routes = modelRoutes(kind);
  root.innerHTML = `<div class="page v2-ai-page v2-persona-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">${isChat ? '选择聊天模型' : '选择 API 模型'}</div>
      <button class="pill" id="newModel">新增</button>
    </header>
    <div class="page-body pad">
      <div class="v2-model-select-intro">
        <span class="v2-model-eyebrow"><i></i>${isChat ? '仅用于聊天输出' : '仅用于工具调用'}</span>
        <h2>${isChat ? '选择聊天模型' : '选择 API 模型'}</h2>
        <p>${isChat ? '切换后只影响后续聊天回复，不改变工具调用模型。模型列表两边共用。' : '切换后只影响后续工具调用，不改变聊天输出模型。模型列表两边共用。'}</p>
      </div>
      <div class="v2-section-label">可用模型 <span>单选</span></div>
      <div class="v2-model-options" id="modelOptions"></div>
    </div>
  </div>`;
  const host = root.querySelector('#modelOptions');
  const draw = () => {
    const models = c.models || [];
    if (!models.length) {
      host.innerHTML = `<div class="v2-empty-line">还没有模型，点击右上角“新增”。</div>`;
      return;
    }
    host.innerHTML = models.map(m => {
      const on = m.id === c.activeId;
      const sub = on ? (isChat ? '当前聊天使用' : '当前工具使用') : (isChat ? '可作为聊天备选模型' : '可作为工具备选模型');
      return `<div class="v2-model-option ${on ? 'on' : ''}">
        <button type="button" class="v2-model-radio" data-select="${esc(m.id)}" aria-label="${on ? '当前使用' : '使用此模型'}">${on ? '<i></i>' : ''}</button>
        <button type="button" class="v2-model-option-main" data-edit="${esc(m.id)}"><b>${esc(m.model || '未命名模型')}</b><small>${sub}</small></button>
        ${on ? `<span class="v2-model-check">${icon('check')}</span>` : ''}
      </div>`;
    }).join('');
    host.querySelectorAll('[data-select]').forEach(b => b.onclick = () => {
      if (activateModel(kind, b.dataset.select)) {
        draw();
        toast('已切换模型', { ic: 'check' });
        if (kind === 'chat') refreshAiConfigReminder();
      }
    });
    host.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => {
      go(`${routes.edit}?id=${encodeURIComponent(b.dataset.edit)}`);
    });
  };
  draw();
  root.querySelector('#btnBack').onclick = () => back(routes.parent);
  root.querySelector('#newModel').onclick = () => go(`${routes.edit}?new=1`);
  return () => {};
}

function modelConnectionPage(root, kind, ctx) {
  const isChat = kind === 'chat';
  const c = isChat ? db.data.ai.chat : db.data.ai.tools;
  const routes = modelRoutes(kind);
  const query = ctx && ctx.query ? ctx.query : {};
  const models = c.models || [];
  let existing = query.id ? models.find(m => m.id === query.id) : null;
  if (!existing && query.new !== '1') existing = models.find(m => m.id === c.activeId) || models[0] || null;
  const info = existing ? modelKeyInfo(kind, existing.id) : { configured: false, expired: false, days: 0 };
  const draft = {
    model: existing ? existing.model : '',
    baseUrl: existing ? existing.baseUrl : '',
    retention: info.configured ? info.days : (existing ? existing.retentionDays : retentionDefault(kind)),
    key: '',
  };

  const draw = () => {
    const keyInfo = existing ? modelKeyInfo(kind, existing.id) : { configured: false, expired: false, days: 0 };
    const masked = existing ? maskKey(getModelKey(kind, existing.id)) : '';
    const days = keyInfo.configured ? keyInfo.days : draft.retention;
    const isCurrent = existing && existing.id === c.activeId;
    root.innerHTML = `<div class="page v2-ai-page v2-persona-page">
      <header class="appbar v2-center-head">
        <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
        <div class="appbar-title grow">模型设置</div>
      </header>
      <div class="page-body pad">
        <div class="v2-ai-hero">
          <small>${isChat ? 'CHAT MODEL' : 'API MODEL'}</small>
          <h2>${esc(draft.model || (existing ? '未命名模型' : '新增模型'))}</h2>
          <p>${isCurrent
            ? (isChat ? '当前聊天输出模型。模型和密钥与 API 入口共用，不用重复填写。' : '当前 API 工具模型。模型和密钥与聊天入口共用，不用重复填写。')
            : existing
              ? '保存后可在模型列表中切换使用。模型和密钥两个入口共用。'
              : (isChat ? '保存后将设为当前聊天输出模型。模型和密钥两个入口共用。' : '保存后将设为当前 API 工具模型。模型和密钥两个入口共用。')}</p>
        </div>
        <div class="v2-connection-card">
          <div class="v2-field-head"><span>${isChat ? '聊天模型密钥' : '工具模型密钥'}</span><span>${keyInfo.configured ? '已保存' : (keyInfo.expired ? '已过期' : '未配置')}</span></div>
          <div class="v2-key-field"><input id="apiKey" type="password" autocomplete="off" value="${esc(draft.key)}" placeholder="${keyInfo.configured ? masked : '填写 API 密钥'}"><button id="toggleKey" aria-label="显示密钥">${icon('eye')}</button></div>
          ${keyInfo.configured ? `<button class="v2-key-clear" id="clearKey">清除已保存密钥</button>` : ''}
          <button class="v2-connection-row" id="connRetention"><span>密钥保存时长</span><em>${retentionLabel(days)} ›</em></button>
          <div class="v2-connection-field"><div class="v2-field-head"><span>接口地址</span><span>必填</span></div><input class="v2-model-input" id="baseUrl" value="${esc(draft.baseUrl)}" placeholder="https://api.example.com/v1"></div>
          <div class="v2-connection-field"><div class="v2-field-head"><span>模型 ID</span><span>${existing ? '当前选择' : '必填'}</span></div><input class="v2-model-input" id="modelId" maxlength="80" value="${esc(draft.model)}" placeholder="填写服务商提供的模型 ID"></div>
        </div>
        <div class="v2-persona-note">保存时长只决定当前设备保留密钥的时间，聊天和 API 两个入口共用同一把密钥。密钥不进入本地导出和 WebDAV 备份。</div>
        <button class="v2-connect-test" id="testConnection">${icon('link')} 测试连接</button>
        <div class="v2-test-result" id="testResult" hidden></div>
        <button class="btn green block v2-persona-save" id="saveConnection">${isChat ? '保存聊天连接设置' : '保存 API 连接设置'}</button>
      </div>
    </div>`;
    root.querySelector('#btnBack').onclick = () => back(routes.list);
    root.querySelector('#toggleKey').onclick = () => {
      const input = root.querySelector('#apiKey');
      input.type = input.type === 'password' ? 'text' : 'password';
    };
    root.querySelector('#apiKey').oninput = e => { draft.key = e.target.value; };
    root.querySelector('#baseUrl').oninput = e => { draft.baseUrl = e.target.value; };
    root.querySelector('#modelId').oninput = e => { draft.model = e.target.value; };
    root.querySelector('#connRetention').onclick = () => openRetentionPicker(kind, draft.retention, chosen => {
      draft.retention = chosen;
      if (existing) {
        existing.retentionDays = chosen;
        if (existing.id === c.activeId) c.retentionDays = chosen;
        if (modelKeyInfo(kind, existing.id).configured) setModelKeyRetention(kind, existing.id, chosen);
        save();
      }
      const em = root.querySelector('#connRetention em');
      if (em) em.textContent = retentionLabel(chosen) + ' ›';
    });
    const clear = root.querySelector('#clearKey');
    if (clear) clear.onclick = async () => {
      if (!(await confirmDialog({ title: '清除密钥？', text: '清除后需要重新填写才能继续使用。', ok: '清除', danger: true }))) return;
      clearModelKey(kind, existing.id);
      draft.key = '';
      toast('密钥已清除', { ic: 'trash' });
      if (isChat) refreshAiConfigReminder();
      draw();
    };
    root.querySelector('#testConnection').onclick = async () => {
      const btn = root.querySelector('#testConnection');
      const box = root.querySelector('#testResult');
      const url = root.querySelector('#baseUrl').value.trim();
      const model = root.querySelector('#modelId').value.trim();
      const typed = root.querySelector('#apiKey').value.trim();
      // 输入框留空时用已保存的密钥，方便改地址/模型后直接测
      const key = typed || (existing ? getModelKey(kind, existing.id) : '');
      const show = (state, text) => {
        box.hidden = false;
        box.className = 'v2-test-result ' + state;
        box.innerHTML = `<span>${esc(text)}</span>`;
      };
      if (!url) { show('bad', '先填写接口地址'); return; }
      if (!model) { show('bad', '先填写模型 ID'); return; }
      if (!key) { show('bad', '先填写 API 密钥'); return; }
      const label = btn.innerHTML;
      btn.disabled = true;
      btn.textContent = '测试中…';
      show('pending', '正在连接，最多等 20 秒…');
      const t0 = Date.now();
      try {
        const r = await chatCompletion({
          baseUrl: url,
          apiKey: key,
          model,
          messages: [{ role: 'user', content: '这是一次连接测试，请只回复两个字符：ok' }],
          temperature: 0,
          timeoutMs: 20000,
        });
        const sec = ((Date.now() - t0) / 1000).toFixed(1);
        const savedKey = existing ? getModelKey(kind, existing.id) : '';
        const dirty = !existing
          || url !== String(existing.baseUrl || '').trim()
          || model !== String(existing.model || '').trim()
          || (!!typed && typed !== savedKey);
        show('ok', `连接正常 · 耗时 ${sec}s · 模型回复「${r.content.slice(0, 30)}」${dirty ? ' · 还没保存，记得点下面的保存按钮' : ''}`);
        toast('连接测试通过', { ic: 'check' });
      } catch (e) {
        const msg = (e && e.message) ? e.message : '测试失败';
        const detail = e && e.detail ? `（${String(e.detail).slice(0, 120)}）` : '';
        show('bad', msg + detail);
        toast('连接测试失败', { ic: 'info' });
      } finally {
        btn.disabled = false;
        btn.innerHTML = label;
      }
    };
    root.querySelector('#saveConnection').onclick = () => {
      const name = root.querySelector('#modelId').value.trim();
      const url = root.querySelector('#baseUrl').value.trim();
      const key = root.querySelector('#apiKey').value.trim();
      const days = draft.retention;
      if (!name) { toast('填写模型 ID', { ic: 'info' }); return; }
      if (!url) { toast('填写接口地址', { ic: 'info' }); return; }
      const isNew = !existing;
      if (existing) {
        existing.model = name;
        existing.baseUrl = url;
        existing.retentionDays = days;
      } else {
        existing = { id: uid('m'), model: name, baseUrl: url, retentionDays: days, createdAt: Date.now() };
        c.models.push(existing);
      }
      if (key) setModelKey(kind, existing.id, key, days);
      if (isNew || !c.activeId) {
        c.activeId = existing.id;
        activateModel(kind, existing.id);
      } else if (c.activeId === existing.id) {
        activateModel(kind, existing.id);
      } else {
        save();
      }
      toast('模型设置已保存', { ic: 'check' });
      if (isChat) refreshAiConfigReminder();
      back(routes.list);
    };
  };
  draw();
  return () => {};
}
export function AiModelEditView(root, ctx) { return modelConnectionPage(root, 'chat', ctx); }
export function ApiModelEditView(root, ctx) { return modelConnectionPage(root, 'tools', ctx); }
export function AiModelSelectView(root) { return modelListPage(root, 'chat'); }
export function ApiModelSelectView(root) { return modelListPage(root, 'tools'); }

export function AiTokenView(root) {
  const chatModel = modelName(db.data.ai.chat) || '未设置模型';
  const toolModel = modelName(db.data.ai.tools) || '未设置模型';
  const usage = db.data.ai.tokenUsage || [];
  const groups = [];
  const seen = new Set();
  const addGroup = (kind, model) => {
    const key = kind + '::' + model;
    if (seen.has(key)) return;
    seen.add(key);
    groups.push({ kind, model });
  };
  addGroup('chat', chatModel);
  addGroup('tool', toolModel);
  usage.forEach(x => addGroup(x.kind === 'tool' ? 'tool' : 'chat', x.model || '未知模型'));

  const sum = list => list.reduce((a, x) => ({
    input: a.input + (x.input || 0),
    output: a.output + (x.output || 0),
    turns: a.turns + (x.turns || 0),
  }), { input: 0, output: 0, turns: 0 });

  function stats(group) {
    const isTool = group.kind === 'tool';
    const list = usage.filter(x => (isTool ? x.kind === 'tool' : x.kind !== 'tool') && (x.model || '未知模型') === group.model);
    const todayKey = ymd(new Date());
    const monthKey = todayKey.slice(0, 7);
    const todayList = list.filter(x => ymd(new Date(x.at)) === todayKey);
    const monthList = list.filter(x => ymd(new Date(x.at)).startsWith(monthKey));
    const today = sum(todayList), month = sum(monthList);
    return {
      isTool, today, month,
      todayTotal: today.input + today.output,
      monthTotal: month.input + month.output,
      monthCount: isTool ? monthList.length : month.turns,
    };
  }

  function series(group) {
    const isTool = group.kind === 'tool';
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = ymd(d);
      const total = usage
        .filter(x => (isTool ? x.kind === 'tool' : x.kind !== 'tool') && (x.model || '未知模型') === group.model && ymd(new Date(x.at)) === key)
        .reduce((a, x) => a + (x.input || 0) + (x.output || 0), 0);
      out.push({ key, label: `${d.getMonth() + 1}/${d.getDate()}`, total });
    }
    return out;
  }

  function tokenBlock(group) {
    const s = stats(group);
    const isTool = s.isTool;
    const days = series(group);
    const max = Math.max(1, ...days.map(x => x.total));
    return `<div class="v2-token-block">
      <div class="v2-section-label">${isTool ? 'API 模型工具 Token' : '聊天 Token'} <span>模型：${esc(group.model)}</span></div>
      <div class="v2-token-hero">
        <small>${isTool ? '今日 API 模型工具 TOKEN' : '今日聊天 TOKEN'}</small>
        <div class="v2-token-big">${esc(s.todayTotal.toLocaleString())}</div>
        <div class="v2-token-sub">${esc(fmtDateCN(new Date()))} · ${isTool ? 'API 模型工具调用' : '仅聊天输入与输出'}</div>
        <div class="v2-token-split"><div><b>${esc(s.today.input.toLocaleString())}</b><span>输入 Token</span></div><div><b>${esc(s.today.output.toLocaleString())}</b><span>输出 Token</span></div></div>
      </div>
      <div class="v2-token-numbers">
        <div><b>${esc(s.monthTotal.toLocaleString())}</b><span>${isTool ? '本月工具 Token' : '本月聊天 Token'}</span></div>
        <div><b>${esc(String(s.monthCount))}</b><span>${isTool ? '本月工具调用' : '本月聊天轮次'}</span></div>
        <div><b>${esc(s.month.input.toLocaleString())}</b><span>${isTool ? '本月工具输入' : '本月聊天输入'}</span></div>
      </div>
      <div class="v2-card pad">
        <div class="v2-chart-head"><b>${isTool ? '近 7 天工具用量' : '近 7 天聊天用量'}</b><span>单位：Token</span></div>
        <div class="v2-bars">${days.map(d => `<div class="v2-bar-col"><span>${d.total ? esc(String(d.total)) : ''}</span><i style="height:${Math.max(4, Math.round(d.total / max * 100))}%"></i><small>${esc(d.label)}</small></div>`).join('')}</div>
      </div>
    </div>`;
  }

  root.innerHTML = `<div class="page v2-ai-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">Token 用量</div>
    </header>
    <div class="page-body pad">
      <div class="v2-info-box">${icon('info')} 聊天与 API 模型工具分开统计，不合并总用量；不同模型也会各自成列。</div>
      ${groups.map(tokenBlock).join('')}
      <div class="v2-info-box">${icon('info')} 每个区块各自累计，不显示“聊天 + 工具”的合并总数；实际计费以各自模型服务商记录为准。</div>
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => back('/home');
  return () => {};
}

export function AiFailuresView(root) {
  const failures = db.data.ai.failures || [];
  root.innerHTML = `<div class="page v2-ai-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">失败记录</div>
    </header>
    <div class="page-body pad">
      <div class="v2-failure-intro">
        <span class="v2-model-eyebrow"><i></i>仅聊天输出</span>
        <h2>生成失败记录</h2>
        <p>每次失败都会保留原因、发生时间和下一步处理建议。</p>
      </div>
      <div class="v2-failure-section"><b>最近失败</b><span>${failures.length} 条</span></div>
      ${failures.length ? failures.map(f => `<button class="v2-failure-card" data-failure="${esc(f.id)}">
        <div class="v2-failure-head"><span class="v2-failure-ico">${icon('alertCircle')}</span><div><b>${esc(f.reason || '生成失败')}</b><span>${esc(failureDate(f.at))} · ${esc(f.model || '未设置模型')}</span></div></div>
        <p>${esc(f.detail || '')}</p>
        <div class="v2-failure-link"><span>${failureAction(f)}</span>${icon('right')}</div>
      </button>`).join('') : emptyState({ ic: 'checkCircle', title: '还没有失败记录', text: '聊天正常运行时，这里会保持空白。' })}
      <div class="v2-persona-note">失败记录只用于聊天排障；自动造字、批量处理的错误在它们各自的流程里处理。</div>
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => back('/ai-agent');
  root.querySelectorAll('[data-failure]').forEach(b => b.onclick = () => go('/ai-agent/failures/' + b.dataset.failure));
  return () => {};
}

export function AiFailureView(root, ctx) {
  const f = (db.data.ai.failures || []).find(x => x.id === ctx.params.id);
  if (!f) {
    root.innerHTML = `<div class="page">${emptyState({ ic: 'alert', title: '记录不见了', text: '可能已经被清理。', action: '<button class="btn primary" id="b">回失败记录</button>' })}</div>`;
    root.querySelector('#b').onclick = () => back('/ai-agent/failures');
    return () => {};
  }
  root.innerHTML = `<div class="page v2-ai-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">失败详情</div>
    </header>
    <div class="page-body pad">
      <div class="v2-failure-detail ${f.status === 'resolved' ? 'ok' : ''}">
        <small>${f.status === 'resolved' ? 'RESOLVED' : 'GENERATION FAILED'}</small>
        <h2>${esc(f.reason || '生成失败')}</h2>
        <p>${esc(f.detail || '')}</p>
      </div>
      <div class="v2-profile-card">
        <div class="v2-profile-row"><span>发生时间</span><span>${esc(failureDate(f.at))}</span></div>
        <div class="v2-profile-row"><span>使用模型</span><span>${esc(f.model || '未设置')}</span></div>
        <div class="v2-profile-row"><span>失败阶段</span><span>${esc(f.stage || '聊天输出')}</span></div>
        <div class="v2-profile-row long"><span>服务返回</span><span>${esc(f.detail || '—')}</span></div>
      </div>
      ${f.originalText ? `<div class="v2-info-box">${icon('message')} 原聊天内容：${esc(f.originalText)}</div>` : ''}
      <div class="v2-section-label">可以怎么处理 <span>${f.originalText ? '原内容已保留' : '已保留失败上下文'}</span></div>
      <div class="v2-ai-links">
        <div class="v2-scope-row">${icon('refresh')}<span><b>使用原聊天内容重试</b><small>仍使用聊天模型，不调用工具 API</small></span></div>
        <div class="v2-scope-row">${icon('settings')}<span><b>检查模型服务或切换聊天模型</b><small>在 AI 智能体 → 模型与连接中修改</small></span></div>
        <div class="v2-scope-row">${icon('grid')}<span><b>Token 是否计入</b><small>以服务商返回结果为准</small></span></div>
      </div>
      <div class="v2-failure-footnote">重试仍使用聊天模型，不调用工具 API。</div>
      <button class="btn primary block" id="retryFailure">${icon('refresh')}使用原内容重试</button>
      <button class="btn danger block v2-failure-del" id="deleteFailure">删除这条记录</button>
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => back('/ai-agent/failures');
  root.querySelector('#deleteFailure').onclick = async () => {
    if (!(await confirmDialog({ title: '删除这条失败记录？', text: '只删除本地记录，不影响已发送的聊天内容和模型服务。', ok: '确认删除', danger: true }))) return;
    db.data.ai.failures = (db.data.ai.failures || []).filter(x => x.id !== f.id);
    save();
    toast('已删除', { ic: 'trash' });
    back('/ai-agent/failures');
  };
  root.querySelector('#retryFailure').onclick = () => {
    if (!retryFailure(f.id)) { toast('这条失败记录无法重试', { ic: 'info' }); return; }
    toast('已重新发送请求，稍后查看回复', { ic: 'refresh' });
    go('/home');
  };
  return () => {};
}

export function AiPersonaView(root) {
  const role = activeRole();
  const cfg = db.data.ai.roles?.[role.id] || (db.data.ai.roles[role.id] = { personaPrompt: `你是${role.name}。`, temperature: 0.7 });
  const nick = (role.nicknames || []).join(' · ');
  const memCount = memoriesFor(role.id).length;
  const temp = Number(cfg.temperature ?? 0.7).toFixed(2);
  root.innerHTML = `<div class="page v2-ai-page v2-persona-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">人设设置</div>
    </header>
    <div class="page-body pad">
      <div class="v2-profile-hero small">
        ${avatarHtml(role, 'xl')}
        <div class="v2-profile-name">${esc(role.name)}</div>
        <div class="v2-profile-sub">${esc(nick || '还没有添加小名 / 爱称')}</div>
      </div>
      <div class="v2-persona-preview"><b>人设提示词</b><p>${esc(cfg.personaPrompt || '还没有填写人设提示词')}</p></div>
      <div class="v2-section-label">聊天生成参数</div>
      <div class="v2-ai-links">
        <button data-to="/ai-agent/persona/edit">${icon('fileText')}<span><b>人设提示词</b><small>控制聊天中的表达与人设一致性</small></span><em>${cfg.personaPrompt ? '已设置' : '未设置'} ›</em></button>
        <button data-to="/ai-agent/persona/temperature">${icon('thermo')}<span><b>温度</b><small>当前为平衡稳定与发散</small></span><em>${temp} ›</em></button>
        <button data-to="/ai-agent/memory">${icon('memoryChip')}<span><b>记忆管理</b><small>用于后续聊天的长期信息</small></span><em>${memCount} 条 ›</em></button>
      </div>
      <div class="v2-info-box">${icon('sparkles')} 人设、温度和记忆只影响聊天输出，不影响 API 模型和字卡工具。</div>
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => back('/ai-agent');
  root.querySelectorAll('[data-to]').forEach(b => b.onclick = () => go(b.dataset.to));
  return () => {};
}

function memDate(ms) {
  const d = new Date(ms);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())}`;
}
function failureDate(ms) {
  const d = new Date(ms);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function failureAction(f) {
  const r = String(f.reason || '');
  if (r.includes('密钥')) return '检查密钥';
  if (r.includes('网络') || r.includes('超时') || r.includes('接口')) return '检查地址与网络';
  return '查看详情与重试';
}

function tempWord(v) {
  const n = Number(v);
  if (n < 0.45) return '更稳定';
  if (n < 0.95) return '平衡稳定与发散';
  return '更发散';
}

export function AiPersonaEditView(root) {
  const role = activeRole();
  const cfg = db.data.ai.roles?.[role.id] || (db.data.ai.roles[role.id] = { personaPrompt: `你是${role.name}。`, temperature: 0.7 });
  const nick = (role.nicknames || []).join(' · ');
  root.innerHTML = `<div class="page v2-ai-page v2-persona-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">编辑人设提示词</div>
    </header>
    <div class="page-body pad">
      <div class="v2-persona-prompt-card">
        <div class="v2-field-head"><span>人设提示词</span><span id="personaCount">${cfg.personaPrompt.length} / 800</span></div>
        <textarea class="v2-persona-textarea" id="personaPrompt" maxlength="800">${esc(cfg.personaPrompt || '')}</textarea>
        <p class="v2-edit-hint">用于描述 TA 在聊天中的身份、表达方式和回应边界。</p>
      </div>
      <div class="v2-section-label">当前关联信息 <span>来自 TA 资料</span></div>
      <div class="v2-ai-links">
        <button data-to="/profile/ta">${icon('user')}<span><b>TA 名称</b><small>人设称呼基础</small></span><em>${esc(role.name)} ›</em></button>
        <button data-to="/profile/ta">${icon('users')}<span><b>小名 / 爱称</b><small>帮助 AI 保持称呼一致</small></span><em>${(role.nicknames || []).length} 个 ›</em></button>
      </div>
      <div class="v2-persona-note">这里保存的是聊天人设，不会自动同步到 TA 资料。</div>
      <button class="btn green block v2-persona-save" id="savePersona">保存人设提示词</button>
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => back('/ai-agent/persona');
  root.querySelectorAll('[data-to]').forEach(b => b.onclick = () => go(b.dataset.to));
  const ta = root.querySelector('#personaPrompt');
  ta.addEventListener('input', () => { root.querySelector('#personaCount').textContent = `${ta.value.length} / 800`; });
  root.querySelector('#savePersona').onclick = () => {
    cfg.personaPrompt = ta.value.trim();
    save(); toast('人设已保存', { ic: 'check' }); back('/ai-agent/persona');
  };
  return () => {};
}

export function AiTemperatureView(root) {
  const role = activeRole();
  const cfg = db.data.ai.roles?.[role.id] || (db.data.ai.roles[role.id] = { personaPrompt: `你是${role.name}。`, temperature: 0.7 });
  root.innerHTML = `<div class="page v2-ai-page v2-persona-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">温度设置</div>
    </header>
    <div class="page-body pad">
      <div class="v2-temp-hero">
        <strong id="tempBig">${Number(cfg.temperature ?? 0.7).toFixed(2)}</strong>
        <span id="tempDesc">${tempWord(cfg.temperature ?? 0.7)} · 当前聊天温度</span>
        <input type="range" min="0" max="2" step="0.05" value="${Number(cfg.temperature ?? 0.7)}" id="tempRange" class="v2-persona-range">
        <div class="v2-temp-scale"><span>0.0</span><span>0.5</span><span>1.0</span><span>1.5</span><span>2.0</span></div>
      </div>
      <div class="v2-section-label">参考档位 <span>仍可手动调整</span></div>
      <div class="v2-temp-choices">${[['0.20', '更稳定'], ['0.70', '较均衡'], ['1.20', '更发散']].map(([v, n]) => `<button data-temp="${v}" class="${Math.abs(Number(cfg.temperature ?? 0.7) - Number(v)) < 0.01 ? 'on' : ''}"><b>${v}</b><span>${n}</span></button>`).join('')}</div>
      <div class="v2-info-box">${icon('sparkles')} 实际表现因聊天模型而异，高温通常更具变化。</div>
      <div class="v2-persona-note">温度只作用于后续聊天输出，不影响已生成的历史消息。</div>
      <button class="btn green block v2-persona-save" id="saveTemp">保存温度 · ${Number(cfg.temperature ?? 0.7).toFixed(2)}</button>
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => back('/ai-agent/persona');
  const range = root.querySelector('#tempRange');
  const big = root.querySelector('#tempBig');
  const desc = root.querySelector('#tempDesc');
  const saveBtn = root.querySelector('#saveTemp');
  const sync = () => {
    const v = Number(range.value);
    big.textContent = v.toFixed(2);
    desc.textContent = `${tempWord(v)} · 当前聊天温度`;
    saveBtn.innerHTML = `${icon('check')} 保存温度 · ${v.toFixed(2)}`;
    root.querySelectorAll('[data-temp]').forEach(b => b.classList.toggle('on', Math.abs(v - Number(b.dataset.temp)) < 0.01));
  };
  range.addEventListener('input', sync);
  range.addEventListener('click', e => {
    const rect = range.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const min = Number(range.min), max = Number(range.max), step = Number(range.step) || 0.01;
    const current = Number(range.value);
    // 点在圆块附近时交给浏览器原生拖动；点轨道才按点击位置跳转
    if (Math.abs(ratio - (current - min) / (max - min)) * rect.width < 14) return;
    let v = min + ratio * (max - min);
    v = Math.min(max, Math.max(min, Math.round((v - min) / step) * step + min));
    range.value = String(v);
    range.dispatchEvent(new Event('input', { bubbles: true }));
  });
  root.querySelectorAll('[data-temp]').forEach(b => b.onclick = () => { range.value = b.dataset.temp; sync(); });
  root.querySelector('#saveTemp').onclick = () => {
    cfg.temperature = Number(range.value);
    save(); toast('温度已保存', { ic: 'check' }); back('/ai-agent/persona');
  };
  return () => {};
}

export function AiMemoryView(root) {
  const role = activeRole();
  let keyword = '';
  root.innerHTML = `<div class="page v2-ai-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">记忆管理</div>
    </header>
    <div class="page-body pad">
      <div class="v2-memory-head"><span class="v2-memory-ico">${icon('memoryChip')}</span><div class="v2-memory-title"><b>聊天记忆</b><span>可逐条修改或删除</span></div><strong id="memCount"></strong></div>
      <div class="v2-board-search" style="padding:0 0 12px"><label class="searchbar">${icon('search')}<input id="memSearch" placeholder="搜索记忆内容"></label></div>
      <div class="v2-memory-sub"><span>最近更新</span><span>用于后续聊天</span></div>
      <div id="memList"></div>
      <div class="v2-persona-note">删除记忆不会删除原始聊天记录，只会让后续聊天不再使用该信息。</div>
    </div>
  </div>`;
  const list = root.querySelector('#memList');
  const draw = () => {
    let arr = memoriesFor(role.id);
    if (keyword.trim()) arr = arr.filter(m => (m.text || '').toLowerCase().includes(keyword.trim().toLowerCase()));
    root.querySelector('#memCount').textContent = `${arr.length} 条`;
    list.innerHTML = arr.length ? arr.map(m => `<div class="v2-memory-card" data-mem="${esc(m.id)}">
      <div class="v2-memory-top"><span class="v2-memory-type">${esc(m.type || '偏好')}</span><span>更新于 ${esc(memDate(m.updatedAt))}</span><button data-mem-edit="${esc(m.id)}" aria-label="编辑">${icon('edit')}</button><button data-mem-del="${esc(m.id)}" aria-label="删除">${icon('trash')}</button></div>
      <div class="v2-memory-text">${esc(m.text)}</div>
    </div>`).join('') : emptyState({ ic: 'database', title: keyword.trim() ? '没有找到' : '还没有记忆', text: keyword.trim() ? '换个词试试。' : 'AI 会在聊天中逐渐记住关于你的长期信息。' });
    list.querySelectorAll('[data-mem-edit]').forEach(b => b.onclick = () => openMemoryEdit(b.dataset.memEdit, draw));
    list.querySelectorAll('[data-mem-del]').forEach(b => b.onclick = async () => {
      const m = db.data.ai.memories.find(x => x.id === b.dataset.memDel); if (!m) return;
      const d = new Date(m.updatedAt);
      const md = `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
      if (!(await confirmDialog({
        title: '删除这条记忆？',
        iconHtml: icon('trash'),
        bodyHtml: `<p class="v2-del-quote">“${esc(m.text)}”</p>
          <div class="v2-del-warning"><b>删除后无法恢复</b><p>后续聊天将不再使用这条记忆，但原始聊天记录不会被删除。</p></div>
          <div class="v2-del-meta"><span>记忆类型 <b>${esc(m.type || '偏好')}</b></span><span>更新于 ${md}</span></div>`,
        ok: '确认删除', danger: true,
      }))) return;
      deleteMemory(m.id); draw(); toast('已删除记忆', { ic: 'trash' });
    });
  };
  root.querySelector('#btnBack').onclick = () => back('/ai-agent');
  root.querySelector('#memSearch').addEventListener('input', e => { keyword = e.target.value; draw(); });
  draw();
  return () => {};
}

function openMemoryEdit(id, after) {
  const m = db.data.ai.memories.find(x => x.id === id);
  if (!m) return;
  openSheet({
    title: '编辑记忆',
    body: `<p class="v2-edit-hint" style="margin:0 0 14px">保存后用于后续聊天输出</p>
      <div class="v2-edit-field"><div class="v2-field-head"><span>记忆类型</span><span id="memTypeLabel">${esc(m.type || '偏好')}</span></div><select class="v2-memory-type-select" id="memType">${MEMORY_TYPES.map(t => `<option ${t === m.type ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="v2-edit-field"><div class="v2-field-head"><span>记忆内容</span><span><span id="memChars">${m.text.length}</span> / 300</span></div><textarea class="v2-memory-textarea" id="memText" maxlength="300">${esc(m.text)}</textarea></div>`,
    footer: `<button class="btn" id="memCancel">取消</button><button class="btn green" id="memSave">保存修改</button>`,
    onMount(a) {
      const ta = a.body.querySelector('#memText');
      const sel = a.body.querySelector('#memType');
      ta.addEventListener('input', () => { a.body.querySelector('#memChars').textContent = ta.value.length; });
      sel.addEventListener('change', () => { a.body.querySelector('#memTypeLabel').textContent = sel.value; });
      a.el.querySelector('#memCancel').onclick = () => a.close();
      a.el.querySelector('#memSave').onclick = () => {
        const text = ta.value.trim(); if (!text) { toast('先写点内容', { ic: 'info' }); return; }
        updateMemory(m.id, { type: sel.value, text });
        a.close(() => { after && after(); }); toast('已保存', { ic: 'check' });
      };
    },
  });
}
