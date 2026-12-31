/**
 * 原生闹钟桥（仅 APK 环境可用；浏览器里所有方法安全地返回 {ok:false}）。
 * 原生侧实现见 clip-shell/android/.../AlarmPlugin.java
 */
(function () {
  'use strict';

  function plugin() {
    var cap = window.Capacitor;
    if (!cap || !cap.Plugins) return null;
    return cap.Plugins.ClipAlarm || null;
  }

  function call(method, args) {
    var p = plugin();
    if (!p || typeof p[method] !== 'function') {
      return Promise.resolve({ ok: false, error: 'native-unavailable', method: method });
    }
    try {
      return Promise.resolve(p[method](args || {}))
        .then(function (res) {
          var out = res && typeof res === 'object' ? res : {};
          out.ok = true;
          return out;
        })
        .catch(function (err) {
          return { ok: false, error: (err && (err.message || err.errorMessage)) || String(err), method: method };
        });
    } catch (err) {
      return Promise.resolve({ ok: false, error: (err && err.message) || String(err), method: method });
    }
  }

  window.ClipAlarm = {
    get available() { return !!plugin(); },

    status: function () { return call('status'); },
    requestNotification: function () { return call('requestNotification'); },
    openSettings: function (which) { return call('openSettings', { which: which || 'appDetails' }); },

    schedule: function (opts) {
      opts = opts || {};
      return call('schedule', {
        id: opts.id || '',
        at: Math.round(opts.at || Date.now()),
        title: opts.title || '夹子',
        body: opts.body || '',
        extra: opts.extra ? String(opts.extra) : ''
      });
    },
    /** 便捷方法：多少秒后触发 */
    scheduleIn: function (seconds, opts) {
      opts = opts || {};
      opts.at = Date.now() + Math.max(1, Number(seconds) || 1) * 1000;
      return call('schedule', {
        id: opts.id || '',
        at: Math.round(opts.at),
        title: opts.title || '夹子',
        body: opts.body || '',
        extra: opts.extra ? String(opts.extra) : ''
      });
    },
    cancel: function (id) { return call('cancel', { id: id }); },
    cancelAll: function () { return call('cancelAll'); },
    list: function () { return call('list'); },
    pending: function () { return call('pending'); },
    ackPending: function (ids) { return call('ackPending', ids ? { ids: ids } : {}); },
    notifyNow: function (title, body) { return call('notifyNow', { title: title, body: body }); }
  };

  // 启动时打一条状态日志，方便用 adb logcat -s Capacitor/Console 检查桥是否通
  if (plugin()) {
    call('status').then(function (s) {
      try { console.log('[ClipAlarm] status ' + JSON.stringify(s)); } catch (e) {}
    });
  }
})();
