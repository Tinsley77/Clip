import { db, save, getWebdavPass, setWebdavPass, SCOPES, storageUsed, importData, flushSave } from '../store.js';
import {
  exportSnapshotFile, backupToWebdav, openImportPicker, loadImportFile, maybeAutoBackup, runReminderIfDue,
} from '../data.js';
import { go, back } from '../../router.js';
import { toast, openSheet, confirmDialog } from '../../ui.js';
import { icon } from '../../icons.js';
import { esc, fmtBytes, fmtDateTime, fmtDateCN } from '../../util.js';

export default function DataSettings(root) {
  root.innerHTML = `<div class="page v2-data-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">数据设置</div>
    </header>
    <div class="page-body pad">
      <div class="v2-data-hero">
        <small>YOUR DATA</small>
        <h2>本地数据与备份</h2>
        <p>导入、导出和备份的对象都是你的聊天与用户内容。本地数据保存在浏览器 IndexedDB 中，适合存放较大的图片与备份。</p>
        <div class="v2-data-stats"><div><b>${esc(fmtBytes(storageUsed()))}</b><span>当前本地数据</span></div><div><b>${esc(lastBackupLabel())}</b><span>最近成功备份</span></div></div>
      </div>
      <div class="v2-section-label">本地导入导出</div>
      <div class="v2-ai-links">
        <button id="localExport">${icon('download')}<span><b>本地导出</b><small>生成包含用户数据的本地备份包</small></span><em>›</em></button>
        <button id="localImport">${icon('upload')}<span><b>本地导入</b><small>从可信的备份文件恢复内容</small></span><em>›</em></button>
      </div>
      <div class="v2-section-label">WebDAV 备份</div>
      <div class="v2-ai-links">
        <button id="webdavSettings">${icon('cloud')}<span><b>WebDAV 设置</b><small>服务器、账号与远程目录</small></span><em>${db.data.settings.data.webdav?.url ? '已设置 ›' : '未设置 ›'}</em></button>
        <button id="backupRecords">${icon('fileText')}<span><b>备份记录</b><small>查看手动备份结果与文件</small></span><em>${(db.data.settings.data.backupRecords || []).length} 次 ›</em></button>
      </div>
      <div class="v2-section-label">提醒</div>
      <div class="v2-ai-links">
        <button id="backupReminder">${icon('bell')}<span><b>备份提醒</b><small>按设定周期提醒你检查备份</small></span><em>${esc(reminderLabel())} ›</em></button>
      </div>
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => back('/home');
  root.querySelector('#localExport').onclick = () => go('/settings/data/export');
  root.querySelector('#localImport').onclick = beginLocalImport;
  root.querySelector('#webdavSettings').onclick = () => go('/settings/data/webdav');
  root.querySelector('#backupRecords').onclick = () => go('/settings/data/records');
  root.querySelector('#backupReminder').onclick = () => go('/settings/data/reminder');
  return () => {};
}

function lastBackupLabel() {
  const s = db.data.settings;
  const rec = (s.data.backupRecords || []).find(r => r.status === 'ok');
  if (rec?.at) return fmtDateCN(new Date(rec.at));
  return s.sidebar.lastBackupAt ? fmtDateCN(new Date(s.sidebar.lastBackupAt)) : '还没有';
}
function reminderLabel() {
  const r = db.data.settings.data.reminder || {};
  if (!r.on) return '当前关闭';
  if (r.freq === 'daily') return `每天 ${r.time || '20:00'}`;
  if (r.freq === 'monthly') return `每月 ${r.day || 1} 日 ${r.time || '20:00'}`;
  return `每周${['日', '一', '二', '三', '四', '五', '六'][r.day || 0]} ${r.time || '20:00'}`;
}

function openExportSheet() {
  let scopes = SCOPES.map(s => s[0]);
  const api = openSheet({
    title: '本地导出',
    body: `<div class="v2-section-label">导出范围</div><div class="v2-export-scopes">${SCOPES.map(([k, n]) => `<button class="v2-scope-check on" data-scope="${k}"><span>${icon('check')}</span>${n}</button>`).join('')}</div>
      <div class="v2-info-box">${icon('info')} 不包含 API 密钥和 WebDAV 密码。图片和附件包含在对应内容里。</div>
      <button class="btn primary block" id="doExport">${icon('download')}生成本地备份包</button>`,
    onMount(a) {
      a.body.querySelectorAll('[data-scope]').forEach(b => b.onclick = () => {
        const k = b.dataset.scope;
        if (scopes.includes(k)) scopes = scopes.filter(x => x !== k); else scopes.push(k);
        b.classList.toggle('on', scopes.includes(k));
        b.querySelector('span').innerHTML = scopes.includes(k) ? icon('check') : '';
      });
      a.body.querySelector('#doExport').onclick = () => {
        if (!scopes.length) { toast('至少选择一类内容', { ic: 'info' }); return; }
        exportSnapshotFile(scopes); a.close();
      };
    },
  });
  return api;
}

function openWebdavSheet() {
  const w = db.data.settings.data.webdav || { url: '', user: '', path: '/Clip/' };
  const pass = getWebdavPass();
  openSheet({
    title: 'WebDAV 设置',
    body: `<div class="v2-edit-field"><div class="v2-field-head"><span>服务器地址</span><span>必填</span></div><input class="input" id="wUrl" value="${esc(w.url || '')}" placeholder="https://example.com/dav/"></div>
      <div class="v2-edit-field"><div class="v2-field-head"><span>账号</span><span>选填</span></div><input class="input" id="wUser" value="${esc(w.user || '')}" placeholder="username"></div>
      <div class="v2-edit-field"><div class="v2-field-head"><span>密码</span><span>${pass ? '已保存' : '选填'}</span></div><input class="input" type="password" id="wPass" placeholder="${pass ? '已保存，留空不修改' : 'password'}"></div>
      <div class="v2-edit-field"><div class="v2-field-head"><span>远程目录</span><span>选填</span></div><input class="input" id="wPath" value="${esc(w.path || '/Clip/')}" placeholder="/Clip/"></div>
      <button class="btn primary block" id="saveWebdav">保存 WebDAV 设置</button>`,
    onMount(a) {
      a.body.querySelector('#saveWebdav').onclick = () => {
        const url = a.body.querySelector('#wUrl').value.trim();
        const user = a.body.querySelector('#wUser').value.trim();
        const path = a.body.querySelector('#wPath').value.trim() || '/Clip/';
        const newPass = a.body.querySelector('#wPass').value;
        db.data.settings.data.webdav = { url, user, path };
        if (newPass) setWebdavPass(newPass);
        save(); a.close(() => { toast('WebDAV 设置已保存', { ic: 'check' }); rootReload(); });
      };
    },
  });
}

function openRecordsSheet() {
  const records = db.data.settings.data.backupRecords || [];
  const api = openSheet({
    title: 'WebDAV 备份',
    body: `<div class="v2-backup-hero"><small>WEBDAV BACKUP</small><h2>${records[0]?.status === 'ok' ? '最近备份成功' : (records[0] ? '最近备份失败' : '还没有备份')}</h2><p>${records[0] ? esc(fmtDateTime(records[0].at)) + ' · ' + esc(records[0].filename || '') : '保存到一个你自己的 WebDAV 目录。'}</p></div>
      <div class="v2-section-label">备份记录 · 最近 ${records.length} 次</div>
      ${records.length ? records.map(r => `<div class="v2-record-row"><span class="v2-record-ico">${icon('archive')}</span><div><b>${esc(r.filename || '备份')}</b><span>${esc(fmtDateTime(r.at))} · ${esc(fmtBytes(r.size || 0))}</span></div><em class="${r.status === 'ok' ? '' : 'err'}">${r.status === 'ok' ? '成功' : '失败'}</em></div>`).join('') : '<div class="v2-empty-line">还没有备份记录。</div>'}
      <button class="btn primary block" id="recordsBackup">${icon('cloud')}立即备份到 WebDAV</button>`,
    onMount(a) {
      a.body.querySelector('#recordsBackup').onclick = async () => {
        try { await backupToWebdav(); a.close(() => rootReload()); }
        catch (e) { toast(e.message || '备份失败', { ic: 'alert' }); }
      };
    },
  });
  return api;
}

function reminderDayOptions(freq, day) {
  if (freq === 'monthly') {
    const d = Math.max(1, Math.min(31, Number(day) || 1));
    return Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${i + 1 === d ? 'selected' : ''}>${i + 1} 日</option>`).join('');
  }
  const d = Math.max(0, Math.min(6, Number(day) || 0));
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'].map((n, i) => `<option value="${i}" ${i === d ? 'selected' : ''}>${n}</option>`).join('');
}

