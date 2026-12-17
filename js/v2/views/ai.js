/* AI 智能体（聊天专用）+ API 模型（工具专用） */
import {
  db, save, activeRole, memoriesFor, updateMemory, deleteMemory, roleById, getKey, keyInfo,
  setKey, setKeyRetention, clearKey,
} from '../store.js';
import { retryFailure } from '../engine.js';
import { go, back } from '../../router.js';
import { toast, openSheet, confirmDialog, emptyState, avatarHtml } from '../../ui.js';
import { icon } from '../../icons.js';
import { esc, fmtDateCN, ymd } from '../../util.js';

const MODEL_OPTIONS = ['Kimi K2', 'DeepSeek V3', 'Qwen Max'];
const MEMORY_TYPES = ['偏好', '习惯', '关系', '重要事项'];

function modelName(config) {
  return config?.customModelId || config?.model || '未设置';
}
function failureCount() {
  return (db.data.ai.failures || []).filter(f => f.status !== 'resolved').length;
}
function retentionDefault(kind) { return kind === 'chat' ? 15 : 30; }
function currentRetention(kind, cfg, info) {
  if (info.configured) return info.days || 0;
  return cfg.retentionDays ?? retentionDefault(kind);
}
function retentionLabel(days) {
  if (!days) return '永久';
  return days === 30 ? '1 个月' : `${days} 天`;
}
function maskKey(key) {
  if (!key) return '';
  if (key.length <= 8) return '••••••';
  return `${key.slice(0, 3)}••••••••${key.slice(-4)}`;
}
function openRetentionSheet(kind, after) {
  const cfg = kind === 'chat' ? db.data.ai.chat : db.data.ai.tools;
  const info = keyInfo(kind);
  let chosen = currentRetention(kind, cfg, info);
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
        if (info.configured) setKeyRetention(kind, chosen);
        cfg.retentionDays = chosen;
        save();
        a.close(() => {
          toast(`保存时长已设为${retentionLabel(chosen)}`, { ic: 'check' });
          after && after();
        });
      };
    },
  });
}

/* ---------------- AI 智能体首页 ---------------- */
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
        <div><b>AI 智能体开关</b><span>当前角色：${esc(role.name)} · 开启后消息页不走主字卡</span></div>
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
      <div class="v2-info-box">${icon('shield')}<div>独立配置：修改这里不会影响 API 模型的工具调用。${key.expired ? `<br><span style="color:var(--red)">聊天密钥已过期，请重新填写。</span>` : (!key.configured ? `<br><span style="color:var(--orange)">还没有配置聊天 API 密钥。</span>` : '')}</div></div>
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => back('/home');
  root.querySelectorAll('[data-to]').forEach(b => b.onclick = () => go(b.dataset.to));
  root.querySelector('#aiPageToggle').onclick = () => {
    db.data.ai.chat.enabled = !db.data.ai.chat.enabled; save();
    root.querySelector('#aiPageToggle').classList.toggle('on', db.data.ai.chat.enabled);
    toast(db.data.ai.chat.enabled ? 'AI 智能体已开启' : 'AI 智能体已关闭', { ic: 'sparkles' });
  };
  return () => {};
}

