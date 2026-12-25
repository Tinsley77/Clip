const CACHE = 'clip-v2.1.05';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/app.css',
  './js/router.js',
  './js/util.js',
  './js/icons.js',
  './js/ui.js',
  './js/bus.js',
  './js/v2/main.js',
  './js/v2/store.js',
  './js/v2/engine.js',
  './js/v2/ai-client.js',
  './js/v2/tool-client.js',
  './js/v2/call-session.js',
  './js/v2/data.js',
  './js/v2/shell.js',
  './js/v2/views/shared.js',
  './js/v2/views/home.js',
  './js/v2/views/board.js',
  './js/v2/views/letters.js',
  './js/v2/views/profiles.js',
  './js/v2/views/cards.js',
  './js/v2/views/wordbank.js',
  './js/v2/views/ai.js',
  './js/v2/views/settings-chat.js',
  './js/v2/views/settings-data.js',
  './js/v2/views/misc.js',
  './icons/icon-32.png',
  './icons/icon-48.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon-180.png',
  './icons/icon-maskable-512.png',
  './icons/splash-bg.jpg',
  './icons/splash-name.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put('./index.html', copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  // 代码和样式优先联网，避免发布新版本后还从旧缓存里读旧逻辑
  if (/\.(?:js|css)$/.test(url.pathname)) {
    e.respondWith(
      fetch(req).then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => {
      const network = fetch(req).then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => hit);
      return hit || network;
    })
  );
});

self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});