function openReminderSheet() {
  const r = db.data.settings.data.reminder || { on: true, freq: 'weekly', day: 0, time: '20:00' };
  const initialDay = r.freq === 'monthly' ? Math.max(1, Math.min(31, Number(r.day) || 1)) : Math.max(0, Math.min(6, Number(r.day) || 0));
  openSheet({
    title: '备份提醒',
    body: `<div class="v2-set-row"><div><b>备份提醒</b><span>按下面的周期显示提醒</span></div><button class="switch ${r.on ? 'on' : ''}" id="remOn"></button></div>
      <div class="v2-section-label">提醒频率</div>
      <div class="sheet-actions v2-rem-freq">${[['daily', '每天', '每天提醒检查一次数据备份'], ['weekly', '每周', '在指定星期和时间提醒'], ['monthly', '每月', '每月固定日期提醒']].map(([k, n, d]) => `<button class="act ${r.freq === k ? 'on' : ''}" data-freq="${k}"><span class="v2-batch-radio">${r.freq === k ? icon('check') : ''}</span><span style="flex:1;text-align:left"><b>${n}</b><br><small>${d}</small></span></button>`).join('')}</div>
      <div class="v2-edit-field"><div class="v2-field-head"><span>提醒时间</span><span>本地设备时间</span></div><div class="v2-time-row"><input type="time" id="remTime" value="${esc(r.time || '20:00')}"><select class="input" id="remDay" ${r.freq === 'daily' ? 'hidden' : ''}>${reminderDayOptions(r.freq, initialDay)}</select></div></div>
      <div class="v2-profile-row"><span>系统通知权限</span><span id="notifyState">${('Notification' in window) ? (Notification.permission === 'granted' ? '已允许' : (Notification.permission === 'denied' ? '已拒绝' : '未允许')) : '不支持'}</span></div>
      <button class="btn primary block" id="saveReminder">保存备份提醒</button>`,
    onMount(a) {
      let on = !!r.on, freq = r.freq, day = initialDay;
      const daySel = a.body.querySelector('#remDay');
      const syncDay = () => {
        daySel.hidden = freq === 'daily';
        if (freq === 'monthly') { day = Math.max(1, Math.min(31, day || 1)); }
        else { day = Math.max(0, Math.min(6, day || 0)); }
        daySel.innerHTML = reminderDayOptions(freq, day);
        daySel.value = String(day);
      };
      a.body.querySelector('#remOn').onclick = e => { on = !on; e.currentTarget.classList.toggle('on', on); };
      a.body.querySelectorAll('[data-freq]').forEach(b => b.onclick = () => {
        freq = b.dataset.freq;
        a.body.querySelectorAll('[data-freq]').forEach(x => { x.classList.toggle('on', x === b); x.querySelector('.v2-batch-radio').innerHTML = x === b ? icon('check') : ''; });
        if (freq === 'monthly') day = 1; else if (freq === 'weekly') day = 0;
        syncDay();
      });
      daySel.addEventListener('change', () => { day = +daySel.value; });
      syncDay();
      a.body.querySelector('#saveReminder').onclick = async () => {
        const time = a.body.querySelector('#remTime').value || '20:00';
        const d = +daySel.value || 0;
        db.data.settings.data.reminder = { ...r, on, freq, day: d, time };
        save(); a.close(); toast('备份提醒已保存', { ic: 'check' }); rootReload();
        if (on && 'Notification' in window && Notification.permission === 'default') {
          try { await Notification.requestPermission(); } catch {}
        }
      };
    },
  });
}