/* ---------------- 聊天模型 / API 模型 ---------------- */
function modelConnectionPage(root, kind) {
  const isChat = kind === 'chat';
  const c = isChat ? db.data.ai.chat : db.data.ai.tools;
  const info = keyInfo(kind);
  const days = currentRetention(kind, c, info);
  const masked = maskKey(getKey(kind));
  root.innerHTML = `<div class="page v2-ai-page v2-persona-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">${isChat ? '密钥与地址' : 'API 密钥与地址'}</div>
    </header>
    <div class="page-body pad">
      <div class="v2-connection-card">
        <div class="v2-field-head"><span>${isChat ? '聊天模型密钥' : '工具模型密钥'}</span><span>${info.configured ? '已保存' : (info.expired ? '已过期' : '未配置')}</span></div>
        <div class="v2-key-field"><input id="apiKey" type="password" autocomplete="off" placeholder="${info.configured ? masked : '填写 API 密钥'}"><button id="toggleKey" aria-label="显示密钥">${icon('eye')}</button></div>
        ${info.configured ? `<button class="v2-key-clear" id="clearKey">清除已保存密钥</button>` : ''}
        <button class="v2-connection-row" id="connRetention"><span>密钥保存时长</span><em>${retentionLabel(days)} ›</em></button>
        <div class="v2-connection-field"><div class="v2-field-head"><span>接口地址</span><span>必填</span></div><input class="v2-model-input" id="baseUrl" value="${esc(c.baseUrl || '')}" placeholder="https://api.example.com/v1"></div>
        <button class="v2-connection-row" data-to="${isChat ? '/ai-agent/model/select' : '/api-model/select'}"><span>模型 ID</span><em>${esc(modelName(c))} ›</em></button>
      </div>
      <div class="v2-persona-note">保存时长只决定当前设备保留密钥的时间，与${isChat ? ' API 密钥' : '聊天密钥'}互不影响。密钥不进入本地导出和 WebDAV 备份。</div>
      <button class="btn green block v2-persona-save" id="saveConnection">${icon('check')} ${isChat ? '保存聊天连接设置' : '保存 API 连接设置'}</button>
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => back(isChat ? '/ai-agent/model' : '/api-model');
  root.querySelector('#toggleKey').onclick = () => {
    const input = root.querySelector('#apiKey');
    input.type = input.type === 'password' ? 'text' : 'password';
  };
  root.querySelectorAll('[data-to]').forEach(b => b.onclick = () => go(b.dataset.to));
  root.querySelector('#connRetention').onclick = () => openRetentionSheet(kind, () => go(isChat ? '/ai-agent/model/connection' : '/api-model/connection', { replace: true }));
  const clear = root.querySelector('#clearKey');
  if (clear) clear.onclick = async () => {
    if (!(await confirmDialog({ title: '清除密钥？', text: '清除后需要重新填写才能继续使用。', ok: '清除', danger: true }))) return;
    clearKey(kind); toast('密钥已清除', { ic: 'trash' }); go(isChat ? '/ai-agent/model/connection' : '/api-model/connection', { replace: true });
  };
  root.querySelector('#saveConnection').onclick = () => {
    const url = root.querySelector('#baseUrl').value.trim();
    if (!url) { toast('先填写接口地址', { ic: 'info' }); return; }
    const key = root.querySelector('#apiKey').value.trim();
    c.baseUrl = url;
    c.retentionDays = days;
    if (key) setKey(kind, key, days);
    save();
    toast('连接设置已保存', { ic: 'check' });
    go(isChat ? '/ai-agent/model' : '/api-model');
  };
  return () => {};
}
export function AiModelEditView(root) { return modelConnectionPage(root, 'chat'); }
export function ApiModelEditView(root) { return modelConnectionPage(root, 'tools'); }

function modelSelectionPage(root, kind) {
  const isChat = kind === 'chat';
  const c = isChat ? db.data.ai.chat : db.data.ai.tools;
  const current = c.customModelId || c.model || '';
  let selected = MODEL_OPTIONS.includes(current) ? current : '';
  root.innerHTML = `<div class="page v2-ai-page v2-persona-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">${isChat ? '选择聊天模型' : '选择 API 模型'}</div>
    </header>
    <div class="page-body pad">
      <div class="v2-model-select-intro">
        <span class="v2-model-eyebrow"><i></i>${isChat ? '仅用于聊天输出' : '仅用于工具调用'}</span>
        <h2>${isChat ? '选择聊天模型' : '选择 API 模型'}</h2>
        <p>${isChat ? '切换后只影响后续聊天回复，不改变工具调用模型。' : '切换后只影响后续工具调用，不改变聊天输出模型。'}</p>
      </div>
      <div class="v2-section-label">可用模型 <span>单选</span></div>
      <div class="v2-model-options" id="modelOptions"></div>
      <div class="v2-model-custom-card">
        <div class="v2-field-head"><span>自定义模型 ID</span><span>选填</span></div>
        <input class="v2-model-input" id="customModel" maxlength="80" placeholder="填写服务商提供的模型 ID" value="${MODEL_OPTIONS.includes(current) ? '' : esc(current)}">
        <p class="v2-edit-hint">填写后以实际服务商支持的${isChat ? '聊天' : '工具'}模型为准。</p>
      </div>
      <button class="btn green block v2-persona-save" id="saveModel">${icon('check')} ${isChat ? '使用当前模型' : '使用当前 API 模型'}</button>
    </div>
  </div>`;
  const host = root.querySelector('#modelOptions');
  const custom = root.querySelector('#customModel');
  const draw = () => {
    host.innerHTML = MODEL_OPTIONS.map(m => {
      const on = selected === m;
      const sub = current === m ? (isChat ? '当前聊天使用' : '当前工具使用') : (isChat ? '可作为聊天备选模型' : '可作为工具备选模型');
      return `<button class="v2-model-option ${on ? 'on' : ''}" data-model="${m}">
        <span class="v2-model-radio">${on ? '<i></i>' : ''}</span>
        <span class="v2-model-option-main"><b>${m}</b><small>${sub}</small></span>
        ${on ? `<span class="v2-model-check">${icon('check')}</span>` : ''}
      </button>`;
    }).join('');
    host.querySelectorAll('[data-model]').forEach(b => b.onclick = () => {
      selected = b.dataset.model; custom.value = ''; draw();
    });
  };
  draw();
  root.querySelector('#btnBack').onclick = () => back(isChat ? '/ai-agent/model' : '/api-model');
  root.querySelector('#saveModel').onclick = () => {
    const customValue = custom.value.trim();
    const value = customValue || selected;
    if (!value) { toast('先选择一个模型', { ic: 'info' }); return; }
    if (MODEL_OPTIONS.includes(value)) {
      c.model = value; c.customModelId = '';
    } else {
      c.model = 'custom'; c.customModelId = value;
    }
    save(); toast('模型已保存', { ic: 'check' });
    go(isChat ? '/ai-agent/model' : '/api-model');
  };
  return () => {};
}
export function AiModelSelectView(root) { return modelSelectionPage(root, 'chat'); }
export function ApiModelSelectView(root) { return modelSelectionPage(root, 'tools'); }

export function AiModelView(root) {
  const c = db.data.ai.chat;
  const info = keyInfo('chat');
  const days = currentRetention('chat', c, info);
  root.innerHTML = `<div class="page v2-ai-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">聊天模型</div>
    </header>
    <div class="page-body pad">
      <div class="v2-ai-hero">
        <small>CHAT MODEL</small>
        <h2>${esc(modelName(c))}</h2>
        <p>当前聊天输出模型。模型选择和密钥不会同步到 API 模型设置。</p>
      </div>
      <div class="v2-section-label">当前连接</div>
      <div class="v2-ai-links">
        <button data-to="/ai-agent/model/select">${icon('chip')}<span><b>模型选择</b><small>切换后只影响聊天输出</small></span><em>${esc(modelName(c))} ›</em></button>
        <button id="modelRetention">${icon('key')}<span><b>密钥保存时长</b><small>到期后需要重新填写</small></span><em>${retentionLabel(days)} ›</em></button>
        <button data-to="/ai-agent/model/connection">${icon('link')}<span><b>接口地址</b><small>聊天模型的请求地址</small></span><em>${c.baseUrl ? '已填写' : '未填写'} ›</em></button>
        <button data-to="/ai-agent/model/connection">${icon('shield')}<span><b>密钥与地址</b><small>查看或重新填写连接信息</small></span><em>›</em></button>
      </div>
      <div class="v2-persona-note">这里不处理自动创造字卡、批量处理等工具任务，那些任务由 API 模型设置单独控制。</div>
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => back('/ai-agent');
  root.querySelectorAll('[data-to]').forEach(b => b.onclick = () => go(b.dataset.to));
  root.querySelector('#modelRetention').onclick = () => openRetentionSheet('chat', () => go('/ai-agent/model', { replace: true }));
  return () => {};
}

