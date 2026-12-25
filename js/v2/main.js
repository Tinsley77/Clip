import { db, dbReady, save, displayRole, compactMediaStorage } from './store.js';
import { start, route, go } from '../router.js';
import { bus } from '../bus.js';
import { toast } from '../ui.js';
import { bootEngine, fastForward, tick, refreshAiConfigReminder } from './engine.js';
import { mountCallOverlay } from './shell.js';
import { refreshCallScheduler } from './call-session.js';
import { maybeAutoBackup, runReminderIfDue } from './data.js';

import Home, { SendCollectionView } from './views/home.js';
import Board, { BoardSearchView, BoardWriteView, BoardEditView, NoteRedirect } from './views/board.js';
import { LettersView, ComposeView, PhotoPickView, LetterView } from './views/letters.js';
import Profile, { ProfileEditView, ProfileNamesView, CollectionsView, CollectionView } from './views/profiles.js';
import CardsView, { AutoCardsView, AutoHistoryDetailView, BatchCardsView } from './views/cards.js';
import WordbankView from './views/wordbank.js';
import {
  AiAgentView, AiModelSelectView, AiModelEditView, AiTokenView, AiFailuresView, AiFailureView, AiPersonaView, AiPersonaEditView, AiTemperatureView, AiMemoryView,
  ApiModelSelectView, ApiModelEditView,
} from './views/ai.js';
import ChatSettings from './views/settings-chat.js';
import DataSettings, { DataImportView, DataExportView, WebdavSettingsView, BackupRecordsView, BackupReminderView } from './views/settings-data.js';
import { SearchView, CallView } from './views/misc.js';

const Redirect = to => () => { go(to, { replace: true }); return () => {}; };

route('/home', () => Home);
route('/home/send-collection', () => SendCollectionView);
route('/board', () => Board);
route('/board/search', () => BoardSearchView);
route('/board/write', () => BoardWriteView);
route('/board/edit/:id', () => BoardEditView);
route('/note/:id', () => NoteRedirect);
route('/letters', () => LettersView);
route('/compose', () => ComposeView);
route('/compose/photos', () => PhotoPickView);
route('/letter/:id', () => LetterView);
route('/collections', () => CollectionsView);
route('/collections/:id', () => CollectionView);
route('/profile/me', () => Profile);
route('/profile/ta', () => Profile);
route('/profile/me/edit', () => ProfileEditView);
route('/profile/ta/edit', () => ProfileEditView);
route('/profile/me/names', () => ProfileNamesView);
route('/profile/ta/names', () => ProfileNamesView);
route('/cards', () => CardsView);
route('/cards/auto', () => AutoCardsView);
route('/cards/auto/history', () => AutoCardsView);
route('/cards/auto/history/:id', () => AutoHistoryDetailView);
route('/cards/batch', () => BatchCardsView);
route('/wordbank', () => WordbankView);
route('/ai-agent', () => AiAgentView);
route('/ai-agent/model', () => AiModelSelectView);
route('/ai-agent/model/select', () => Redirect('/ai-agent/model'));
route('/ai-agent/model/connection', () => AiModelEditView);
route('/ai-agent/model/edit', () => Redirect('/ai-agent/model'));
route('/ai-agent/token', () => Redirect('/api-model/token'));
route('/ai-agent/failures', () => AiFailuresView);
route('/ai-agent/failures/:id', () => AiFailureView);
route('/ai-agent/persona', () => AiPersonaView);
route('/ai-agent/persona/edit', () => AiPersonaEditView);
route('/ai-agent/persona/temperature', () => AiTemperatureView);
route('/ai-agent/memory', () => AiMemoryView);
route('/api-model', () => ApiModelSelectView);
route('/api-model/select', () => Redirect('/api-model'));
route('/api-model/connection', () => ApiModelEditView);
route('/api-model/model', () => Redirect('/api-model/connection'));
route('/api-model/edit', () => Redirect('/api-model/connection'));
route('/api-model/token', () => AiTokenView);
route('/settings/chat', () => ChatSettings);
route('/settings/data', () => DataSettings);
route('/settings/data/import', () => DataImportView);
route('/settings/data/export', () => DataExportView);
route('/settings/data/webdav', () => WebdavSettingsView);
route('/settings/data/records', () => BackupRecordsView);
route('/settings/data/reminder', () => BackupReminderView);
route('/search', () => SearchView);
route('/call', () => CallView);
route('/dict', () => Redirect('/wordbank'));
route('/settings/api', () => Redirect('/api-model'));
route('/roles', () => Redirect('/home'));

window.addEventListener('clip:route', e => {
  const { path } = e.detail;
  if (path === '/call') mountCallOverlay();
});