function rootReload() {
  const screen = document.getElementById('screen');
  if (!screen) return;
  const page = screen.firstElementChild;
  if (!page) return;
  if (location.hash.startsWith('#/settings/data')) {
    const ev = new Event('hashchange');
    window.dispatchEvent(ev);
  }
}

function slashDateTime(ms) {
  const d = new Date(ms);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function clockLabel(ms) {
  const d = new Date(ms);
  const p = n => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}`;
}

let pendingImport = null;

export function beginLocalImport() {
  pendingImport = null;
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.json,.zip,application/json,application/zip,application/x-zip-compressed';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    try {
      const obj = await loadImportFile(f);
      pendingImport = { obj, fileName: f.name, size: f.size };
      go('/settings/data/import');
    } catch (e) {
      toast(e.message || '文件读取失败', { ic: 'alert' });
    }
  };
  inp.click();
}

export function DataImportView(root) {
  if (!pendingImport) {
    root.innerHTML = `<div class="page v2-persona-page">
      <header class="appbar v2-center-head">
        <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
        <div class="appbar-title grow">本地导入</div>
      </header>
      <div class="page-body pad">
        <div class="v2-model-select-intro">
          <span class="v2-model-eyebrow"><i></i>本地导入导出</span>
          <h2>导入备份文件</h2>
          <p>先检查文件内容，确认后才会写入本地数据。</p>
        </div>
        <button class="btn primary block" id="chooseImport">${icon('upload')}选择备份文件</button>
      </div>
    </div>`;
    root.querySelector('#btnBack').onclick = () => go('/settings/data');
    root.querySelector('#chooseImport').onclick = beginLocalImport;
    return () => {};
  }
  const { obj, fileName, size } = pendingImport;
  const src = obj.data || obj;
  const counts = {
    chat: (src.messages || []).length,
    letter: (src.letters || []).length,
    board: (src.board?.entries || []).length,
    collection: (src.collections || []).length,
    meta: (src.meta || src.profile || src.settings) ? 1 : 0,
  };
  const units = { chat: '条', letter: '封', board: '条', collection: '条', meta: '份' };
  const identified = SCOPES.filter(([k]) => counts[k] > 0).length;
  const at = obj.exportedAt ? Date.parse(obj.exportedAt) : (src.meta?.createdAt || 0);
  let mode = 'merge';
  const draw = () => {
    root.innerHTML = `<div class="page v2-persona-page">
      <header class="appbar v2-center-head">
        <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
        <div class="appbar-title grow">本地导入</div>
      </header>
      <div class="page-body pad">
        <div class="v2-model-select-intro">
          <span class="v2-model-eyebrow"><i></i>本地导入导出</span>
          <h2>导入备份文件</h2>
          <p>先检查文件内容，确认后才会写入本地数据。</p>
        </div>
        <div class="v2-import-file">${icon('fileText')}<div><b>${esc(fileName)}</b><span>已识别 ${identified} 类数据${at ? ` · 备份于 ${esc(slashDateTime(at))}` : ''}</span></div><em>${esc(fmtBytes(size || 0))}</em></div>
        <div class="v2-section-label">文件内容 <span>等待确认</span></div>
        <div class="v2-export-card">${SCOPES.map(([k, name]) => `<div class="v2-export-row on"><span class="v2-export-check">${icon('check')}</span><span class="v2-export-name">${name}</span><em>${counts[k]} ${units[k]}</em></div>`).join('')}</div>
        <div class="v2-import-mode">
          <span>导入方式</span>
          <div class="v2-seg"><button data-import-mode="merge" class="${mode === 'merge' ? 'on' : ''}">合并到现有数据</button><button data-import-mode="overwrite" class="${mode === 'overwrite' ? 'on' : ''}">覆盖现有数据</button></div>
        </div>
        <div class="v2-export-footnote">下一步仍会要求你再次确认</div>
        <button class="btn primary block" id="checkImport" style="margin-top:auto;flex:none">${icon('upload')}检查并继续</button>
      </div>
    </div>`;
    root.querySelector('#btnBack').onclick = () => go('/settings/data');
    root.querySelectorAll('[data-import-mode]').forEach(b => b.onclick = () => { mode = b.dataset.importMode; draw(); });
    root.querySelector('#checkImport').onclick = async () => {
      const ok = await confirmDialog({
        title: '导入这份备份？',
        iconHtml: icon('upload'),
        bodyHtml: `<p>备份包中的聊天消息、信封、留言、收藏和资料设置将写入当前本地数据。</p>
          <div class="v2-import-warning"><b>建议先导出当前数据</b><p>导入会改变现有本地内容。继续前，请确认文件来源可信，并已经备份需要保留的数据。</p></div>
          <div class="v2-import-meta"><span>文件大小 <b>${esc(fmtBytes(size || 0))}</b></span><span>${identified} 类用户数据</span></div>`,
        ok: '确认导入', cancel: '取消',
      });
      if (!ok) return;
      try {
        importData(obj, mode);
        await flushSave();
        pendingImport = null;
        toast('导入完成，正在重新载入', { ic: 'checkCircle' });
        setTimeout(() => location.reload(), 500);
      } catch (e) {
        toast(e.message || '导入失败', { ic: 'alert' });
      }
    };
  };
  draw();
  return () => {};
}

export function DataExportView(root) {
  const metaCount = 1;
  const counts = {
    chat: (db.data.messages || []).length,
    letter: (db.data.letters || []).length,
    board: (db.data.board?.entries || []).length,
    collection: (db.data.collections || []).length,
    meta: metaCount,
  };
  const units = { chat: '条', letter: '封', board: '条', collection: '条', meta: '份' };
  let scopes = (db.data.settings.data.scopes || SCOPES.map(s => s[0])).filter(k => SCOPES.some(s => s[0] === k));
  if (!scopes.length) scopes = SCOPES.map(s => s[0]);
  const draw = () => {
    root.innerHTML = `<div class="page v2-persona-page">
      <header class="appbar v2-center-head">
        <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
        <div class="appbar-title grow">本地导出</div>
      </header>
      <div class="page-body pad">
        <div class="v2-model-select-intro">
          <span class="v2-model-eyebrow"><i></i>本地导入导出</span>
          <h2>导出用户数据</h2>
          <p>选择要包含在本地备份包里的内容。</p>
        </div>
        <div class="v2-section-label">导出范围 <span>已选 ${scopes.length} 类</span></div>
        <div class="v2-export-card">${SCOPES.map(([k, name]) => {
          const on = scopes.includes(k);
          return `<button class="v2-export-row ${on ? 'on' : ''}" data-scope="${k}">
            <span class="v2-export-check">${on ? icon('check') : ''}</span>
            <span class="v2-export-name">${name}</span>
            <em>${counts[k]} ${units[k]}</em>
          </button>`;
        }).join('')}</div>
        <div class="v2-export-bundle">${icon('fileText')}<div><b>夹子本地备份包</b><p>包含上述 ${scopes.length} 类数据，生成后可自行保存或转移。</p></div></div>
        <div class="v2-export-footnote">生成文件后由你自行保存</div>
        <button class="btn green block v2-persona-save" id="doExport">${icon('download')}生成本地备份包</button>
      </div>
    </div>`;
    root.querySelector('#btnBack').onclick = () => go('/settings/data');
    root.querySelectorAll('[data-scope]').forEach(b => b.onclick = () => {
      const k = b.dataset.scope;
      if (scopes.includes(k)) scopes = scopes.filter(x => x !== k); else scopes.push(k);
      draw();
    });
    root.querySelector('#doExport').onclick = () => {
      if (!scopes.length) { toast('至少选择一类内容', { ic: 'info' }); return; }
      db.data.settings.data.scopes = scopes.slice(); save();
      exportSnapshotFile(scopes);
    };
  };
  draw();
  return () => {};
}

async function probeWebdav(url, user, pass) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const auth = 'Basic ' + btoa(unescape(encodeURIComponent(`${user || ''}:${pass || ''}`)));
    const res = await fetch(url, {
      method: 'PROPFIND', headers: { Depth: '0', Authorization: auth }, signal: controller.signal,
    });
    if (res.status === 401 || res.status === 403) throw new Error('账号或密码不正确');
    if (res.status === 404) throw new Error('地址或远程目录不存在');
    if (!res.ok && res.status !== 405 && res.status !== 501) throw new Error(`服务器返回 HTTP ${res.status}`);
  } catch (e) {
    if (e && e.name === 'AbortError') throw new Error('连接超时');
    if (e && /Failed to fetch|NetworkError|fetch/i.test(e.message || '')) throw new Error('网络连接失败，或服务不允许跨域请求');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

export function WebdavSettingsView(root) {
  const w = db.data.settings.data.webdav || { url: '', user: '', path: '/Clip/' };
  const pass = getWebdavPass();
  let lastTest = {
    at: w.lastTestAt || 0, ok: !!w.lastTestOk, message: w.lastTestMessage || '',
    url: w.lastTestUrl || '', user: w.lastTestUser || '',
  };
  if (!(lastTest.at && lastTest.url === (w.url || '') && lastTest.user === (w.user || ''))) {
    lastTest = { at: 0, ok: false, message: '', url: '', user: '' };
  }
  let testing = false;
  const testHtml = () => {
    if (testing) return `<span class="v2-webdav-dot"></span><div><b>正在测试连接…</b><span>请稍候</span></div><em>测试中</em>`;
    if (lastTest.at) {
      return `<span class="v2-webdav-dot"></span><div><b>${lastTest.ok ? '连接测试可用' : '连接测试不可用'}</b><span>${esc(lastTest.message || (lastTest.ok ? '服务器已响应' : '请检查地址、账号或网络'))}</span></div><em>${clockLabel(lastTest.at)} 测试</em>`;
    }
    return `<span class="v2-webdav-dot"></span><div><b>连接测试</b><span>点击测试服务器连接</span></div><em>测试</em>`;
  };
  const renderTest = () => {
    const el = root.querySelector('#webdavTest');
    if (!el) return;
    el.className = `v2-webdav-test ${lastTest.at ? (lastTest.ok ? 'ok' : 'err') : ''}`;
    el.innerHTML = testHtml();
  };
  root.innerHTML = `<div class="page v2-persona-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
      <div class="appbar-title grow">WebDAV 设置</div>
    </header>
    <div class="page-body pad">
      <div class="v2-webdav-card">
        <div class="v2-edit-field"><div class="v2-field-head"><span>WebDAV 地址</span><span>必填</span></div><input class="v2-model-input" id="wUrl" value="${esc(w.url || '')}" placeholder="https://dav.example.com/remote.php"></div>
        <div class="v2-edit-field"><div class="v2-field-head"><span>账号</span><span>必填</span></div><input class="v2-model-input" id="wUser" value="${esc(w.user || '')}" placeholder="username"></div>
        <div class="v2-edit-field"><div class="v2-field-head"><span>密码</span><span>掩码显示</span></div><div class="v2-key-field"><input id="wPass" type="password" autocomplete="off" placeholder="${pass ? '已保存，留空不修改' : '填写 WebDAV 密码'}"><button id="togglePass" aria-label="显示密码">${icon('eye')}</button></div></div>
        <div class="v2-edit-field"><div class="v2-field-head"><span>远程目录</span><span>备份保存位置</span></div><input class="v2-model-input" id="wPath" value="${esc(w.path || '/Clip/')}" placeholder="/Clip/"></div>
      </div>
      <button class="v2-webdav-test ${lastTest.at ? (lastTest.ok ? 'ok' : 'err') : ''}" id="webdavTest">${testHtml()}</button>
      <button class="btn green block v2-persona-save" id="saveWebdav">${icon('check')}保存 WebDAV 设置</button>
    </div>
  </div>`;
  root.querySelector('#btnBack').onclick = () => go('/settings/data');
  root.querySelector('#togglePass').onclick = () => {
    const inp = root.querySelector('#wPass');
    inp.type = inp.type === 'password' ? 'text' : 'password';
  };
  root.querySelector('#webdavTest').onclick = async () => {
    const url = root.querySelector('#wUrl').value.trim();
    const user = root.querySelector('#wUser').value.trim();
    const newPass = root.querySelector('#wPass').value;
    if (!url) { toast('先填写 WebDAV 地址', { ic: 'info' }); return; }
    testing = true; renderTest();
    try {
      await probeWebdav(url, user, newPass || getWebdavPass());
      lastTest = { at: Date.now(), ok: true, message: '服务器已响应', url, user };
      w.lastTestAt = lastTest.at; w.lastTestOk = true; w.lastTestMessage = lastTest.message; w.lastTestUrl = url; w.lastTestUser = user;
      save(); testing = false; renderTest(); toast('连接测试可用', { ic: 'check' });
    } catch (e) {
      lastTest = { at: Date.now(), ok: false, message: e.message || '连接失败', url, user };
      w.lastTestAt = lastTest.at; w.lastTestOk = false; w.lastTestMessage = lastTest.message; w.lastTestUrl = url; w.lastTestUser = user;
      save(); testing = false; renderTest(); toast(lastTest.message || '连接测试失败', { ic: 'alert' });
    }
  };
  root.querySelector('#saveWebdav').onclick = () => {
    const url = root.querySelector('#wUrl').value.trim();
    const user = root.querySelector('#wUser').value.trim();
    const path = root.querySelector('#wPath').value.trim() || '/Clip/';
    const newPass = root.querySelector('#wPass').value;
    if (!url) { toast('先填写 WebDAV 地址', { ic: 'info' }); return; }
    if (!user) { toast('先填写账号', { ic: 'info' }); return; }
    const changed = url !== (w.url || '') || user !== (w.user || '');
    w.url = url; w.user = user; w.path = path;
    if (changed) { w.lastTestAt = 0; w.lastTestOk = false; w.lastTestMessage = ''; w.lastTestUrl = ''; w.lastTestUser = ''; }
    if (newPass) setWebdavPass(newPass);
    save(); toast('WebDAV 设置已保存', { ic: 'check' });
    go('/settings/data', { replace: true });
  };
  return () => {};
}

export function BackupRecordsView(root) {
  let busy = false;
  const draw = () => {
    const records = db.data.settings.data.backupRecords || [];
    const latest = records[0];
    root.innerHTML = `<div class="page v2-persona-page">
      <header class="appbar v2-center-head">
        <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
        <div class="appbar-title grow">WebDAV 备份</div>
      </header>
      <div class="page-body pad">
        <div class="v2-backup-hero">
          <small>WEBDAV BACKUP</small>
          <h2>${latest ? (latest.status === 'ok' ? '最近备份成功' : '最近备份失败') : '还没有备份'}</h2>
          <p>${latest ? `${esc(slashDateTime(latest.at))} · 已保存到 ${esc(latest.path || '/')}` : '保存到一个你自己的 WebDAV 目录。'}</p>
          <div class="v2-backup-stats"><div><b>${latest ? esc(fmtBytes(latest.size || 0)) : '—'}</b><span>最近备份大小</span></div><div><b>${records.length} 次</b><span>本地保留记录</span></div></div>
        </div>
        <div class="v2-failure-section"><b>备份记录</b><span>最近 ${records.length} 次</span></div>
        ${records.length ? records.map(r => `<div class="v2-record-row"><span class="v2-record-ico">${icon('fileText')}</span><div><b>${esc(r.filename || '备份')}</b><span>${esc(slashDateTime(r.at))} · ${esc(fmtBytes(r.size || 0))}</span></div><em class="${r.status === 'ok' ? '' : 'err'}">${r.status === 'ok' ? '成功' : '失败'}</em></div>`).join('') : '<div class="v2-empty-line">还没有备份记录。</div>'}
        <div class="v2-export-footnote">备份过程不会修改聊天或模型设置</div>
        <button class="btn primary block" id="recordsBackup" style="margin-top:auto;flex:none" ${busy ? 'disabled' : ''}>${icon('cloud')}${busy ? '正在备份…' : '立即备份到 WebDAV'}</button>
      </div>
    </div>`;
    root.querySelector('#btnBack').onclick = () => go('/settings/data');
    root.querySelector('#recordsBackup').onclick = async () => {
      if (busy) return;
      busy = true; draw();
      try {
        await backupToWebdav();
        busy = false; draw();
      } catch (e) {
        busy = false;
        toast(e.message || '备份失败', { ic: 'alert' });
        draw();
      }
    };
  };
  draw();
  return () => {};
}

export function BackupReminderView(root) {
  const r = db.data.settings.data.reminder || { on: true, freq: 'weekly', day: 0, time: '20:00' };
  let on = !!r.on;
  let freq = r.freq || 'weekly';
  let day = r.freq === 'monthly' ? Math.max(1, Math.min(31, Number(r.day) || 1)) : Math.max(0, Math.min(6, Number(r.day) || 0));
  let time = r.time || '20:00';
  const dayOptions = () => {
    if (freq === 'monthly') return Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${i + 1 === day ? 'selected' : ''}>${i + 1} 日</option>`).join('');
    return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'].map((n, i) => `<option value="${i}" ${i === day ? 'selected' : ''}>${n}</option>`).join('');
  };
  const notifyStatus = () => {
    if (!('Notification' in window)) return '不支持';
    if (Notification.permission === 'granted') return '已允许';
    if (Notification.permission === 'denied') return '已拒绝';
    return '未允许';
  };
  const draw = () => {
    root.innerHTML = `<div class="page v2-persona-page">
      <header class="appbar v2-center-head">
        <button class="icon-btn flat" id="btnBack">${icon('back')}</button>
        <div class="appbar-title grow">备份提醒</div>
      </header>
      <div class="page-body pad">
        <div class="v2-rem-toggle">${icon('bell')}<div><b>备份提醒</b><span>按下面的周期显示提醒</span></div><button class="switch ${on ? 'on' : ''}" id="remOn" aria-label="备份提醒开关"></button></div>
        <div class="v2-section-label">提醒频率 <span>单选</span></div>
        <div class="v2-model-options" id="remFreq">${[['daily', '每天', '每天提醒检查一次数据备份'], ['weekly', '每周', '在指定星期和时间提醒'], ['monthly', '每月', '每月固定日期提醒']].map(([k, n, d]) => `<button class="v2-model-option ${freq === k ? 'on' : ''}" data-freq="${k}"><span class="v2-model-radio">${freq === k ? '<i></i>' : ''}</span><span class="v2-model-option-main"><b>${n}</b><small>${d}</small></span>${freq === k ? `<span class="v2-model-check">${icon('check')}</span>` : ''}</button>`).join('')}</div>
        <div class="v2-section-label">提醒时间</div>
        <div class="v2-rem-time-card">
          ${freq === 'daily' ? '' : `<div class="v2-rem-row"><span class="v2-rem-ico">${icon('clock')}</span><div><b>${freq === 'monthly' ? '提醒日期' : '提醒星期'}</b><small>${freq === 'monthly' ? '仅在每月频率下使用' : '仅在每周频率下使用'}</small></div><select class="v2-rem-select" id="remDay">${dayOptions()}</select>${icon('right')}</div>`}
          <div class="v2-rem-row"><span class="v2-rem-ico">${icon('bell')}</span><div><b>提醒时间</b><small>本地设备时间</small></div><input class="v2-rem-time" type="time" id="remTime" value="${esc(time)}">${icon('right')}</div>
          <button class="v2-rem-row" id="notifyRow"><span class="v2-rem-ico">${icon('check')}</span><div><b>系统通知权限</b><small>用于显示备份提醒</small></div><em>${notifyStatus()}</em>${icon('right')}</button>
        </div>
        <button class="btn green block v2-persona-save" id="saveReminder">${icon('check')}保存备份提醒</button>
      </div>
    </div>`;
    root.querySelector('#btnBack').onclick = () => go('/settings/data');
    root.querySelector('#remOn').onclick = () => { on = !on; draw(); };
    root.querySelectorAll('[data-freq]').forEach(b => b.onclick = () => {
      freq = b.dataset.freq;
      if (freq === 'monthly') day = 1; else if (freq === 'weekly') day = 0;
      draw();
    });
    const daySel = root.querySelector('#remDay');
    if (daySel) daySel.onchange = () => { day = +daySel.value; };
    const timeInput = root.querySelector('#remTime');
    if (timeInput) timeInput.onchange = () => { time = timeInput.value; };
    root.querySelector('#notifyRow').onclick = async () => {
      if (!('Notification' in window)) { toast('当前浏览器不支持系统通知', { ic: 'info' }); return; }
      if (Notification.permission === 'denied') { toast('系统通知权限已被拒绝', { ic: 'info' }); return; }
      try { await Notification.requestPermission(); } catch {}
      draw();
    };
    root.querySelector('#saveReminder').onclick = async () => {
      const timeValue = root.querySelector('#remTime')?.value || time;
      const dayValue = root.querySelector('#remDay') ? +root.querySelector('#remDay').value : day;
      time = timeValue; day = dayValue;
      db.data.settings.data.reminder = { ...r, on, freq, day, time };
      save(); toast('备份提醒已保存', { ic: 'check' });
      if (on && 'Notification' in window && Notification.permission === 'default') {
        try { await Notification.requestPermission(); } catch {}
      }
      go('/settings/data', { replace: true });
    };
  };
  draw();
  return () => {};
}