export function ApiModelView(root) {
  const c = db.data.ai.tools;
  const info = keyInfo('tools');
  const days = currentRetention('tools', c, info);
  root.innerHTML = `<div class="page v2-ai-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">API 模型设置</div>
    </header>
    <div class="page-body pad">
      <div class="v2-ai-hero">
        <small>TOOL CALLING ONLY</small>
        <h2>API 模型设置</h2>
        <p>这里的模型、密钥与地址只服务于软件内工具，不用于聊天输出。</p>
        <div class="v2-ai-hero-tags"><span>自动创造字卡</span><span>批量处理字卡</span><span>其他软件工具</span></div>
      </div>
      <div class="v2-section-label">工具调用连接</div>
      <div class="v2-ai-links">
        <button data-to="/api-model/select">${icon('chip')}<span><b>模型选择</b><small>用于软件内工具任务</small></span><em>${esc(modelName(c))} ›</em></button>
        <button id="apiRetention">${icon('key')}<span><b>密钥保存时长</b><small>与聊天密钥分开保存</small></span><em>${retentionLabel(days)} ›</em></button>
        <button data-to="/api-model/connection">${icon('link')}<span><b>接口地址</b><small>工具 API 的请求地址</small></span><em>${c.baseUrl ? '已填写' : '未填写'} ›</em></button>
        <button data-to="/api-model/connection">${icon('shield')}<span><b>密钥与地址</b><small>查看或重新填写工具连接</small></span><em>›</em></button>
      </div>
      <div class="v2-section-label">当前使用范围</div>
      <div class="v2-ai-links">
        <div class="v2-scope-row"><span class="v2-scope-check on">${icon('check')}</span><span><b>自动创造字卡</b><small>工具调用</small></span><em>工具调用</em></div>
        <div class="v2-scope-row"><span class="v2-scope-check on">${icon('check')}</span><span><b>批量处理字卡</b><small>工具调用</small></span><em>工具调用</em></div>
        <div class="v2-scope-row muted"><span class="v2-scope-check">${icon('check')}</span><span><b>聊天输出</b><small>不使用</small></span><em>不使用</em></div>
      </div>
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => back('/home');
  root.querySelectorAll('[data-to]').forEach(b => b.onclick = () => go(b.dataset.to));
  root.querySelector('#apiRetention').onclick = () => openRetentionSheet('tools', () => go('/api-model', { replace: true }));
  return () => {};
}

/* ---------------- Token ---------------- */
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

/* ---------------- 失败记录 ---------------- */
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
    root.querySelector('#b').onclick = () => go('/ai-agent/failures', { replace: true });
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
        <div class="v2-profile-row"><span>服务返回</span><span>${esc(f.detail || '—')}</span></div>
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
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => back('/ai-agent/failures');
  root.querySelector('#retryFailure').onclick = () => {
    if (!retryFailure(f.id)) { toast('这条失败记录无法重试', { ic: 'info' }); return; }
    toast('已重新发送请求，稍后查看回复', { ic: 'refresh' });
    go('/home');
  };
  return () => {};
}

/* ---------------- 人设与温度 ---------------- */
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
      <button class="btn green block v2-persona-save" id="savePersona">${icon('check')} 保存人设提示词</button>
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => back('/ai-agent/persona');
  root.querySelectorAll('[data-to]').forEach(b => b.onclick = () => go(b.dataset.to));
  const ta = root.querySelector('#personaPrompt');
  ta.addEventListener('input', () => { root.querySelector('#personaCount').textContent = `${ta.value.length} / 800`; });
  root.querySelector('#savePersona').onclick = () => {
    cfg.personaPrompt = ta.value.trim();
    save(); toast('人设已保存', { ic: 'check' }); go('/ai-agent/persona');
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
      <button class="btn green block v2-persona-save" id="saveTemp">${icon('check')} 保存温度 · ${Number(cfg.temperature ?? 0.7).toFixed(2)}</button>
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
  root.querySelectorAll('[data-temp]').forEach(b => b.onclick = () => { range.value = b.dataset.temp; sync(); });
  root.querySelector('#saveTemp').onclick = () => {
    cfg.temperature = Number(range.value);
    save(); toast('温度已保存', { ic: 'check' }); go('/ai-agent/persona');
  };
  return () => {};
}

/* ---------------- 记忆 ---------------- */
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