bus.on('letter:new', l => {
  if (l.direction !== 'in') return;
  if (!location.hash.includes('/letters') && !location.hash.includes('/letter/')) {
    toast(`${displayRole(l.roleId).name} 寄来了一封信`, { ic: 'mail', ms: 2800 });
  }
});
bus.on('board:new', e => {
  if (!location.hash.includes('/board')) {
    toast(`${displayRole(e.author).name} 在留言板留了言`, { ic: 'message', ms: 2600 });
  }
});
bus.on('role:change', r => {
  if (r) mountCallOverlay();
});

window.addEventListener('online', () => toast('网络已恢复', { ic: 'wifiOff' }));
window.addEventListener('offline', () => toast('网络不可用，AI 请求会失败；主字卡模式仍可使用', { ic: 'wifiOff', ms: 2800 }));
document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });
window.addEventListener('pagehide', () => save(true));

// 可视高度兜底：部分安卓 webview 的 100vh/100dvh 取值偏大，把整屏高度算进容器，
// 导致底部输入框工具行被屏幕边缘遮住。这里用实际可视高度回填 --app-h，CSS 取两者较小值。
function syncAppHeight() {
  const h = window.innerHeight;
  if (h > 0) document.documentElement.style.setProperty('--app-h', h + 'px');
}
syncAppHeight();
window.addEventListener('resize', syncAppHeight);
window.addEventListener('orientationchange', syncAppHeight);

function waitForSplashImages() {
  const imgs = Array.from(document.querySelectorAll('#bootSplash img'));
  return Promise.all(imgs.map(img => {
    if (img.complete) return Promise.resolve();
    return new Promise(resolve => {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', resolve, { once: true });
    });
  }));
}

function showBootError(message) {
  const screen = document.getElementById('screen');
  if (!screen) return;
  screen.innerHTML = '<div style="padding:72px 28px;text-align:center"><h3 style="margin:0 0 8px;font-size:18px">加载失败</h3>'
    + '<p style="margin:0 0 20px;font-size:14px;color:var(--ink-2)">' + message + '</p>'
    + '<button type="button" id="bootRetry" class="btn primary">重新加载</button></div>';
  const retry = document.getElementById('bootRetry');
  if (retry) retry.addEventListener('click', () => location.reload());
}

function dismissBootSplash() {
  if (typeof window.__removeBootSplash === 'function') window.__removeBootSplash();
}

(async function boot() {
  try {
    await dbReady;
  } catch (e) {
    console.error('数据加载失败', e);
    showBootError('无法读取本机数据，请确认浏览器允许存储后重试。');
    dismissBootSplash();
    return;
  }
  try {
    await start();
    mountCallOverlay();
    refreshCallScheduler();
    // 等启动图显示出来再收起，避免淡出时露出纯色空帧
    await Promise.race([waitForSplashImages(), new Promise(resolve => setTimeout(resolve, 1500))]);
  } catch (e) {
    console.error('首屏渲染失败', e);
    showBootError('首屏渲染出错，请重试。');
  }
  dismissBootSplash();
  refreshAiConfigReminder(true);
  window.__clip = { db, go, save, fastForward, tick };

  setTimeout(() => {
    try { bootEngine(); } catch (e) { console.error('bootEngine', e); }
  }, 600);
  setTimeout(() => { try { fastForward(0); tick(); } catch {} }, 900);
  setTimeout(() => { try { maybeAutoBackup(); } catch (e) { console.warn('auto backup', e); } }, 2400);
  setTimeout(() => { try { runReminderIfDue(); } catch (e) { console.warn('reminder', e); } }, 3200);
  const compact = () => { try { compactMediaStorage(); } catch (e) { console.warn('媒体存储整理', e); } };
  if ('requestIdleCallback' in window) requestIdleCallback(compact, { timeout: 4000 });
  else setTimeout(compact, 1500);
  setInterval(() => { try { runReminderIfDue(); } catch {} }, 60000);
})();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  let hadController = !!navigator.serviceWorker.controller;
  let swReloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) { hadController = true; return; }
    if (swReloading) return;
    swReloading = true;
    location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(new URL('./sw.js', document.baseURI)).then(reg => {
      reg.addEventListener('updatefound', () => {
        const sw = reg.installing;
        if (!sw) return;
        sw.addEventListener('statechange', () => {
          if (sw.state === 'installed' && navigator.serviceWorker.controller) {
            toast('有新版本，重新打开后生效', { ic: 'refresh', ms: 3200 });
          }
        });
      });
    }).catch(e => console.warn('SW 注册失败', e));
  });
}
