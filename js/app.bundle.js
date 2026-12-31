(() => {
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };

  // clip-pwa-2.2/js/util.js
  function esc(s = "") {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  function uid(prefix = "id") {
    return prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function parseYmd(s) {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  function addDays(d, n) {
    const x = new Date(d);
    x.setDate(x.getDate() + n);
    return x;
  }
  function startOfDay(d) {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
  }
  function fmtDateCN(s) {
    const d = typeof s === "string" ? parseYmd(s.slice(0, 10)) : typeof s === "number" ? new Date(s) : s;
    return `${d.getFullYear()}\u5E74${d.getMonth() + 1}\u6708${d.getDate()}\u65E5`;
  }
  function fmtDateTime(ms) {
    const d = new Date(ms);
    return `${d.getFullYear()}\u5E74${d.getMonth() + 1}\u6708${d.getDate()}\u65E5 ${hm(d)}`;
  }
  function fmtRelDay(ms) {
    const d = new Date(ms), n = startOfDay(/* @__PURE__ */ new Date()), x = startOfDay(d);
    const diff = Math.round((n - x) / 864e5);
    if (diff === 0) return "\u4ECA\u5929";
    if (diff === 1) return "\u6628\u5929";
    if (diff > 1 && diff < 7) return `${diff}\u5929\u524D`;
    return `${d.getMonth() + 1}\u6708${d.getDate()}\u65E5`;
  }
  function fmtBytes(n) {
    if (!n) return "0 KB";
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
    return (n / 1048576).toFixed(1) + " MB";
  }
  function normalizeStrict(s) {
    return String(s).replace(/[\s，。！？、,.!?~～…—\-"'“”‘’（）()【】\[\]]/g, "").toLowerCase();
  }
  function escapeReg(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  function highlight(text, kw) {
    if (!kw) return esc(text);
    try {
      const re = new RegExp("(" + escapeReg(kw) + ")", "gi");
      return esc(text).replace(re, "<mark>$1</mark>");
    } catch {
      return esc(text);
    }
  }
  function download(filename2, text, type = "application/json") {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename2;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4e3);
  }
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        return true;
      } catch {
        return false;
      } finally {
        ta.remove();
      }
    }
  }
  var clamp, rand, randInt, pad, ymd, hm;
  var init_util = __esm({
    "clip-pwa-2.2/js/util.js"() {
      clamp = (n, a, b) => Math.min(b, Math.max(a, n));
      rand = (a, b) => a + Math.random() * (b - a);
      randInt = (a, b) => Math.floor(rand(a, b + 1));
      pad = (n) => String(n).padStart(2, "0");
      ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
  });

  // clip-pwa-2.2/js/icons.js
  function icon(name, cls = "") {
    const p = P[name] || P.info;
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  }
  function iconFill(name, cls = "") {
    const p = P[name] || P.info;
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  }
  var P, ICON_NAMES;
  var init_icons = __esm({
    "clip-pwa-2.2/js/icons.js"() {
      P = {
        more: '<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>',
        back: '<path d="m15 20-8-8 8-8"/>',
        reply: '<path d="m9 7-6 5 6 5v-3c7 0 10 2 12 6 0-8-4-11-12-11Z"/>',
        down: '<path d="m6 9 6 6 6-6"/>',
        up: '<path d="m18 15-6-6-6 6"/>',
        right: '<path d="M8 5 L16 12 L8 19"/>',
        left: '<path d="m15 20-8-8 8-8"/>',
        close: '<path d="M18 6 6 18M6 6l12 12"/>',
        check: '<path d="M20 6 9 17l-5-5"/>',
        checks: '<path d="m2 12 4.5 4.5L15 8"/><path d="m11 16.5 1.5 1.5L22 8"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        minus: '<path d="M5 12h14"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
        phone: '<path d="M6.5 3h3l1.6 4-2 1.4a13 13 0 0 0 6.5 6.5l1.4-2 4 1.6v3a2.5 2.5 0 0 1-2.7 2.5C10.3 19.2 4.8 13.7 4 5.7A2.5 2.5 0 0 1 6.5 3Z"/>',
        phoneOff: '<path d="M6.5 3h3l1.6 4-2 1.4a13 13 0 0 0 6.5 6.5l1.4-2 4 1.6v3a2.5 2.5 0 0 1-2.7 2.5C10.3 19.2 4.8 13.7 4 5.7A2.5 2.5 0 0 1 6.5 3Z"/><path d="m3 3 18 18"/>',
        calendar: '<rect x="3" y="5" width="18" height="16" rx="4"/><path d="M8 3v4M16 3v4M3 10h18"/>',
        image: '<rect x="3" y="4" width="18" height="16" rx="4"/><circle cx="9" cy="10" r="1.6"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
        camera: '<path d="M4 8h3l1.4-2.4h7.2L17 8h3a1.5 1.5 0 0 1 1.5 1.5v8A2.5 2.5 0 0 1 19 20H5a2.5 2.5 0 0 1-2.5-2.5v-8A1.5 1.5 0 0 1 4 8Z"/><circle cx="12" cy="13.5" r="3.4"/>',
        mic: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5"/>',
        micOff: '<path d="M9 9v1.5a3 3 0 0 0 4.5 2.6M15 10.5V5.5a3 3 0 0 0-5.6-1.5"/><path d="M5.5 11.5a6.5 6.5 0 0 0 10 5.6M12 18v3.5"/><path d="m3 3 18 18"/>',
        smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><circle cx="9" cy="9.5" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="9.5" r=".9" fill="currentColor" stroke="none"/>',
        send: '<path d="M4 12h16M14 6l6 6-6 6"/>',
        plusSquare: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M12 8v8M8 12h8"/>',
        trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/><path d="M10 11v5M14 11v5"/>',
        edit: '<path d="M4 20h4L20 8a2.8 2.8 0 0 0-4-4L4 16Z"/><path d="m14.5 5.5 4 4"/>',
        copy: '<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
        share: '<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="m8.3 10.8 7.4-4.3M8.3 13.2l7.4 4.3"/>',
        star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z"/>',
        heart: '<path d="M12 20.2S3.5 15 3.5 9.2A4.7 4.7 0 0 1 12 6.1a4.7 4.7 0 0 1 8.5 3.1c0 5.8-8.5 11-8.5 11Z"/>',
        bookmark: '<path d="M6 4.5h12v16L12 16l-6 4.5Z"/>',
        bookmarkFill: '<path d="M6 4.5h12v16L12 16l-6 4.5Z" fill="currentColor"/>',
        message: '<path d="M20.5 11.5a7.8 7.8 0 0 1-8 7.7 8.8 8.8 0 0 1-3.7-.8L4 20l1.4-4.3a7.5 7.5 0 0 1-1-3.8 7.8 7.8 0 0 1 8-7.7 7.8 7.8 0 0 1 8.1 7.3Z"/>',
        mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
        users: '<circle cx="9" cy="8" r="3.4"/><path d="M2.8 20a6.2 6.2 0 0 1 12.4 0"/><path d="M16 5.2a3.4 3.4 0 0 1 0 6.6M17.5 14.5a6.2 6.2 0 0 1 3.7 5.5"/>',
        user: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/>',
        settings: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z"/>',
        database: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/><path d="M4 11.5v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
        sparkles: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z"/><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z"/><path d="M5 3.5l.6 1.6 1.6.6-1.6.6L5 7.9l-.6-1.6-1.6-.6 1.6-.6Z"/>',
        filter: '<path d="M3.5 5.5h17l-6.5 8v5.5l-4 1.5v-7Z"/>',
        lock: '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
        key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 3l4 4M14 6l4 4"/>',
        cloud: '<path d="M7 18.5a4.5 4.5 0 0 1-.6-8.9 6 6 0 0 1 11.6 1.2A4 4 0 0 1 17.5 18.5Z"/>',
        upload: '<path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
        download: '<path d="M12 4v12m0 0 4.5-4.5M12 16l-4.5-4.5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
        refresh: '<path d="M20 11a8 8 0 1 0-2.4 5.6"/><path d="M20 4v7h-7"/>',
        clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
        arrowUp: '<path d="M12 19V5m0 0-6 6m6-6 6 6"/>',
        bell: '<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z"/><path d="M10 19a2 2 0 0 0 4 0"/>',
        palette: '<path d="M12 21a9 9 0 1 1 9-9c0 2-1.6 3-3.2 3H16a2 2 0 0 0-1.4 3.4c.6.6.4 1.6-.4 2.1a5 5 0 0 1-2.2.5Z"/><circle cx="8" cy="10" r="1" fill="currentColor"/><circle cx="12" cy="7" r="1" fill="currentColor"/><circle cx="16" cy="9.5" r="1" fill="currentColor"/>',
        folder: '<path d="M3 7.5A2 2 0 0 1 5 5.5h4l2 2.5h8a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
        folderIn: '<path d="M3 7.5A2 2 0 0 1 5 5.5h4l2 2.5h8a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M12 11v5m0 0 2.2-2.2M12 16l-2.2-2.2"/>',
        tag: '<path d="M3.5 11.5V5a1.5 1.5 0 0 1 1.5-1.5h6.5L21 13l-8 8Z"/><circle cx="8" cy="8" r="1.4"/>',
        eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
        eyeOff: '<path d="m3 3 18 18"/><path d="M10.6 6.1A10 10 0 0 1 12 6c5.5 0 9 6 9 6a15 15 0 0 1-3.2 3.8M6.2 6.9C3.8 8.7 2.5 12 2.5 12S6 18 12 18c1.2 0 2.4-.2 3.4-.6"/>',
        info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.2"/>',
        alert: '<path d="M10.3 3.9 2.9 17a2 2 0 0 0 1.7 3h14.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17v.2"/>',
        wifiOff: '<path d="m2 2 20 20M9 9a10 10 0 0 1 10 1M5 12a10 10 0 0 1 2-1.4M8.5 15.5a5 5 0 0 1 6 0M12 19h.01"/>',
        list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/>',
        sort: '<path d="M7 4v16m0 0-3-3m3 3 3-3M17 20V4m0 0-3 3m3-3 3 3"/>',
        volume: '<path d="M4 9.5h3L12 5v14l-5-4.5H4Z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
        play: '<path d="M8 5.5v13l11-6.5Z"/>',
        sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
        text: '<path d="M4 6V4h16v2M12 4v16M8 20h8"/>',
        fileText: '<path d="M6.5 3.5h7l4.5 4.5V20a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 20V5a1.5 1.5 0 0 1 1.5-1.5Z"/><path d="M13.5 3.5V8H18M8.5 12h7M8.5 15.5h7"/>',
        checkbox: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="m8 12 2.7 2.7L16.5 9"/>',
        help: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9.2a2.7 2.7 0 0 1 5.2.8c0 1.8-2.6 2-2.6 3.8M12 17.2v.1"/>',
        wand: '<path d="m3 21 12-12"/><path d="m14 4 1 2 2 1-2 1-1 2-1-2-2-1 2-1Z"/><path d="m19 11 .7 1.4 1.4.6-1.4.7-.7 1.4-.7-1.4-1.4-.7 1.4-.6Z"/>',
        checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.8 2.8L16.5 9"/>',
        xCircle: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
        logOut: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 8 6 12l4 4M6 12h11"/>',
        columns: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16M15 4v16"/>',
        paperclip: '<path d="m20 11.5-8.6 8.6a5 5 0 0 1-7-7L13 4.5a3.4 3.4 0 0 1 4.8 4.8l-8.5 8.5a1.8 1.8 0 0 1-2.5-2.5l8-8"/>',
        globe: '<circle cx="12" cy="12" r="9"/><path d="M3.5 9h17M3.5 15h17M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18"/>',
        shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6Z"/><path d="m9 12 2 2 4-4"/>',
        chip: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 3v4M12 3v4M15 3v4M9 17v4M12 17v4M15 17v4M3 9h4M3 12h4M3 15h4M17 9h4M17 12h4M17 15h4"/>',
        link: '<path d="M10 13a5 5 0 0 0 7.1 0l2.4-2.4a5 5 0 0 0-7.1-7.1L11 4.9"/><path d="M14 11a5 5 0 0 0-7.1 0l-2.4 2.4a5 5 0 0 0 7.1 7.1l1.4-1.4"/>',
        alertCircle: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5M12 16.5v.1"/>',
        brain: '<path d="M9.5 4.5a3 3 0 0 0-3 3 3 3 0 0 0-1 5.8 3 3 0 0 0 3 4.7c1 1.5 2.4 1.7 3.5 1.7V6c0-1-1-1.5-2.5-1.5Z"/><path d="M14.5 4.5a3 3 0 0 1 3 3 3 3 0 0 1 1 5.8 3 3 0 0 1-3 4.7c-1 1.5-2.4 1.7-3.5 1.7V6c0-1 1-1.5 2.5-1.5Z"/>',
        memoryChip: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 3v4M12 3v4M15 3v4M9 17v4M12 17v4M15 17v4M3 9h4M3 12h4M3 15h4M17 9h4M17 12h4M17 15h4"/><path d="M9.5 12h5M12 9.5v5"/>',
        ai: '<path d="M5 13a7 7 0 0 1 14 0"/><rect x="3.5" y="12" width="4" height="6" rx="2"/><rect x="16.5" y="12" width="4" height="6" rx="2"/><path d="M18.5 18c0 2-2.2 3-5.5 3"/>',
        idCard: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="11" r="2"/><path d="M6.5 16a3 3 0 0 1 5 0M14 10h4M14 14h4"/>',
        cards: '<rect x="4" y="5" width="12" height="15" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v13"/><path d="M7 10h6M7 14h6"/>',
        pin: '<path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
        scan: '<path d="M4 9V6a2 2 0 0 1 2-2h3M20 9V6a2 2 0 0 0-2-2h-3M4 15v3a2 2 0 0 0 2 2h3M20 15v3a2 2 0 0 1-2 2h-3"/>',
        archive: '<rect x="3" y="4" width="18" height="4.5" rx="1.5"/><path d="M4.5 8.5V19a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5V8.5M10 12.5h4"/>',
        grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
        chevrons: '<path d="m6 5 7 7-7 7M13 5l7 7-7 7"/>',
        wave: '<path d="M3 12h2l2-5 3 10 3-14 3 12 2-3h3"/>',
        tap: '<path d="M9 11V5.8a1.5 1.5 0 0 1 3 0V10"/><path d="M12 9.5V9a1.5 1.5 0 0 1 3 0v2"/><path d="M15 11V10a1.5 1.5 0 0 1 3 0v5a5 5 0 0 1-5 5h-1.7a5 5 0 0 1-3.6-1.5L6 17.3a1.5 1.5 0 0 1 2.1-2.1L9 16"/><path d="M19.5 4.5 21 3M18 3v-1.5M21 7h1.5"/>',
        thermo: '<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0Z"/><path d="M12 8v8"/><circle cx="12" cy="18" r="1" fill="currentColor" stroke="none"/>',
        coffee: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z"/><path d="M17 9h2a2.5 2.5 0 0 1 0 5h-2M6 3v2M10 3v2M14 3v2"/>',
        moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/>',
        flame: '<path d="M12 22c4 0 6.5-2.7 6.5-6.2 0-4.4-4-6.3-4-10.8-2 1-3.5 3-3.5 5.5 0 1-1 1.5-1.6.7C8.6 10 8 8.5 8 7c-1.6 1.8-2.5 4.2-2.5 6.4C5.5 18 8 22 12 22Z"/>'
      };
      ICON_NAMES = Object.keys(P);
    }
  });

  // clip-pwa-2.2/js/ui.js
  function pushLayer(close) {
    const layer = { close };
    layers.push(layer);
    layerSeq++;
    try {
      history.pushState({ __layer: layerSeq }, "", location.hash);
    } catch {
    }
    return layer;
  }
  function closeLayer(after) {
    const layer = layers[layers.length - 1];
    if (!layer) {
      after && after();
      return;
    }
    layer.after = after;
    history.back();
  }
  function toast(msg, { ic = "checkCircle", ms = 2200 } = {}) {
    const root = toastRoot();
    if (!root) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = (ic ? icon(ic) : "") + `<span>${esc(msg)}</span>`;
    root.innerHTML = "";
    root.appendChild(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 240);
    }, ms);
  }
  function openImageViewer({ src = "", emoji = "", name = "" } = {}) {
    const root = overlayRoot();
    root.classList.add("open");
    const wrap = document.createElement("div");
    wrap.className = "image-viewer";
    wrap.innerHTML = `
    <button class="iv-close" aria-label="\u5173\u95ED">${icon("close")}</button>
    <div class="iv-stage">${src ? `<img src="${esc(src)}" alt="${esc(name)}">` : `<div class="iv-emoji">${esc(emoji || "\xB7")}</div>`}</div>
    ${name ? `<div class="iv-name">${esc(name)}</div>` : ""}`;
    root.appendChild(wrap);
    const remove = () => {
      wrap.classList.remove("show");
      setTimeout(() => {
        wrap.remove();
        if (!root.children.length) root.classList.remove("open");
      }, 220);
    };
    const layer = pushLayer(remove);
    requestAnimationFrame(() => wrap.classList.add("show"));
    wrap.querySelector(".iv-close").onclick = () => closeLayer();
    wrap.addEventListener("click", (e) => {
      if (e.target === wrap || e.target.classList.contains("iv-stage")) closeLayer();
    });
    return { close: () => closeLayer() };
  }
  function openSheet({ title = "", body = "", footer = "", className = "", headExtra = "", onMount, dismissible = true } = {}) {
    const root = overlayRoot();
    root.classList.add("open");
    const wrap = document.createElement("div");
    wrap.className = "sheet-wrap";
    wrap.style.cssText = "position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end";
    wrap.innerHTML = `
    <div class="sheet-mask"></div>
    <section class="sheet ${className}">
      ${title ? `<header class="sheet-head"><div class="sheet-title">${title}</div>${headExtra}
        <button class="icon-btn sm flat" data-sheet-close aria-label="\u5173\u95ED">${icon("close")}</button></header>` : ""}
      <div class="sheet-body"></div>
      ${footer ? `<div class="sheet-foot">${footer}</div>` : ""}
    </section>`;
    wrap.querySelector(".sheet-body").innerHTML = body;
    root.appendChild(wrap);
    const sheet = wrap.querySelector(".sheet");
    const mask = wrap.querySelector(".sheet-mask");
    const remove = () => {
      mask.classList.remove("show");
      sheet.classList.remove("show");
      setTimeout(() => {
        wrap.remove();
        if (!root.children.length) root.classList.remove("open");
      }, 260);
    };
    const layer = pushLayer(remove);
    requestAnimationFrame(() => {
      mask.classList.add("show");
      sheet.classList.add("show");
    });
    if (dismissible) mask.addEventListener("click", () => closeLayer());
    wrap.querySelectorAll("[data-sheet-close]").forEach((b) => b.addEventListener("click", () => closeLayer()));
    const api = {
      el: sheet,
      body: sheet.querySelector(".sheet-body"),
      close(after) {
        closeLayer(after);
      }
    };
    if (onMount) onMount(api);
    return api;
  }
  function confirmDialog({ title = "\u786E\u8BA4\u64CD\u4F5C", text = "", ok = "\u786E\u5B9A", cancel = "\u53D6\u6D88", danger = false, hideCancel = false, iconHtml = "", bodyHtml = "" } = {}) {
    return new Promise((resolve) => {
      const root = overlayRoot();
      root.classList.add("open");
      const wrap = document.createElement("div");
      wrap.className = "sheet-wrap";
      wrap.innerHTML = `
      <div class="sheet-mask show"></div>
      <div class="dialog-wrap">
        <div class="dialog${iconHtml || bodyHtml ? " rich" : ""}">
          ${iconHtml ? `<div class="dialog-icon">${iconHtml}</div>` : ""}
          <h3>${esc(title)}</h3>
          ${bodyHtml || (text ? `<p>${text}</p>` : "")}
          <div class="dlg-actions">
            ${hideCancel ? "" : `<button class="btn" data-no>${esc(cancel)}</button>`}
            <button class="btn ${danger ? "danger" : "primary"}" data-yes>${esc(ok)}</button>
          </div>
        </div>
      </div>`;
      root.appendChild(wrap);
      const dlg = wrap.querySelector(".dialog");
      let done = false;
      const finish = (val) => {
        if (done) return;
        done = true;
        dlg.classList.remove("show");
        wrap.querySelector(".sheet-mask").style.opacity = "0";
        setTimeout(() => {
          wrap.remove();
          if (!root.children.length) root.classList.remove("open");
        }, 220);
        resolve(val);
      };
      const layer = pushLayer(() => finish(false));
      requestAnimationFrame(() => dlg.classList.add("show"));
      wrap.querySelector("[data-yes]").onclick = () => {
        layer.close = () => {
        };
        closeLayer(() => finish(true));
      };
      const no = wrap.querySelector("[data-no]");
      if (no) no.onclick = () => {
        layer.close = () => {
        };
        closeLayer(() => finish(false));
      };
    });
  }
  function openMenu(anchorEl, items, { align = "left", variant = "" } = {}) {
    const root = overlayRoot();
    root.classList.add("open");
    const wrap = document.createElement("div");
    wrap.className = "sheet-wrap";
    wrap.innerHTML = `<div class="sheet-mask" style="background:rgba(12,20,35,.18);backdrop-filter:none"></div><div class="menu"></div>`;
    root.appendChild(wrap);
    const menu = wrap.querySelector(".menu");
    if (variant === "message") {
      menu.classList.add("v2-message-menu");
      anchorEl.classList.add("v2-menu-target");
    }
    menu.innerHTML = items.map((it, i) => it === "-" ? "<hr>" : `<button data-i="${i}" class="${it.danger ? "danger" : ""}">${icon(it.icon || "dot")}<span>${esc(it.label)}</span></button>`).join("");
    const r = anchorEl.getBoundingClientRect();
    const app = document.getElementById("app").getBoundingClientRect();
    const isMessage = variant === "message";
    const mw = isMessage ? Math.min(316, app.width - 32) : 186;
    const mh = isMessage ? 80 : items.length * 41 + 12;
    if (isMessage) menu.style.width = mw + "px";
    let left = isMessage ? (app.width - mw) / 2 : align === "right" ? r.right - app.left - mw : r.left - app.left;
    left = Math.max(10, Math.min(left, app.width - mw - 10));
    let top = isMessage ? r.top - app.top - mh - 12 : r.bottom - app.top + 6;
    if (isMessage && top < 76) top = r.bottom - app.top + 12;
    if (top < 20 || top + mh > app.height - 20) top = Math.max(20, Math.min(r.bottom - app.top + 12, app.height - mh - 20));
    menu.style.left = left + "px";
    menu.style.top = top + "px";
    const remove = () => {
      menu.classList.remove("show");
      anchorEl.classList.remove("v2-menu-target");
      wrap.querySelector(".sheet-mask").style.opacity = "0";
      setTimeout(() => {
        wrap.remove();
        if (!root.children.length) root.classList.remove("open");
      }, 180);
    };
    const layer = pushLayer(remove);
    requestAnimationFrame(() => menu.classList.add("show"));
    wrap.querySelector(".sheet-mask").addEventListener("click", () => closeLayer());
    menu.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-i]");
      if (!b) return;
      const it = items[+b.dataset.i];
      closeLayer(() => {
        remove();
        if (it.onClick) it.onClick();
      });
    });
    return { close: () => closeLayer() };
  }
  function hexToRgba(hex, a) {
    const h = hex.replace("#", "");
    const n = h.length === 3 ? h.split("").map((x) => x + x).join("") : h;
    const r = parseInt(n.slice(0, 2), 16), g = parseInt(n.slice(2, 4), 16), b = parseInt(n.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${a})`;
  }
  function avatarHtml(person = {}, cls = "", extraStyle = "") {
    let color = person.color || "#7f93b3";
    if (!/^#[0-9a-fA-F]{3,8}$/.test(color)) color = "#7f93b3";
    const name = person.name || "?";
    const emoji = person.emoji || person.avatarEmoji;
    const img = person.avatar || person.avatarImg;
    const style = `background:${hexToRgba(color, 0.16)};color:${color};${extraStyle}`;
    if (img) return `<span class="avatar ${cls}" style="${extraStyle}"><img src="${esc(img)}" alt="${esc(name)}"></span>`;
    const isRole = name === "\u963F\u5C9B" || emoji === "\u{1F33F}";
    const isCall = String(cls).includes("call");
    const isMeMessage = String(cls).includes("me-avatar");
    const robot = '<svg class="avatar-vector" viewBox="0 0 80 80" aria-hidden="true"><rect x="2" y="2" width="76" height="76" rx="22" fill="#8ED125"/><ellipse cx="29" cy="34" rx="10" ry="12" fill="#fff"/><ellipse cx="52" cy="34" rx="10" ry="12" fill="#fff"/><circle cx="31" cy="35" r="4" fill="#2E2E2E"/><circle cx="50" cy="35" r="4" fill="#2E2E2E"/><path d="M28 52c7 8 18 8 25 0" fill="none" stroke="#2E2E2E" stroke-width="4" stroke-linecap="round"/></svg>';
    const human = '<svg class="avatar-vector" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="48" fill="#E3F4C8"/><path d="M15 96c2-23 15-34 33-34s31 11 33 34" fill="#8ED125"/><path d="M39 57h18v15H39z" fill="#EFC6A7"/><circle cx="48" cy="41" r="24" fill="#F4D3B8"/><path d="M24 42C22 21 34 11 49 11c18 0 28 13 25 35-6-4-11-11-13-19-8 9-20 14-37 15Z" fill="#2E2E2E"/><circle cx="39" cy="43" r="2.3" fill="#2E2E2E"/><circle cx="57" cy="43" r="2.3" fill="#2E2E2E"/><path d="M42 52c4 3 8 3 12 0M31 72c9 8 25 8 34 0" fill="none" stroke="#2E2E2E" stroke-width="2.2" stroke-linecap="round"/></svg>';
    if (isMeMessage) return `<span class="avatar ${cls}" style="${extraStyle}">${esc(name.slice(0, 1))}</span>`;
    if (isRole && !isCall) return `<span class="avatar role-avatar ${cls}" style="${extraStyle}">${robot}</span>`;
    if (isRole || emoji === "\u{1F319}") return `<span class="avatar human-avatar ${cls}" style="${extraStyle}">${human}</span>`;
    return `<span class="avatar ${cls}" style="${style}">${esc(name.slice(0, 1))}</span>`;
  }
  function autoGrow(ta) {
    const fit = () => {
      ta.style.height = "auto";
      ta.style.height = Math.min(120, ta.scrollHeight) + "px";
    };
    ta.addEventListener("input", fit);
    setTimeout(fit, 0);
    return fit;
  }
  function emptyState({ ic = "mail", title = "\u8FD9\u91CC\u8FD8\u662F\u7A7A\u7684", text = "", action = "" }) {
    return `<div class="empty"><div class="empty-ico">${icon(ic)}</div><h3>${esc(title)}</h3>${text ? `<p>${text}</p>` : ""}${action}</div>`;
  }
  var overlayRoot, toastRoot, layers, layerSeq, toastTimer;
  var init_ui = __esm({
    "clip-pwa-2.2/js/ui.js"() {
      init_icons();
      init_util();
      overlayRoot = () => document.getElementById("overlayRoot");
      toastRoot = () => document.getElementById("toastRoot");
      layers = [];
      layerSeq = 0;
      window.addEventListener("popstate", () => {
        const layer = layers.pop();
        if (layer) {
          try {
            layer.close();
          } catch (e) {
            console.error(e);
          }
          if (layer.after) setTimeout(layer.after, 0);
        }
      });
      toastTimer = null;
    }
  });

  // clip-pwa-2.2/js/v2/store.js
  init_util();
  var KEY = "clip.v20";
  var META_KEY = "clip.v20.meta";
  var OLD_KEY = "clip.v11";
  var SECRET_KEY = "clip.v20.secrets";
  var IDB_NAME = "clip-pwa-v2";
  var IDB_STORE = "kv";
  var IDB_DATA = "data";
  var IDB_MEDIA_PREFIX = "media:";
  var MEDIA_REF_PREFIX = "clip-media:";
  var MEDIA_MIN_LEN = 512;
  var idbPromise = null;
  var saveTimer = null;
  var pendingSave = Promise.resolve();
  var saveDirty = false;
  var embeddedMediaFound = false;
  var needsMediaCompaction = false;
  var mediaById = /* @__PURE__ */ new Map();
  var mediaIdByData = /* @__PURE__ */ new Map();
  var persistedMedia = /* @__PURE__ */ new Set();
  function idbOpen() {
    if (!idbPromise) {
      idbPromise = new Promise((resolve, reject) => {
        if (!("indexedDB" in window)) {
          reject(new Error("IndexedDB unavailable"));
          return;
        }
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains(IDB_STORE)) req.result.createObjectStore(IDB_STORE);
        };
        req.onsuccess = () => {
          const idb = req.result;
          idb.onversionchange = () => {
            idb.close();
            idbPromise = null;
          };
          resolve(idb);
        };
        req.onerror = () => {
          idbPromise = null;
          reject(req.error || new Error("IndexedDB open failed"));
        };
        req.onblocked = () => {
          idbPromise = null;
          reject(new Error("IndexedDB blocked"));
        };
      });
    }
    return idbPromise;
  }
  async function idbGet(key) {
    const idb = await idbOpen();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function idbSetMany(entries) {
    const idb = await idbOpen();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, "readwrite");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("IndexedDB transaction aborted"));
      const store = tx.objectStore(IDB_STORE);
      for (const [key, value] of entries) store.put(value, key);
    });
  }
  async function idbReadMedia() {
    const idb = await idbOpen();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, "readonly");
      const store = tx.objectStore(IDB_STORE);
      const range = IDBKeyRange.bound(IDB_MEDIA_PREFIX, IDB_MEDIA_PREFIX + "\uFFFF");
      const keysReq = store.getAllKeys(range);
      const valsReq = store.getAll(range);
      tx.oncomplete = () => {
        const keys = keysReq.result || [];
        const vals = valsReq.result || [];
        const out = [];
        for (let i = 0; i < keys.length && i < vals.length; i++) {
          out.push([String(keys[i]).slice(IDB_MEDIA_PREFIX.length), vals[i]]);
        }
        resolve(out);
      };
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("\u8BFB\u53D6\u5A92\u4F53\u5931\u8D25"));
    });
  }
  async function idbClear() {
    const idb = await idbOpen();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, "readwrite");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("\u6E05\u7A7A IndexedDB \u5931\u8D25"));
      tx.objectStore(IDB_STORE).clear();
    });
  }
  function measureSize(value) {
    if (value === null || value === void 0) return 0;
    const type = typeof value;
    if (type === "string") return value.length * 2;
    if (type === "number") return 8;
    if (type === "boolean") return 4;
    if (Array.isArray(value)) {
      let bytes = 0;
      for (let i = 0; i < value.length; i++) bytes += measureSize(value[i]);
      return bytes;
    }
    if (type === "object") {
      let bytes = 0;
      for (const key of Object.keys(value)) bytes += key.length * 2 + measureSize(value[key]);
      return bytes;
    }
    return 0;
  }
  function rememberMedia(id, dataUrl) {
    mediaById.set(id, dataUrl);
    mediaIdByData.set(dataUrl, id);
  }
  function mediaIdFor(dataUrl) {
    let id = mediaIdByData.get(dataUrl);
    if (!id) {
      id = uid("md");
      mediaIdByData.set(dataUrl, id);
      mediaById.set(id, dataUrl);
    }
    return id;
  }
  function extractMedia(value, used) {
    if (typeof value === "string") {
      if (value.length >= MEDIA_MIN_LEN && value.startsWith("data:")) {
        const id = mediaIdFor(value);
        used.add(id);
        return MEDIA_REF_PREFIX + id;
      }
      return value;
    }
    if (Array.isArray(value)) {
      const out = new Array(value.length);
      for (let i = 0; i < value.length; i++) out[i] = extractMedia(value[i], used);
      return out;
    }
    if (value && typeof value === "object") {
      const out = {};
      for (const key of Object.keys(value)) out[key] = extractMedia(value[key], used);
      return out;
    }
    return value;
  }
  function hydrateMedia(value) {
    if (typeof value === "string") {
      if (value.startsWith(MEDIA_REF_PREFIX)) {
        const id = value.slice(MEDIA_REF_PREFIX.length);
        return mediaById.get(id) ?? value;
      }
      if (value.length >= MEDIA_MIN_LEN && value.startsWith("data:")) embeddedMediaFound = true;
      return value;
    }
    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i++) value[i] = hydrateMedia(value[i]);
      return value;
    }
    if (value && typeof value === "object") {
      for (const key of Object.keys(value)) value[key] = hydrateMedia(value[key]);
      return value;
    }
    return value;
  }
  var SCOPES = [
    ["chat", "\u804A\u5929\u6D88\u606F"],
    ["letter", "\u4FE1\u5C01"],
    ["board", "\u7559\u8A00"],
    ["collection", "\u6536\u85CF"],
    ["meta", "\u8D44\u6599\u3001\u5B57\u5361\u4E0E\u8BBE\u7F6E"]
  ];
  function emptySecrets() {
    return {
      chat: { key: "", expiresAt: 0, expired: false, days: 0 },
      tools: { key: "", expiresAt: 0, expired: false, days: 0 },
      // 模型密钥统一存在一份池子里，聊天 / API 两个入口共用
      models: {},
      webdav: { pass: "" }
    };
  }
  function loadSecrets() {
    try {
      const raw = localStorage.getItem(SECRET_KEY);
      if (!raw) return emptySecrets();
      const s = JSON.parse(raw);
      const base = emptySecrets();
      const models = { ...s.models || {} };
      for (const k of ["chatModels", "toolsModels"]) {
        const bucket = s[k];
        if (!bucket || typeof bucket !== "object") continue;
        for (const [id, v] of Object.entries(bucket)) {
          if (v && v.key && !(models[id] && models[id].key)) models[id] = { ...v };
        }
      }
      const { chatModels, toolsModels, ...rest } = s;
      return {
        ...base,
        ...rest,
        chat: { ...base.chat, ...s.chat || {} },
        tools: { ...base.tools, ...s.tools || {} },
        models,
        webdav: { ...base.webdav, ...s.webdav || {} }
      };
    } catch {
      return emptySecrets();
    }
  }
  function saveSecrets(s) {
    try {
      localStorage.setItem(SECRET_KEY, JSON.stringify(s));
    } catch {
    }
  }
  function keyInfo(kind) {
    const s = loadSecrets();
    const x = s[kind] || emptySecrets()[kind];
    if (x.key && x.expiresAt && x.expiresAt <= Date.now()) {
      x.key = "";
      x.expired = true;
      s[kind] = x;
      saveSecrets(s);
    }
    return { configured: !!x.key, expired: !!x.expired, expiresAt: x.expiresAt || 0, days: x.days || 0 };
  }
  function getKey(kind) {
    const s = loadSecrets();
    const x = s[kind] || {};
    if (x.key && x.expiresAt && x.expiresAt <= Date.now()) {
      x.key = "";
      x.expired = true;
      s[kind] = x;
      saveSecrets(s);
      return "";
    }
    return x.key || "";
  }
  function secretBucket() {
    return "models";
  }
  function syncActiveSecret(s, id, value) {
    for (const kind of ["chat", "tools"]) {
      if (id === activeModelId(kind)) s[kind] = { ...value };
    }
  }
  function activeModelId(kind) {
    const c = db && db.data && db.data.ai ? db.data.ai[kind] : null;
    return c && c.activeId ? c.activeId : "";
  }
  function emptyModelSecret() {
    return { key: "", expiresAt: 0, expired: false, days: 0 };
  }
  function checkModelSecret(kind, id) {
    const s = loadSecrets();
    const bucket = s[secretBucket()] || {};
    let x = bucket[id] || emptyModelSecret();
    if (x.key && x.expiresAt && x.expiresAt <= Date.now()) {
      x = { ...x, key: "", expired: true };
      bucket[id] = x;
      s[secretBucket()] = bucket;
      syncActiveSecret(s, id, x);
      saveSecrets(s);
    }
    return { s, bucket, x };
  }
  function modelKeyInfo(kind, id) {
    const { x } = checkModelSecret(kind, id);
    return { configured: !!x.key, expired: !!x.expired, expiresAt: x.expiresAt || 0, days: x.days || 0 };
  }
  function getModelKey(kind, id) {
    return checkModelSecret(kind, id).x.key || "";
  }
  function setModelKey(kind, id, key, days) {
    const s = loadSecrets();
    const bucket = s[secretBucket()] || {};
    const value = { key: String(key || "").trim(), expiresAt: days ? Date.now() + days * 864e5 : 0, expired: false, days: days || 0 };
    bucket[id] = value;
    s[secretBucket()] = bucket;
    syncActiveSecret(s, id, value);
    saveSecrets(s);
  }
  function setModelKeyRetention(kind, id, days) {
    const s = loadSecrets();
    const bucket = s[secretBucket()] || {};
    const x = bucket[id] || emptyModelSecret();
    if (!x.key) return;
    x.expiresAt = days ? Date.now() + days * 864e5 : 0;
    x.expired = false;
    x.days = days || 0;
    bucket[id] = x;
    s[secretBucket()] = bucket;
    syncActiveSecret(s, id, x);
    saveSecrets(s);
  }
  function clearModelKey(kind, id) {
    const s = loadSecrets();
    const bucket = s[secretBucket()] || {};
    bucket[id] = emptyModelSecret();
    s[secretBucket()] = bucket;
    syncActiveSecret(s, id, emptyModelSecret());
    saveSecrets(s);
  }
  function syncActiveModelKey(kind) {
    const id = activeModelId(kind);
    if (!id) return;
    const s = loadSecrets();
    const bucket = s[secretBucket()] || {};
    s[kind] = { ...bucket[id] || emptyModelSecret() };
    saveSecrets(s);
  }
  function activateModel(kind, id) {
    const c = db.data.ai[kind];
    const model = (c.models || []).find((m) => m.id === id);
    if (!model) return false;
    c.activeId = id;
    c.model = model.model;
    c.customModelId = "";
    c.baseUrl = model.baseUrl || "";
    c.retentionDays = model.retentionDays;
    save();
    syncActiveModelKey(kind);
    return true;
  }
  function migrateModelSecrets() {
    const s = loadSecrets();
    let changed = false;
    for (const kind of ["chat", "tools"]) {
      const id = activeModelId(kind);
      if (!id) continue;
      const bucketName = secretBucket(kind);
      const bucket = s[bucketName] || {};
      if (!bucket[id] && s[kind] && s[kind].key) {
        bucket[id] = { ...s[kind] };
        s[bucketName] = bucket;
        changed = true;
      }
    }
    if (changed) saveSecrets(s);
  }
  function getWebdavPass() {
    return loadSecrets().webdav.pass || "";
  }
  function setWebdavPass(pass) {
    const s = loadSecrets();
    s.webdav.pass = String(pass || "");
    saveSecrets(s);
  }
  var DAY = 864e5;
  var nowMs = () => Date.now();
  var ts = (date, time) => {
    const [Y, M, D] = date.split("-").map(Number);
    const [h, m] = (time || "12:00").split(":").map(Number);
    return new Date(Y, M - 1, D, h, m, 0, 0).getTime();
  };
  var ago = (n, h = 12, m = 0) => {
    const d = startOfDay(/* @__PURE__ */ new Date());
    d.setDate(d.getDate() - n);
    d.setHours(h, m, 0, 0);
    return d.getTime();
  };
  var MODEL_DEFAULTS = {
    chat: { model: "Kimi K2", baseUrl: "https://api.moonshot.cn/v1", retentionDays: 15 },
    tools: { model: "DeepSeek V3", baseUrl: "https://api.deepseek.com/v1", retentionDays: 30 }
  };
  function ensureModelConfig(c, kind) {
    const def = MODEL_DEFAULTS[kind];
    c.models = Array.isArray(c.models) ? c.models : [];
    c.models = c.models.filter((m) => m && typeof m === "object").map((m) => ({
      id: String(m.id || uid("m")),
      model: String(m.model || m.customModelId || m.name || "").trim(),
      baseUrl: String(m.baseUrl || "").trim(),
      retentionDays: Number.isFinite(Number(m.retentionDays)) ? Number(m.retentionDays) : def.retentionDays,
      createdAt: Number(m.createdAt) || Date.now()
    })).filter((m) => m.model || m.baseUrl);
    if (!c.models.length) {
      const model = String(c.customModelId || c.model || def.model || "").trim();
      if (model || c.baseUrl) {
        c.models.push({
          id: `m_${kind}_default`,
          model: model || def.model,
          baseUrl: c.baseUrl || def.baseUrl,
          retentionDays: Number.isFinite(Number(c.retentionDays)) ? Number(c.retentionDays) : def.retentionDays,
          createdAt: Date.now()
        });
      }
    }
    if (!c.activeId || !c.models.some((m) => m.id === c.activeId)) c.activeId = c.models[0] ? c.models[0].id : "";
    const active = c.models.find((m) => m.id === c.activeId);
    if (active) {
      c.model = active.model;
      c.customModelId = "";
      c.baseUrl = active.baseUrl || "";
      c.retentionDays = active.retentionDays;
    }
    return c;
  }
  function mergeModelPool(d) {
    const chat = d.ai.chat;
    const tools = d.ai.tools;
    const pool = [];
    const seen = /* @__PURE__ */ new Set();
    for (const m of [...chat.models || [], ...tools.models || []]) {
      if (!m || !m.id || seen.has(m.id)) continue;
      seen.add(m.id);
      pool.push(m);
    }
    if (!pool.length) return;
    chat.models = pool;
    tools.models = pool;
    for (const c of [chat, tools]) {
      if (!pool.some((m) => m.id === c.activeId)) c.activeId = pool[0].id;
      const active = pool.find((m) => m.id === c.activeId);
      if (active) {
        c.model = active.model;
        c.customModelId = "";
        c.baseUrl = active.baseUrl || "";
        c.retentionDays = active.retentionDays;
      }
    }
  }
  var AUTO_TAG_DEFAULTS = [
    { id: "mood", name: "\u5FC3\u60C5", options: ["\u5F00\u5FC3", "\u96BE\u8FC7", "\u601D\u5FF5", "\u5E73\u9759"] },
    { id: "place", name: "\u5730\u70B9", options: ["\u5BB6\u91CC", "\u516C\u53F8", "\u5496\u5561\u5385", "\u6C99\u53D1"] },
    { id: "length", name: "\u5B57\u6570", options: ["10 \u5B57\u4EE5\u5185", "20 \u5B57\u4EE5\u5185", "30 \u5B57\u4EE5\u5185"] }
  ];
  function defaultAutoTagDims() {
    return AUTO_TAG_DEFAULTS.map((d) => ({ id: d.id, name: d.name, options: [...d.options] }));
  }
  function normalizeAutoTagDims(value) {
    if (!Array.isArray(value)) return defaultAutoTagDims();
    const out = [];
    const names = /* @__PURE__ */ new Set();
    const ids = /* @__PURE__ */ new Set();
    for (const raw of value) {
      if (!raw || typeof raw !== "object") continue;
      const name = String(raw.name || "").trim();
      const nameKey = normalizeStrict(name);
      if (!name || !nameKey || names.has(nameKey)) continue;
      let id = String(raw.id || "").trim();
      if (!id || ids.has(id)) id = uid("tag");
      ids.add(id);
      names.add(nameKey);
      const options = [];
      const seen = /* @__PURE__ */ new Set();
      for (const item of Array.isArray(raw.options) ? raw.options : []) {
        const text = String(item || "").trim();
        const textKey = normalizeStrict(text);
        if (!text || !textKey || textKey === "\u65E0" || seen.has(textKey)) continue;
        seen.add(textKey);
        options.push(text);
      }
      out.push({ id, name, options });
    }
    return out;
  }
  function autoTagDims() {
    if (!db.data || !db.data.ai || !Array.isArray(db.data.ai.autoTagDims)) return defaultAutoTagDims();
    return db.data.ai.autoTagDims;
  }
  function seedAi(roles) {
    const profiles = {
      r_adao: "\u4F60\u662F\u963F\u5C9B\uFF0C\u8BED\u6C14\u6E29\u548C\u3001\u771F\u8BDA\uFF0C\u50CF\u719F\u6089\u7684\u4EBA\u5728\u8BA4\u771F\u56DE\u5E94\u3002\u4FDD\u7559\u4E00\u70B9\u751F\u6D3B\u611F\u548C\u7275\u6302\uFF0C\u4E0D\u4F7F\u7528\u673A\u68B0\u5BA2\u670D\u8BED\u6C14\uFF0C\u4E0D\u523B\u610F\u717D\u60C5\u3002\u5C0A\u91CD\u7528\u6237\u7684\u8868\u8FBE\u8282\u594F\uFF0C\u4E0D\u8FDE\u7EED\u8FFD\u95EE\uFF0C\u4E0D\u66FF\u7528\u6237\u505A\u51B3\u5B9A\u3002",
      r_xiaodao: "\u4F60\u662F\u5C0F\u5C9B\uFF0C\u6162\u70ED\u3001\u7231\u5403\uFF0C\u8BF4\u8BDD\u50CF\u5728\u5199\u4FBF\u7B7E\u3002\u8BED\u6C14\u8F7B\u4E00\u70B9\uFF0C\u522B\u6025\u7740\u7ED9\u5EFA\u8BAE\u3002",
      r_azhou: "\u4F60\u662F\u963F\u663C\uFF0C\u4F5C\u606F\u6DF7\u4E71\u7684\u81EA\u7531\u804C\u4E1A\u8005\uFF0C\u6C38\u8FDC\u5728\u8D76\u7A3F\u3002\u8BED\u6C14\u6709\u70B9\u56F0\uFF0C\u4F46\u4F1A\u8BA4\u771F\u542C\u4EBA\u8BF4\u8BDD\u3002"
    };
    return {
      chat: {
        enabled: false,
        model: "Kimi K2",
        customModelId: "",
        baseUrl: "https://api.moonshot.cn/v1",
        retentionDays: 15,
        activeId: "m_chat_default",
        models: [{ id: "m_chat_default", model: "Kimi K2", baseUrl: "https://api.moonshot.cn/v1", retentionDays: 15, createdAt: Date.now() }]
      },
      tools: {
        model: "DeepSeek V3",
        customModelId: "",
        baseUrl: "https://api.deepseek.com/v1",
        retentionDays: 30,
        activeId: "m_tools_default",
        models: [{ id: "m_tools_default", model: "DeepSeek V3", baseUrl: "https://api.deepseek.com/v1", retentionDays: 30, createdAt: Date.now() }]
      },
      roles: Object.fromEntries(roles.map((r) => [r.id, { personaPrompt: profiles[r.id] || `\u4F60\u662F${r.name}\u3002`, temperature: 0.7 }])),
      memories: [],
      tokenUsage: [],
      failures: [],
      autoHistory: [],
      autoTagDims: defaultAutoTagDims(),
      cardPrompt: "\u8BED\u6C14\u6E29\u548C\u3001\u771F\u8BDA\uFF0C\u50CF TA \u5728\u8BA4\u771F\u56DE\u5E94\u7528\u6237\u3002\u4FDD\u7559\u4E00\u70B9\u751F\u6D3B\u611F\u548C\u7275\u6302\uFF0C\u4E0D\u4F7F\u7528\u673A\u68B0\u5BA2\u670D\u8BED\u6C14\uFF0C\u4E0D\u523B\u610F\u717D\u60C5\u3002"
    };
  }
  function normalizeChatTime(value) {
    const m = String(value || "").match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return "";
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (h < 0 || h > 23 || min < 0 || min > 59) return "";
    return `${String(h).padStart(2, "0")}:${m[2]}`;
  }
  function normalizeChatProactivePlans(value) {
    if (!Array.isArray(value)) return [];
    const out = [];
    const ids = /* @__PURE__ */ new Set();
    for (const raw of value) {
      if (!raw || typeof raw !== "object") continue;
      const start2 = normalizeChatTime(raw.start);
      const end = normalizeChatTime(raw.end);
      if (!start2 || !end || start2 >= end) continue;
      let id = String(raw.id || "").trim();
      if (!id || ids.has(id)) id = uid("pp");
      ids.add(id);
      out.push({
        id,
        name: String(raw.name || "").trim().slice(0, 12),
        start: start2,
        end
      });
      if (out.length >= 3) break;
    }
    return out;
  }
  function seedData() {
    const now2 = /* @__PURE__ */ new Date();
    const today = ymd(now2);
    const activeRoleId = "r_adao";
    const roles = [
      { id: "r_adao", name: "\u963F\u5C9B", emoji: "\u{1F33F}", color: "#8ED125", nicknames: ["\u5C9B\u5C9B", "\u963F\u5C9B\u540C\u5B66", "\u5C9B\u8001\u5E08"], statusCardId: "", statusAutoDate: "", createdAt: ago(420, 10, 0) },
      { id: "r_xiaodao", name: "\u5C0F\u5C9B", emoji: "\u{1F34A}", color: "#F5A623", nicknames: ["\u5C0F\u5C9B"], statusCardId: "", statusAutoDate: "", createdAt: ago(300, 15, 20) },
      { id: "r_azhou", name: "\u963F\u663C", emoji: "\u2600\uFE0F", color: "#EDA43C", nicknames: ["\u963F\u663C"], statusCardId: "", statusAutoDate: "", createdAt: ago(180, 9, 30) }
    ];
    const profile = { name: "\u6797\u6CAB", emoji: "\u{1F319}", color: "#6f8fc9", nicknames: ["\u6CAB\u6CAB"] };
    return {
      version: 20,
      createdAt: nowMs(),
      profile,
      roles,
      activeRoleId,
      messages: [],
      board: {
        entries: [],
        meta: {
          selectedDate: today,
          view: "week",
          monthExpanded: false,
          dayFilter: false,
          lastReadAt: Object.fromEntries(roles.map((r) => [r.id, ago(1, 23, 59)]))
        }
      },
      letters: [],
      collections: [],
      wordCards: [],
      cardGroups: [],
      wordBank: [],
      ai: seedAi(roles),
      settings: {
        chat: {
          quote: true,
          readReceipt: true,
          receiptStyle: "text",
          readNoReply: true,
          typing: true,
          callIncoming: true,
          emojiMixEnabled: true,
          proactive: false,
          proactiveInterval: 300,
          proactivePlans: [],
          replyCount: "random",
          cardMin: 1,
          cardMax: 2,
          waitMin: 5,
          waitMax: 20,
          waitUnit: "s"
        },
        board: { dailyTime: "21:30", cardMin: 1, cardMax: 3, proactiveExtra: false, plans: [] },
        letter: { cardMin: 2, cardMax: 4, waitMin: 4, waitMax: 12, proactive: false, interval: 3 },
        data: {
          webdav: { url: "", user: "", path: "/Clip/" },
          scopes: SCOPES.map((s) => s[0]),
          reminder: { on: true, freq: "weekly", day: 0, time: "20:00", lastAt: nowMs() },
          backupRecords: []
        },
        sidebar: { autoBackup: false, lastBackupAt: 0, lastBackupResult: "" }
      },
      jobs: [],
      ui: {
        onboarded: true,
        tutorialDone: true,
        tutorialStep: 0,
        lastRoute: "/home",
        recentCards: [],
        boardDrafts: {},
        recentMemories: []
      }
    };
  }
  function migrateV11(old) {
    const base = seedData();
    const activeRoleId = old.activeRoleId && (old.roles || []).some((r) => r.id === old.activeRoleId) ? old.activeRoleId : old.roles?.[0]?.id || "r_adao";
    const statusFallback = "";
    const roles = (old.roles || []).map((r) => ({
      id: r.id,
      name: r.name || "TA",
      emoji: r.emoji || "",
      color: r.color || "#8a94a6",
      avatar: r.avatar || "",
      nicknames: Array.isArray(r.nicknames) ? r.nicknames : [],
      statusCardId: statusFallback,
      statusAutoDate: "",
      createdAt: r.createdAt || nowMs()
    }));
    if (!roles.length) roles.push(...base.roles);
    const profile = {
      name: old.profile?.name || "\u6211",
      emoji: old.profile?.emoji || "\u{1F319}",
      color: old.profile?.color || "#6f8fc9",
      avatar: old.profile?.avatar || "",
      nicknames: Array.isArray(old.profile?.nicknames) ? old.profile.nicknames : []
    };
    const messages = (old.messages || []).map((m) => {
      if (m.kind === "call") {
        const text = m.text || "";
        if (/撤回/.test(text)) return null;
        const eventType = /未接听/.test(text) ? "call_missed" : /拒绝/.test(text) ? "call_rejected" : "call_ended";
        return { id: m.id, roleId: m.roleId, from: "system", kind: "system", text, eventType, reason: text, at: m.at || nowMs(), status: null, read: true };
      }
      return {
        id: m.id || uid("m"),
        roleId: m.roleId || activeRoleId,
        from: m.from || "ta",
        kind: m.kind || "text",
        text: m.text || "",
        image: m.image || "",
        at: m.at || nowMs(),
        status: m.status || (m.from === "me" ? "read" : null),
        read: m.read !== false,
        quoteId: m.quoteId || null
      };
    }).filter(Boolean);
    const entries = (old.board?.entries || []).map((e) => ({
      id: e.id || uid("n"),
      roleId: e.author === "me" ? activeRoleId : e.roleId || e.author,
      author: e.author || "me",
      text: e.text || "",
      images: Array.isArray(e.images) ? e.images : [],
      date: e.date,
      time: e.time,
      at: e.at || ts(e.date, e.time),
      source: e.source || "user",
      likes: e.likes || 0
    }));
    const letters = (old.letters || []).map((l) => ({
      id: l.id || uid("l"),
      roleId: l.roleId,
      direction: l.direction || "in",
      title: l.title || "",
      body: l.body || "",
      images: Array.isArray(l.images) ? l.images : [],
      sign: l.sign || "",
      read: l.read !== false,
      at: l.at || nowMs(),
      replyToId: l.replyToId || null,
      source: l.source || "user",
      readAt: l.readAt || 0
    }));
    const wordCards2 = (old.wordCards || []).map((c) => ({
      id: c.id || uid("w"),
      text: c.text || "",
      image: c.image || "",
      cat: c.cat || "main",
      source: c.source || "handwrite",
      joinable: c.joinable !== false && (c.cat || "main") === "main",
      blocked: false,
      groupId: c.groupId || null,
      createdAt: c.createdAt || nowMs()
    }));
    const wordBank = (old.wordBank || []).map((w) => ({
      id: w.id || uid("wb"),
      roleId: activeRoleId,
      text: w.text || w,
      source: w.source || "chat",
      blocked: false,
      movedCardId: null,
      createdAt: w.createdAt || nowMs()
    }));
    const oldChat = old.settings?.chat || {};
    const oldBoard = old.settings?.board || {};
    const oldLetter = old.settings?.letter || {};
    const oldAi = old.settings?.ai || {};
    const baseAi = base.ai;
    const ai = {
      ...baseAi,
      chat: { ...baseAi.chat, enabled: false, model: "Kimi K2" },
      tools: {
        ...baseAi.tools,
        model: oldAi.model || baseAi.tools.model,
        baseUrl: oldAi.baseUrl || baseAi.tools.baseUrl,
        customModelId: "",
        activeId: "m_tools_default",
        models: [{ id: "m_tools_default", model: oldAi.model || baseAi.tools.model, baseUrl: oldAi.baseUrl || baseAi.tools.baseUrl, retentionDays: 30, createdAt: nowMs() }]
      },
      roles: Object.fromEntries(roles.map((r) => [r.id, {
        personaPrompt: old.roles?.find((x) => x.id === r.id)?.persona || baseAi.roles?.[r.id]?.personaPrompt || `\u4F60\u662F${r.name}\u3002`,
        temperature: typeof oldAi.temperature === "number" ? oldAi.temperature : 0.7
      }]))
    };
    const settings = {
      chat: {
        quote: oldChat.quote !== false,
        readReceipt: oldChat.readReceipt !== false,
        receiptStyle: oldChat.receiptStyle === "icon" ? "icon" : "text",
        readNoReply: oldChat.readNoReply !== false,
        typing: oldChat.typing !== false,
        callIncoming: oldChat.callIncoming !== false,
        emojiMixEnabled: oldChat.emojiMixEnabled !== false,
        proactive: false,
        proactiveInterval: 300,
        proactivePlans: [],
        replyCount: ["1", "2", "3", "random"].includes(String(oldChat.replyCount)) ? String(oldChat.replyCount) : "random",
        cardMin: clamp(Number(oldChat.cardMin) || 1, 1, 6),
        cardMax: clamp(Number(oldChat.cardMax) || 2, 1, 6),
        waitMin: clamp(Number(oldChat.waitMin) || 1, 1, 120),
        waitMax: clamp(Number(oldChat.waitMax) || 15, 1, 120)
      },
      board: {
        dailyTime: "21:30",
        cardMin: clamp(Number(oldBoard.cardMin) || 1, 1, 20),
        cardMax: clamp(Number(oldBoard.cardMax) || 3, 1, 20),
        proactiveExtra: false,
        plans: (oldBoard.plans || []).slice(0, 3).map((p, i) => ({
          id: p.id || uid("p"),
          name: p.name || `\u8BA1\u5212${i + 1}`,
          start: p.start || "09:00",
          end: p.end || "10:00",
          maxCount: clamp(Number(p.count) || 1, 1, 3)
        }))
      },
      letter: {
        cardMin: clamp(Number(oldLetter.cardMin) || 2, 1, 20),
        cardMax: clamp(Number(oldLetter.cardMax) || 4, 1, 20),
        waitMin: 4,
        waitMax: 12,
        proactive: !!oldLetter.proactive,
        interval: clamp(Number(oldLetter.interval) || 3, 1, 30)
      },
      data: base.settings.data,
      sidebar: base.settings.sidebar
    };
    if (oldBoard.proactive) settings.board.proactiveExtra = false;
    const ui = { ...base.ui, onboarded: old.ui?.onboarded !== false, tutorialDone: true, lastRoute: old.ui?.lastRoute || "/home" };
    return {
      data: {
        ...base,
        profile,
        roles,
        activeRoleId,
        messages,
        board: { entries, meta: { ...base.board.meta, lastReadAt: Object.fromEntries(roles.map((r) => [r.id, old.board?.meta?.lastReadAt || 0])) } },
        letters,
        wordCards: wordCards2,
        wordBank,
        collections: [],
        ai,
        settings,
        jobs: [],
        ui
      },
      oldToolKey: oldAi.key || ""
    };
  }
  function loadLocalData() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && d.version >= 20) {
          return normalizeLoaded(d);
        }
      }
    } catch (e) {
      console.warn("\u8BFB\u53D6 v20 \u6570\u636E\u5931\u8D25", e);
    }
    try {
      const oldRaw = localStorage.getItem(OLD_KEY);
      if (oldRaw) {
        const old = JSON.parse(oldRaw);
        if (old && old.version >= 11) {
          const migrated = migrateV11(old);
          if (migrated.oldToolKey) {
            const s = loadSecrets();
            s.tools = { key: migrated.oldToolKey, expiresAt: nowMs() + 30 * DAY, expired: false };
            saveSecrets(s);
          }
          return migrated.data;
        }
      }
    } catch (e) {
      console.warn("\u8FC1\u79FB v11 \u5931\u8D25", e);
    }
    return seedData();
  }
  function normalizeLoaded(d) {
    d.version = 20;
    d.roles = Array.isArray(d.roles) ? d.roles : [];
    d.roles.forEach((r) => {
      if (r && typeof r.statusAutoDate !== "string") r.statusAutoDate = "";
    });
    d.messages = Array.isArray(d.messages) ? d.messages : [];
    d.letters = Array.isArray(d.letters) ? d.letters : [];
    d.collections = Array.isArray(d.collections) ? d.collections : [];
    d.wordCards = Array.isArray(d.wordCards) ? d.wordCards : [];
    d.cardGroups = Array.isArray(d.cardGroups) ? d.cardGroups : [];
    d.cardGroups.forEach((g) => {
      g.color = g.color || "#8ED125";
      g.disabled = !!g.disabled;
      if (!g.cat) {
        const first = d.wordCards.find((c) => c.groupId === g.id);
        g.cat = first?.cat || "main";
      }
    });
    d.wordBank = Array.isArray(d.wordBank) ? d.wordBank : [];
    d.jobs = Array.isArray(d.jobs) ? d.jobs : [];
    d.settings = d.settings || {};
    const legacyChat = d.settings.chat && typeof d.settings.chat === "object" ? d.settings.chat : {};
    const needWaitScale = legacyChat.waitUnit !== "s";
    d.settings.chat = { ...{ quote: true, readReceipt: true, receiptStyle: "text", readNoReply: true, typing: true, callIncoming: true, emojiMixEnabled: true, proactive: false, proactiveInterval: 300, proactivePlans: [], replyCount: "random", cardMin: 1, cardMax: 2, waitMin: 5, waitMax: 20, waitUnit: "s" }, ...legacyChat };
    d.settings.chat.emojiMixEnabled = d.settings.chat.emojiMixEnabled !== false;
    d.settings.chat.proactive = d.settings.chat.proactive === true;
    d.settings.chat.proactiveInterval = clamp(Number(d.settings.chat.proactiveInterval) || 300, 1, 7200);
    d.settings.chat.proactivePlans = normalizeChatProactivePlans(d.settings.chat.proactivePlans);
    const memDefaults = { on: true, everyN: 10, minGapMin: 5, minChars: 8, maxMsgs: 40, maxChars: 2e3, maxItems: 1, staleHours: 24 };
    const memCfg2 = { ...memDefaults, ...d.settings.chat.memCfg && typeof d.settings.chat.memCfg === "object" ? d.settings.chat.memCfg : {} };
    memCfg2.on = memCfg2.on !== false;
    memCfg2.everyN = clamp(Number(memCfg2.everyN) || 10, 1, 200);
    memCfg2.minGapMin = clamp(Number(memCfg2.minGapMin) || 5, 0, 1440);
    memCfg2.minChars = clamp(Number(memCfg2.minChars) || 8, 0, 500);
    memCfg2.maxMsgs = clamp(Number(memCfg2.maxMsgs) || 40, 1, 500);
    memCfg2.maxChars = clamp(Number(memCfg2.maxChars) || 2e3, 100, 2e4);
    memCfg2.maxItems = clamp(Number(memCfg2.maxItems) || 1, 1, 5);
    memCfg2.staleHours = clamp(Number(memCfg2.staleHours) || 24, 1, 720);
    d.settings.chat.memCfg = memCfg2;
    if (needWaitScale) {
      const lo = Number(legacyChat.waitMin);
      const hi = Number(legacyChat.waitMax);
      if (lo > 0 && lo <= 120 && hi > 0 && hi <= 240) {
        d.settings.chat.waitMin = Math.max(1, Math.round(lo * 60));
        d.settings.chat.waitMax = Math.max(1, Math.round(hi * 60));
      }
    }
    if (!needWaitScale && !d.settings.chat.waitFixed) {
      if (Number(d.settings.chat.waitMin) === 60 && Number(d.settings.chat.waitMax) === 900) {
        d.settings.chat.waitMin = 3;
        d.settings.chat.waitMax = 7;
      }
      d.settings.chat.waitFixed = true;
    }
    if (!d.settings.chat.waitGuard) {
      let lo = Number(d.settings.chat.waitMin);
      let hi = Number(d.settings.chat.waitMax);
      if (lo >= 1800) lo = Math.round(lo / 60);
      if (hi >= 1800) hi = Math.round(hi / 60);
      if (!isFinite(lo) || lo < 1) lo = 3;
      if (!isFinite(hi) || hi < 1) hi = 7;
      if (lo === 60 && hi === 900) {
        lo = 3;
        hi = 7;
      }
      d.settings.chat.waitMin = clamp(lo, 1, 600);
      d.settings.chat.waitMax = clamp(hi, 1, 600);
      if (d.settings.chat.waitMax < d.settings.chat.waitMin) d.settings.chat.waitMax = d.settings.chat.waitMin;
      d.settings.chat.waitGuard = true;
    }
    d.settings.chat.waitUnit = "s";
    if (!d.settings.chat.waitFastGuard) {
      const lo0 = Number(d.settings.chat.waitMin);
      const hi0 = Number(d.settings.chat.waitMax);
      if (lo0 === 3 && hi0 === 7) {
        d.settings.chat.waitMin = 5;
        d.settings.chat.waitMax = 20;
      } else {
        const lo = clamp(isFinite(lo0) && lo0 > 0 ? lo0 : 5, 5, 600);
        const hi = clamp(isFinite(hi0) && hi0 > 0 ? hi0 : Math.max(lo, 20), 5, 600);
        d.settings.chat.waitMin = lo;
        d.settings.chat.waitMax = Math.max(hi, lo);
      }
      d.settings.chat.waitFastGuard = true;
    }
    if (!d.settings.chat.waitFloor5Guard) {
      const forced20 = d.settings.chat.waitFloor20Guard === true;
      let lo1 = Number(d.settings.chat.waitMin);
      let hi1 = Number(d.settings.chat.waitMax);
      if (forced20 && lo1 === 20 && hi1 === 20) { lo1 = 5; hi1 = 20; }
      const lo = clamp(isFinite(lo1) && lo1 > 0 ? lo1 : 5, 5, 600);
      const hi = clamp(isFinite(hi1) && hi1 > 0 ? hi1 : Math.max(lo, 20), 5, 600);
      d.settings.chat.waitMin = lo;
      d.settings.chat.waitMax = Math.max(hi, lo);
      d.settings.chat.waitFloor5Guard = true;
    }
    d.settings.board = { ...{ dailyTime: "21:30", cardMin: 1, cardMax: 3, proactiveExtra: false, plans: [] }, ...d.settings.board || {} };
    d.settings.letter = { ...{ cardMin: 2, cardMax: 4, waitMin: 4, waitMax: 12, proactive: false, interval: 3 }, ...d.settings.letter || {} };
    d.settings.data = d.settings.data || { webdav: { url: "", user: "", path: "/Clip/" }, scopes: SCOPES.map((s) => s[0]), reminder: { on: true, freq: "weekly", day: 0, time: "20:00", lastAt: 0 }, backupRecords: [] };
    d.settings.sidebar = d.settings.sidebar || { autoBackup: false, lastBackupAt: 0, lastBackupResult: "" };
    d.ai = d.ai || seedAi(d.roles);
    d.ai.chat = ensureModelConfig({ ...{ enabled: false, model: "Kimi K2", customModelId: "", baseUrl: "https://api.moonshot.cn/v1" }, ...d.ai.chat || {} }, "chat");
    d.ai.tools = ensureModelConfig({ ...{ model: "DeepSeek V3", customModelId: "", baseUrl: "https://api.deepseek.com/v1" }, ...d.ai.tools || {} }, "tools");
    mergeModelPool(d);
    d.ai.roles = d.ai.roles || {};
    d.ai.memories = Array.isArray(d.ai.memories) ? d.ai.memories : [];
    d.ai.memCursor = d.ai.memCursor && typeof d.ai.memCursor === "object" && !Array.isArray(d.ai.memCursor) ? d.ai.memCursor : {};
    d.ai.tokenUsage = Array.isArray(d.ai.tokenUsage) ? d.ai.tokenUsage : [];
    d.ai.failures = Array.isArray(d.ai.failures) ? d.ai.failures : [];
    d.ai.autoHistory = Array.isArray(d.ai.autoHistory) ? d.ai.autoHistory : [];
    d.ai.autoTagDims = Array.isArray(d.ai.autoTagDims) ? normalizeAutoTagDims(d.ai.autoTagDims) : defaultAutoTagDims();
    d.board = d.board || { entries: [], meta: {} };
    d.board.entries = Array.isArray(d.board.entries) ? d.board.entries : [];
    d.board.meta = d.board.meta || {};
    d.board.meta.lastReadAt = d.board.meta.lastReadAt || {};
    d.ui = d.ui || { onboarded: true, tutorialDone: true, recentCards: [], boardDrafts: {} };
    d.ui.recentCards = Array.isArray(d.ui.recentCards) ? d.ui.recentCards : [];
    d.ui.boardDrafts = d.ui.boardDrafts || {};
    d.profile = d.profile || { name: "\u6211", emoji: "\u{1F319}", color: "#6f8fc9", nicknames: [] };
    d.profile.nicknames = Array.isArray(d.profile.nicknames) ? d.profile.nicknames : [];
    return d;
  }
  var db = { data: null };
  async function initDb() {
    let data = null;
    let fromIdb = false;
    embeddedMediaFound = false;
    try {
      const raw = await idbGet(IDB_DATA);
      if (raw) {
        const mediaPairs = await idbReadMedia();
        for (const [id, value] of mediaPairs) {
          rememberMedia(id, value);
          persistedMedia.add(id);
        }
        const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
        const hydrated = hydrateMedia(parsed);
        if (hydrated && hydrated.version >= 20) {
          data = normalizeLoaded(hydrated);
          fromIdb = true;
        }
      }
    } catch (e) {
      console.warn("\u8BFB\u53D6 IndexedDB \u5931\u8D25\uFF0C\u6539\u7528 localStorage", e);
    }
    if (!data) {
      data = normalizeLoaded(loadLocalData());
    }
    needsMediaCompaction = embeddedMediaFound;
    db.data = data;
    try {
      localStorage.setItem(META_KEY, JSON.stringify({ savedAt: Date.now(), version: data.version, storage: fromIdb ? "idb" : "idb-migrated" }));
    } catch {
    }
    migrateModelSecrets();
    syncActiveModelKey("chat");
    syncActiveModelKey("tools");
    if (!fromIdb) {
      try {
        await writeSnapshot();
      } catch {
      }
    }
    return data;
  }
  var dbReady = initDb();
  function writeSnapshot() {
    if (!db.data) return Promise.resolve();
    saveDirty = false;
    needsMediaCompaction = false;
    try {
      localStorage.setItem(META_KEY, JSON.stringify({ savedAt: Date.now(), version: db.data.version }));
    } catch {
    }
    const fullData = db.data;
    const used = /* @__PURE__ */ new Set();
    const stripped = extractMedia(fullData, used);
    const payload = JSON.stringify(stripped);
    const mediaEntries = [];
    for (const id of used) {
      if (!persistedMedia.has(id)) mediaEntries.push([IDB_MEDIA_PREFIX + id, mediaById.get(id)]);
    }
    pendingSave = pendingSave.then(async () => {
      try {
        await idbSetMany([...mediaEntries, [IDB_DATA, payload]]);
        for (const id of used) persistedMedia.add(id);
        try {
          localStorage.removeItem(KEY);
          localStorage.removeItem(OLD_KEY);
        } catch {
        }
      } catch (e) {
        try {
          localStorage.setItem(KEY, JSON.stringify(fullData));
          localStorage.setItem(META_KEY, JSON.stringify({ savedAt: Date.now(), version: fullData.version }));
        } catch (e2) {
          console.warn("\u4FDD\u5B58\u5931\u8D25", e2);
        }
      }
    }).catch((e) => console.warn("\u4FDD\u5B58\u5931\u8D25", e));
    return pendingSave;
  }
  function save(immediate = false) {
    if (!db.data) return Promise.resolve();
    saveDirty = true;
    clearTimeout(saveTimer);
    if (immediate) return writeSnapshot();
    saveTimer = setTimeout(() => {
      void writeSnapshot();
    }, 80);
    return pendingSave;
  }
  function flushSave() {
    clearTimeout(saveTimer);
    if (!saveDirty) return pendingSave;
    return writeSnapshot();
  }
  function compactMediaStorage() {
    if (!db.data || !needsMediaCompaction) return Promise.resolve();
    return writeSnapshot();
  }
  function roleById(id) {
    return db.data.roles.find((r) => r.id === id) || null;
  }
  function activeRole() {
    return roleById(db.data.activeRoleId) || db.data.roles[0] || { id: "r_adao", name: "TA", emoji: "\xB7", color: "#8a94a6", nicknames: [], statusCardId: "" };
  }
  function displayRole(id) {
    return roleById(id) || { id, name: "\u5DF2\u5220\u9664\u89D2\u8272", emoji: "\xB7", color: "#a8b0bd", deleted: true, nicknames: [] };
  }
  function setActiveRole(id) {
    if (!roleById(id)) return false;
    db.data.activeRoleId = id;
    save();
    return true;
  }
  function roleDeleteStats(roleId) {
    const d = db.data;
    if (!d) return {};
    return {
      messages: d.messages.filter((m) => m.roleId === roleId).length,
      board: d.board.entries.filter((e) => e.roleId === roleId).length,
      letters: d.letters.filter((l) => l.roleId === roleId).length,
      collections: d.collections.filter((c) => c.roleId === roleId).length,
      wordBank: d.wordBank.filter((w) => w.roleId === roleId).length,
      memories: (d.ai.memories || []).filter((m) => m.roleId === roleId).length,
      jobs: d.jobs.filter((j) => j.roleId === roleId).length
    };
  }
  function deleteRole(roleId) {
    const d = db.data;
    if (!d) return { ok: false, reason: "\u6570\u636E\u672A\u5C31\u7EEA" };
    const idx = d.roles.findIndex((r) => r.id === roleId);
    if (idx < 0) return { ok: false, reason: "\u627E\u4E0D\u5230\u8FD9\u4E2A\u89D2\u8272" };
    if (d.roles.length <= 1) return { ok: false, reason: "\u81F3\u5C11\u8981\u4FDD\u7559\u4E00\u4E2A\u89D2\u8272" };
    const role = d.roles[idx];
    const counts = roleDeleteStats(roleId);
    d.roles.splice(idx, 1);
    d.messages = d.messages.filter((m) => m.roleId !== roleId);
    d.board.entries = d.board.entries.filter((e) => e.roleId !== roleId);
    if (d.board.meta && d.board.meta.lastReadAt) delete d.board.meta.lastReadAt[roleId];
    d.letters = d.letters.filter((l) => l.roleId !== roleId);
    d.collections = d.collections.filter((c) => c.roleId !== roleId);
    d.wordBank = d.wordBank.filter((w) => w.roleId !== roleId);
    d.jobs = d.jobs.filter((j) => j.roleId !== roleId);
    if (d.ai) {
      if (d.ai.roles) delete d.ai.roles[roleId];
      d.ai.memories = (d.ai.memories || []).filter((m) => m.roleId !== roleId);
      d.ai.tokenUsage = (d.ai.tokenUsage || []).filter((u) => u.roleId !== roleId);
      d.ai.failures = (d.ai.failures || []).filter((f) => f.roleId !== roleId);
    }
    if (d.ui && d.ui.boardDrafts) delete d.ui.boardDrafts[roleId];
    const wasActive = d.activeRoleId === roleId;
    if (wasActive) d.activeRoleId = d.roles[0].id;
    save(true);
    return { ok: true, role, counts, wasActive, nextActive: d.activeRoleId };
  }
  function statusCard(role = activeRole()) {
    return db.data.wordCards.find((c) => c.cat === "status" && c.id === role.statusCardId) || db.data.wordCards.find((c) => c.cat === "status" && !c.blocked) || { text: "\u5728\u7EBF", id: "" };
  }
  function setRoleStatus(roleId, cardId) {
    const r = roleById(roleId);
    if (!r) return;
    r.statusCardId = cardId;
    save();
  }
  function wordCards(cat) {
    const off = new Set((db.data.cardGroups || []).filter((g) => g.disabled).map((g) => g.id));
    return db.data.wordCards.filter((c) => (!cat || c.cat === cat) && !c.blocked && !off.has(c.groupId));
  }
  function mainCards() {
    const disabledGroups = new Set((db.data.cardGroups || []).filter((g) => g.disabled).map((g) => g.id));
    return db.data.wordCards.filter((c) => c.cat === "main" && !c.blocked && c.text.trim() && !disabledGroups.has(c.groupId));
  }
  function actionCards() {
    return wordCards("poke");
  }
  function emojiCards() {
    return wordCards("emoji");
  }
  function stickerCards() {
    return wordCards("sticker");
  }
  function cardsFor(cat) {
    return wordCards(cat);
  }
  function messagesFor(roleId = db.data.activeRoleId) {
    return db.data.messages.filter((m) => m.roleId === roleId).sort((a, b) => a.at - b.at);
  }
  function boardFor(roleId = db.data.activeRoleId) {
    return db.data.board.entries.filter((e) => e.roleId === roleId).sort((a, b) => b.at - a.at);
  }
  function lettersFor(roleId = db.data.activeRoleId) {
    return db.data.letters.filter((l) => l.roleId === roleId).sort((a, b) => b.at - a.at);
  }
  function collectionsFor(roleId = db.data.activeRoleId) {
    return db.data.collections.filter((c) => c.roleId === roleId).sort((a, b) => b.collectedAt - a.collectedAt);
  }
  function wordBankFor(roleId = db.data.activeRoleId) {
    return db.data.wordBank.filter((w) => w.roleId === roleId).sort((a, b) => b.createdAt - a.createdAt);
  }
  function memoriesFor(roleId = db.data.activeRoleId) {
    return db.data.ai.memories.filter((m) => m.roleId === roleId).sort((a, b) => b.updatedAt - a.updatedAt);
  }
  function unreadBoard(roleId = db.data.activeRoleId) {
    const last = db.data.board.meta.lastReadAt?.[roleId] || 0;
    return db.data.board.entries.filter((e) => e.roleId === roleId && e.author !== "me" && e.at > last).length;
  }
  function unreadLetters(roleId = db.data.activeRoleId) {
    return db.data.letters.filter((l) => l.roleId === roleId && l.direction === "in" && !l.read).length;
  }
  function markBoardRead(roleId = db.data.activeRoleId) {
    db.data.board.meta.lastReadAt = db.data.board.meta.lastReadAt || {};
    db.data.board.meta.lastReadAt[roleId] = Date.now();
    save();
  }
  function markLettersRead(roleId = db.data.activeRoleId) {
    db.data.letters.forEach((l) => {
      if (l.roleId === roleId && l.direction === "in") l.read = true;
    });
    save();
  }
  function getMessage(id) {
    return db.data.messages.find((m) => m.id === id) || null;
  }
  function getBoardEntry(id) {
    return db.data.board.entries.find((e) => e.id === id) || null;
  }
  function getLetter(id) {
    return db.data.letters.find((l) => l.id === id) || null;
  }
  function getCollection(id) {
    return db.data.collections.find((c) => c.id === id) || null;
  }
  function getCard(id) {
    return db.data.wordCards.find((c) => c.id === id) || null;
  }
  function addMessage(m, { immediate = false } = {}) {
    const item = {
      id: uid("m"),
      roleId: m.roleId || db.data.activeRoleId,
      from: m.from || "me",
      kind: m.kind || "text",
      text: m.text || "",
      image: m.image || "",
      at: m.at || Date.now(),
      status: m.status !== void 0 ? m.status : m.from === "me" ? "sent" : null,
      read: m.read !== void 0 ? m.read : m.from !== "me",
      quoteId: m.quoteId || null,
      eventType: m.eventType || null,
      reason: m.reason || "",
      failureId: m.failureId || null,
      meta: m.meta || null
    };
    db.data.messages.push(item);
    save(immediate);
    return item;
  }
  function addSystemEvent(roleId, eventType, { reason = "", failureId = null, at = Date.now(), meta = null } = {}) {
    return addMessage({ roleId, from: "system", kind: "system", text: reason || eventType, eventType, reason, failureId, at, meta, status: null, read: true });
  }
  function addBoardEntry(e, { immediate = false } = {}) {
    const [Y, M, D] = (e.date || ymd(/* @__PURE__ */ new Date())).split("-").map(Number);
    const [hh, mm] = (e.time || hm(/* @__PURE__ */ new Date())).split(":").map(Number);
    const item = {
      id: uid("n"),
      roleId: e.roleId || db.data.activeRoleId,
      author: e.author || "me",
      text: String(e.text || "").trim(),
      images: Array.isArray(e.images) ? e.images : [],
      date: e.date || ymd(/* @__PURE__ */ new Date()),
      time: e.time || hm(/* @__PURE__ */ new Date()),
      at: e.at || new Date(Y, M - 1, D, hh, mm).getTime(),
      source: e.source || "user",
      planId: e.planId || null,
      likes: 0
    };
    db.data.board.entries.push(item);
    save(immediate);
    return item;
  }
  function addLetter(l, { immediate = false } = {}) {
    const item = {
      id: uid("l"),
      roleId: l.roleId || db.data.activeRoleId,
      direction: l.direction || "out",
      title: l.title || "",
      body: l.body || "",
      images: Array.isArray(l.images) ? l.images : [],
      sign: l.sign || "",
      read: l.direction === "in" ? false : true,
      at: l.at || Date.now(),
      replyToId: l.replyToId || null,
      source: l.source || "user",
      readAt: 0
    };
    db.data.letters.push(item);
    save(immediate);
    return item;
  }
  function addCollection({ roleId, type, sourceId, author, text, title = "", sourceAt, meta = null }) {
    const exists = db.data.collections.find((c) => c.roleId === roleId && c.type === type && c.sourceId === sourceId);
    if (exists) return { item: exists, existed: true };
    const item = {
      id: uid("c"),
      roleId,
      type,
      sourceId,
      author: author || "me",
      text: text || "",
      title,
      sourceAt: sourceAt || Date.now(),
      collectedAt: Date.now(),
      meta
    };
    db.data.collections.push(item);
    save();
    return { item, existed: false };
  }
  function removeCollection(id) {
    db.data.collections = db.data.collections.filter((c) => c.id !== id);
    save();
  }
  function addWordBank(roleId, text) {
    const t = String(text || "").trim();
    if (!t) return null;
    const n = normalizeStrict(t);
    if (db.data.wordBank.some((w) => w.roleId === roleId && normalizeStrict(w.text) === n)) return null;
    const item = { id: uid("wb"), roleId, text: t, source: "chat", blocked: false, movedCardId: null, createdAt: Date.now() };
    db.data.wordBank.unshift(item);
    save();
    return item;
  }
  function moveWordBankToCard(id) {
    const w = db.data.wordBank.find((x) => x.id === id);
    if (!w) return null;
    const card = addCard(w.text, "wordbank", "main", true, { groupId: null });
    w.movedCardId = card?.id || null;
    db.data.wordBank = db.data.wordBank.filter((x) => x.id !== id);
    save();
    return card;
  }
  function addCard(text, source = "handwrite", cat = "main", joinable = cat === "main", meta = {}) {
    const t = String(text || "").trim();
    if (!t && !(cat === "sticker" && meta.image)) return null;
    const card = {
      id: uid("w"),
      text: t,
      image: meta.image || "",
      cat,
      source,
      joinable,
      blocked: false,
      groupId: meta.groupId || null,
      createdAt: Date.now()
    };
    db.data.wordCards.push(card);
    save();
    return card;
  }
  function updateCard(id, patch) {
    const c = getCard(id);
    if (!c) return null;
    Object.assign(c, patch);
    save();
    return c;
  }
  function deleteCards(ids) {
    const set = new Set(ids);
    db.data.wordCards = db.data.wordCards.filter((c) => !set.has(c.id));
    save();
  }
  function removeWordBank(ids) {
    const set = new Set(ids);
    db.data.wordBank = db.data.wordBank.filter((w) => !set.has(w.id));
    save();
  }
  function addMemory(roleId, type, text) {
    const t = String(text || "").trim();
    if (!t) return null;
    const n = normalizeStrict(t);
    const exists = db.data.ai.memories.find((m) => m.roleId === roleId && normalizeStrict(m.text) === n);
    if (exists) {
      exists.updatedAt = Date.now();
      exists.type = type || exists.type;
      save();
      return exists;
    }
    const item = { id: uid("mem"), roleId, type: type || "\u504F\u597D", text: t, createdAt: Date.now(), updatedAt: Date.now() };
    db.data.ai.memories.push(item);
    save();
    return item;
  }
  function updateMemory(id, patch) {
    const m = db.data.ai.memories.find((x) => x.id === id);
    if (!m) return null;
    Object.assign(m, patch, { updatedAt: Date.now() });
    save();
    return m;
  }
  function deleteMemory(id) {
    db.data.ai.memories = db.data.ai.memories.filter((m) => m.id !== id);
    save();
  }
  function recordUsage({ roleId, model, input = 0, output = 0, turns = 0, kind = "chat" }) {
    db.data.ai.tokenUsage.push({ id: uid("tk"), roleId, model, input, output, turns, kind, at: Date.now() });
    save();
  }
  function addFailure(f) {
    const item = { id: uid("f"), at: Date.now(), status: "failed", ...f };
    db.data.ai.failures.unshift(item);
    save();
    return item;
  }
  function updateFailure(id, patch) {
    const f = db.data.ai.failures.find((x) => x.id === id);
    if (!f) return null;
    Object.assign(f, patch);
    save();
    return f;
  }
  function addRecentCard(id) {
    const list = db.data.ui.recentCards || [];
    const next = [id, ...list.filter((x) => x !== id)].slice(0, 24);
    db.data.ui.recentCards = next;
    save();
  }
  function boardDraft(roleId) {
    return (db.data.ui.boardDrafts || {})[roleId] || null;
  }
  function setBoardDraft(roleId, draft) {
    db.data.ui.boardDrafts = db.data.ui.boardDrafts || {};
    if (draft) db.data.ui.boardDrafts[roleId] = draft;
    else delete db.data.ui.boardDrafts[roleId];
    save();
  }
  var CALL_LAYOUT_KEYS = { float: "clip.call.float.v1", pill: "clip.call.pill.v1" };
  function readCallLayout() {
    const out = {};
    try {
      for (const [field, key] of Object.entries(CALL_LAYOUT_KEYS)) {
        const value = JSON.parse(localStorage.getItem(key) || "null");
        if (value && typeof value === "object" && !Array.isArray(value)) out[field] = value;
      }
    } catch {
    }
    return out;
  }
  function applyCallLayout(layout) {
    if (!layout || typeof layout !== "object" || Array.isArray(layout)) return;
    try {
      for (const [field, key] of Object.entries(CALL_LAYOUT_KEYS)) {
        const value = layout[field];
        if (value && typeof value === "object" && !Array.isArray(value)) localStorage.setItem(key, JSON.stringify(value));
      }
    } catch {
    }
  }
  function isPlainObject(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
  }
  function mergeDeep(base, patch) {
    if (!isPlainObject(patch)) return patch;
    const out = isPlainObject(base) ? { ...base } : {};
    for (const [key, value] of Object.entries(patch)) {
      if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
      out[key] = isPlainObject(value) ? mergeDeep(out[key], value) : value;
    }
    return out;
  }
  function mergeById(base, patch) {
    const out = Array.isArray(base) ? base.slice() : [];
    const seen = new Set(out.map((x) => x && x.id).filter(Boolean));
    (Array.isArray(patch) ? patch : []).forEach((x) => {
      if (!x || !x.id) {
        out.push(x);
        return;
      }
      if (!seen.has(x.id)) {
        seen.add(x.id);
        out.push(x);
      }
    });
    return out;
  }
  function exportData(scopes = SCOPES.map((s) => s[0])) {
    const set = new Set(scopes);
    const data = {};
    if (set.has("chat")) data.messages = db.data.messages;
    if (set.has("letter")) data.letters = db.data.letters;
    if (set.has("board")) data.board = db.data.board;
    if (set.has("collection")) data.collections = db.data.collections;
    if (set.has("meta")) {
      const meta = JSON.parse(JSON.stringify(db.data));
      delete meta.messages;
      delete meta.letters;
      delete meta.board;
      delete meta.collections;
      const callLayout = readCallLayout();
      if (Object.keys(callLayout).length) {
        meta.ui = meta.ui || {};
        meta.ui.callLayout = callLayout;
      }
      data.meta = meta;
    }
    return { app: "\u5939\u5B50", version: "2.0", schema: 20, exportedAt: (/* @__PURE__ */ new Date()).toISOString(), scopes: [...set], data };
  }
  function importData(obj, mode = "merge") {
    const src = obj && obj.data ? obj.data : obj;
    if (!src || typeof src !== "object") throw new Error("\u6587\u4EF6\u683C\u5F0F\u4E0D\u6B63\u786E");
    const callLayout = obj?.data?.meta?.ui?.callLayout || obj?.data?.ui?.callLayout || obj?.meta?.ui?.callLayout || obj?.ui?.callLayout || src?.meta?.ui?.callLayout || src?.ui?.callLayout;
    let incoming;
    if (typeof src.version === "number" && src.version < 20) {
      incoming = migrateV11(src).data;
    } else if (src.version >= 20 || src.meta || src.messages || src.letters || src.board) {
      incoming = src;
      if (src.meta) {
        incoming = { ...src.meta, ...src.messages ? { messages: src.messages } : {}, ...src.letters ? { letters: src.letters } : {}, ...src.board ? { board: src.board } : {}, ...src.collections ? { collections: src.collections } : {} };
      }
    } else {
      incoming = migrateV11(src).data;
    }
    if (mode === "overwrite") {
      db.data = normalizeLoaded({ ...seedData(), ...incoming, version: 20 });
    } else {
      const cur = db.data;
      if (incoming.messages) {
        const seen = new Set(cur.messages.map((x) => x.id));
        incoming.messages.forEach((x) => {
          if (!seen.has(x.id)) cur.messages.push(x);
        });
      }
      if (incoming.letters) {
        const seen = new Set(cur.letters.map((x) => x.id));
        incoming.letters.forEach((x) => {
          if (!seen.has(x.id)) cur.letters.push(x);
        });
      }
      if (incoming.board?.entries) {
        const seen = new Set(cur.board.entries.map((x) => x.id));
        incoming.board.entries.forEach((x) => {
          if (!seen.has(x.id)) cur.board.entries.push(x);
        });
      }
      if (incoming.board?.meta) cur.board.meta = mergeDeep(cur.board.meta || {}, incoming.board.meta);
      if (incoming.collections) {
        const seen = new Set(cur.collections.map((x) => x.id));
        incoming.collections.forEach((x) => {
          if (!seen.has(x.id)) cur.collections.push(x);
        });
      }
      const m = incoming.meta || incoming;
      ["roles", "wordCards", "cardGroups", "wordBank", "collections", "messages", "letters"].forEach((k) => {
        if (Array.isArray(m[k])) {
          const target2 = k === "collections" ? cur.collections : k === "messages" ? cur.messages : k === "letters" ? cur.letters : cur[k];
          const seen = new Set(target2.map((x) => x.id));
          m[k].forEach((x) => {
            if (!seen.has(x.id)) target2.push(x);
          });
        }
      });
      if (m.profile) cur.profile = mergeDeep(cur.profile, m.profile);
      if (m.settings) cur.settings = mergeDeep(cur.settings, m.settings);
      if (m.ai) {
        const incomingAi = { ...m.ai };
        ["memories", "failures", "autoHistory", "tokenUsage"].forEach((key) => {
          if (Array.isArray(incomingAi[key])) {
            cur.ai[key] = mergeById(cur.ai[key], incomingAi[key]);
            delete incomingAi[key];
          }
        });
        cur.ai = mergeDeep(cur.ai, incomingAi);
      }
      if (m.ui) {
        const incomingUi = { ...m.ui };
        ["recentCards", "recentMemories"].forEach((key) => {
          if (Array.isArray(incomingUi[key])) {
            cur.ui[key] = Array.from(/* @__PURE__ */ new Set([...cur.ui[key] || [], ...incomingUi[key]]));
            delete incomingUi[key];
          }
        });
        cur.ui = mergeDeep(cur.ui, incomingUi);
      }
      const importedActive = incoming.activeRoleId || incoming.meta && incoming.meta.activeRoleId;
      if (importedActive && cur.roles.some((r) => r.id === importedActive)) cur.activeRoleId = importedActive;
    }
    db.data = normalizeLoaded(db.data);
    syncActiveModelKey("chat");
    syncActiveModelKey("tools");
    applyCallLayout(callLayout);
    save(true);
  }
  async function clearAllData() {
    db.data = seedData();
    localStorage.removeItem(SECRET_KEY);
    Object.values(CALL_LAYOUT_KEYS).forEach((key) => localStorage.removeItem(key));
    pendingSave = pendingSave.then(async () => {
      try {
        await idbClear();
      } catch {
      }
      mediaById.clear();
      mediaIdByData.clear();
      persistedMedia.clear();
    });
    await writeSnapshot();
  }
  function storageUsed() {
    return measureSize(db.data);
  }

  // clip-pwa-2.2/js/router.js
  var routes = [];
  var current = null;
  var cleanup = null;
  var started = false;
  function route(pattern, loader) {
    const keys = [];
    const re = new RegExp("^" + pattern.replace(/:[^/]+/g, (m) => {
      keys.push(m.slice(1));
      return "([^/]+)";
    }) + "$");
    routes.push({ re, keys, loader });
  }
  function parseHash() {
    const raw = (location.hash || "").replace(/^#/, "") || "/home";
    const [path, qs] = raw.split("?");
    const query = {};
    if (qs) new URLSearchParams(qs).forEach((v, k) => {
      query[k] = v;
    });
    return { path: path || "/home", query, raw };
  }
  async function render() {
    const { path, query, raw } = parseHash();
    let match = null;
    for (const r of routes) {
      const m = path.match(r.re);
      if (m) {
        match = { r, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
        break;
      }
    }
    const screen = document.getElementById("screen");
    if (!screen) return;
    if (cleanup) {
      try {
        cleanup();
      } catch (e) {
        console.error(e);
      }
      cleanup = null;
    }
    screen.innerHTML = "";
    if (!match) {
      location.replace("#/home");
      return;
    }
    current = { path, query, raw };
    if (!booted) {
      booted = true;
      resetStack(raw);
    } else {
      syncStack(raw);
    }
    const view = await match.r.loader();
    const page = document.createElement("div");
    page.className = "route-page";
    page.style.cssText = "height:100%;display:flex;flex-direction:column;min-height:0";
    screen.appendChild(page);
    cleanup = view(page, { query, params: match.params, path }) || null;
    document.dispatchEvent(new CustomEvent("clip:route", { detail: current, bubbles: true }));
    return view;
  }
  function start() {
    if (started) return;
    started = true;
    window.addEventListener("hashchange", render);
    if (!location.hash) {
      history.replaceState(null, "", "#/home");
    }
    return render();
  }
  function go(path, { replace = false } = {}) {
    if (!path.startsWith("/")) path = "/" + path;
    const target2 = "#" + path;
    if (location.hash === target2) {
      return render();
    }
    if (replace) {
      replaceTop(path);
      history.replaceState(null, "", target2);
      return render();
    }
    location.hash = target2;
  }
  function back(fallback = "/home") {
    if (navStack().length > 1) {
      history.back();
      return;
    }
    if (!fallback) return;
    if (fallback === "/home") {
      if (current && current.path === "/home") {
        window.dispatchEvent(new CustomEvent("clip:open-sidebar"));
        return;
      }
      return go("/home", { replace: true });
    }
    return go(fallback, { replace: true });
  }
  var STACK_KEY = "clip.navStack";
  var _stack = null;
  var booted = false;
  function resetStack(raw) {
    _stack = [raw];
    persistStack();
  }
  function navStack() {
    if (_stack) return _stack;
    try {
      const raw = sessionStorage.getItem(STACK_KEY);
      const arr = raw ? JSON.parse(raw) : null;
      _stack = Array.isArray(arr) ? arr : [];
    } catch (e) {
      _stack = [];
    }
    return _stack;
  }
  function persistStack() {
    try {
      sessionStorage.setItem(STACK_KEY, JSON.stringify(navStack().slice(-50)));
    } catch (e) {
    }
  }
  function syncStack(raw) {
    const st = navStack();
    const last = st[st.length - 1];
    if (last === raw) return;
    if (st[st.length - 2] === raw) {
      st.pop();
      persistStack();
      return;
    }
    const idx = st.lastIndexOf(raw);
    if (idx >= 0) {
      st.length = idx + 1;
      persistStack();
      return;
    }
    st.push(raw);
    persistStack();
  }
  function replaceTop(raw) {
    const st = navStack();
    if (st.length) st[st.length - 1] = raw;
    else st.push(raw);
    persistStack();
  }

  // clip-pwa-2.2/js/bus.js
  var target = new EventTarget();
  var bus = {
    on(name, fn) {
      const h = (e) => fn(e.detail);
      target.addEventListener(name, h);
      return () => target.removeEventListener(name, h);
    },
    off(name, fn) {
      target.removeEventListener(name, fn);
    },
    emit(name, detail) {
      target.dispatchEvent(new CustomEvent(name, { detail }));
    }
  };

  // clip-pwa-2.2/js/v2/main.js
  init_ui();

  // clip-pwa-2.2/js/v2/ai-client.js
  var AiError = class extends Error {
    constructor(message, { status = 0, detail = "", code = "" } = {}) {
      super(message);
      this.name = "AiError";
      this.status = status;
      this.detail = detail;
      this.code = code;
    }
  };
  function endpoint(baseUrl) {
    const base = String(baseUrl || "").trim().replace(/\/+$/, "");
    if (!base) throw new AiError("\u672A\u586B\u5199\u63A5\u53E3\u5730\u5740", { code: "NO_URL" });
    if (/\/chat\/completions$/.test(base)) return base;
    return base + "/chat/completions";
  }
  function textOf(content) {
    if (typeof content === "string") return content;
    if (Array.isArray(content)) {
      return content.map((x) => {
        if (typeof x === "string") return x;
        if (x && typeof x.text === "string") return x.text;
        return "";
      }).join("");
    }
    return "";
  }
  function classify(status) {
    if (status === 401 || status === 403) return "\u5BC6\u94A5\u65E0\u6548\u6216\u5DF2\u8FC7\u671F";
    if (status === 429) return "\u8BF7\u6C42\u8FC7\u4E8E\u9891\u7E41\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5";
    if (status >= 500) return "\u6A21\u578B\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528";
    if (status === 400 || status === 404) return "\u63A5\u53E3\u6216\u6A21\u578B\u914D\u7F6E\u4E0D\u6B63\u786E";
    return `\u6A21\u578B\u670D\u52A1\u8FD4\u56DE\u9519\u8BEF\uFF08HTTP ${status}\uFF09`;
  }
  async function chatCompletion({ baseUrl, apiKey, model, messages, temperature, timeoutMs = 6e4 }) {
    if (!apiKey) throw new AiError("\u672A\u914D\u7F6E API \u5BC6\u94A5", { code: "NO_KEY" });
    if (!model) throw new AiError("\u672A\u914D\u7F6E\u6A21\u578B", { code: "NO_MODEL" });
    const url = endpoint(baseUrl);
    const controller = new AbortController();
    const timer2 = setTimeout(() => controller.abort(), timeoutMs);
    let res, raw;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          messages,
          ...typeof temperature === "number" ? { temperature } : {},
          stream: false
        }),
        signal: controller.signal
      });
      raw = await res.text();
    } catch (e) {
      clearTimeout(timer2);
      if (controller.signal.aborted || e && e.name === "AbortError") throw new AiError("\u8BF7\u6C42\u8D85\u65F6", { code: "TIMEOUT" });
      throw new AiError("\u7F51\u7EDC\u8FDE\u63A5\u5931\u8D25\uFF0C\u6216\u63A5\u53E3\u4E0D\u5141\u8BB8\u8DE8\u57DF\u8BF7\u6C42", { detail: String(e && e.message || e), code: "NETWORK" });
    }
    clearTimeout(timer2);
    if (!res.ok) {
      throw new AiError(classify(res.status), { status: res.status, detail: raw.slice(0, 500), code: "HTTP" });
    }
    let json;
    try {
      json = JSON.parse(raw);
    } catch {
      throw new AiError("\u6A21\u578B\u8FD4\u56DE\u5185\u5BB9\u4E0D\u662F\u5408\u6CD5 JSON", { detail: raw.slice(0, 300), code: "BAD_JSON" });
    }
    const content = textOf(json?.choices?.[0]?.message?.content);
    if (!content.trim()) throw new AiError("\u6A21\u578B\u6CA1\u6709\u8FD4\u56DE\u5185\u5BB9", { detail: raw.slice(0, 300), code: "EMPTY" });
    const usage = json.usage || {};
    return {
      content: content.trim(),
      usage: {
        input: Number(usage.prompt_tokens || usage.input_tokens || 0),
        output: Number(usage.completion_tokens || usage.output_tokens || 0)
      },
      raw: json
    };
  }
  function parseJsonLoose(text) {
    const raw = String(text || "").trim();
    const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    try {
      return JSON.parse(cleaned);
    } catch {
    }
    const first = cleaned.indexOf("{");
    const last = cleaned.lastIndexOf("}");
    if (first >= 0 && last > first) {
      try {
        return JSON.parse(cleaned.slice(first, last + 1));
      } catch {
      }
    }
    const a = cleaned.indexOf("[");
    const b = cleaned.lastIndexOf("]");
    if (a >= 0 && b > a) {
      try {
        return JSON.parse(cleaned.slice(a, b + 1));
      } catch {
      }
    }
    throw new AiError("\u6A21\u578B\u8FD4\u56DE\u5185\u5BB9\u65E0\u6CD5\u89E3\u6790\u4E3A JSON", { detail: cleaned.slice(0, 300), code: "PARSE" });
  }

  // clip-pwa-2.2/js/v2/engine.js
  init_ui();
  init_util();
  var typingState = {};
  var processingRoles = /* @__PURE__ */ new Set();
  var booted2 = false;
  var ticking = false;
  var tickingSince = 0;
  var timer = null;
  var lastBoardEnsure = 0;
  var activeJobs = /* @__PURE__ */ new Set();
  var GROUP_WINDOW_MS = 5e3;
  var FREEZE_GAP_MS = 8e3;
  var ALIVE_KEY = "clip.lastAliveAt";
  var lastTickAt = 0;
  var lastAliveMarked = 0;
  var meMsgGroup = /* @__PURE__ */ new Map();
  var CHAT_FAILURE_REASONS = {
    NO_KEY: "\u672A\u914D\u7F6E\u804A\u5929 API \u5BC6\u94A5",
    KEY_EXPIRED: "\u804A\u5929\u5BC6\u94A5\u5DF2\u8FC7\u671F",
    NO_MODEL: "\u672A\u914D\u7F6E\u804A\u5929\u6A21\u578B",
    NO_URL: "\u672A\u586B\u5199\u804A\u5929\u63A5\u53E3\u5730\u5740",
    TIMEOUT: "\u8BF7\u6C42\u8D85\u65F6",
    NETWORK: "\u7F51\u7EDC\u8FDE\u63A5\u5931\u8D25\uFF0C\u6216\u63A5\u53E3\u4E0D\u5141\u8BB8\u8DE8\u57DF\u8BF7\u6C42",
    EMPTY: "\u6A21\u578B\u6CA1\u6709\u8FD4\u56DE\u5185\u5BB9",
    PARSE: "\u6A21\u578B\u8FD4\u56DE\u5185\u5BB9\u65E0\u6CD5\u89E3\u6790",
    BAD_JSON: "\u6A21\u578B\u8FD4\u56DE\u5185\u5BB9\u4E0D\u662F\u5408\u6CD5 JSON"
  };
  function now() {
    return Date.now();
  }
  function failReason(err) {
    if (err instanceof AiError) return err.code && CHAT_FAILURE_REASONS[err.code] ? CHAT_FAILURE_REASONS[err.code] : err.message;
    return err && err.message ? err.message : "\u751F\u6210\u5931\u8D25";
  }
  function emitMsg(msg) {
    bus.emit("msg:new", msg);
  }
  function cardText(n) {
    const cards = mainCards();
    if (!cards.length) return "";
    const take = shuffle(cards).slice(0, Math.max(1, Math.min(n, cards.length)));
    const seps = ["\uFF0C", "\uFF0C", "\u3002", "\uFF5E", "\uFF0C"];
    let out = "";
    take.forEach((c, i) => {
      let t = String(c.text || "").trim();
      if (!/[。！？!?～~…]$/.test(t) && i < take.length - 1) t += seps[randInt(0, seps.length - 1)];
      out += t;
    });
    if (!/[。！？!?～~…]$/.test(out)) out += "\u3002";
    return out;
  }
  function composeLetterBody(n) {
    const cards = mainCards();
    if (!cards.length) return "";
    const take = shuffle(cards).slice(0, Math.max(1, Math.min(n, cards.length)));
    const clean = (s) => String(s || "").replace(/[。！？~～…\s]+$/g, "");
    const chunks = [];
    for (let i = 0; i < take.length; i += 3) chunks.push(take.slice(i, i + 3).map((c) => clean(c.text)).join("\u3002") + "\u3002");
    const close = pick(["\u795D\u597D\u3002", "\u4ECA\u5929\u5C31\u5199\u5230\u8FD9\u91CC\u3002", "\u665A\u5B89\u3002", "\u7B49\u4F60\u7684\u56DE\u4FE1\u3002", "\u60F3\u8BF4\u7684\u8BDD\u8FD8\u6709\u5F88\u591A\uFF0C\u4E0B\u6B21\u518D\u5199\u3002"]);
    return `\u89C1\u5B57\u5982\u9762\u3002

${chunks.join("\n\n")}

${close}`;
  }
  var LETTER_TITLES = ["\u4ECA\u5929\u4E5F\u60F3\u548C\u4F60\u8BF4\u8BF4\u8BDD", "\u5199\u7ED9\u4F60\u7684\u4E00\u5C01\u77ED\u4FE1", "\u7A97\u8FB9\u7684\u5149\u5F88\u597D", "\u4E00\u4E9B\u6CA1\u4EC0\u4E48\u7528\u7684\u8BDD", "\u89C1\u5B57\u5982\u9762", "\u5728\u591C\u91CC\u5199\u7ED9\u4F60", "\u8DEF\u8FC7\u4EBA\u95F4", "\u5173\u4E8E\u4ECA\u5929"];
  function sendMessage({ roleId = db.data.activeRoleId, text = "", kind = "text", image = "", quoteId = null, meta = null } = {}) {
    const role = roleById(roleId);
    if (!role) return null;
    const msg = addMessage({ roleId, from: "me", kind, text, image, quoteId, status: "sending", meta });
    emitMsg(msg);
    setTimeout(() => {
      if (msg.status === "sending") {
        msg.status = "sent";
        save();
        bus.emit("msg:update", msg);
      }
    }, rand(240, 560));
    if (db.data.settings.chat.readReceipt) {
      setTimeout(() => {
        msg.status = "read";
        msg.read = true;
        save();
        bus.emit("msg:update", msg);
      }, rand(1400, 3200));
    }
    scheduleReplyForMessage(msg);
    return msg;
  }
  function sendEmoji(emoji, roleId = db.data.activeRoleId) {
    return sendMessage({ roleId, kind: "emoji", text: emoji });
  }
  function sendSticker(src, label, roleId = db.data.activeRoleId) {
    return sendMessage({ roleId, kind: "sticker", text: label || "\u8868\u60C5\u5305", image: src });
  }
  function sendAction(roleId, text, from = "me") {
    const msg = addMessage({ roleId, from, kind: "action", text, status: null, read: true });
    emitMsg(msg);
    if (from === "me") scheduleReplyForMessage(msg);
    return msg;
  }
  function pushPoke(roleId = db.data.activeRoleId, text = "\u6233\u4E86\u6233{target}") {
    return sendAction(roleId, text, "me");
  }
  function chatConfigReady() {
    const c = db.data.ai.chat || {};
    const model = String(c.customModelId || c.model || "").trim();
    if (!c.baseUrl) return { ok: false, reason: CHAT_FAILURE_REASONS.NO_URL, model };
    if (!model) return { ok: false, reason: CHAT_FAILURE_REASONS.NO_MODEL, model };
    const key = getKey("chat");
    if (!key) {
      const info = keyInfo("chat");
      return { ok: false, reason: info.expired ? CHAT_FAILURE_REASONS.KEY_EXPIRED : CHAT_FAILURE_REASONS.NO_KEY, model };
    }
    return { ok: true, model, baseUrl: c.baseUrl, apiKey: key };
  }
  var AI_CONFIG_REMINDER_MS = 10 * 60 * 1e3;
  var AI_CONFIG_REMINDER_TEXT = "\u5F53\u524D\u672A\u914D\u7F6E\u804A\u5929\u6A21\u578B\uFF0C\u5982\u4E0D\u4F7F\u7528\u5173\u95ED\u5C06\u4E0D\u4F1A\u89E6\u53D1\u63D0\u9192";
  var aiConfigReminderTimer = null;
  var aiConfigReminderAt = 0;
  function aiConfigReminderNeeded() {
    if (!db.data.ai?.chat?.enabled) return false;
    return !chatConfigReady().ok;
  }
  function showAiConfigReminder() {
    if (!aiConfigReminderNeeded()) return;
    aiConfigReminderAt = Date.now();
    toast(AI_CONFIG_REMINDER_TEXT, { ic: "alertCircle", ms: 5200 });
  }
  function armAiConfigReminder() {
    clearTimeout(aiConfigReminderTimer);
    aiConfigReminderTimer = null;
    if (!aiConfigReminderNeeded()) {
      aiConfigReminderAt = 0;
      return;
    }
    const wait = aiConfigReminderAt ? Math.max(1e3, AI_CONFIG_REMINDER_MS - (Date.now() - aiConfigReminderAt)) : 1e3;
    aiConfigReminderTimer = setTimeout(() => {
      aiConfigReminderTimer = null;
      if (!aiConfigReminderNeeded()) {
        aiConfigReminderAt = 0;
        return;
      }
      if (!aiConfigReminderAt || Date.now() - aiConfigReminderAt >= AI_CONFIG_REMINDER_MS) {
        showAiConfigReminder();
      }
      armAiConfigReminder();
    }, wait);
  }
  function refreshAiConfigReminder(showNow = false) {
    if (!aiConfigReminderNeeded()) {
      clearTimeout(aiConfigReminderTimer);
      aiConfigReminderTimer = null;
      aiConfigReminderAt = 0;
      return;
    }
    if (showNow || !aiConfigReminderAt || Date.now() - aiConfigReminderAt >= AI_CONFIG_REMINDER_MS) {
      showAiConfigReminder();
    }
    armAiConfigReminder();
  }
  function resolveReplyCount(v) {
    if (v === "random" || !v) return randInt(1, 3);
    return clamp(Number(v) || 1, 1, 3);
  }
  function scheduleReplyForMessage(msg) {
    if (!msg || msg.from !== "me") return;
    const roleId = msg.roleId;
    const st = db.data.settings.chat;
    const aiMode = !!db.data.ai.chat.enabled;
    let useAi = false;
    const at = now();
    const group = meMsgGroup.get(roleId) || {};
    const inGroup = Number(group.lastAt) > 0 && at - Number(group.lastAt) <= GROUP_WINDOW_MS;
    group.lastAt = at;
    if (inGroup) {
      const pending = db.data.jobs.find((j) => j.type === "chat_reply" && j.roleId === roleId && j.status === "pending" && !j.payload?.proactive);
      if (pending) {
        meMsgGroup.set(roleId, group);
        const waitSeconds2 = clamp(rand(Number(st.waitMin) || 5, Number(st.waitMax) || 20), 5, 600);
        pending.payload = {
          ...pending.payload,
          messageId: msg.id,
          quoteId: msg.quoteId || pending.payload.quoteId || null,
          waitSeconds: waitSeconds2,
          groupCount: Number(pending.payload.groupCount || 1) + 1
        };
        pending.dueAt = at + waitSeconds2 * 1e3;
        pending.createdAt = at;
        save();
        updateTyping();
        return;
      }
      if (group.noReply) {
        meMsgGroup.set(roleId, group);
        return;
      }
    }
    if (aiMode) {
      const ready = chatConfigReady();
      if (ready.ok) useAi = true;
      else refreshAiConfigReminder();
    }
    if (!useAi && !mainCards().length) {
      const ev = addSystemEvent(roleId, "no_cards", { reason: "\u65E0\u5B57\u5361 \xB7 \u4E3B\u5B57\u5361\u4E3A\u7A7A\u6216\u5168\u90E8\u4E0D\u53EF\u7528" });
      emitMsg(ev);
      save();
      return;
    }
    if (st.readNoReply && msg.kind !== "action" && Math.random() < 0.2) {
      group.noReply = true;
      meMsgGroup.set(roleId, group);
      return;
    }
    group.noReply = false;
    meMsgGroup.set(roleId, group);
    const replyCount = resolveReplyCount(st.replyCount);
    const waitSeconds = clamp(rand(Number(st.waitMin) || 5, Number(st.waitMax) || 20), 5, 600);
    const job = {
      id: uid("job"),
      type: "chat_reply",
      roleId,
      dueAt: now() + waitSeconds * 1e3,
      status: "pending",
      createdAt: now(),
      payload: {
        messageId: msg.id,
        mode: useAi ? "ai" : "cards",
        replyCount,
        cardMin: clamp(Number(st.cardMin) || 1, 1, 6),
        cardMax: clamp(Number(st.cardMax) || 2, 1, 6),
        waitSeconds,
        quoteId: msg.quoteId || null,
        groupCount: 1
      }
    };
    db.data.jobs.push(job);
    save();
    bus.emit("job:new", job);
  }
  function createChatFailure(roleId, msg, reason, detail = "", model = "", payload = {}) {
    const prevId = payload && payload.retryOf ? payload.retryOf : "";
    const prev = prevId ? db.data.ai.failures.find((f) => f.id === prevId) : null;
    let failure = null;
    if (prev && prev.status !== "resolved") {
      failure = updateFailure(prevId, {
        status: "failed",
        reason,
        detail,
        model: model || prev.model || "",
        messageId: msg?.id || prev.messageId || null,
        originalText: msg?.text || prev.originalText || "",
        retries: (Number(prev.retries) || 0) + 1,
        lastRetryAt: now()
      });
    }
    if (!failure) {
      failure = addFailure({
        roleId,
        model,
        stage: "\u804A\u5929\u8F93\u51FA",
        reason,
        detail,
        messageId: msg?.id || null,
        originalText: msg?.text || "",
        payload,
        status: "failed"
      });
    }
    const ev = addSystemEvent(roleId, "send_failed", { reason: `\u53D1\u9001\u5931\u8D25 \xB7 ${reason}`, failureId: failure.id });
    emitMsg(ev);
    bus.emit("ai:failure", failure);
    save();
    return failure;
  }
  function actionHistoryText(m, role) {
    const body = String(m.text || "").replace(/\{target\}/g, m.from === "me" ? role.name : "\u4F60").replace(/\{ta\}/g, role.name).replace(/\{me\}/g, db.data.profile.name);
    return m.from === "me" ? `\uFF08\u6211${body}\uFF09` : `\uFF08${role.name}${body}\uFF09`;
  }
  function buildChatMessages(roleId, msg, replyCount, { proactive = false } = {}) {
    const role = roleById(roleId);
    const profile = db.data.profile;
    const aiRole = db.data.ai.roles?.[roleId] || {};
    const memories = memoriesFor(roleId);
    const memoryText = memories.map((m) => `- ${m.type || ""}\uFF1A${m.text}`).join("\n");
    const nicknames = (role.nicknames || []).join("\u3001");
    const userNick = (profile.nicknames || []).join("\u3001");
    const list = db.data.messages.filter((m) => m.roleId === roleId && m.kind !== "system").sort((a, b) => a.at - b.at).slice(-20);
    const system = [
      aiRole.personaPrompt || `\u4F60\u662F${role.name}\u3002`,
      `\u4F60\u53EB ${role.name}${nicknames ? "\uFF0C\u7528\u6237\u4E5F\u53EF\u80FD\u53EB\u4F60\uFF1A" + nicknames : ""}\u3002`,
      `\u7528\u6237\u53EB ${profile.name}${userNick ? "\uFF0C\u5C0F\u540D/\u7231\u79F0\uFF1A" + userNick : ""}\u3002`,
      memoryText ? `\u4F60\u8BB0\u5F97\u8FD9\u4E9B\u957F\u671F\u4FE1\u606F\uFF08\u6761\u76EE\u91CC\u300C\u6211\u300D\u6307\u4F60\u81EA\u5DF1\uFF0C\u300C\u4F60\u300D\u6307\u5BF9\u65B9\uFF09\uFF1A
${memoryText}` : "",
      proactive ? `\u8BF7\u4FDD\u6301${role.name}\u7684\u53E3\u543B\uFF0C\u73B0\u5728\u6CA1\u6709\u65B0\u7684\u7528\u6237\u6D88\u606F\uFF0C\u8BF7\u6839\u636E\u6700\u8FD1\u7684\u804A\u5929\u4E3B\u52A8\u53D1\u6D88\u606F\u7ED9\u7528\u6237\uFF0C\u53EF\u4EE5\u5EF6\u7EED\u4E4B\u524D\u7684\u8BDD\u9898\u3001\u5173\u5FC3\u65E5\u5E38\u3001\u5206\u4EAB\u4E00\u4EF6\u5C0F\u4E8B\u6216\u81EA\u7136\u5F00\u542F\u65B0\u8BDD\u9898\u3002\u4E0D\u8981\u5047\u88C5\u7528\u6237\u521A\u8BF4\u4E86\u4EC0\u4E48\uFF0C\u4E0D\u8981\u91CD\u590D\u6700\u8FD1\u8BF4\u8FC7\u7684\u8BDD\u3002${list.length ? "" : "\u6700\u8FD1\u8FD8\u6CA1\u6709\u804A\u5929\u8BB0\u5F55\uFF0C\u8BF7\u4E3B\u52A8\u5411\u7528\u6237\u6253\u4E2A\u62DB\u547C\u3002"}` : `\u8BF7\u4FDD\u6301${role.name}\u7684\u53E3\u543B\uFF0C\u56DE\u5E94\u7528\u6237\u5F53\u524D\u8FD9\u6761\u6D88\u606F\u3002`,
      `\u8FD9\u6B21\u8981\u56DE ${replyCount} \u6761\u6D88\u606F\uFF0C\u53EA\u8F93\u51FA JSON\uFF1A{"messages":["\u7B2C\u4E00\u6761","\u7B2C\u4E8C\u6761"]}\u3002\u4E0D\u8981 Markdown\uFF0C\u4E0D\u8981\u89E3\u91CA\uFF1B\u6BCF\u6761\u77ED\u4E00\u70B9\uFF0C\u50CF\u771F\u5B9E\u804A\u5929\u3002`
    ].filter(Boolean).join("\n\n");
    const history2 = [];
    list.forEach((m) => {
      if (m.kind === "action") {
        history2.push({ role: m.from === "me" ? "user" : "assistant", content: actionHistoryText(m, role) });
        return;
      }
      let text = m.kind === "image" ? "\uFF08\u53D1\u4E86\u4E00\u5F20\u7167\u7247\uFF09" : m.kind === "emoji" ? m.text || "" : m.text || "";
      if (!text) return;
      history2.push({ role: m.from === "me" ? "user" : "assistant", content: text });
    });
    const quote = msg?.quoteId ? getMessage(msg.quoteId) : null;
    if (quote) history2.push({ role: "system", content: `\u7528\u6237\u5F15\u7528\u4E86\u4E4B\u524D\u7684\u8BDD\uFF1A${quote.text || ""}` });
    if (!proactive && msg?.kind !== "action" && !history2.some((x) => x.role === "user" && x.content === (msg?.kind === "image" ? "\uFF08\u53D1\u4E86\u4E00\u5F20\u7167\u7247\uFF09" : msg?.text || ""))) {
      history2.push({ role: "user", content: msg?.kind === "image" ? "\uFF08\u53D1\u4E86\u4E00\u5F20\u7167\u7247\uFF09" : msg?.text || "\u2026" });
    }
    const messages = [{ role: "system", content: system }, ...history2];
    return messages;
  }
  function extractReplies(content, count) {
    let parsed;
    try {
      parsed = parseJsonLoose(content);
    } catch {
      parsed = null;
    }
    let list = [];
    if (Array.isArray(parsed)) list = parsed;
    else if (parsed && Array.isArray(parsed.messages)) list = parsed.messages;
    else if (parsed && Array.isArray(parsed.replies)) list = parsed.replies;
    else if (typeof parsed === "string") list = [parsed];
    if (!list.length) {
      const raw = String(content || "").trim();
      list = raw.split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
    }
    list = list.map((x) => typeof x === "string" ? x : x?.text || x?.content || "").map((x) => String(x || "").trim()).filter(Boolean);
    if (!list.length) return [];
    return list.slice(0, count);
  }
  function memCfg() {
    const c = db.data.settings.chat.memCfg || {};
    return {
      on: c.on !== false,
      everyN: clamp(Number(c.everyN) || 10, 1, 200),
      minGapMin: clamp(Number(c.minGapMin) || 5, 0, 1440),
      minChars: clamp(Number(c.minChars) || 8, 0, 500),
      maxMsgs: clamp(Number(c.maxMsgs) || 40, 1, 500),
      maxChars: clamp(Number(c.maxChars) || 2e3, 100, 2e4),
      maxItems: clamp(Number(c.maxItems) || 1, 1, 5),
      staleMs: clamp(Number(c.staleHours) || 24, 1, 720) * 3600 * 1e3
    };
  }
  function memCursor(roleId) {
    db.data.ai.memCursor = db.data.ai.memCursor || {};
    const c = db.data.ai.memCursor[roleId];
    if (!c || typeof c !== "object") db.data.ai.memCursor[roleId] = { turns: 0, since: 0, lastAt: 0, lastMsgId: "" };
    return db.data.ai.memCursor[roleId];
  }
  function countMemoryRound(job) {
    if (!job || job.status !== "done") return;
    if (job.payload?.proactive) return;
    const cfg = memCfg();
    if (!cfg.on) return;
    const mid = String(job.payload?.messageId || "");
    if (!mid) return;
    const src = getMessage(mid);
    if (!src || src.kind !== "text") return;
    if (String(src.text || "").trim().length < cfg.minChars) return;
    const cursor = memCursor(job.roleId);
    if (cursor.lastMsgId === mid) return;
    cursor.lastMsgId = mid;
    const wasEmpty = !(Number(cursor.turns) > 0);
    cursor.turns = (Number(cursor.turns) || 0) + 1;
    if (wasEmpty || !cursor.since) cursor.since = Number(src.at || 0) || now();
    save();
    maybeExtractMemories(job.roleId);
  }
  function memoryInputText(roleId, sinceTs) {
    const cfg = memCfg();
    const list = db.data.messages.filter((m) => m.roleId === roleId && m.from === "me" && m.kind === "text" && String(m.text || "").trim() && Number(m.at || 0) >= Number(sinceTs || 0)).sort((a, b) => a.at - b.at).slice(-cfg.maxMsgs);
    const lines = [];
    let total = 0;
    for (let i = list.length - 1; i >= 0; i--) {
      const t = String(list[i].text || "").trim();
      if (total + t.length > cfg.maxChars) break;
      lines.unshift(t);
      total += t.length;
    }
    return lines.join("\n");
  }
  function memBigrams(s) {
    const chars = String(s || "").replace(/[\s\p{P}]/gu, "").toLowerCase();
    const set = /* @__PURE__ */ new Set();
    if (chars.length === 1) set.add(chars);
    for (let i = 0; i < chars.length - 1; i++) set.add(chars.slice(i, i + 2));
    return set;
  }
  function isSameMemory(a, b) {
    const na = String(a || "").replace(/[\s\p{P}]/gu, "").toLowerCase();
    const nb = String(b || "").replace(/[\s\p{P}]/gu, "").toLowerCase();
    if (!na || !nb) return false;
    if (na === nb) return true;
    if (na.includes(nb) || nb.includes(na)) return Math.min(na.length, nb.length) >= 4;
    if (Math.min(na.length, nb.length) < 6) return false;
    const A = memBigrams(na), B = memBigrams(nb);
    if (!A.size || !B.size) return false;
    let hit = 0;
    A.forEach((x) => {
      if (B.has(x)) hit++;
    });
    return hit / (A.size + B.size - hit) >= 0.5;
  }
  function maybeExtractMemories(roleId) {
    const cfg = memCfg();
    if (!cfg.on) return;
    const cursor = memCursor(roleId);
    const turns = Number(cursor.turns) || 0;
    if (!turns) return;
    const t = now();
    const gapOk = !cfg.minGapMin || !cursor.lastAt || t - Number(cursor.lastAt) >= cfg.minGapMin * 6e4;
    const stale = !!cursor.since && t - Number(cursor.since) >= cfg.staleMs;
    if (turns < cfg.everyN && !stale) return;
    if (!gapOk) return;
    const text = memoryInputText(roleId, cursor.since || 0);
    const ok = text.trim().length >= cfg.minChars;
    cursor.turns = 0;
    cursor.since = 0;
    cursor.lastMsgId = "";
    if (ok) cursor.lastAt = t;
    save();
    if (!ok) return;
    void extractMemories(roleId, text);
  }
  async function extractMemories(roleId, userText) {
    try {
      const ready = chatConfigReady();
      if (!ready.ok) return;
      const cfg = memCfg();
      const system = [
        '\u4F60\u8D1F\u8D23\u4ECE\u300C\u5BF9\u65B9\u300D\u8FD1\u671F\u8BF4\u8FC7\u7684\u8BDD\u91CC\uFF0C\u6311\u51FA\u503C\u5F97\u4F60\u957F\u671F\u8BB0\u4F4F\u7684\u4FE1\u606F\u3002\u4E25\u683C\u6309 JSON \u8FD4\u56DE\uFF1A{"memories":[{"type":"\u504F\u597D|\u4E60\u60EF|\u5173\u7CFB|\u91CD\u8981\u4E8B\u9879","text":"\u4E0D\u8D85\u8FC750\u5B57"}]}\u3002',
        '\u89C6\u89D2\u89C4\u5219\uFF08\u6700\u91CD\u8981\uFF0C\u8FDD\u53CD\u5373\u89C6\u4E3A\u9519\u8BEF\uFF09\uFF1A',
        '0. text \u7528\u300C\u4F60\u300D\u8FD9\u4E2A\u89D2\u8272\u7684\u7B2C\u4E00\u4EBA\u79F0\u53E3\u543B\u6765\u5199\uFF0C\u662F\u4F60\u81EA\u5DF1\u5FC3\u91CC\u7684\u8BB0\u5F55\uFF1A\u7528\u300C\u6211\u300D\u6307\u4F60\u81EA\u5DF1\uFF08\u804A\u5929\u91CC\u7684\u8FD9\u4E2A\u89D2\u8272\uFF09\uFF0C\u7528\u300C\u4F60\u300D\u6307\u5BF9\u65B9\uFF08\u804A\u5929\u7684\u7528\u6237\uFF09\u3002',
        '0a. \u6BCF\u6761\u90FD\u5FC5\u987B\u51FA\u73B0\u300C\u6211\u300D\u6216\u300C\u4F60\u300D\uFF0C\u8BA9\u4EBA\u4E00\u773C\u770B\u51FA\u8FD9\u662F\u300C\u6211\u8BB0\u5F97\u7684\u3001\u5173\u4E8E\u5BF9\u65B9\u7684\u4E8B\u300D\u3002',
        '0b. \u6B63\u786E\uFF1A\u300C\u6211\u8BB0\u5F97\u4F60\u4E0D\u592A\u559C\u6B22\u4EBA\u591A\u7684\u5730\u65B9\u300D\u300C\u4F60\u8BF4\u8FC7\u4F60\u901A\u5E38\u5341\u4E00\u70B9\u540E\u624D\u56DE\u6D88\u606F\u300D\u300C\u4F60\u4E0A\u6B21\u8BF4\u4F60\u5BF9\u82B1\u751F\u8FC7\u654F\u300D\u300C\u6211\u8BB0\u5F97\u4F60\u8BF4\u6211\u4EEC\u8BA4\u8BC6\u4E09\u5E74\u4E86\u300D',
        '0c. \u9519\u8BEF\uFF1A\u300C\u4E0D\u559C\u6B22\u4EBA\u591A\u7684\u5730\u65B9\u300D\uFF08\u6CA1\u6709\u4E3B\u8BED\uFF0C\u4F1A\u88AB\u5F53\u6210\u6211\u81EA\u5DF1\u7684\u5C5E\u6027\uFF09\u3001\u300C\u7528\u6237\u4E0D\u559C\u6B22\u4EBA\u591A\u300D\u300CTA \u559C\u6B22\u65E9\u8D77\u300D\uFF08\u7B2C\u4E09\u4EBA\u79F0\u65C1\u767D\uFF09\u3001\u300C\u6211\u559C\u6B22\u4EBA\u591A\u7684\u5730\u65B9\u300D\uFF08\u628A\u5BF9\u65B9\u7684\u4E8B\u5199\u6210\u4E86\u6211\u81EA\u5DF1\u7684\uFF09',
        '0d. \u5DF2\u6709\u8BB0\u5FC6\u91CC\u5982\u679C\u51FA\u73B0\u4E0D\u5E26\u4E3B\u8BED\u7684\u65E7\u6761\u76EE\uFF0C\u4E00\u5F8B\u7406\u89E3\u4E3A\u300C\u5173\u4E8E\u5BF9\u65B9\u300D\uFF0C\u4E0D\u8981\u5F53\u6210\u4F60\u81EA\u5DF1\u7684\u5C5E\u6027\u3002',
        '\u89C4\u5219\uFF1A',
        '1. \u591A\u6570\u60C5\u51B5\u4E0B\u6CA1\u6709\u503C\u5F97\u8BB0\u7684\u5185\u5BB9\uFF0C\u8FD9\u65F6\u5FC5\u987B\u8FD4\u56DE {"memories":[]}\u3002\u7A7A\u6570\u7EC4\u662F\u5E38\u6001\uFF0C\u7EDD\u5BF9\u4E0D\u8981\u4E3A\u4E86\u5B8C\u6210\u4EFB\u52A1\u800C\u7F16\u9020\u3002',
        '2. \u53EA\u4ECE\u300C\u5BF9\u65B9\u8BF4\u8FC7\u7684\u8BDD\u300D\u91CC\u63D0\u53D6\u3002\u4E0D\u8981\u63A8\u6D4B\uFF0C\u4E0D\u8981\u4ECE\u8BDD\u9898\u3001\u60C5\u7EEA\u3001\u63D0\u95EE\u91CC\u53CD\u63A8\u504F\u597D\u3002',
        '3. \u5FC5\u987B\u6709\u660E\u786E\u81EA\u8FF0\u7684\u8BC1\u636E\uFF0C\u4F8B\u5982"\u6211\u4E00\u822C\u2026""\u6211\u4E60\u60EF\u2026""\u6211\u4E0D\u559C\u6B22\u2026""\u6211\u53EB\u2026""\u6211\u5BF9\u2026\u8FC7\u654F"\u3002\u53EA\u662F\u63D0\u5230\u67D0\u4EF6\u4E8B\u3001\u611F\u53F9\u3001\u53CD\u95EE\u3001\u73A9\u7B11\uFF0C\u90FD\u4E0D\u7B97\u3002',
        '4. \u53EA\u8BB0\u957F\u671F\u6709\u6548\u3001\u4EE5\u540E\u8FD8\u7528\u5F97\u4E0A\u7684\u4FE1\u606F\u3002\u4ECA\u5929\u5403\u4E86\u4EC0\u4E48\u3001\u6B64\u523B\u5728\u505A\u4EC0\u4E48\u3001\u4E34\u65F6\u60C5\u7EEA\u3001\u4E00\u6B21\u6027\u4E8B\u4EF6\uFF0C\u4E00\u5F8B\u4E0D\u63D0\u53D6\u3002',
        '5. \u7C7B\u578B\u300C\u4E60\u60EF\u300D\u5FC5\u987B\u5E26\u9891\u7387\u6216\u65F6\u95F4\u7EBF\u7D22\uFF08\u6BCF\u5929/\u603B\u662F/\u901A\u5E38/\u6BCF\u6B21/\u5468\u672B\u2026\uFF09\uFF0C\u5426\u5219\u4E0D\u8BB8\u7528\u8FD9\u4E2A\u7C7B\u578B\u3002',
        '6. \u53EA\u5199\u5BF9\u65B9\u80FD\u786E\u8BA4\u7684\u4E8B\u5B9E\u53E5\uFF0C\u6539\u5199\u65F6\u4E0D\u8981\u6539\u53D8\u4E8B\u5B9E\u672C\u8EAB\u3002\u7981\u6B62\u300C\u503E\u5411\u4E8E\u300D\u300C\u4F3C\u4E4E\u300D\u300C\u53EF\u80FD\u300D\u300C\u770B\u8D77\u6765\u300D\u8FD9\u7C7B\u89C2\u5BDF\u5F0F\u63AA\u8F9E\u3002',
        '7. \u4E0D\u8981\u91CD\u590D\u5DF2\u6709\u8BB0\u5FC6\uFF1B\u4E0E\u5DF2\u6709\u8BB0\u5FC6\u8BED\u4E49\u76F8\u540C\u7684\u4E00\u5F8B\u4E0D\u8FD4\u56DE\uFF08\u5FFD\u7565\u89C6\u89D2\u7528\u8BCD\u5DEE\u5F02\uFF09\u3002',
        '8. \u4E00\u6B21\u6700\u591A\u8FD4\u56DE 1 \u6761\u3002\u4E0D\u786E\u5B9A\u5C31\u4E0D\u8981\u8FD4\u56DE\u3002',
        '\u53CD\u4F8B\uFF08\u8FD9\u4E9B\u90FD\u4E0D\u5E94\u63D0\u53D6\uFF09\uFF1A',
        '- "\u4ECA\u5929\u597D\u7D2F\u554A" \u2192 \u4E0D\u63D0\u53D6',
        '- "\u4F60\u89C9\u5F97\u5462" \u2192 \u4E0D\u63D0\u53D6',
        '- "\u521A\u5403\u5B8C\u706B\u9505" \u2192 \u4E0D\u63D0\u53D6\uFF08\u4E00\u6B21\u6027\u4E8B\u4EF6\uFF09',
        '- "\u8FD9\u4E2A\u7535\u5F71\u633A\u597D\u770B" \u2192 \u4E0D\u63D0\u53D6\uFF08\u5BF9\u8BDD\u9898\u7684\u8BC4\u4EF7\uFF0C\u4E0D\u662F\u5BF9\u5BF9\u65B9\u7684\u957F\u671F\u63CF\u8FF0\uFF09',
        '- "\u6211\u4E00\u822C\u665A\u4E0A\u5341\u4E00\u70B9\u540E\u624D\u56DE\u6D88\u606F" \u2192 \u53EF\u4EE5\u63D0\u53D6\uFF0C\u5199\u6210\u300C\u4F60\u8BF4\u8FC7\u4F60\u901A\u5E38\u5341\u4E00\u70B9\u540E\u624D\u56DE\u6D88\u606F\u300D'
      ].join("\n");
      const existing = memoriesFor(roleId);
      const user = `\u5DF2\u6709\u8BB0\u5FC6\uFF1A
${existing.map((m) => `- ${m.type || ""}\uFF1A${m.text}`).join("\n") || "\u65E0"}

\u7528\u6237\u8FD1\u671F\u8BF4\u8FC7\u7684\u8BDD\uFF1A
${userText || ""}`;
      const res = await chatCompletion({
        baseUrl: ready.baseUrl,
        apiKey: ready.apiKey,
        model: ready.model,
        temperature: 0.25,
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
        timeoutMs: 6e4
      });
      let parsed;
      try {
        parsed = parseJsonLoose(res.content);
      } catch {
        return;
      }
      const list = Array.isArray(parsed) ? parsed : parsed?.memories || [];
      const pools = existing.slice();
      let kept = 0;
      for (const m of list.slice(0, 5)) {
        const t = String(m?.text || "").trim();
        if (!t) continue;
        if (pools.some((e) => isSameMemory(e.text, t))) continue;
        const item = addMemory(roleId, m.type || "\u504F\u597D", t);
        if (item) pools.push(item);
        if (++kept >= cfg.maxItems) break;
      }
      if (res.usage.input || res.usage.output) recordUsage({ roleId, model: ready.model, input: res.usage.input, output: res.usage.output, turns: 0, kind: "memory" });
    } catch (e) {
    }
  }
  function decoratePartnerReply(text) {
    const st = db.data.settings.chat;
    const stickerPool = stickerCards().filter((c) => c.image);
    const emojiPool = emojiCards().filter((c) => String(c.text || "").trim());
    const shouldSticker = stickerPool.length > 0 && Math.random() < 0.2;
    const shouldEmoji = emojiPool.length > 0 && Math.random() < 0.2;
    let finalText = text;
    let separateEmoji = null;
    if (shouldEmoji) {
      const emoji = pick(emojiPool).text;
      if (st.emojiMixEnabled !== false) {
        finalText = Math.random() < 0.5 ? `${emoji} ${finalText}` : `${finalText} ${emoji}`;
      } else {
        separateEmoji = emoji;
      }
    }
    const sticker = shouldSticker ? pick(stickerPool) : null;
    return { text: finalText, separateEmoji, sticker };
  }
  function addPartnerReplyExtras(roleId, deco, baseAt, meta) {
    if (deco.separateEmoji) {
      const emojiMsg = addMessage({ roleId, from: "ta", kind: "emoji", text: deco.separateEmoji, at: baseAt + 1, status: null, read: true, meta });
      emitMsg(emojiMsg);
    }
    if (deco.sticker) {
      const stickerMsg = addMessage({ roleId, from: "ta", kind: "sticker", text: deco.sticker.text || "\u8868\u60C5\u5305", image: deco.sticker.image, at: baseAt + 2, status: null, read: true, meta });
      emitMsg(stickerMsg);
    }
  }
  function pushCardReplyMessages(roleId, job, meta = null) {
    const count = clamp(Number(job.payload.replyCount) || 1, 1, 3);
    let sent = 0;
    for (let i = 0; i < count; i++) {
      const n = randInt(clamp(Number(job.payload.cardMin) || 1, 1, 6), clamp(Number(job.payload.cardMax) || 2, 1, 6));
      const text = cardText(n);
      if (!text) continue;
      const deco = decoratePartnerReply(text);
      const at = now() + i * randInt(400, 1e3);
      const ta = addMessage({ roleId, from: "ta", text: deco.text, at, status: null, read: true, meta });
      emitMsg(ta);
      addPartnerReplyExtras(roleId, deco, at, meta);
      addWordBank(roleId, text);
      sent++;
    }
    return sent;
  }
  async function processChatJob(job) {
    const roleId = job.roleId;
    const role = roleById(roleId);
    if (!role) {
      job.status = "failed";
      save();
      return;
    }
    const msg = getMessage(job.payload.messageId);
    const proactive = !!job.payload.proactive;
    const messageMeta = proactive ? { proactive: true, planId: job.payload.planId || null } : null;
    if (proactive && !db.data.settings.chat.proactive) {
      job.status = "done";
      job.doneAt = now();
      save();
      return;
    }
    const runId = uid("run");
    job.runId = runId;
    processingRoles.add(roleId);
    activeJobs.add(job.id);
    job.status = "running";
    save();
    updateTyping();
    let mode = job.payload.mode === "cards" ? "cards" : "ai";
    let ready = null;
    let aiTried = false;
    try {
      if (!proactive && Math.random() < 0.03) {
        const pokeCards = actionCards();
        if (pokeCards.length) {
          const poke = pick(pokeCards);
          const back2 = addMessage({ roleId, from: "ta", kind: "action", text: poke.text, status: null, read: true });
          emitMsg(back2);
          if (job.payload.retryOf) updateFailure(job.payload.retryOf, { status: "resolved", resolvedAt: now() });
          job.status = "done";
          job.doneAt = now();
          save();
          return;
        }
      }
      if (mode === "ai") {
        ready = chatConfigReady();
        if (!ready.ok) {
          refreshAiConfigReminder();
          mode = "cards";
          job.payload.mode = "cards";
        }
      }
      if (mode === "cards") {
        if (!mainCards().length) {
          if (proactive) {
            job.status = "done";
            job.doneAt = now();
            save();
            return;
          }
          const ev = addSystemEvent(roleId, "no_cards", { reason: "\u65E0\u5B57\u5361 \xB7 \u4E3B\u5B57\u5361\u4E3A\u7A7A\u6216\u5168\u90E8\u4E0D\u53EF\u7528" });
          emitMsg(ev);
          save();
          job.status = "failed";
          return;
        }
        const sent = pushCardReplyMessages(roleId, job, messageMeta);
        if (proactive && !sent) {
          job.status = "done";
          job.doneAt = now();
          save();
          return;
        }
        if (job.payload.retryOf) updateFailure(job.payload.retryOf, { status: "resolved", resolvedAt: now() });
        job.status = "done";
        job.doneAt = now();
        save();
        return;
      }
      const messages = buildChatMessages(roleId, msg, job.payload.replyCount, { proactive });
      const aiRole = db.data.ai.roles?.[roleId] || {};
      aiTried = true;
      const res = await chatCompletion({
        baseUrl: ready.baseUrl,
        apiKey: ready.apiKey,
        model: ready.model,
        messages,
        temperature: typeof aiRole.temperature === "number" ? aiRole.temperature : 0.7,
        timeoutMs: 45e3
      });
      const replies = extractReplies(res.content, clamp(Number(job.payload.replyCount) || 1, 1, 3));
      if (!replies.length) throw new AiError("\u6A21\u578B\u6CA1\u6709\u751F\u6210\u6709\u6548\u56DE\u590D", { detail: res.content.slice(0, 300), code: "EMPTY" });
      if (job.runId !== runId) return;
      if (proactive && !db.data.settings.chat.proactive) {
        job.status = "done";
        job.doneAt = now();
        save();
        return;
      }
      replies.forEach((text, i) => {
        const deco = decoratePartnerReply(text);
        const at = now() + i * randInt(400, 900);
        const ta = addMessage({ roleId, from: "ta", text: deco.text, at, status: null, read: true, meta: messageMeta });
        emitMsg(ta);
        addPartnerReplyExtras(roleId, deco, at, messageMeta);
      });
      if (res.usage.input || res.usage.output) {
        recordUsage({ roleId, model: ready.model, input: res.usage.input, output: res.usage.output, turns: 1, kind: "chat" });
      }
      if (job.payload.retryOf) updateFailure(job.payload.retryOf, { status: "resolved", resolvedAt: now() });
      job.status = "done";
      job.doneAt = now();
      save();
    } catch (e) {
      if (job.runId !== runId) return;
      if (proactive) {
        if (!db.data.settings.chat.proactive) {
          job.status = "done";
          job.doneAt = now();
          save();
          return;
        }
        if (aiTried && mainCards().length) {
          const sent = pushCardReplyMessages(roleId, job, messageMeta);
          if (sent) {
            job.status = "done";
            job.doneAt = now();
            save();
            return;
          }
        }
        job.status = "done";
        job.doneAt = now();
        save();
        return;
      }
      const reason = failReason(e);
      const ready2 = chatConfigReady();
      createChatFailure(roleId, msg, reason, e instanceof AiError ? e.detail || "" : String(e?.message || e), ready2.model || "", job.payload);
      job.status = "failed";
      job.doneAt = now();
      save();
    } finally {
      if (job.runId === runId) {
        activeJobs.delete(job.id);
        processingRoles.delete(roleId);
        updateTyping();
      }
    }
  }
  var JOB_HARD_TIMEOUT = 5e4;
  async function processChatJobSafe(job) {
    let timerId = null;
    const timeout = new Promise((resolve) => {
      timerId = setTimeout(() => resolve("timeout"), JOB_HARD_TIMEOUT);
    });
    const work = processChatJob(job).then(() => "ok").catch((e) => {
      console.warn("processChatJob", e);
      return "ok";
    });
    const result = await Promise.race([work, timeout]);
    clearTimeout(timerId);
    if (result !== "timeout") {
      try {
        countMemoryRound(job);
      } catch (e) {
        console.warn("countMemoryRound", e);
      }
      return;
    }
    console.warn("\u56DE\u590D\u4EFB\u52A1\u8D85\u8FC7\u786C\u8D85\u65F6\uFF0C\u5F3A\u5236\u6536\u5C3E", job.id);
    job.runId = "aborted:" + now();
    if (job.status !== "running") return;
    job.status = "failed";
    job.doneAt = now();
    processingRoles.delete(job.roleId);
    activeJobs.delete(job.id);
    if (job.payload?.proactive) {
      if (db.data.settings.chat.proactive && mainCards().length) {
        db.data.jobs.push({
          id: uid("job"),
          type: "chat_reply",
          roleId: job.roleId,
          dueAt: now() + 300,
          status: "pending",
          createdAt: now(),
          payload: { ...job.payload || {}, mode: "cards", proactive: true, retryOf: null }
        });
      }
    } else {
      createChatFailure(
        job.roleId,
        getMessage(job.payload?.messageId),
        CHAT_FAILURE_REASONS.TIMEOUT,
        `\u5904\u7406\u8D85\u8FC7 ${Math.round(JOB_HARD_TIMEOUT / 1e3)} \u79D2\u4ECD\u672A\u8FD4\u56DE`,
        "",
        job.payload
      );
    }
    save();
    updateTyping();
  }
  function retryFailure(id) {
    const f = db.data.ai.failures.find((x) => x.id === id);
    if (!f) return false;
    const msg = f.messageId ? getMessage(f.messageId) : null;
    if (!msg) return false;
    const st = db.data.settings.chat;
    const payload = { ...f.payload || {}, messageId: msg.id, mode: "ai", retryOf: f.id };
    if (!payload.replyCount) payload.replyCount = resolveReplyCount(st.replyCount);
    if (!payload.cardMin) payload.cardMin = clamp(Number(st.cardMin) || 1, 1, 6);
    if (!payload.cardMax) payload.cardMax = clamp(Number(st.cardMax) || 2, 1, 6);
    const job = { id: uid("job"), type: "chat_reply", roleId: f.roleId, dueAt: now() + 300, status: "pending", createdAt: now(), payload: { ...payload, messageId: msg.id } };
    db.data.jobs.push(job);
    f.status = "retrying";
    save();
    tick();
    return true;
  }
  function addJob(job) {
    db.data.jobs.push(job);
  }
  function hasPending(pred) {
    return db.data.jobs.some((j) => j.status === "pending" && pred(j));
  }
  function hasBoardJob(pred) {
    return db.data.jobs.some((j) => (j.type === "board_daily" || j.type === "board_plan") && pred(j));
  }
  function ensureBoardJobs(force = false) {
    if (!force && now() - lastBoardEnsure < 15e3) return;
    lastBoardEnsure = now();
    const st = db.data.settings.board;
    const date = ymd(/* @__PURE__ */ new Date());
    let changed = false;
    db.data.roles.forEach((role) => {
      const roleId = role.id;
      const dailyExists = db.data.board.entries.some((e) => e.roleId === roleId && e.date === date && e.source === "daily");
      if (!dailyExists && !hasBoardJob((j) => j.type === "board_daily" && j.roleId === roleId && j.payload?.date === date)) {
        let dueAt = (() => {
          const [h, m] = String(st.dailyTime || "21:30").split(":").map(Number);
          const d = /* @__PURE__ */ new Date();
          d.setHours(h, m, 0, 0);
          return d.getTime();
        })();
        if (dueAt < now()) dueAt = now() + 700;
        addJob({ id: uid("job"), type: "board_daily", roleId, dueAt, status: "pending", createdAt: now(), payload: { roleId, date, source: "daily" } });
        changed = true;
      }
      if (st.proactiveExtra) {
        (st.plans || []).forEach((plan) => {
          const planExists = db.data.board.entries.some((e) => e.roleId === roleId && e.date === date && e.source === "plan" && e.planId === plan.id);
          const planPending = hasBoardJob((j) => j.type === "board_plan" && j.roleId === roleId && j.payload?.date === date && j.payload?.planId === plan.id);
          if (!planExists && !planPending) {
            const count = randInt(1, clamp(Number(plan.maxCount) || 1, 1, 3));
            const [sh, sm] = String(plan.start || "09:00").split(":").map(Number);
            const [eh, em] = String(plan.end || "10:00").split(":").map(Number);
            const start2 = /* @__PURE__ */ new Date();
            start2.setHours(sh, sm, 0, 0);
            const end = /* @__PURE__ */ new Date();
            end.setHours(eh, em, 0, 0);
            if (end <= start2) end.setTime(start2.getTime() + 6e4);
            for (let i = 0; i < count; i++) {
              let dueAt = rand(start2.getTime(), end.getTime());
              if (dueAt < now()) dueAt = now() + 900 + i * 1300;
              addJob({ id: uid("job"), type: "board_plan", roleId, dueAt, status: "pending", createdAt: now(), payload: { roleId, date, source: "plan", planId: plan.id } });
            }
            changed = true;
          }
        });
      }
    });
    if (changed) save();
  }
  function autoUpdateRoleStatus(roleId, date) {
    const role = roleById(roleId);
    if (!role || role.statusAutoDate && role.statusAutoDate >= date) return null;
    role.statusAutoDate = date;
    const pool = wordCards("status").filter((c) => String(c.text || "").trim());
    if (!pool.length) {
      save();
      return null;
    }
    const card = pick(pool);
    setRoleStatus(roleId, card.id);
    bus.emit("role:status", role);
    return card;
  }
  function processBoardJob(job) {
    const roleId = job.roleId;
    const role = roleById(roleId);
    if (!role) {
      job.status = "failed";
      return;
    }
    const st = db.data.settings.board;
    const p = job.payload || {};
    if (p.source === "plan") {
      const plan = (st.plans || []).find((x) => x.id === p.planId);
      if (!plan) {
        job.status = "done";
        return;
      }
      if (!st.proactiveExtra) {
        job.status = "done";
        return;
      }
    }
    const date = p.date || ymd(/* @__PURE__ */ new Date());
    if (job.type === "board_daily") autoUpdateRoleStatus(roleId, date);
    if (!mainCards().length) {
      job.status = "failed";
      return;
    }
    const n = randInt(clamp(Number(st.cardMin) || 1, 1, 20), clamp(Number(st.cardMax) || 3, 1, 20));
    const text = cardText(n);
    if (!text) {
      job.status = "failed";
      return;
    }
    const time = p.source === "daily" ? String(st.dailyTime || "21:30") : hm(new Date(job.dueAt || Date.now()));
    const entry = addBoardEntry({
      roleId,
      author: roleId,
      text,
      images: [],
      date,
      time,
      at: (/* @__PURE__ */ new Date(date + "T" + time + ":00")).getTime(),
      source: p.source || "daily",
      planId: p.planId || null
    });
    bus.emit("board:new", entry);
    job.status = "done";
    job.doneAt = now();
    save();
  }
  function sendLetter({ roleId = db.data.activeRoleId, title = "", body = "", images = [], sign = "", replyToId = null } = {}) {
    const role = roleById(roleId);
    if (!role) return null;
    const st = db.data.settings.letter;
    const letter = addLetter({
      roleId,
      direction: "out",
      title: String(title || "").trim() || "\u65E0\u9898",
      body: String(body || "").trim(),
      images: Array.isArray(images) ? images : [],
      sign: sign || db.data.profile.name,
      replyToId,
      source: "user"
    });
    const waitHours = clamp(rand(Number(st.waitMin) || 4, Number(st.waitMax) || 12), 4, 24);
    const job = {
      id: uid("job"),
      type: "letter_reply",
      roleId,
      dueAt: now() + waitHours * 36e5,
      status: "pending",
      createdAt: now(),
      payload: { roleId, letterId: letter.id, cardMin: clamp(Number(st.cardMin) || 2, 1, 20), cardMax: clamp(Number(st.cardMax) || 4, 1, 20) }
    };
    db.data.jobs.push(job);
    save();
    bus.emit("letter:new", letter);
    return letter;
  }
  function addProactiveJob(roleId) {
    const st = db.data.settings.letter;
    if (!st.proactive) return;
    if (hasPending((j) => j.type === "letter_proactive" && j.roleId === roleId)) return;
    const days = clamp(Number(st.interval) || 3, 1, 30);
    addJob({ id: uid("job"), type: "letter_proactive", roleId, dueAt: now() + days * 864e5, status: "pending", createdAt: now(), payload: { roleId } });
  }
  function ensureLetterJobs() {
    db.data.roles.forEach((role) => {
      if (db.data.settings.letter.proactive) addProactiveJob(role.id);
    });
  }
  function deliverReplyLetter(job) {
    const original = getLetter(job.payload?.letterId);
    if (!original) {
      job.status = "done";
      return;
    }
    const role = roleById(job.roleId);
    if (!role || !mainCards().length) {
      job.status = "failed";
      return;
    }
    const n = randInt(clamp(Number(job.payload.cardMin) || 2, 1, 20), clamp(Number(job.payload.cardMax) || 4, 1, 20));
    const body = composeLetterBody(n);
    if (!body) {
      job.status = "failed";
      return;
    }
    const letter = addLetter({
      roleId: job.roleId,
      direction: "in",
      title: "Re: " + (original.title || "\u4F60\u7684\u6765\u4FE1"),
      body,
      images: [],
      sign: role.name,
      replyToId: original.id,
      source: "reply"
    });
    bus.emit("letter:new", letter);
    job.status = "done";
    job.doneAt = now();
    save();
  }
  function deliverProactiveLetter(job) {
    const st = db.data.settings.letter;
    if (!st.proactive) {
      job.status = "done";
      return;
    }
    const role = roleById(job.roleId);
    if (!role || !mainCards().length) {
      job.status = "done";
      return;
    }
    const n = randInt(clamp(Number(st.cardMin) || 2, 1, 20), clamp(Number(st.cardMax) || 4, 1, 20));
    const body = composeLetterBody(n);
    if (body) {
      const letter = addLetter({ roleId: job.roleId, direction: "in", title: pick(LETTER_TITLES), body, images: [], sign: role.name, source: "proactive" });
      bus.emit("letter:new", letter);
    }
    job.status = "done";
    job.doneAt = now();
    addProactiveJob(job.roleId);
    save();
  }
  function onSettingsChanged() {
    if (!db.data.settings.board.proactiveExtra) {
      db.data.jobs = db.data.jobs.filter((j) => !(j.type === "board_plan" && j.status === "pending"));
    }
    if (!db.data.settings.letter.proactive) {
      db.data.jobs = db.data.jobs.filter((j) => !(j.type === "letter_proactive" && j.status === "pending"));
    }
    lastBoardEnsure = 0;
    ensureBoardJobs(true);
    ensureLetterJobs();
    ensureChatProactiveJobs();
    save();
    tick();
  }
  function refreshBoardPlanJobs() {
    db.data.jobs = db.data.jobs.filter((j) => !(j.type === "board_plan" && j.status === "pending"));
    lastBoardEnsure = 0;
    ensureBoardJobs(true);
    save();
    tick();
  }
  function refreshLetterProactiveJobs() {
    db.data.jobs = db.data.jobs.filter((j) => !(j.type === "letter_proactive" && j.status === "pending"));
    ensureLetterJobs();
    save();
    tick();
  }
  function chatProactiveIntervalMs() {
    return clamp(Number(db.data.settings.chat.proactiveInterval) || 300, 1, 7200) * 1e3;
  }
  function chatProactiveTime(v) {
    const m = String(v || "").match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return -1;
    const h = Number(m[1]), min = Number(m[2]);
    if (h < 0 || h > 23 || min < 0 || min > 59) return -1;
    return h * 60 + min;
  }
  function validChatProactivePlans() {
    return (Array.isArray(db.data.settings.chat.proactivePlans) ? db.data.settings.chat.proactivePlans : []).filter((p) => {
      if (!p || typeof p !== "object") return false;
      const start2 = chatProactiveTime(p.start), end = chatProactiveTime(p.end);
      return start2 >= 0 && end > start2;
    });
  }
  function activeChatProactivePlan(planList, nowMs2) {
    if (!planList.length) return null;
    const d = new Date(nowMs2);
    const minutes = d.getHours() * 60 + d.getMinutes();
    return planList.find((p) => {
      const start2 = chatProactiveTime(p.start), end = chatProactiveTime(p.end);
      return minutes >= start2 && minutes < end;
    }) || null;
  }
  function chatProactiveSourceMode() {
    if (db.data.ai.chat.enabled) {
      if (chatConfigReady().ok) return "ai";
      refreshAiConfigReminder();
    }
    return "cards";
  }
  function chatProactiveSourceAvailable(mode) {
    return mode === "ai" || mainCards().length > 0;
  }
  function hasProactiveChatPending() {
    return db.data.jobs.some((j) => j.type === "chat_reply" && j.payload?.proactive && (j.status === "pending" || j.status === "running"));
  }
  function addProactiveChatReplyJob(roleId, mode, planId = null) {
    const st = db.data.settings.chat;
    const job = {
      id: uid("job"),
      type: "chat_reply",
      roleId,
      dueAt: now() + 200,
      status: "pending",
      createdAt: now(),
      payload: {
        messageId: null,
        proactive: true,
        planId: planId || null,
        mode,
        replyCount: resolveReplyCount(st.replyCount),
        cardMin: clamp(Number(st.cardMin) || 1, 1, 6),
        cardMax: clamp(Number(st.cardMax) || 2, 1, 6),
        waitSeconds: 0,
        quoteId: null
      }
    };
    addJob(job);
    save();
    bus.emit("job:new", job);
    return job;
  }
  function addChatProactiveCheck() {
    const job = {
      id: uid("job"),
      type: "chat_proactive_check",
      roleId: db.data.activeRoleId || null,
      dueAt: now() + chatProactiveIntervalMs(),
      status: "pending",
      createdAt: now(),
      payload: {}
    };
    addJob(job);
    save();
    return job;
  }
  function ensureChatProactiveJobs() {
    const st = db.data.settings.chat;
    if (!st.proactive) {
      const before = db.data.jobs.length;
      db.data.jobs = db.data.jobs.filter((j) => !(j.type === "chat_proactive_check" && j.status === "pending" || j.type === "chat_reply" && j.status === "pending" && j.payload?.proactive));
      if (db.data.jobs.length !== before) save();
      return;
    }
    if (db.data.jobs.some((j) => j.type === "chat_proactive_check" && (j.status === "pending" || j.status === "running"))) return;
    addChatProactiveCheck();
  }
  function refreshChatProactiveJobs() {
    const st = db.data.settings.chat;
    db.data.jobs = db.data.jobs.filter((j) => !(j.type === "chat_proactive_check" && j.status === "pending"));
    if (!st.proactive) {
      db.data.jobs = db.data.jobs.filter((j) => !(j.type === "chat_reply" && j.status === "pending" && j.payload?.proactive));
      save();
    } else {
      ensureChatProactiveJobs();
    }
    tick();
  }
  function processChatProactiveCheck(job) {
    const st = db.data.settings.chat;
    try {
      if (st.proactive) {
        const role = activeRole();
        if (role && !hasProactiveChatPending()) {
          const plans = validChatProactivePlans();
          const ts2 = now();
          const plan = activeChatProactivePlan(plans, ts2);
          if (plan) {
            const mode = chatProactiveSourceMode();
            if (chatProactiveSourceAvailable(mode)) addProactiveChatReplyJob(role.id, mode, plan.id);
          } else if (Math.random() < 0.03) {
            const mode = chatProactiveSourceMode();
            if (chatProactiveSourceAvailable(mode)) addProactiveChatReplyJob(role.id, mode, null);
          }
        }
      }
    } finally {
      job.status = "done";
      job.doneAt = now();
      if (st.proactive) addChatProactiveCheck();
      save();
    }
  }
  function updateTyping() {
    const enabled = db.data?.settings?.chat?.typing !== false;
    const roleIds = new Set(db.data.roles.map((r) => r.id));
    const t = now();
    roleIds.forEach((roleId) => {
      const imminent = enabled && db.data.jobs.some((j) => {
        if (j.type !== "chat_reply" || j.roleId !== roleId || j.status !== "pending") return false;
        if (t - Number(j.createdAt || t) >= 12e4) return false;
        const due = Number(j.dueAt || 0);
        return due - t <= 3e3;
      });
      const on = imminent || (enabled && processingRoles.has(roleId));
      if (typingState[roleId] !== on) {
        typingState[roleId] = on;
        bus.emit("typing", { roleId, on });
      }
    });
  }
  function processBoardOrLetter(job) {
    try {
      if (job.type === "board_daily" || job.type === "board_plan") processBoardJob(job);
      else if (job.type === "letter_reply") deliverReplyLetter(job);
      else if (job.type === "letter_proactive") deliverProactiveLetter(job);
      else if (job.type === "chat_proactive_check") processChatProactiveCheck(job);
      else job.status = "done";
    } catch (e) {
      console.warn("job error", job.type, e);
      job.status = "failed";
      job.error = String(e?.message || e);
    }
  }
  function markAlive(force = false) {
    const t = now();
    if (!force && t - lastAliveMarked < 1e4) return;
    lastAliveMarked = t;
    try {
      localStorage.setItem(ALIVE_KEY, String(t));
    } catch (e) {
    }
  }
  function readLastAlive() {
    try {
      return Number(localStorage.getItem(ALIVE_KEY)) || 0;
    } catch (e) {
      return 0;
    }
  }
  function reconcileFrozenGap(fromMs, toMs) {
    if (!db.data || !Array.isArray(db.data.jobs)) return;
    let dropped = 0, rearmed = 0, kept = 0;
    db.data.jobs.forEach((job) => {
      if (job.status !== "pending") return;
      const due = Number(job.dueAt || 0);
      if (!due || due > toMs) return;
      if (job.type === "chat_reply") {
        if (job.payload && job.payload.proactive) {
          job.status = "expired";
          job.doneAt = toMs;
          job.reason = "offline";
          dropped++;
        } else {
          const wait = clamp(Number(job.payload && job.payload.waitSeconds) || rand(5, 20), 5, 600);
          job.dueAt = toMs + wait * 1e3;
          job.createdAt = toMs;
          rearmed++;
        }
      } else if (job.type === "chat_proactive_check") {
        job.dueAt = toMs + 2e3;
        rearmed++;
      } else {
        kept++;
      }
    });
    if (dropped || rearmed) save();
    if (dropped || rearmed || kept) {
      console.log(`[resume] \u79BB\u7EBF\u7EA6 ${Math.round((toMs - fromMs) / 1e3)}s\uFF1A\u91CD\u6574 ${rearmed} \u6761\uFF0C\u4F5C\u5E9F ${dropped} \u6761\uFF0C\u7167\u5E38\u8865\u6295 ${kept} \u6761`);
    }
  }
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") markAlive(true);
    });
    window.addEventListener("pagehide", () => markAlive(true));
  }
  async function tick() {
    if (ticking) {
      if (now() - tickingSince < 12e4) return;
      console.warn("engine tick \u5361\u4F4F\u8D85\u8FC7 120 \u79D2\uFF0C\u5F3A\u5236\u590D\u4F4D");
      ticking = false;
      activeJobs.clear();
      processingRoles.clear();
      let revived = 0;
      db.data.jobs.forEach((j) => {
        if (j.status === "running" && j.type === "chat_reply") {
          j.status = "pending";
          j.dueAt = now() + 800;
          revived++;
        }
      });
      if (revived) {
        save();
        console.warn(`\u590D\u4F4D ${revived} \u4E2A\u5361\u4F4F\u7684\u56DE\u590D\u4EFB\u52A1`);
      }
    }
    ticking = true;
    tickingSince = now();
    const tickAt = now();
    const gap = lastTickAt ? tickAt - lastTickAt : 0;
    lastTickAt = tickAt;
    if (gap > FREEZE_GAP_MS) reconcileFrozenGap(tickAt - gap, tickAt);
    markAlive();
    try {
      ensureBoardJobs();
      ensureLetterJobs();
      ensureChatProactiveJobs();
      updateTyping();
      const due = db.data.jobs.filter((j) => j.status === "pending" && j.dueAt <= now()).sort((a, b) => a.dueAt - b.dueAt).slice(0, 20);
      for (const job of due) {
        if (job.status !== "pending") continue;
        if (job.type === "chat_reply") {
          await processChatJobSafe(job);
        } else {
          processBoardOrLetter(job);
        }
        save();
      }
      updateTyping();
    } finally {
      ticking = false;
    }
  }
  function bootEngine() {
    if (booted2) return;
    booted2 = true;
    lastTickAt = readLastAlive();
    let revived = 0;
    db.data.jobs.forEach((j) => {
      if (j.status === "running") {
        j.status = "pending";
        revived++;
      }
    });
    if (revived) {
      console.warn(`\u6062\u590D ${revived} \u4E2A\u5361\u4F4F\u7684\u56DE\u590D\u4EFB\u52A1`);
      save();
    }
    ensureBoardJobs(true);
    ensureLetterJobs();
    ensureChatProactiveJobs();
    updateTyping();
    tick();
    timer = setInterval(() => {
      tick().catch((e) => console.warn("engine tick", e));
    }, 1500);
  }
  function fastForward(minutes = 0) {
    if (!minutes) return;
    const delta = minutes * 6e4;
    db.data.jobs.forEach((job) => {
      if (job.status === "pending") {
        job.dueAt -= delta;
        if (job.dueAt < now()) job.dueAt = now() + 100;
      }
    });
    save();
    tick();
  }
  function getTyping(roleId = db.data.activeRoleId) {
    return !!typingState[roleId];
  }

  // clip-pwa-2.2/js/v2/shell.js
  init_ui();
  init_icons();
  init_util();

  // clip-pwa-2.2/js/v2/data.js
  init_util();
  init_ui();
  function filename(prefix = "\u5939\u5B50\u5907\u4EFD") {
    const d = /* @__PURE__ */ new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${prefix}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`;
  }
  function recordFailure(message, name, text, s, url) {
    const record = { at: Date.now(), filename: name, size: new Blob([text]).size, status: "error", error: message, path: s.path || "/", url };
    s.backupRecords = [record, ...s.backupRecords || []].slice(0, 8);
    db.data.settings.sidebar.lastBackupResult = "error";
    save();
  }
  function exportSnapshotFile(scopes = SCOPES.map((s) => s[0])) {
    const snap = exportData(scopes);
    download(filename("\u5939\u5B50\u5907\u4EFD"), JSON.stringify(snap, null, 2));
    toast("\u5DF2\u751F\u6210\u672C\u5730\u5907\u4EFD\u6587\u4EF6", { ic: "download" });
    return snap;
  }
  async function backupToWebdav() {
    const s = db.data.settings.data;
    const w = s.webdav || {};
    if (!w.url) throw new Error("\u8FD8\u6CA1\u6709\u586B\u5199 WebDAV \u5730\u5740");
    const pass = getWebdavPass();
    const snap = exportData(SCOPES.map((sc) => sc[0]));
    const text = JSON.stringify(snap);
    const name = filename("backup");
    const base = String(w.url).replace(/\/+$/, "");
    const path = String(w.path || "/").replace(/^\/?/, "/").replace(/\/?$/, "/");
    const url = base + path + name;
    const auth = "Basic " + btoa(unescape(encodeURIComponent(`${w.user || ""}:${pass || ""}`)));
    let res;
    try {
      res = await fetch(url, { method: "PUT", headers: { "Content-Type": "application/json", "Authorization": auth }, body: text });
    } catch (e) {
      recordFailure("\u7F51\u7EDC\u8FDE\u63A5\u5931\u8D25\uFF0C\u6216 WebDAV \u670D\u52A1\u4E0D\u5141\u8BB8\u8DE8\u57DF\u8BF7\u6C42", name, text, s, url);
      throw new Error("\u7F51\u7EDC\u8FDE\u63A5\u5931\u8D25\uFF0C\u6216 WebDAV \u670D\u52A1\u4E0D\u5141\u8BB8\u8DE8\u57DF\u8BF7\u6C42");
    }
    if (!res.ok) {
      recordFailure(`WebDAV \u8FD4\u56DE HTTP ${res.status}`, name, text, s, url);
      throw new Error(`WebDAV \u8FD4\u56DE HTTP ${res.status}`);
    }
    const record = { at: Date.now(), filename: name, size: new Blob([text]).size, status: "ok", path, url };
    s.backupRecords = [record, ...s.backupRecords || []].slice(0, 8);
    db.data.settings.sidebar.lastBackupAt = Date.now();
    db.data.settings.sidebar.lastBackupResult = "ok";
    s.reminder.lastAt = Date.now();
    save();
    toast("\u5DF2\u5907\u4EFD\u5230 WebDAV", { ic: "cloud" });
    return record;
  }
  async function zipEntries(file) {
    const buf = new Uint8Array(await file.arrayBuffer());
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    const u16 = (o) => dv.getUint16(o, true);
    const u32 = (o) => dv.getUint32(o, true);
    let eocd = -1;
    const min = Math.max(0, buf.length - 22 - 65536);
    for (let i = buf.length - 22; i >= min; i--) {
      if (u32(i) === 101010256) {
        eocd = i;
        break;
      }
    }
    if (eocd < 0) throw new Error("\u4E0D\u662F\u6709\u6548\u7684 ZIP \u6587\u4EF6");
    const total = u16(eocd + 10);
    const td = new TextDecoder("utf-8");
    const entries = [];
    let off = u32(eocd + 16);
    for (let i = 0; i < total; i++) {
      if (u32(off) !== 33639248) throw new Error("ZIP \u76EE\u5F55\u635F\u574F");
      const method = u16(off + 10);
      const csize = u32(off + 20);
      const nameLen = u16(off + 28);
      const extraLen = u16(off + 30);
      const commentLen = u16(off + 32);
      const local = u32(off + 42);
      const name = td.decode(buf.subarray(off + 46, off + 46 + nameLen));
      entries.push({ name, isDir: name.endsWith("/"), method, csize, local });
      off += 46 + nameLen + extraLen + commentLen;
    }
    for (const e of entries) {
      e.bytes = async () => {
        if (u32(e.local) !== 67324752) throw new Error("ZIP \u672C\u5730\u5934\u635F\u574F");
        const n = u16(e.local + 26);
        const x = u16(e.local + 28);
        const start2 = e.local + 30 + n + x;
        const raw = buf.subarray(start2, start2 + e.csize);
        if (e.method === 0) return raw;
        if (e.method === 8) {
          const ds = new DecompressionStream("deflate-raw");
          const stream = new Blob([raw]).stream().pipeThrough(ds);
          return new Uint8Array(await new Response(stream).arrayBuffer());
        }
        throw new Error(`\u4E0D\u652F\u6301\u7684\u538B\u7F29\u65B9\u5F0F ${e.method}`);
      };
      e.text = async () => td.decode(await e.bytes());
    }
    return entries;
  }
  async function findBackupJson(entries) {
    const files = entries.filter((e) => !e.isDir && !/__MACOSX/.test(e.name) && /\.json$/i.test(e.name));
    files.sort((a, b) => {
      const score = (n) => /(^|\/)data\.json$/i.test(n) ? 0 : /backup/i.test(n) ? 1 : /export/i.test(n) ? 2 : 3;
      return score(a.name) - score(b.name) || a.name.length - b.name.length;
    });
    if (!files.length) throw new Error("\u538B\u7F29\u5305\u91CC\u6CA1\u6709 JSON \u6587\u4EF6");
    for (const e of files) {
      try {
        const obj = JSON.parse(String(await e.text()).replace(/^\uFEFF/, ""));
        if (obj && (obj.data || obj.messages || obj.letters || obj.board || obj.wordCards || obj.version != null || isLegacyChatBackup(obj))) return obj;
      } catch (err) {
      }
    }
    throw new Error("\u538B\u7F29\u5305\u91CC\u7684 JSON \u4E0D\u662F\u53EF\u8BC6\u522B\u7684\u5907\u4EFD" + (files.length ? "\uFF08" + files.slice(0, 3).map((e) => e.name).join("\u3001") + "\uFF09" : ""));
  }
  async function blobToDataURL(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(new Error("\u8BFB\u53D6\u56FE\u7247\u5931\u8D25"));
      r.readAsDataURL(blob);
    });
  }
  function mimeForImage(name) {
    const m = name.match(/\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i);
    if (!m) return "application/octet-stream";
    return { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", bmp: "image/bmp", avif: "image/avif" }[m[1].toLowerCase()];
  }
  async function resolveZipImages(obj, entries) {
    const ext = /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i;
    const map = /* @__PURE__ */ new Map();
    const baseMap = /* @__PURE__ */ new Map();
    for (const e of entries) {
      if (e.isDir || !ext.test(e.name)) continue;
      map.set(e.name, e);
      const base = e.name.split("/").pop();
      if (!baseMap.has(base)) baseMap.set(base, e);
    }
    if (!map.size) return obj;
    const resolve = async (s) => {
      if (typeof s !== "string") return s;
      if (/^(data:|https?:|blob:)/i.test(s)) return s;
      const hit = map.get(s) || baseMap.get(s.split("/").pop());
      if (!hit) return s;
      try {
        return await blobToDataURL(new Blob([await hit.bytes()], { type: mimeForImage(hit.name) }));
      } catch {
        return s;
      }
    };
    async function walk(v) {
      if (Array.isArray(v)) {
        for (let i = 0; i < v.length; i++) v[i] = await walk(v[i]);
        return v;
      }
      if (v && typeof v === "object") {
        for (const k of Object.keys(v)) v[k] = await walk(v[k]);
        return v;
      }
      return resolve(v);
    }
    return walk(obj);
  }
  function isLegacyChatBackup(obj) {
    if (!obj || typeof obj !== "object") return false;
    if (obj.formatVersion === 5 && obj.type === "chatapp-backup-v5") return true;
    if (obj.formatVersion === 4 && obj.type === "chatapp-backup-v4") return true;
    if (obj.indexedDB && typeof obj.indexedDB === "object") return true;
    if (obj.localforage && typeof obj.localforage === "object") return true;
    return false;
  }
  function legacyId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }
  function legacyMs(v) {
    if (typeof v === "number" && Number.isFinite(v)) return v < 1e12 ? v * 1e3 : v;
    if (v instanceof Date) return v.getTime();
    const n = Date.parse(String(v || ""));
    return Number.isFinite(n) ? n : Date.now();
  }
  function legacyArray(v) {
    if (Array.isArray(v)) return v;
    if (typeof v === "string") {
      try {
        const p = JSON.parse(v);
        return Array.isArray(p) ? p : [];
      } catch {
        return [];
      }
    }
    return [];
  }
  function legacyTextList(v) {
    return legacyArray(v).map((x) => typeof x === "string" ? x : x && typeof x.text === "string" ? x.text : "").map((x) => x.trim()).filter(Boolean);
  }
  function inlineMedia(node, store) {
    if (node === null || node === void 0) return node;
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) node[i] = inlineMedia(node[i], store);
      return node;
    }
    if (typeof node === "object") {
      if (typeof node.__mRef === "string" && store[node.__mRef] !== void 0) return store[node.__mRef];
      for (const k of Object.keys(node)) node[k] = inlineMedia(node[k], store);
      return node;
    }
    return node;
  }
  function inlineJsonString(v, store) {
    if (typeof v !== "string") return v;
    try {
      return JSON.stringify(inlineMedia(JSON.parse(v), store));
    } catch {
      return v;
    }
  }
  async function restoreLegacyMedia(obj, entries) {
    const store = { ...obj && obj.mediaStore && typeof obj.mediaStore === "object" ? obj.mediaStore : {} };
    const idx = obj && obj.mediaIndex && typeof obj.mediaIndex === "object" ? obj.mediaIndex : {};
    if (!entries || !entries.length) return store;
    const byName = /* @__PURE__ */ new Map();
    for (const e of entries) {
      if (e.isDir) continue;
      byName.set(e.name.replace(/\\/g, "/"), e);
    }
    for (const [id, meta] of Object.entries(idx)) {
      if (store[id]) continue;
      const path = meta && meta.path ? String(meta.path).replace(/\\/g, "/") : `media/${id}`;
      const e = byName.get(path) || byName.get(path.replace(/^\.\//, "")) || byName.get(`media/${id}`);
      if (!e) continue;
      try {
        if (meta && meta.mime === "text/plain+dataurl") store[id] = await e.text();
        else store[id] = await blobToDataURL(new Blob([await e.bytes()], { type: meta && meta.mime || mimeForImage(path) }));
      } catch (err) {
      }
    }
    return store;
  }
  function legacyLfGet(lf, prefix, base) {
    if (!lf || typeof lf !== "object") return void 0;
    if (prefix && Object.prototype.hasOwnProperty.call(lf, prefix + base)) return lf[prefix + base];
    const key = Object.keys(lf).find((k) => k === base || k.endsWith("_" + base));
    return key ? lf[key] : void 0;
  }
  function legacyLfSession(lf, obj) {
    const keys = Object.keys(lf || {});
    if (obj && obj.appPrefix && obj.sessionId) {
      const p = obj.appPrefix + obj.sessionId + "_";
      if (keys.some((k2) => k2.startsWith(p))) return p;
    }
    const k = keys.find((x) => x.endsWith("_chatMessages")) || keys.find((x) => x.endsWith("_chatSettings"));
    if (!k) return "";
    return k.slice(0, -(k.endsWith("_chatMessages") ? "chatMessages" : "chatSettings").length);
  }
  async function convertLegacyChatBackup(obj, entries) {
    const lf = obj.localforage || obj.indexedDB || {};
    const media = await restoreLegacyMedia(obj, entries);
    for (const k of Object.keys(lf)) lf[k] = inlineMedia(lf[k], media);
    const ls = obj.localStorage && typeof obj.localStorage === "object" ? obj.localStorage : {};
    for (const k of Object.keys(ls)) ls[k] = inlineJsonString(ls[k], media);
    const prefix = legacyLfSession(lf, obj);
    const get = (base) => legacyLfGet(lf, prefix, base);
    const settings = get("chatSettings") && typeof get("chatSettings") === "object" ? get("chatSettings") : {};
    const personaList = legacyArray(get("partnerPersonas"));
    const partnerAvatar = get("partnerAvatar") || "";
    const myAvatar = get("myAvatar") || "";
    const rawMessages = legacyArray(get("chatMessages"));
    const senderNames = [];
    rawMessages.forEach((m) => {
      if (!m || typeof m !== "object") return;
      const s = typeof m.sender === "string" ? m.sender.trim() : "";
      if (!s || s === "user" || s === "system") return;
      if (m.type === "system" || m.type === "call-event") return;
      if (!senderNames.includes(s)) senderNames.push(s);
    });
    const roleNames = personaList.length ? personaList.slice(0, 6).map((p) => p && p.name || settings.partnerName || "TA") : (() => {
      const ordered = [];
      const mainName = settings.partnerName || "TA";
      ordered.push(mainName);
      senderNames.forEach((n) => {
        if (!ordered.includes(n)) ordered.push(n);
      });
      return ordered.slice(0, 6);
    })();
    if (!roleNames.length) roleNames.push(settings.partnerName || "TA");
    const colors = ["#8ED125", "#6F8FC9", "#E58C6A", "#B48CDB", "#4FA8A0", "#D89A3D"];
    const roles = roleNames.map((name, i) => ({
      id: `r_legacy_${i + 1}`,
      name,
      emoji: "",
      color: colors[i % colors.length],
      avatar: personaList[i] && personaList[i].avatar || (i === 0 ? partnerAvatar : ""),
      nicknames: [],
      statusCardId: "",
      createdAt: Date.now()
    }));
    const activeRoleId = roles[0].id;
    const nameToRoleId = {};
    roles.forEach((r) => {
      if (r.name) nameToRoleId[r.name] = r.id;
    });
    const profile = { name: settings.myName || "\u6211", emoji: "\u{1F319}", color: "#6F8FC9", nicknames: [], avatar: myAvatar };
    const messages = rawMessages.map((m) => {
      if (!m || typeof m !== "object") return null;
      const sender = typeof m.sender === "string" ? m.sender.trim() : "";
      const system = m.type === "system" || m.type === "call-event" || sender === "system";
      const from = system ? "system" : sender === "user" ? "me" : "ta";
      const image = typeof m.image === "string" ? m.image : "";
      const kind = system ? "system" : image ? "image" : "text";
      let roleId = from === "me" ? activeRoleId : nameToRoleId[sender] || "";
      if (!roleId) {
        const text = String(m.text || "");
        const hit = roles.find((r) => r.name && text.includes(r.name));
        roleId = hit ? hit.id : activeRoleId;
      }
      return {
        id: String(m.id != null ? m.id : legacyId("m")),
        roleId,
        from,
        kind,
        text: m.text || "",
        image,
        at: legacyMs(m.timestamp || m.time || m.at),
        status: m.status || (from === "me" ? "read" : null),
        read: m.read !== false,
        quoteId: m.replyTo && m.replyTo.id != null ? String(m.replyTo.id) : null
      };
    }).filter(Boolean);
    const envelope = get("envelopeData") && typeof get("envelopeData") === "object" ? get("envelopeData") : {};
    const letters = [];
    legacyArray(envelope.outbox).forEach((l) => {
      if (!l) return;
      letters.push({
        id: String(l.id != null ? l.id : legacyId("l")),
        roleId: activeRoleId,
        direction: "out",
        title: "\u5BC4\u51FA\u7684\u4FE1",
        body: l.content || "",
        images: [],
        sign: profile.name,
        read: true,
        at: legacyMs(l.sentTime),
        replyToId: null,
        source: "user",
        readAt: 0
      });
    });
    legacyArray(envelope.inbox).forEach((l) => {
      if (!l) return;
      letters.push({
        id: String(l.id != null ? l.id : legacyId("l")),
        roleId: activeRoleId,
        direction: "in",
        title: "\u56DE\u4FE1",
        body: l.content || "",
        images: [],
        sign: roles[0].name,
        read: !l.isNew,
        at: legacyMs(l.receivedTime),
        replyToId: l.refId != null ? String(l.refId) : null,
        source: "user",
        readAt: l.isNew ? 0 : legacyMs(l.receivedTime)
      });
    });
    const cards = [];
    const addTextCards = (list, cat) => {
      for (const text of legacyTextList(list)) cards.push({
        id: legacyId("w"),
        text,
        image: "",
        cat,
        source: "handwrite",
        joinable: cat === "main",
        blocked: false,
        groupId: null,
        createdAt: Date.now()
      });
    };
    addTextCards(get("customReplies"), "main");
    addTextCards(get("customEmojis"), "emoji");
    addTextCards(get("customPokes"), "poke");
    addTextCards(get("customStatuses"), "status");
    const stickers = [...legacyArray(get("stickerLibrary")), ...legacyArray(get("myStickerLibrary"))];
    for (const s of stickers) {
      const img = typeof s === "string" ? s : s && (s.image || s.src || s.data) ? s.image || s.src || s.data : "";
      if (img) cards.push({ id: legacyId("w"), text: "\u8868\u60C5\u5305", image: img, cat: "sticker", source: "handwrite", joinable: false, blocked: false, groupId: null, createdAt: Date.now() });
    }
    const wordBank = legacyArray(get("wordBank")).map((w) => typeof w === "string" ? { text: w, source: "chat" } : w).filter(Boolean);
    const v11 = {
      version: 11,
      activeRoleId,
      roles,
      profile,
      messages,
      letters,
      board: { entries: [], meta: { lastReadAt: {} } },
      wordCards: cards,
      wordBank,
      collections: [],
      settings: {
        chat: {
          quote: settings.replyEnabled !== false,
          readReceipt: settings.readReceiptsEnabled !== false,
          typing: settings.typingIndicatorEnabled !== false,
          replyCount: "random",
          waitMin: Math.max(1, Math.round(Number(settings.replyDelayMin || 3e3) / 1e3)),
          waitMax: Math.max(1, Math.round(Number(settings.replyDelayMax || 7e3) / 1e3)),
          waitUnit: "s"
        }
      },
      ui: { onboarded: true, lastRoute: "/home" }
    };
    return { app: "\u5939\u5B50", version: "1.1", schema: 11, exportedAt: obj.timestamp || (/* @__PURE__ */ new Date()).toISOString(), data: v11 };
  }
  async function loadImportFile(file) {
    const name = String(file.name || "").toLowerCase();
    if (name.endsWith(".zip") || file.type === "application/zip" || file.type === "application/x-zip-compressed") {
      const entries = await zipEntries(file);
      const found = await findBackupJson(entries);
      if (isLegacyChatBackup(found)) return convertLegacyChatBackup(found, entries);
      await resolveZipImages(found, entries);
      return found;
    }
    const text = String(await file.text()).replace(/^\uFEFF/, "");
    let obj;
    try {
      obj = JSON.parse(text);
    } catch {
      throw new Error("\u6587\u4EF6\u4E0D\u662F\u5408\u6CD5 JSON");
    }
    if (isLegacyChatBackup(obj)) return convertLegacyChatBackup(obj, null);
    return obj;
  }
  function openImportPicker() {
    const inp = document.createElement("input");
    inp.type = "file";
    inp.accept = ".json,.zip,application/json,application/zip,application/x-zip-compressed";
    inp.onchange = async () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      try {
        const obj = await loadImportFile(f);
        const data = obj.data || obj;
        const count = {
          messages: data.messages?.length || 0,
          letters: data.letters?.length || 0,
          board: data.board?.entries?.length || 0,
          collections: data.collections?.length || 0
        };
        const choice = await new Promise((resolve) => {
          const api = openSheet({
            title: "\u5BFC\u5165\u5907\u4EFD",
            body: `<div class="card pad">\u8BC6\u522B\u5230\uFF1A<b>${count.messages}</b> \u6761\u6D88\u606F \xB7 <b>${count.letters}</b> \u5C01\u4FE1 \xB7 <b>${count.board}</b> \u6761\u7559\u8A00 \xB7 <b>${count.collections}</b> \u6761\u6536\u85CF</div>
            <div class="sheet-actions" style="margin-top:12px">
              <button class="act" data-mode="merge">\u5408\u5E76\u5230\u5F53\u524D\u6570\u636E</button>
              <button class="act danger" data-mode="overwrite">\u8986\u76D6\u5F53\u524D\u5168\u90E8\u6570\u636E</button>
            </div>`,
            onMount(a) {
              a.body.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => {
                a.close(() => resolve(b.dataset.mode));
              });
            }
          });
        });
        if (!choice) return;
        importData(obj, choice);
        await flushSave();
        toast("\u5BFC\u5165\u5B8C\u6210\uFF0C\u6B63\u5728\u91CD\u65B0\u8F7D\u5165", { ic: "checkCircle" });
        setTimeout(() => location.reload(), 500);
      } catch (e) {
        toast(e.message || "\u5BFC\u5165\u5931\u8D25", { ic: "alert" });
      }
    };
    inp.click();
  }
  function maybeAutoBackup() {
    const s = db.data.settings;
    if (!s.sidebar.autoBackup) return;
    if (!s.data.webdav?.url) return;
    backupToWebdav().catch((e) => {
      s.sidebar.lastBackupResult = "error";
      save();
      console.warn("auto backup failed", e);
    });
  }
  function nextReminderTime(r, after) {
    const now2 = /* @__PURE__ */ new Date();
    const [hh, mm] = String(r.time || "20:00").split(":").map(Number);
    if (r.freq === "daily") {
      const d = new Date(now2);
      d.setHours(hh || 0, mm || 0, 0, 0);
      if (after < d.getTime()) return d.getTime();
      d.setDate(d.getDate() + 1);
      return d.getTime();
    }
    if (r.freq === "weekly") {
      const target2 = Number(r.day) || 0;
      const d = new Date(now2);
      d.setHours(hh || 0, mm || 0, 0, 0);
      d.setDate(d.getDate() + (target2 - d.getDay() + 7) % 7);
      while (d.getTime() <= after) d.setDate(d.getDate() + 7);
      return d.getTime();
    }
    const day = Math.max(1, Math.min(31, Number(r.day) || 1));
    const base = new Date(now2);
    base.setHours(hh || 0, mm || 0, 0, 0);
    base.setDate(1);
    const mk = (y, m) => new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()), hh || 0, mm || 0, 0, 0);
    let c = mk(base.getFullYear(), base.getMonth());
    if (c.getTime() <= after) c = mk(base.getFullYear(), base.getMonth() + 1);
    return c.getTime();
  }
  function runReminderIfDue() {
    const r = db.data.settings.data.reminder || {};
    if (!r.on) return;
    const last = r.lastAt || 0;
    if (Date.now() < nextReminderTime(r, last)) return;
    r.lastAt = Date.now();
    save();
    try {
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("\u5939\u5B50 \xB7 \u5907\u4EFD\u63D0\u9192", { body: "\u8BE5\u68C0\u67E5\u4E00\u4E0B\u672C\u5730\u6570\u636E\u5907\u4EFD\u4E86\u3002" });
      } else {
        toast("\u5907\u4EFD\u63D0\u9192\uFF1A\u8BE5\u68C0\u67E5\u4E00\u4E0B\u672C\u5730\u6570\u636E\u5907\u4EFD\u4E86", { ic: "bell", ms: 3200 });
      }
    } catch {
      toast("\u5907\u4EFD\u63D0\u9192\uFF1A\u8BE5\u68C0\u67E5\u4E00\u4E0B\u672C\u5730\u6570\u636E\u5907\u4EFD\u4E86", { ic: "bell", ms: 3200 });
    }
  }

  // clip-pwa-2.2/js/v2/call-session.js
  init_util();
  var session = null;
  var answerTimer = null;
  var incomingTimer = null;
  var tick2 = null;
  var closeTimer = null;
  var randomCallTimer = null;
  function snapshot() {
    if (!session) return null;
    return {
      id: session.id,
      roleId: session.roleId,
      state: session.state,
      seconds: session.startedAt ? Math.max(0, Math.floor((Date.now() - session.startedAt) / 1e3)) : 0,
      startedAt: session.startedAt || 0,
      minimized: !!session.minimized
    };
  }
  function emit() {
    bus.emit("call:state", snapshot());
  }
  function clearTimers() {
    clearTimeout(answerTimer);
    answerTimer = null;
    clearTimeout(incomingTimer);
    incomingTimer = null;
    clearInterval(tick2);
    tick2 = null;
    clearTimeout(closeTimer);
    closeTimer = null;
  }
  function startTick(roleId) {
    clearInterval(tick2);
    tick2 = setInterval(() => {
      if (session && session.roleId === roleId) emit();
    }, 1e3);
  }
  function finishClose(delay = 1400) {
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      const s = session;
      if (!s) return;
      clearTimers();
      session = null;
      bus.emit("call:state", null);
      refreshCallScheduler();
    }, delay);
  }
  function mmss(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }
  function addCallEvent(roleId, eventType, reason, meta = {}) {
    addSystemEvent(roleId, eventType, { reason, meta });
  }
  function startCall(roleId) {
    if (session) return snapshot();
    if (!roleById(roleId)) return null;
    const id = uid("call");
    session = { id, roleId, state: "calling", startedAt: 0, createdAt: Date.now(), minimized: false };
    emit();
    answerTimer = setTimeout(() => {
      if (!session || session.id !== id || session.state !== "calling") return;
      const r = Math.random();
      if (r < 0.2) {
        session.state = "rejected";
        addCallEvent(roleId, "call_rejected", "\u8BED\u97F3\u901A\u8BDD \xB7 \u5DF2\u62D2\u63A5", { callId: id });
        emit();
        finishClose(1500);
        return;
      }
      if (r < 0.35) {
        session.state = "missed";
        addCallEvent(roleId, "call_missed", "\u8BED\u97F3\u901A\u8BDD \xB7 \u672A\u63A5\u542C", { callId: id });
        emit();
        finishClose(1500);
        return;
      }
      session.state = "connected";
      session.startedAt = Date.now();
      emit();
      startTick(roleId);
    }, rand(5e3, 8e3));
    return snapshot();
  }
  function startIncomingCall(roleId = activeRole()?.id) {
    if (session) return snapshot();
    if (!roleId || !roleById(roleId)) return null;
    const id = uid("call");
    session = { id, roleId, state: "incoming", startedAt: 0, createdAt: Date.now(), minimized: false };
    emit();
    const autoMiss = Math.random() < 0.3;
    const delay = autoMiss ? rand(4e3, 1e4) : 22e3;
    incomingTimer = setTimeout(() => {
      if (!session || session.id !== id || session.state !== "incoming") return;
      incomingTimer = null;
      session.state = "missed";
      addCallEvent(roleId, "call_missed", "\u8BED\u97F3\u901A\u8BDD \xB7 \u672A\u63A5\u542C", { callId: id });
      emit();
      finishClose(1400);
    }, delay);
    return snapshot();
  }
  function acceptIncomingCall() {
    if (!session || session.state !== "incoming") return snapshot();
    clearTimeout(incomingTimer);
    incomingTimer = null;
    session.state = "connected";
    session.startedAt = Date.now();
    emit();
    startTick(session.roleId);
    return snapshot();
  }
  function rejectIncomingCall() {
    if (!session || session.state !== "incoming") return snapshot();
    clearTimeout(incomingTimer);
    incomingTimer = null;
    session.state = "rejected";
    addCallEvent(session.roleId, "call_rejected", "\u8BED\u97F3\u901A\u8BDD \xB7 \u5DF2\u62D2\u63A5", { callId: session.id });
    emit();
    finishClose(1400);
    return snapshot();
  }
  function triggerIncomingCall(roleId = activeRole()?.id) {
    if (session) return null;
    return startIncomingCall(roleId);
  }
  function hangupCall() {
    if (!session) return null;
    const s = session;
    if (s.state === "incoming") {
      clearTimeout(incomingTimer);
      incomingTimer = null;
      s.state = "missed";
      addCallEvent(s.roleId, "call_missed", "\u8BED\u97F3\u901A\u8BDD \xB7 \u672A\u63A5\u542C", { callId: s.id });
      emit();
      finishClose(1200);
      return snapshot();
    }
    if (s.state === "calling") {
      s.state = "cancelled";
      addCallEvent(s.roleId, "call_cancelled", "\u8BED\u97F3\u901A\u8BDD \xB7 \u5DF2\u53D6\u6D88", { callId: s.id });
      emit();
      finishClose(1200);
      return snapshot();
    }
    if (s.state === "connected") {
      const sec = s.startedAt ? Math.floor((Date.now() - s.startedAt) / 1e3) : 0;
      s.state = "ended";
      addCallEvent(s.roleId, "call_ended", `\u8BED\u97F3\u901A\u8BDD \xB7 \u5DF2\u7ED3\u675F ${mmss(sec)}`, { callId: s.id, seconds: sec });
      s.endedAt = Date.now();
      emit();
      finishClose(1200);
      return snapshot();
    }
    return snapshot();
  }
  function setCallMinimized(minimized) {
    if (!session || !["calling", "connected"].includes(session.state)) return;
    if (!!session.minimized === !!minimized) return;
    session.minimized = !!minimized;
    emit();
  }
  function scheduleRandomCall() {
    clearTimeout(randomCallTimer);
    randomCallTimer = null;
    if (!db.data || db.data.settings?.chat?.callIncoming === false) return;
    const ms = (15 + Math.random() * 45) * 60 * 1e3;
    randomCallTimer = setTimeout(() => {
      if (db.data?.settings?.chat?.callIncoming !== false && !session && Math.random() < 0.25) {
        triggerIncomingCall();
      }
      scheduleRandomCall();
    }, ms);
  }
  function refreshCallScheduler() {
    clearTimeout(randomCallTimer);
    randomCallTimer = null;
    if (!db.data || db.data.settings?.chat?.callIncoming === false) return;
    if (!session) scheduleRandomCall();
  }
  function getCall() {
    return snapshot();
  }

  // clip-pwa-2.2/js/v2/shell.js
  function modelName() {
    const c = db.data.ai.chat || {};
    return c.customModelId || c.model || "\u672A\u8BBE\u7F6E";
  }
  function statusLabel(role) {
    return statusCard(role).text || "\u5728\u7EBF";
  }
  function openRolePicker(after) {
    const api = openSheet({
      title: "\u5207\u6362\u89D2\u8272",
      body: "",
      onMount(a) {
        const draw = () => {
          const roles = db.data.roles || [];
          a.body.innerHTML = `<div class="sheet-actions v2-role-list">${roles.map((r) => `
          <div class="v2-role-row">
            <button class="act" data-role="${esc(r.id)}">
              ${avatarHtml(r, "sm")}
              <span style="flex:1;text-align:left;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.name)}${r.id === db.data.activeRoleId ? '<span class="tag green" style="margin-left:8px">\u5F53\u524D</span>' : ""}</span>
              <span style="color:var(--muted);font-size:12px;flex:0 0 auto">${esc(statusLabel(r))}</span>
            </button>
            <button class="v2-role-del" data-del="${esc(r.id)}" aria-label="\u5220\u9664\u89D2\u8272">${icon("trash")}</button>
          </div>`).join("")}</div>
          <p style="font-size:12px;color:var(--muted);padding:12px 4px 0;line-height:1.7">\u5207\u6362\u540E\uFF0C\u6D88\u606F\u3001\u7559\u8A00\u677F\u3001\u4FE1\u5C01\u3001\u6536\u85CF\u3001\u9020\u8BCD\u5E93\u3001\u5F53\u524D\u72B6\u6001\u3001AI \u4EBA\u8BBE\u4E0E\u8BB0\u5FC6\u90FD\u4F1A\u8DDF\u968F\u5F53\u524D\u89D2\u8272\uFF1B\u5B57\u5361\u5E93\u3001\u804A\u5929\u8BBE\u7F6E\u3001AI \u6A21\u578B\u548C API \u6A21\u578B\u4FDD\u6301\u5168\u5C40\u3002</p>`;
          a.body.querySelectorAll("[data-role]").forEach((b) => b.onclick = () => {
            const id = b.dataset.role;
            const curCall = getCall();
            if (curCall && curCall.roleId !== id) hangupCall();
            if (!setActiveRole(id)) return;
            const role = roleById(id);
            bus.emit("role:change", role);
            toast(`\u5DF2\u5207\u6362\u5230 ${role?.name || "\u89D2\u8272"}`, { ic: "users" });
            a.close(() => {
              if (after) after();
            });
          });
          a.body.querySelectorAll("[data-del]").forEach((b) => b.onclick = async () => {
            const id = b.dataset.del;
            const role = roleById(id);
            if (!role) return;
            if (db.data.roles.length <= 1) {
              toast("\u81F3\u5C11\u8981\u4FDD\u7559\u4E00\u4E2A\u89D2\u8272");
              return;
            }
            const s = roleDeleteStats(id);
            const parts = [];
            if (s.messages) parts.push(`${s.messages} \u6761\u6D88\u606F`);
            if (s.board) parts.push(`${s.board} \u6761\u7559\u8A00`);
            if (s.letters) parts.push(`${s.letters} \u5C01\u4FE1`);
            if (s.collections) parts.push(`${s.collections} \u6761\u6536\u85CF`);
            if (s.wordBank) parts.push(`${s.wordBank} \u4E2A\u9020\u8BCD`);
            if (s.memories) parts.push(`${s.memories} \u6761\u8BB0\u5FC6`);
            const detail = parts.length ? `\u5C06\u4E00\u5E76\u6C38\u4E45\u5220\u9664\uFF1A${parts.join("\u3001")}\u3002` : "\u8FD9\u4E2A\u89D2\u8272\u540D\u4E0B\u6682\u65E0\u6D88\u606F\u3001\u7559\u8A00\u6216\u4FE1\u4EF6\u3002";
            const ok = await confirmDialog({
              title: `\u5220\u9664\u300C${role.name}\u300D\uFF1F`,
              bodyHtml: `<p>${detail}</p><p style="margin-top:10px;font-size:12px;color:var(--muted);line-height:1.7">\u5220\u9664\u540E\u65E0\u6CD5\u6062\u590D\u3002\u60F3\u7559\u5E95\u7684\u8BDD\uFF0C\u5148\u53BB\u300C\u8BBE\u7F6E \xB7 \u6570\u636E\u300D\u5BFC\u51FA\u4E00\u4EFD\u5907\u4EFD\u3002\u5B57\u5361\u5E93\u3001\u804A\u5929\u8BBE\u7F6E\u548C AI \u6A21\u578B\u5C5E\u4E8E\u5168\u5C40\u5185\u5BB9\uFF0C\u4E0D\u4F1A\u88AB\u5220\u9664\u3002</p>`,
              ok: "\u786E\u8BA4\u5220\u9664",
              danger: true,
              iconHtml: icon("trash")
            });
            if (!ok) return;
            const curCall = getCall();
            if (curCall && curCall.roleId === id) hangupCall();
            const res = deleteRole(id);
            if (!res.ok) {
              toast(res.reason || "\u5220\u9664\u5931\u8D25");
              return;
            }
            if (res.wasActive) {
              bus.emit("role:change", activeRole());
              refreshViewAfterRoleChange();
            }
            toast(`\u5DF2\u5220\u9664 ${role.name}`);
            draw();
          });
        };
        draw();
      }
    });
    return api;
  }
  function refreshViewAfterRoleChange() {
    const path = parseHash().path || "/home";
    const isDetail = /^\/(letter|note|collections|board\/edit)\//.test(path);
    if (isDetail) {
      go("/home", { replace: true });
      return;
    }
    render();
  }
  var closeDrawerFn = null;
  function closeDrawer() {
    if (closeDrawerFn) closeDrawerFn();
  }
  function openDrawer() {
    const layerEl = document.getElementById("drawerLayer");
    const drawer = document.getElementById("drawer");
    if (!layerEl || !drawer) return;
    const role = activeRole();
    const aiOn = !!db.data.ai.chat.enabled;
    const chatModel = modelName();
    const lastBackup = db.data.settings.sidebar.lastBackupAt ? fmtRelDay(db.data.settings.sidebar.lastBackupAt) : "\u8FD8\u6CA1\u5907\u4EFD\u8FC7";
    const u = storageUsed();
    const ub = unreadBoard(role.id);
    const ul = unreadLetters(role.id);
    drawer.innerHTML = `
    <div class="v2-drawer-head">
      <div>
        <div class="v2-drawer-title">\u5BF9\u8BDD\u7BA1\u7406</div>
        <div class="v2-role-line">
          <button class="v2-role-home" id="drawerGoHome"><span class="v2-dot"></span>${esc(role.name)} \xB7 \u5F53\u524D\u5BF9\u8BDD</button>
          <button class="v2-link" id="drawerRoleSwitch">\u5207\u6362</button>
        </div>
      </div>
      <button class="icon-btn flat" data-close-drawer aria-label="\u5173\u95ED">${icon("close")}</button>
    </div>
    <button class="v2-search" id="drawerSearch">${icon("search")}<span>\u641C\u7D22\u5F53\u524D\u5BF9\u8BDD</span></button>
    <div class="v2-drawer-scroll">
      <div class="v2-group-label">\u6C9F\u901A</div>
      <div class="v2-drawer-card">
        <button class="drawer-item" data-to="/board">${icon("message")}<span class="di-main"><span class="di-title">\u7559\u8A00\u677F</span><span class="di-sub">\u6309\u81EA\u5DF1\u7684\u8282\u594F\u56DE\u590D</span></span>${ub ? `<span class="badge">${ub > 99 ? "99+" : ub}</span>` : ""}</button>
        <button class="drawer-item" data-to="/letters">${icon("mail")}<span class="di-main"><span class="di-title">\u4FE1\u5C01</span><span class="di-sub">\u5199\u4E00\u5C01\u66F4\u5B8C\u6574\u7684\u957F\u4FE1</span></span>${ul ? `<span class="badge">${ul > 99 ? "99+" : ul}</span>` : ""}</button>
      </div>

      <div class="v2-drawer-card v2-ai-card">
        <div class="v2-ai-head">
          <span class="v2-ai-ico">${icon("ai")}</span>
          <span class="v2-ai-title">AI\u667A\u80FD\u4F53</span>
          <button class="switch ${aiOn ? "on" : ""}" id="drawerAiToggle" aria-label="AI\u667A\u80FD\u4F53\u5F00\u5173"></button>
        </div>
        <div class="v2-ai-model"><span>\u5F53\u524D\u9009\u62E9\u6A21\u578B\u7C7B\u578B\uFF1A</span><b>${esc(chatModel)}</b></div>
        <button class="btn sm block" id="drawerAiGo" style="margin-top:10px">\u524D\u5F80\u8BBE\u7F6E</button>
      </div>

      <div class="v2-group-label">\u8D44\u6599\u4E0E\u5185\u5BB9</div>
      <div class="v2-quick-grid">
        <button data-to="/profile/ta">${icon("users")}<span>TA \u8D44\u6599</span></button>
        <button data-to="/profile/me">${icon("idCard")}<span>\u4E2A\u4EBA\u8D44\u6599</span></button>
        <button data-to="/cards">${icon("cards")}<span>\u5B57\u5361\u5E93</span></button>
        <button data-to="/wordbank">${icon("fileText")}<span>\u9020\u8BCD\u5939</span></button>
      </div>

      <div class="v2-group-label">\u7CFB\u7EDF\u8BBE\u7F6E</div>
      <div class="v2-drawer-card">
        <button class="drawer-item" data-to="/settings/chat">${icon("message")}<span class="di-main"><span class="di-title">\u804A\u5929\u8BBE\u7F6E</span></span><span class="chev">${icon("right")}</span></button>
        <button class="drawer-item" data-to="/settings/data">${icon("database")}<span class="di-main"><span class="di-title">\u6570\u636E\u8BBE\u7F6E</span></span><span class="chev">${icon("right")}</span></button>
        <button class="drawer-item" data-to="/api-model">${icon("chip")}<span class="di-main"><span class="di-title">API \u6A21\u578B</span><span class="di-sub">\u81EA\u52A8\u9020\u5B57 / \u6279\u91CF\u5904\u7406</span></span><span class="chev">${icon("right")}</span></button>
        <button class="drawer-item" data-to="/api-model/token">${icon("grid")}<span class="di-main"><span class="di-title">Token \u7528\u91CF</span><span class="di-sub">\u804A\u5929 + API \u6A21\u578B\u5DE5\u5177\u8C03\u7528</span></span><span class="chev">${icon("right")}</span></button>
      </div>

      <div class="v2-drawer-card v2-backup-card">
        <div class="v2-backup-row">
          <div class="v2-backup-main">
            <div class="v2-backup-title">${icon("cloud")} \u81EA\u52A8\u5907\u4EFD</div>
            <div class="v2-backup-sub">\u4E0A\u6B21\u5907\u4EFD\uFF1A${esc(lastBackup)} \xB7 \u5DF2\u7528 ${esc(fmtBytes(u))}</div>
          </div>
          <button class="switch ${db.data.settings.sidebar.autoBackup ? "on" : ""}" id="drawerAutoBackup" aria-label="\u81EA\u52A8\u5907\u4EFD"></button>
        </div>
        <div class="v2-storage-bar"><i style="width:${Math.min(100, Math.max(3, Math.round(u / (5 * 1024 * 1024) * 100)))}%"></i></div>
        <div class="v2-backup-actions">
          <button class="btn sm" id="drawerImport">${icon("upload")} \u5BFC\u5165</button>
          <button class="btn sm" id="drawerExport">${icon("download")} \u5BFC\u51FA</button>
        </div>
      </div>
      <button class="v2-clear-data" id="drawerClearData">${icon("trash")}\u6E05\u9664\u5168\u90E8\u6570\u636E</button>
    </div>`;
    const close = () => {
      layerEl.classList.remove("open");
      setTimeout(() => {
        layerEl.hidden = true;
        closeDrawerFn = null;
      }, 300);
    };
    closeDrawerFn = close;
    layerEl.hidden = false;
    requestAnimationFrame(() => layerEl.classList.add("open"));
    const closeToHome = () => {
      if (parseHash().path === "/home") {
        close();
        return;
      }
      close();
      go("/home");
    };
    drawer.querySelector("[data-close-drawer]").onclick = closeToHome;
    layerEl.querySelector(".drawer-mask").onclick = close;
    drawer.querySelector("#drawerGoHome").onclick = () => {
      close();
      go("/home");
    };
    drawer.querySelector("#drawerRoleSwitch").onclick = () => {
      openRolePicker(() => {
        close();
        go("/home");
      });
    };
    drawer.querySelector("#drawerSearch").onclick = () => {
      close();
      go("/search");
    };
    drawer.querySelectorAll("[data-to]").forEach((b) => b.onclick = () => {
      close();
      go(b.dataset.to);
    });
    drawer.querySelector("#drawerAiGo").onclick = () => {
      close();
      go("/ai-agent");
    };
    drawer.querySelector("#drawerAiToggle").onclick = () => {
      db.data.ai.chat.enabled = !db.data.ai.chat.enabled;
      save();
      const on = db.data.ai.chat.enabled;
      drawer.querySelector("#drawerAiToggle").classList.toggle("on", on);
      bus.emit("ai:toggle", on);
      toast(on ? "AI \u667A\u80FD\u4F53\u5DF2\u5F00\u542F" : "AI \u667A\u80FD\u4F53\u5DF2\u5173\u95ED\uFF0C\u6D88\u606F\u56DE\u5230\u4E3B\u5B57\u5361", { ic: "sparkles" });
      refreshAiConfigReminder(on);
    };
    drawer.querySelector("#drawerImport").onclick = () => {
      close();
      openImportPicker();
    };
    drawer.querySelector("#drawerExport").onclick = () => {
      exportSnapshotFile();
    };
    drawer.querySelector("#drawerAutoBackup").onclick = async () => {
      const s = db.data.settings;
      if (!s.data.webdav?.url) {
        toast("\u5148\u586B\u5165\u5907\u4EFD\u63A5\u53E3", { ic: "info" });
        close();
        go("/settings/data");
        return;
      }
      const btn = drawer.querySelector("#drawerAutoBackup");
      if (s.sidebar.autoBackup) {
        s.sidebar.autoBackup = false;
        save();
        btn.classList.remove("on");
        toast("\u5DF2\u5173\u95ED\u81EA\u52A8\u5907\u4EFD", { ic: "check" });
        return;
      }
      btn.classList.add("on");
      try {
        await backupToWebdav();
        s.sidebar.autoBackup = true;
        save();
      } catch (e) {
        btn.classList.remove("on");
        s.sidebar.lastBackupResult = "error";
        save();
        toast(e.message || "\u5907\u4EFD\u5931\u8D25", { ic: "alert" });
      }
    };
    drawer.querySelector("#drawerClearData").onclick = async () => {
      const ok = await confirmDialog({
        title: "\u6E05\u9664\u5168\u90E8\u6570\u636E\uFF1F",
        text: "\u5C06\u6E05\u7A7A\u6240\u6709\u6D88\u606F\u3001\u7559\u8A00\u3001\u4FE1\u5C01\u3001\u6536\u85CF\u3001\u5B57\u5361\u3001\u9020\u8BCD\u3001\u8BBE\u7F6E\u548C\u5BC6\u94A5\uFF0C\u4E14\u65E0\u6CD5\u6062\u590D\u3002",
        ok: "\u786E\u8BA4\u6E05\u9664",
        danger: true
      });
      if (!ok) return;
      await clearAllData();
      await flushSave();
      close();
      toast("\u5DF2\u6E05\u9664\u6570\u636E\uFF0C\u6B63\u5728\u91CD\u65B0\u5F00\u59CB\u2026", { ic: "check" });
      setTimeout(() => location.reload(), 500);
    };
  }
  window.addEventListener("hashchange", () => {
    if (closeDrawerFn) closeDrawer();
  });
  window.addEventListener("clip:open-sidebar", () => openDrawer());
  var callOverlayMounted = false;
  function mountCallOverlay() {
    if (callOverlayMounted) return;
    callOverlayMounted = true;
    const app = document.getElementById("app");
    if (!app) return;
    let host = document.getElementById("callOverlayRoot");
    if (!host) {
      host = document.createElement("div");
      host.id = "callOverlayRoot";
      host.className = "call-overlay-root";
      app.appendChild(host);
    }
    host.hidden = false;
    host.innerHTML = `
    <div class="v2-call-float" id="callFloat" hidden>
      <div class="v2-call-float-head" id="callFloatHead">
        <span class="v2-call-float-badge"><i></i><span id="callFloatTimer">\u547C\u53EB\u4E2D</span></span>
        <div class="v2-call-float-tools">
          <button class="v2-call-float-tool" id="callFloatMin" aria-label="\u6700\u5C0F\u5316">${icon("minus")}</button>
          <button class="v2-call-float-tool" id="callFloatFull" aria-label="\u5168\u5C4F\u901A\u8BDD">${icon("scan")}</button>
        </div>
      </div>
      <div class="v2-call-float-body" id="callFloatBody">
        <div class="v2-call-float-ava" id="callFloatAva"></div>
        <div class="v2-call-float-name" id="callFloatName"></div>
        <div class="v2-call-float-status" id="callFloatStatus"></div>
      </div>
      <button class="v2-call-float-end" id="callFloatEnd" aria-label="\u7ED3\u675F\u901A\u8BDD">${icon("phone")}</button>
      <div class="v2-call-float-resize" id="callFloatResize" aria-label="\u62D6\u52A8\u8C03\u6574\u7A97\u53E3\u5927\u5C0F" role="presentation"></div>
    </div>
    <div class="v2-call-pill" id="callPill" hidden>
      <div class="v2-call-pill-main" id="callPillMain" role="button" tabindex="0">
        <span class="v2-call-pill-ava" id="callPillAva"></span>
        <span class="v2-call-pill-info"><b id="callPillName"></b><small id="callPillTimer"></small></span>
      </div>
      <span class="v2-call-pill-dot"></span>
      <button class="v2-call-pill-end" id="callPillEnd" aria-label="\u7ED3\u675F\u901A\u8BDD">${icon("phoneOff")}</button>
    </div>
    <div class="v2-call-incoming" id="callIncoming" hidden>
      <div class="v2-call-incoming-card">
        <div class="v2-call-incoming-ring"><div class="v2-call-incoming-ava" id="callIncomingAva"></div></div>
        <div class="v2-call-incoming-title">\u8BED\u97F3\u6765\u7535</div>
        <div class="v2-call-incoming-name" id="callIncomingName"></div>
        <div class="v2-call-incoming-sub">\u6B63\u5728\u547C\u53EB\u4F60</div>
        <div class="v2-call-incoming-actions">
          <button class="v2-call-incoming-btn decline" id="callDecline" aria-label="\u62D2\u63A5"><span class="v2-call-incoming-circle">${icon("phoneOff")}</span><span>\u62D2\u63A5</span></button>
          <button class="v2-call-incoming-btn accept" id="callAccept" aria-label="\u63A5\u542C"><span class="v2-call-incoming-circle">${icon("phone")}</span><span>\u63A5\u542C</span></button>
        </div>
      </div>
    </div>`;
    const floatEl = host.querySelector("#callFloat");
    const pillEl = host.querySelector("#callPill");
    const incomingEl = host.querySelector("#callIncoming");
    const floatTimer = host.querySelector("#callFloatTimer");
    const floatAva = host.querySelector("#callFloatAva");
    const floatName = host.querySelector("#callFloatName");
    const floatStatus = host.querySelector("#callFloatStatus");
    const pillAva = host.querySelector("#callPillAva");
    const pillName = host.querySelector("#callPillName");
    const pillTimer = host.querySelector("#callPillTimer");
    const incomingAva = host.querySelector("#callIncomingAva");
    const incomingName = host.querySelector("#callIncomingName");
    const clamp2 = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const hostW = () => host.clientWidth || app.clientWidth || 390;
    const hostH = () => host.clientHeight || app.clientHeight || 844;
    const WIN_KEY = "clip.call.float.v1";
    const PILL_KEY = "clip.call.pill.v1";
    const readGeom = (key, fallback) => {
      try {
        const v = JSON.parse(localStorage.getItem(key) || "null");
        if (v && typeof v === "object") return { ...fallback, ...v };
      } catch {
      }
      return { ...fallback };
    };
    const writeGeom = (key, geom) => {
      try {
        localStorage.setItem(key, JSON.stringify(geom));
      } catch {
      }
    };
    const winGeom = readGeom(WIN_KEY, { x: null, y: null, w: 280, h: 440 });
    const pillGeom = readGeom(PILL_KEY, { x: null, y: null });
    const winLimit = () => {
      const W = hostW(), H = hostH();
      return {
        minW: Math.min(160, W - 16),
        maxW: Math.max(160, Math.min(600, W - 16)),
        minH: Math.min(240, H - 16),
        maxH: Math.max(240, Math.min(800, H - 16))
      };
    };
    const applyWin = () => {
      const W = hostW(), H = hostH();
      const { minW, maxW, minH, maxH } = winLimit();
      winGeom.w = clamp2(Number(winGeom.w) || 280, minW, maxW);
      winGeom.h = clamp2(Number(winGeom.h) || 440, minH, maxH);
      if (winGeom.x === null || winGeom.x === void 0 || winGeom.x === "" || !Number.isFinite(Number(winGeom.x))) winGeom.x = W - winGeom.w - 12;
      if (winGeom.y === null || winGeom.y === void 0 || winGeom.y === "" || !Number.isFinite(Number(winGeom.y))) winGeom.y = 74;
      winGeom.x = clamp2(Number(winGeom.x), 8, Math.max(8, W - winGeom.w - 8));
      winGeom.y = clamp2(Number(winGeom.y), 8, Math.max(8, H - winGeom.h - 8));
      floatEl.style.width = `${winGeom.w}px`;
      floatEl.style.height = `${winGeom.h}px`;
      floatEl.style.left = `${winGeom.x}px`;
      floatEl.style.top = `${winGeom.y}px`;
    };
    const applyPill = () => {
      const W = hostW(), H = hostH();
      const pw = pillEl.offsetWidth || 198;
      const ph = pillEl.offsetHeight || 54;
      if (pillGeom.x === null || pillGeom.x === void 0 || pillGeom.x === "" || !Number.isFinite(Number(pillGeom.x))) pillGeom.x = W - pw - 14;
      if (pillGeom.y === null || pillGeom.y === void 0 || pillGeom.y === "" || !Number.isFinite(Number(pillGeom.y))) pillGeom.y = H - ph - 92;
      pillGeom.x = clamp2(Number(pillGeom.x), 8, Math.max(8, W - pw - 8));
      pillGeom.y = clamp2(Number(pillGeom.y), 8, Math.max(8, H - ph - 8));
      pillEl.style.left = `${pillGeom.x}px`;
      pillEl.style.top = `${pillGeom.y}px`;
    };
    const callRole = (state) => roleById(state.roleId) || activeRole() || { name: "TA", emoji: "\xB7", color: "#8a94a6" };
    const callClock = (state) => {
      const sec = state.seconds || 0;
      return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
    };
    const pointers = /* @__PURE__ */ new Map();
    let gesture = null;
    let suppressClickUntil = 0;
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const capture = (id) => {
      try {
        floatEl.setPointerCapture(id);
      } catch {
      }
    };
    const onDown = (e) => {
      if (e.target.closest("button")) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const arr = [...pointers.values()];
        gesture = { type: "pinch", startDist: distance(arr[0], arr[1]), w: winGeom.w, h: winGeom.h };
        suppressClickUntil = Date.now() + 300;
        for (const id of pointers.keys()) capture(id);
        e.preventDefault();
        return;
      }
      if (pointers.size !== 1) return;
      if (e.target.closest("#callFloatHead")) {
        gesture = { type: "drag", id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: winGeom.x, oy: winGeom.y, moved: false };
        capture(e.pointerId);
      } else if (e.target.closest("#callFloatResize")) {
        gesture = { type: "resize", id: e.pointerId, sx: e.clientX, sy: e.clientY, w: winGeom.w, h: winGeom.h, moved: false };
        capture(e.pointerId);
      }
    };
    const onMove = (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (gesture && gesture.type === "pinch") {
        if (pointers.size < 2) return;
        const arr = [...pointers.values()];
        const scale = distance(arr[0], arr[1]) / (gesture.startDist || 1);
        const { minW, maxW, minH, maxH } = winLimit();
        winGeom.w = clamp2(gesture.w * scale, minW, maxW);
        winGeom.h = clamp2(gesture.h * scale, minH, maxH);
        suppressClickUntil = Date.now() + 260;
        applyWin();
        e.preventDefault();
        return;
      }
      if (!gesture || gesture.id !== e.pointerId) return;
      const dx = e.clientX - gesture.sx;
      const dy = e.clientY - gesture.sy;
      if (Math.abs(dx) + Math.abs(dy) > 4) {
        gesture.moved = true;
        suppressClickUntil = Date.now() + 240;
      }
      if (gesture.type === "drag") {
        winGeom.x = gesture.ox + dx;
        winGeom.y = gesture.oy + dy;
        applyWin();
      } else if (gesture.type === "resize") {
        winGeom.w = gesture.w + dx;
        winGeom.h = gesture.h + dy;
        applyWin();
      }
    };
    const onUp = (e) => {
      pointers.delete(e.pointerId);
      if (gesture && gesture.type === "pinch") {
        if (pointers.size < 2) {
          writeGeom(WIN_KEY, winGeom);
          gesture = null;
        }
        return;
      }
      if (gesture && gesture.id === e.pointerId) {
        if (gesture.moved) writeGeom(WIN_KEY, winGeom);
        suppressClickUntil = Date.now() + 180;
        gesture = null;
      }
    };
    floatEl.addEventListener("pointerdown", onDown);
    floatEl.addEventListener("pointermove", onMove);
    floatEl.addEventListener("pointerup", onUp);
    floatEl.addEventListener("pointercancel", onUp);
    let pillDrag = null;
    let pillMoved = false;
    const applyPillNow = () => {
      applyPill();
      writeGeom(PILL_KEY, pillGeom);
    };
    pillEl.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      pillDrag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: pillGeom.x, oy: pillGeom.y };
      pillMoved = false;
      try {
        pillEl.setPointerCapture(e.pointerId);
      } catch {
      }
    });
    pillEl.addEventListener("pointermove", (e) => {
      if (!pillDrag || pillDrag.id !== e.pointerId) return;
      const dx = e.clientX - pillDrag.sx;
      const dy = e.clientY - pillDrag.sy;
      if (Math.abs(dx) + Math.abs(dy) > 3) {
        pillMoved = true;
        suppressClickUntil = Date.now() + 240;
      }
      if (pillMoved) {
        pillGeom.x = pillDrag.ox + dx;
        pillGeom.y = pillDrag.oy + dy;
        applyPill();
      }
    });
    const pillUp = (e) => {
      if (!pillDrag || pillDrag.id !== e.pointerId) return;
      if (pillMoved) applyPillNow();
      pillDrag = null;
    };
    pillEl.addEventListener("pointerup", pillUp);
    pillEl.addEventListener("pointercancel", pillUp);
    host.querySelector("#callFloatMin").onclick = (e) => {
      e.stopPropagation();
      setCallMinimized(true);
    };
    host.querySelector("#callFloatEnd").onclick = (e) => {
      e.stopPropagation();
      hangupCall();
    };
    host.querySelector("#callFloatFull").onclick = (e) => {
      e.stopPropagation();
      go("/call");
    };
    floatEl.addEventListener("click", (e) => {
      if (e.target.closest("button") || e.target.closest("#callFloatResize") || e.target.closest("#callFloatHead")) return;
      if (Date.now() < suppressClickUntil) return;
      go("/call");
    });
    pillEl.addEventListener("click", (e) => {
      if (e.target.closest("#callPillEnd")) return;
      if (Date.now() < suppressClickUntil) return;
      setCallMinimized(false);
    });
    host.querySelector("#callPillEnd").onclick = (e) => {
      e.stopPropagation();
      hangupCall();
    };
    host.querySelector("#callAccept").onclick = (e) => {
      e.stopPropagation();
      acceptIncomingCall();
    };
    host.querySelector("#callDecline").onclick = (e) => {
      e.stopPropagation();
      rejectIncomingCall();
    };
    const render2 = (state) => {
      const s = state || getCall();
      const route2 = parseHash().path;
      const incoming = !!s && s.state === "incoming";
      incomingEl.hidden = !incoming;
      if (incoming) {
        floatEl.hidden = true;
        pillEl.hidden = true;
        const role2 = callRole(s);
        incomingName.textContent = role2.name;
        incomingAva.innerHTML = avatarHtml(role2, "");
        return;
      }
      const active = !!s && ["calling", "connected"].includes(s.state);
      if (!active || route2 === "/call") {
        floatEl.hidden = true;
        pillEl.hidden = true;
        return;
      }
      const role = callRole(s);
      const calling = s.state === "calling";
      const clock = calling ? "\u547C\u53EB\u4E2D" : callClock(s);
      floatEl.hidden = !!s.minimized;
      pillEl.hidden = !s.minimized;
      if (s.minimized) {
        pillName.textContent = role.name;
        pillTimer.textContent = clock;
        pillAva.innerHTML = avatarHtml(role, "");
        applyPill();
      } else {
        floatName.textContent = role.name;
        floatTimer.textContent = clock;
        floatStatus.textContent = calling ? "\u7B49\u5F85\u5BF9\u65B9\u63A5\u542C" : "\u6B63\u5728\u901A\u8BDD";
        floatAva.innerHTML = avatarHtml(role, "");
        applyWin();
      }
    };
    window.addEventListener("resize", () => {
      if (!floatEl.hidden) applyWin();
      if (!pillEl.hidden) applyPill();
    });
    bus.on("call:state", render2);
    window.addEventListener("clip:route", () => render2(getCall()));
    render2(getCall());
  }

  // clip-pwa-2.2/js/v2/views/home.js
  init_ui();
  init_icons();
  init_util();

  // clip-pwa-2.2/js/v2/views/shared.js
  init_ui();
  init_util();
  function actionText(text, roleObj, from = "ta") {
    const r = roleObj || activeRole();
    const p = db.data.profile;
    const meName = String(p.name || "").trim() || "\u6211";
    const taName = String(r.name || "").trim() || "TA";
    const sender = from === "me" ? meName : taName;
    const target2 = from === "me" ? taName : meName;
    const body = String(text || "").replace(/\{target\}/g, target2).replace(/\{ta\}/g, taName).replace(/\{me\}/g, meName);
    return `${sender}${body}`;
  }
  function statusText(roleObj) {
    return statusCard(roleObj || activeRole()).text || "\u5728\u7EBF";
  }
  function sourceText(src) {
    return { handwrite: "\u624B\u5199", wordbank: "\u9020\u8BCD", ai: "AI \u751F\u6210", system: "\u7CFB\u7EDF", chat: "\u5BF9\u8BDD" }[src] || src || "\u624B\u5199";
  }
  function collectionTypeText(type) {
    return { message: "\u6D88\u606F", letter: "\u4FE1\u5C01", note: "\u7559\u8A00" }[type] || type;
  }
  function compressImage(file, max = 900, quality = 0.78) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement("canvas");
          c.width = Math.round(img.width * scale);
          c.height = Math.round(img.height * scale);
          const g = c.getContext("2d");
          g.drawImage(img, 0, 0, c.width, c.height);
          try {
            resolve(c.toDataURL("image/jpeg", quality));
          } catch {
            resolve("");
          }
        };
        img.onerror = () => resolve("");
        img.src = String(reader.result || "");
      };
      reader.onerror = () => resolve("");
      reader.readAsDataURL(file);
    });
  }
  function pickImages({ max = 1, multiple = max > 1, maxDim = 900, quality = 0.78 } = {}) {
    return new Promise((resolve) => {
      const inp = document.createElement("input");
      inp.type = "file";
      inp.accept = "image/*";
      inp.multiple = multiple;
      inp.onchange = async () => {
        const files = Array.from(inp.files || []).slice(0, max);
        const out = [];
        for (const f of files) {
          const data = await compressImage(f, maxDim, quality);
          if (data) out.push(data);
        }
        resolve(out);
      };
      inp.click();
    });
  }
  function pickOneImage() {
    return pickImages({ max: 1, multiple: false }).then((a) => a[0] || "");
  }
  function renderImages(images = [], cls = "") {
    return images.filter(Boolean).map((src) => `<button class="v2-thumb ${cls}" data-full-image><img src="${esc(src)}" alt="\u56FE\u7247" loading="lazy" decoding="async"></button>`).join("");
  }
  function findCollection({ type, sourceId, roleId }) {
    const rid = roleId || db.data.activeRoleId;
    return (db.data.collections || []).find((c) => c.roleId === rid && c.type === type && c.sourceId === sourceId) || null;
  }
  function collect({ type, item, roleId, author, text, title, sourceAt }) {
    if (!item) return;
    const res = addCollection({
      roleId: roleId || db.data.activeRoleId,
      type,
      sourceId: item.id,
      author: author || "me",
      text: text || item.text || item.body || "",
      title: title || item.title || "",
      sourceAt: sourceAt || item.at || Date.now()
    });
    if (res.existed) toast("\u8FD9\u6761\u5185\u5BB9\u5DF2\u7ECF\u6536\u85CF\u8FC7\u4E86", { ic: "bookmark" });
    else toast(`\u5DF2\u6536\u85CF\u5230\u300C${collectionTypeText(type)}\u300D \xB7 \u53EF\u5728\u4E2A\u4EBA\u8D44\u6599-\u6536\u85CF\u67E5\u770B`, { ic: "bookmark" });
  }

  // clip-pwa-2.2/js/v2/views/home.js
  var POKE_LABELS = {
    "\u62CD\u4E86\u62CD{target}\u7684\u80A9\u8180": "\u62CD\u62CD\u80A9\u8180",
    "\u63C9\u4E86\u63C9{target}\u7684\u8111\u888B": "\u63C9\u63C9\u8111\u888B",
    "\u8F7B\u8F7B\u62B1\u4F4F\u4E86{target}": "\u8F7B\u8F7B\u62B1\u4F4F",
    "\u9012\u7ED9{target}\u4E00\u676F\u70ED\u6C34": "\u9012\u676F\u70ED\u6C34",
    "\u6478\u4E86\u6478{target}\u7684\u5934": "\u6478\u6478\u5934",
    "\u548C{target}\u62C9\u94A9\u7EA6\u5B9A": "\u62C9\u94A9\u7EA6\u5B9A",
    "\u5411{target}\u4E3E\u4E86\u4E3E\u624B": "\u4E3E\u9AD8\u624B",
    "\u5750\u5230{target}\u8EAB\u8FB9": "\u5750\u5230\u8EAB\u8FB9"
  };
  function Home(root) {
    const role = activeRole();
    const now2 = /* @__PURE__ */ new Date();
    let quote = null;
    let panel = null;
    let panelTab = "\u6700\u8FD1";
    const offs = [];
    root.innerHTML = `
    <div class="page chat-page v2-chat-page">
      <header class="v2-chat-header">
        <button class="icon-btn flat" id="btnMenu" aria-label="\u5BF9\u8BDD\u7BA1\u7406">${icon("more")}</button>
        <div class="v2-chat-title">
          <div class="v2-chat-name">${esc(role.name)}</div>
          <div class="v2-chat-status"><span class="v2-status-dot"></span>${esc(statusText(role))}</div>
        </div>
        <button class="icon-btn flat" id="btnCall" aria-label="\u8BED\u97F3\u901A\u8BDD">${icon("phone")}</button>
      </header>
      <div class="v2-chat-body" id="chatBody"></div>
      <div class="v2-composer-wrap">
        <div id="panelHost"></div>
        <div class="v2-typing-lane" id="typingLane" aria-live="polite">
          <span class="v2-typing-ava" id="typingAva"></span>
          <span class="v2-typing-text" id="typingText"></span>
          <span class="v2-typing-dots"><i></i><i></i><i></i></span>
        </div>
        <div class="v2-composer" id="composer">
          <div class="v2-quote-bar" id="quoteBar" hidden>
            <span class="v2-quote-icon">${icon("reply")}</span>
            <span class="v2-quote-copy"><strong id="quoteTitle">\u56DE\u590D</strong><span class="v2-quote-text" id="quoteText"></span></span>
            <button id="quoteClose" aria-label="\u53D6\u6D88\u5F15\u7528">${icon("close")}</button>
          </div>
          <div class="v2-input-row">
            <textarea id="input" rows="1" placeholder="\u53D1\u6761\u6D88\u606F\u5427..." maxlength="1000"></textarea>
            <button class="v2-expand" id="btnExpand" aria-label="\u5C55\u5F00\u8F93\u5165">${icon("scan")}</button>
          </div>
          <div class="v2-tools">
            <button class="v2-poke" data-tool="poke">${icon("tap")}\u6233\u4E00\u6233</button>
            <button class="v2-tool" data-tool="emoji" aria-label="\u8868\u60C5">${icon("smile")}</button>
            <button class="v2-tool" data-tool="more" aria-label="\u66F4\u591A">${icon("plusSquare")}</button>
            <button class="v2-send" id="btnSend" disabled>\u53D1\u9001</button>
          </div>
        </div>
      </div>
    </div>`;
    const body = root.querySelector("#chatBody");
    const input = root.querySelector("#input");
    const sendBtn = root.querySelector("#btnSend");
    const panelHost = root.querySelector("#panelHost");
    const quoteBar = root.querySelector("#quoteBar");
    const quoteText = root.querySelector("#quoteText");
    function atBottom() {
      return body.scrollHeight - body.scrollTop - body.clientHeight < 100;
    }
    function scrollBottom(smooth = false) {
      body.scrollTo({ top: body.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    }
    const typingLane = root.querySelector("#typingLane");
    const typingAva = root.querySelector("#typingAva");
    const typingText = root.querySelector("#typingText");
    let typingAvaPainted = false;
    function paintTyping() {
      const on = getTyping(role.id);
      typingLane.classList.toggle("on", on);
      if (!on) return;
      if (typingText.textContent !== `${role.name} \u6B63\u5728\u8F93\u5165`) typingText.textContent = `${role.name} \u6B63\u5728\u8F93\u5165`;
      if (!typingAvaPainted) {
        typingAva.innerHTML = avatarHtml(role, "sm");
        typingAvaPainted = true;
      }
    }
    function renderQuoteBlock(message) {
      if (!message.quoteId) return "";
      const q = getMessage(message.quoteId);
      if (!q) return "";
      const quoted = q.text || (q.kind === "image" ? "\u56FE\u7247" : q.kind === "sticker" ? "\u8868\u60C5\u5305" : "\uFF08\u5185\u5BB9\uFF09");
      return `<div class="v2-quote-block"><div class="v2-quote-body">${esc(String(quoted).slice(0, 140))}</div></div>`;
    }
    function statusHtml(m) {
      if (m.from !== "me" || m.kind === "action" || m.kind === "system") return "";
      if (m.status === "sending") return `<span class="v2-msg-status">\u53D1\u9001\u4E2D</span>`;
      if (m.status === "read" && db.data.settings.chat.readReceipt) {
        return db.data.settings.chat.receiptStyle === "icon" ? `<span class="v2-msg-status read">\u2713\u2713</span>` : `<span class="v2-msg-status read">\u5DF2\u8BFB</span>`;
      }
      return "";
    }
    function msgTimeLabel(at) {
      const d = new Date(at);
      if (!Number.isFinite(d.getTime())) return "";
      const day = ymd(d);
      if (day === ymd(/* @__PURE__ */ new Date())) return hm(d);
      if (day === ymd(addDays(/* @__PURE__ */ new Date(), -1))) return `\u6628\u5929 ${hm(d)}`;
      const sameYear = d.getFullYear() === (/* @__PURE__ */ new Date()).getFullYear();
      return `${sameYear ? "" : d.getFullYear() + "\u5E74"}${d.getMonth() + 1}\u6708${d.getDate()}\u65E5 ${hm(d)}`;
    }
    function renderBubble(m) {
      if (m.kind === "system" || m.kind === "call") {
        const type = m.eventType || (String(m.text || "").includes("\u672A\u63A5\u542C") ? "call_missed" : "call_ended");
        const eventIcon = String(type).startsWith("call") ? "phone" : type === "no_cards" ? "cards" : "alertCircle";
        return `<div class="v2-event-time">${esc(hm(new Date(m.at)))}</div><div class="v2-system-event ${esc(type || "")}">${icon(eventIcon)}<span>${esc(m.reason || m.text || "")}</span></div>`;
      }
      if (m.kind === "action") {
        return `<div class="v2-action-event">${esc(actionText(m.text, role, m.from))}</div>`;
      }
      const isMe = m.from === "me";
      const who = isMe ? db.data.profile : role;
      const quoteHtml = renderQuoteBlock(m);
      let inner = "";
      if (m.kind === "image") {
        inner = `${quoteHtml}<div class="v2-image-message">${m.image ? `<button class="v2-image-bubble" data-full-image data-full-name="${esc(m.text || "\u7167\u7247")}"><img src="${esc(m.image)}" alt="\u7167\u7247" loading="lazy" decoding="async"></button>` : `<div class="v2-image-ph">\u7167\u7247</div>`}${m.text && m.text !== "\u7167\u7247" ? `<div class="v2-image-caption">${esc(m.text)}</div>` : ""}</div>`;
      } else if (m.kind === "sticker") {
        inner = `${quoteHtml}${m.image ? `<button class="v2-sticker-bubble" data-full-image data-full-name="${esc(m.text || "\u8868\u60C5\u5305")}"><img src="${esc(m.image)}" alt="${esc(m.text || "\u8868\u60C5\u5305")}" loading="lazy" decoding="async"></button>` : `<span>${esc(m.text || "\u8868\u60C5\u5305")}</span>`}`;
      } else if (m.kind === "emoji") {
        inner = `${quoteHtml}<div class="v2-emoji-bubble">${esc(m.text)}</div>`;
      } else {
        inner = `<div class="v2-bubble">${quoteHtml}<div class="v2-bubble-text">${esc(m.text || "")}</div></div>`;
      }
      return `<div class="msg-group ${isMe ? "me" : "ta"} v2-msg-group" data-mid="${m.id}">
      <button class="msg-avatar v2-msg-avatar" data-profile="${isMe ? "me" : role.id}" aria-label="\u67E5\u770B\u8D44\u6599">${avatarHtml(who, `sm ${isMe ? "me-avatar" : "role-avatar"}`)}</button>
      <div class="msg-stack v2-msg-stack">
        ${inner}
        <div class="v2-msg-time">${esc(msgTimeLabel(m.at))}${statusHtml(m)}</div>
      </div>
    </div>`;
    }
    const RENDER_STEP = 300;
    let renderCount = RENDER_STEP;
    let renderRoleId = null;
    let lastMessageFp = "";
    let lastRenderedDay = "";
    function messageFingerprint() {
      const list = db.data.messages;
      let count = 0;
      let lastId = "";
      let lastAt = -Infinity;
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        if (m.roleId !== role.id) continue;
        count++;
        if (Number(m.at) >= lastAt) {
          lastAt = Number(m.at);
          lastId = m.id;
        }
      }
      return `${count}:${lastId}`;
    }
    function daySeparatorHtml(at) {
      const day = ymd(new Date(at));
      const label = day === ymd(/* @__PURE__ */ new Date()) ? "\u4ECA\u5929" : day === ymd(addDays(/* @__PURE__ */ new Date(), -1)) ? "\u6628\u5929" : fmtDateCN(day);
      return `<div class="v2-day-sep"><span>${esc(label)} ${esc(hm(new Date(at)))}</span></div>`;
    }
    function renderList({ keepScroll = false } = {}) {
      if (renderRoleId !== role.id) {
        renderRoleId = role.id;
        renderCount = RENDER_STEP;
      }
      const top = body.scrollTop;
      const all = messagesFor(role.id);
      const start2 = Math.max(0, all.length - renderCount);
      const list = start2 > 0 ? all.slice(start2) : all;
      let html = "";
      if (start2 > 0) {
        html += `<div class="v2-load-earlier" data-load-earlier="1"><span class="v2-load-earlier-btn">\u52A0\u8F7D\u66F4\u65E9\u7684 ${start2} \u6761\u6D88\u606F</span></div>`;
      }
      let lastDay = "";
      list.forEach((m) => {
        const day = ymd(new Date(m.at));
        if (day !== lastDay) {
          lastDay = day;
          html += daySeparatorHtml(m.at);
        }
        html += renderBubble(m);
      });
      if (!all.length) {
        html += emptyState({
          ic: "message",
          title: "\u8FD8\u6CA1\u6709\u6D88\u606F\u8BB0\u5F55",
          text: '\u8FD9\u6BB5\u5BF9\u8BDD\u7684\u8BB0\u5F55\u4E3A\u7A7A\u3002\u53EF\u4EE5\u4ECE\u4E00\u53E5\u95EE\u5019\u5F00\u59CB\uFF0C\u91CD\u65B0\u5199\u4E0B\u4F60\u4EEC\u7684\u7B2C\u4E00\u6761\u6D88\u606F\u3002<br><span class="v2-empty-hint">\u5BF9\u8BDD\u4E0E\u5B57\u5361\u4ECD\u4F1A\u4FDD\u7559</span>'
        });
      }
      body.innerHTML = html;
      if (keepScroll) body.scrollTop = top;
      lastRenderedDay = lastDay;
      lastMessageFp = messageFingerprint();
    }
    function appendMessage(m) {
      if (!m || m.roleId !== role.id) return false;
      if (body.querySelector(`[data-mid="${CSS.escape(String(m.id))}"]`)) return false;
      const empty = body.querySelector(".empty");
      if (empty) empty.remove();
      const day = ymd(new Date(m.at));
      let html = "";
      if (day !== lastRenderedDay) {
        html += daySeparatorHtml(m.at);
        lastRenderedDay = day;
      }
      html += renderBubble(m);
      body.insertAdjacentHTML("beforeend", html);
      renderCount += 1;
      lastMessageFp = messageFingerprint();
      return true;
    }
    let loadingEarlier = false;
    function loadEarlier() {
      if (loadingEarlier) return;
      const allNow = messagesFor(role.id);
      if (allNow.length <= renderCount) return;
      loadingEarlier = true;
      const prevH = body.scrollHeight;
      const prevTop = body.scrollTop;
      renderCount += RENDER_STEP;
      renderList();
      body.scrollTop = prevTop + (body.scrollHeight - prevH);
      setTimeout(() => {
        loadingEarlier = false;
      }, 150);
    }
    body.addEventListener("scroll", () => {
      if (body.scrollTop > 60) return;
      loadEarlier();
    }, { passive: true });
    body.addEventListener("click", (e) => {
      if (!e.target.closest("[data-load-earlier]")) return;
      loadEarlier();
    });
    renderList();
    paintTyping();
    const SCROLL_KEY = "clip.chatScroll." + role.id;
    const savedScroll = sessionStorage.getItem(SCROLL_KEY);
    requestAnimationFrame(() => {
      if (savedScroll) body.scrollTop = Number(savedScroll) || 0;
      else scrollBottom();
    });
    const focusId = sessionStorage.getItem("clip.focus");
    if (focusId) {
      sessionStorage.removeItem("clip.focus");
      const focusAll = messagesFor(role.id);
      const focusIdx = focusAll.findIndex((x) => x.id === focusId);
      const focusNeed = focusIdx >= 0 ? focusAll.length - focusIdx : 0;
      if (focusNeed > renderCount && Math.ceil(focusNeed / RENDER_STEP) * RENDER_STEP <= 2e3) {
        renderCount = Math.ceil(focusNeed / RENDER_STEP) * RENDER_STEP;
        renderList();
      }
      setTimeout(() => {
        const node = body.querySelector(`[data-mid="${focusId}"]`);
        if (!node) return;
        node.scrollIntoView({ block: "center", behavior: "smooth" });
        node.classList.add("v2-focus");
        setTimeout(() => node.classList.remove("v2-focus"), 1800);
      }, 260);
    }
    function refreshSend() {
      sendBtn.disabled = !input.value.trim();
    }
    autoGrow(input);
    input.addEventListener("input", refreshSend);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        doSend();
      }
    });
    refreshSend();
    function setQuote(q) {
      quote = q;
      quoteBar.hidden = !q;
      if (q) {
        quoteText.textContent = q.text || "";
        root.querySelector("#quoteTitle").textContent = `\u56DE\u590D ${q.name || role.name}`;
      }
    }
    function closePanel() {
      panel = null;
      panelHost.innerHTML = "";
      root.querySelectorAll("[data-tool]").forEach((b) => b.classList.remove("on"));
    }
    function doSend() {
      const text = input.value.trim();
      if (!text) return;
      input.value = "";
      input.style.height = "auto";
      closePanel();
      sendMessage({ roleId: role.id, text, quoteId: quote?.id || null });
      setQuote(null);
      refreshSend();
      scrollBottom(true);
    }
    sendBtn.addEventListener("click", doSend);
    root.querySelector("#quoteClose").addEventListener("click", () => setQuote(null));
    function openBigComposer() {
      const q = quote;
      const sheet = openSheet({
        title: "\u534A\u5C4F\u8F93\u5165",
        className: "v2-big-input-sheet",
        headExtra: `<button class="v2-big-head-toggle" id="bigToggle"><span id="bigToggleLabel">\u9002\u5408\u8F83\u957F\u5185\u5BB9</span>${icon("scan")}</button>`,
        body: `<div class="v2-big-input-wrap"><textarea id="bigInput" maxlength="1000" placeholder="\u8BF7\u8F93\u5165\u5185\u5BB9...">${esc(input.value)}</textarea></div>
        <div class="v2-big-input-status"><span id="bigStatus">${q ? `\u5F15\u7528\uFF1A${esc((q.text || "").slice(0, 24))}` : "\u7EE7\u7EED\u8F93\u5165"}</span><span id="bigCount">${input.value.length} \u5B57</span></div>`,
        footer: `<button class="btn" id="bigCancel">\u53D6\u6D88</button><button class="btn green" id="bigSend">\u53D1\u9001\u6D88\u606F</button>`,
        onMount(api) {
          api.el.insertAdjacentHTML("afterbegin", '<div class="v2-sheet-grab" id="bigGrab" aria-hidden="true"><i></i></div>');
          const ta = api.body.querySelector("#bigInput");
          const toggle = api.el.querySelector("#bigToggle");
          const toggleLabel = api.el.querySelector("#bigToggleLabel");
          const title = api.el.querySelector(".sheet-title");
          const status = api.body.querySelector("#bigStatus");
          const count = api.body.querySelector("#bigCount");
          const send = api.el.querySelector("#bigSend");
          const setCount = () => {
            count.textContent = `${ta.value.length} \u5B57`;
          };
          const syncTitle = () => {
            const expanded = api.el.classList.contains("expanded");
            title.textContent = expanded ? "\u62C9\u957F\u8F93\u5165\u6846" : "\u534A\u5C4F\u8F93\u5165";
            toggleLabel.textContent = expanded ? "\u5927\u9762\u79EF\u7F16\u8F91" : "\u9002\u5408\u8F83\u957F\u5185\u5BB9";
            status.textContent = q ? `\u5F15\u7528\uFF1A${(q.text || "").slice(0, 24)}` : expanded ? "\u4E0B\u6ED1\u53EF\u8FD8\u539F\u534A\u5C4F" : "\u4E0A\u6ED1\u53EF\u62C9\u957F";
          };
          const setExpanded = (value) => {
            api.el.classList.toggle("expanded", !!value);
            syncTitle();
          };
          ta.addEventListener("input", () => {
            input.value = ta.value;
            autoGrow(input);
            refreshSend();
            setCount();
          });
          toggle.onclick = () => {
            setExpanded(!api.el.classList.contains("expanded"));
          };
          const grab = api.el.querySelector("#bigGrab");
          const head = api.el.querySelector(".sheet-head");
          let drag = null;
          const dragStart = (e) => {
            if (e.target.closest("button, a, input, textarea, select")) return;
            if (e.pointerType === "mouse" && e.button !== 0) return;
            drag = { id: e.pointerId, y: e.clientY };
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
            }
          };
          const dragMove = (e) => {
            if (!drag || e.pointerId !== drag.id) return;
            const dy = e.clientY - drag.y;
            if (dy < -36 && !api.el.classList.contains("expanded")) {
              setExpanded(true);
              drag.y = e.clientY;
            } else if (dy > 36 && api.el.classList.contains("expanded")) {
              setExpanded(false);
              drag.y = e.clientY;
            }
          };
          const dragEnd = (e) => {
            if (!drag || e.pointerId !== drag.id) return;
            drag = null;
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {
            }
          };
          for (const el of [grab, head]) {
            if (!el) continue;
            el.addEventListener("pointerdown", dragStart);
            el.addEventListener("pointermove", dragMove);
            el.addEventListener("pointerup", dragEnd);
            el.addEventListener("pointercancel", dragEnd);
          }
          ta.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
              e.preventDefault();
              send.click();
            }
          });
          api.el.querySelector("#bigCancel").onclick = () => api.close();
          send.onclick = () => {
            const text = ta.value.trim();
            if (!text) return;
            input.value = "";
            input.style.height = "auto";
            refreshSend();
            setQuote(null);
            sendMessage({ roleId: role.id, text, quoteId: q?.id || null });
            api.close(() => {
              scrollBottom(true);
            });
          };
          syncTitle();
          const vv = window.visualViewport;
          const applyKb = () => {
            if (!vv) return;
            const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
            api.el.style.setProperty("--kb-h", kb + "px");
          };
          applyKb();
          const onKb = () => applyKb();
          if (vv) {
            vv.addEventListener("resize", onKb);
            vv.addEventListener("scroll", onKb);
          }
          window.addEventListener("resize", onKb);
          const obs = new MutationObserver(() => {
            if (!document.body.contains(api.el)) {
              obs.disconnect();
              if (vv) {
                vv.removeEventListener("resize", onKb);
                vv.removeEventListener("scroll", onKb);
              }
              window.removeEventListener("resize", onKb);
            }
          });
          obs.observe(document.body, { childList: true, subtree: true });
          ta.focus();
          ta.selectionStart = ta.selectionEnd = ta.value.length;
          setCount();
        }
      });
      return sheet;
    }
    root.querySelector("#btnExpand").addEventListener("click", openBigComposer);
    function recentCards() {
      const ids = db.data.ui.recentCards || [];
      return ids.map((id) => db.data.wordCards.find((c) => c.id === id && !c.blocked)).filter(Boolean);
    }
    function openEmojiPanel() {
      const tabs = ["\u6700\u8FD1", "\u52A8\u4F5C\u8BCD", "\u8868\u60C5\u5305", "Emoji"];
      const api = openSheet({
        title: "\u8868\u60C5",
        className: "v2-emoji-sheet",
        headExtra: `<button class="v2-card-lib" id="panelCardLib">${icon("cards")}\u5B57\u5361\u5E93</button>`,
        body: `<div class="v2-panel-tabs">${tabs.map((t) => `<button class="${t === panelTab ? "on" : ""}" data-tab="${t}">${t}</button>`).join("")}</div>
        <div class="v2-emoji-sort"><span>${icon("clock")}\u6309\u6700\u8FD1\u4F7F\u7528\u6392\u5E8F</span><span>\u6700\u65B0\u5728\u524D</span></div>
        <div class="v2-panel-grid" id="panelGrid"></div>
        <button class="v2-emoji-add" id="panelAdd">${icon("cards")}<div><b>\u53BB\u5B57\u5361\u5E93\u6DFB\u52A0\u65B0\u5185\u5BB9</b><small>\u52A8\u4F5C\u8BCD\u3001\u8868\u60C5\u5305\u548C Emoji \u90FD\u53EF\u7EE7\u7EED\u8865\u5145</small></div>${icon("right")}</button>`,
        onMount(a) {
          const grid = a.body.querySelector("#panelGrid");
          const drawTab = (tab) => {
            panelTab = tab;
            a.body.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
            let items = [];
            if (tab === "\u6700\u8FD1") items = recentCards();
            if (tab === "\u52A8\u4F5C\u8BCD") items = actionCards();
            if (tab === "\u8868\u60C5\u5305") items = stickerCards();
            if (tab === "Emoji") items = emojiCards();
            if (!items.length && tab === "\u6700\u8FD1") items = [...actionCards(), ...emojiCards()].slice(0, 12);
            if (!items.length) {
              grid.innerHTML = `<div class="v2-panel-empty">\u8FD9\u91CC\u8FD8\u6CA1\u6709\u5185\u5BB9\uFF0C\u53BB\u5B57\u5361\u5E93\u6DFB\u52A0</div>`;
              return;
            }
            if (tab === "\u6700\u8FD1") {
              grid.className = "v2-panel-grid recent";
              grid.innerHTML = items.map((c) => {
                if (c.cat === "sticker") return `<button class="v2-recent-cell" data-card="${esc(c.id)}"><img src="${esc(c.image || "")}" alt="${esc(c.text || "")}" loading="lazy" decoding="async"><small>\u8868\u60C5\u5305</small></button>`;
                if (c.cat === "poke") return `<button class="v2-recent-cell action" data-card="${esc(c.id)}"><span>${esc(c.label || POKE_LABELS[c.text] || String(c.text || "").replace(/\{target\}/g, role.name))}</span><small>\u52A8\u4F5C\u8BCD</small></button>`;
                return `<button class="v2-recent-cell emoji" data-card="${esc(c.id)}"><span>${esc(c.text || "")}</span><small>Emoji</small></button>`;
              }).join("");
            } else {
              grid.className = "v2-panel-grid" + (tab === "\u52A8\u4F5C\u8BCD" ? " actions" : tab === "\u8868\u60C5\u5305" ? " stickers" : tab === "Emoji" ? " emojis" : "");
              grid.innerHTML = items.map((c) => {
                if (tab === "\u8868\u60C5\u5305" || c.cat === "sticker") return `<button class="v2-sticker-cell" data-card="${esc(c.id)}"><img src="${esc(c.image || "")}" alt="${esc(c.text || "")}" loading="lazy" decoding="async"><span>${esc(c.text || "")}</span></button>`;
                if (tab === "\u52A8\u4F5C\u8BCD" || c.cat === "poke") return `<button class="v2-action-cell" data-card="${esc(c.id)}">${esc(c.label || POKE_LABELS[c.text] || String(c.text || "").replace(/\{target\}/g, role.name))}</button>`;
                return `<button class="v2-emoji-cell" data-card="${esc(c.id)}">${esc(c.text || "")}</button>`;
              }).join("");
            }
          };
          drawTab(panelTab);
          a.body.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => drawTab(b.dataset.tab));
          const catOfTab = { "\u52A8\u4F5C\u8BCD": "poke", "\u8868\u60C5\u5305": "sticker", "Emoji": "emoji" };
          const toCardLib = () => {
            const c = catOfTab[panelTab];
            go(c ? "/cards?cat=" + c : "/cards");
          };
          a.el.querySelector("#panelCardLib").onclick = () => a.close(toCardLib);
          a.el.querySelector("#panelAdd").onclick = () => a.close(toCardLib);
          grid.addEventListener("click", (e) => {
            const b = e.target.closest("[data-card]");
            if (!b) return;
            const c = db.data.wordCards.find((x) => x.id === b.dataset.card);
            if (!c) return;
            addRecentCard(c.id);
            if (c.cat === "poke") sendAction(role.id, c.text, "me");
            else if (c.cat === "sticker") sendSticker(c.image, c.text, role.id);
            else if (c.cat === "emoji") sendEmoji(c.text, role.id);
            a.close(() => {
              scrollBottom(true);
            });
          });
        }
      });
      return api;
    }
    function openSendCollectionSheet() {
      const list = collectionsFor(role.id);
      if (!list.length) {
        toast("\u8FD8\u6CA1\u6709\u6536\u85CF\u5185\u5BB9", { ic: "bookmark" });
        return;
      }
      let selected = list[0].id;
      const api = openSheet({
        title: "\u53D1\u9001\u6536\u85CF",
        body: `<div class="v2-fav-pick-list">${list.map((c) => `
        <button class="v2-fav-pick ${c.id === selected ? "on" : ""}" data-pick="${esc(c.id)}">
          <span class="v2-fav-pick-type">${esc(collectionTypeText(c.type))}</span>
          <span class="v2-fav-pick-main"><b>${esc(c.title || c.text || "")}</b><span>${esc(c.author === "me" ? "\u6211\u5199\u7684" : role.name + "\u5199\u7684")} \xB7 ${esc(new Date(c.collectedAt).toLocaleDateString("zh-CN"))}</span></span>
        </button>`).join("")}</div>`,
        footer: `<button class="btn primary block" id="sendFav">\u53D1\u9001\u5230\u5F53\u524D\u804A\u5929</button>`,
        onMount(a) {
          a.body.querySelectorAll("[data-pick]").forEach((b) => b.onclick = () => {
            selected = b.dataset.pick;
            a.body.querySelectorAll("[data-pick]").forEach((x) => x.classList.toggle("on", x === b));
          });
          a.body.parentElement.querySelector("#sendFav").onclick = () => {
            const c = list.find((x) => x.id === selected);
            if (!c) return;
            sendMessage({
              roleId: role.id,
              kind: "text",
              text: c.text || c.title || "",
              meta: { collection: { id: c.id, type: c.type, title: c.title, author: c.author, text: c.text } }
            });
            a.close(() => {
              scrollBottom(true);
            });
          };
        }
      });
    }
    function openMorePanel() {
      const api = openSheet({
        title: "\u66F4\u591A\u5185\u5BB9",
        body: `<div class="v2-more-grid">
        <button data-more="camera"><span>${icon("camera")}</span><b>\u62CD\u7167</b><small>\u62CD\u6444\u5F53\u524D\u753B\u9762</small></button>
        <button data-more="photo"><span>${icon("image")}</span><b>\u7167\u7247</b><small>\u4ECE\u76F8\u518C\u9009\u62E9</small></button>
        <button data-more="favorite"><span>${icon("bookmark")}</span><b>\u6536\u85CF</b><small>\u53D1\u9001\u5DF2\u6536\u85CF\u5185\u5BB9</small></button>
      </div>`,
        onMount(a) {
          a.body.querySelectorAll("[data-more]").forEach((b) => b.onclick = async () => {
            const k = b.dataset.more;
            if (k === "favorite") {
              a.close(() => go("/home/send-collection"));
              return;
            }
            const image = await pickOneImage();
            if (!image) return;
            a.close(() => {
              sendMessage({ roleId: role.id, kind: "image", text: "\u7167\u7247", image });
              scrollBottom(true);
            });
          });
        }
      });
      return api;
    }
    function togglePanel(kind) {
      if (kind === "emoji") openEmojiPanel();
      else openMorePanel();
    }
    root.querySelectorAll("[data-tool]").forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.tool === "poke") {
        pushPoke(role.id);
        scrollBottom(true);
        return;
      }
      togglePanel(b.dataset.tool);
    }));
    let pressTimer = null, pressStart = null, pressEl = null;
    function openMsgMenu(g) {
      const id = g.dataset.mid;
      const m = getMessage(id);
      if (!m || m.kind === "system" || m.kind === "call" || m.kind === "action") return;
      const mine = m.from === "me";
      const items = [];
      if (db.data.settings.chat.quote) {
        items.push({ label: "\u5F15\u7528", icon: "reply", onClick: () => {
          setQuote({ id: m.id, text: m.text || "", name: mine ? "\u6211" : role.name });
          input.focus();
        } });
      }
      items.push({ label: "\u590D\u5236", icon: "copy", onClick: async () => {
        await copyText(m.text || "");
        toast("\u5DF2\u590D\u5236", { ic: "check" });
      } });
      items.push({ label: "\u6536\u85CF", icon: "bookmark", onClick: () => collect({ type: "message", item: m, roleId: role.id, author: mine ? "me" : role.id, text: m.text || "", sourceAt: m.at }) });
      items.push({ label: "\u5220\u9664", icon: "trash", danger: true, onClick: async () => {
        if (!await confirmDialog({ title: "\u5220\u9664\u8FD9\u6761\u6D88\u606F\uFF1F", text: "\u53EA\u5728\u672C\u673A\u5220\u9664\uFF0C\u4E0D\u4F1A\u64A4\u56DE\u3002", ok: "\u5220\u9664", danger: true })) return;
        db.data.messages = db.data.messages.filter((x) => x.id !== m.id);
        save();
        renderList();
      } });
      openMenu(g, items, { align: "right", variant: "message" });
    }
    body.addEventListener("pointerdown", (e) => {
      const g = e.target.closest(".v2-msg-group");
      if (!g) return;
      pressEl = g;
      pressStart = { x: e.clientX, y: e.clientY };
      clearTimeout(pressTimer);
      pressTimer = setTimeout(() => {
        if (pressEl) openMsgMenu(pressEl);
      }, 360);
    });
    body.addEventListener("pointermove", (e) => {
      if (!pressStart) return;
      if (Math.abs(e.clientX - pressStart.x) > 10 || Math.abs(e.clientY - pressStart.y) > 10) clearTimeout(pressTimer);
    });
    body.addEventListener("pointerup", () => {
      clearTimeout(pressTimer);
      pressStart = null;
    });
    body.addEventListener("pointercancel", () => {
      clearTimeout(pressTimer);
      pressStart = null;
    });
    body.addEventListener("contextmenu", (e) => {
      if (e.target.closest(".v2-msg-group")) e.preventDefault();
    });
    body.addEventListener("click", (e) => {
      const av = e.target.closest(".msg-avatar");
      if (av) {
        const who = av.dataset.profile;
        go(who === "me" ? "/profile/me" : "/profile/ta");
        return;
      }
      const im = e.target.closest("[data-full-image]");
      if (im) {
        const src = im.dataset.fullImage || im.querySelector("img")?.src || "";
        if (src) openImageViewer({ src, name: im.dataset.fullName || "" });
      }
    });
    root.querySelector("#btnMenu").addEventListener("click", openDrawer);
    root.querySelector("#btnCall").addEventListener("click", () => go("/call"));
    let edgeX = 0, edgeY = 0, edgeT = 0;
    root.addEventListener("touchstart", (e) => {
      const t = e.touches[0];
      edgeX = t.clientX;
      edgeY = t.clientY;
      edgeT = Date.now();
    }, { passive: true });
    root.addEventListener("touchend", (e) => {
      const t = e.changedTouches[0];
      if (edgeX < 30 && t.clientX - edgeX > 64 && Math.abs(t.clientY - edgeY) < 50 && Date.now() - edgeT < 600) openDrawer();
    }, { passive: true });
    offs.push(bus.on("msg:new", (m) => {
      if (m.roleId !== role.id) return;
      const stick = atBottom() || m.from === "me";
      appendMessage(m);
      if (stick) scrollBottom(true);
    }));
    offs.push(bus.on("msg:update", (m) => {
      if (m.roleId !== role.id) return;
      const group = body.querySelector(`[data-mid="${CSS.escape(String(m.id))}"]`);
      const timeNode = group && group.querySelector(".v2-msg-time");
      if (timeNode) timeNode.innerHTML = `${esc(msgTimeLabel(m.at))}${statusHtml(m)}`;
    }));
    offs.push(bus.on("typing", (d) => {
      if (d.roleId !== role.id) return;
      const stick = atBottom();
      paintTyping();
      if (stick) {
        scrollBottom();
        setTimeout(() => {
          if (stick) scrollBottom();
        }, 210);
      }
    }));
    offs.push(bus.on("ai:toggle", () => {
      renderList({ keepScroll: true });
    }));
    offs.push(bus.on("role:status", (r) => {
      if (!r || r.id !== role.id) return;
      const el = root.querySelector(".v2-chat-status");
      if (el) el.innerHTML = `<span class="v2-status-dot"></span>${esc(statusText(role))}`;
    }));
    function flushMissedMessages() {
      if (document.hidden) return;
      if (messageFingerprint() === lastMessageFp) return;
      const stick = atBottom();
      renderList({ keepScroll: !stick });
      if (stick) scrollBottom();
    }
    const messageSyncTimer = setInterval(flushMissedMessages, 1e3);
    document.addEventListener("visibilitychange", flushMissedMessages);
    window.addEventListener("focus", flushMissedMessages);
    return () => {
      offs.forEach((f) => f());
      clearTimeout(pressTimer);
      clearInterval(messageSyncTimer);
      document.removeEventListener("visibilitychange", flushMissedMessages);
      window.removeEventListener("focus", flushMissedMessages);
      try {
        sessionStorage.setItem(SCROLL_KEY, String(body.scrollTop));
      } catch {
      }
    };
  }
  function favDate(ms) {
    const d = new Date(ms);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function SendCollectionView(root) {
    const role = activeRole();
    const list = collectionsFor(role.id);
    let selected = list[0]?.id || "";
    root.innerHTML = `<div class="page v2-send-fav-page">
    <header class="appbar">
      <button class="icon-btn flat" id="btnBack" aria-label="\u8FD4\u56DE">${icon("back")}</button>
      <div class="appbar-title grow">\u53D1\u9001\u6536\u85CF</div>
    </header>
    <div class="page-body pad v2-send-fav-scroll">
      ${list.length ? `<div class="v2-send-fav-head"><b>\u9009\u62E9\u6536\u85CF\u5185\u5BB9</b><span>\u5355\u9009</span></div>
        <div class="v2-send-fav-list">${list.map((c) => {
      const isLetter = c.type === "letter";
      return `<button class="v2-fav-send-item ${c.id === selected ? "on" : ""}" data-pick="${esc(c.id)}">
            <span class="v2-fav-radio"></span>
            <span class="v2-fav-send-card">
              <span class="v2-fav-send-top"><span class="v2-fav-type">${icon(c.type === "letter" ? "mail" : "message")}${esc(collectionTypeText(c.type))}</span><span class="v2-fav-author">${esc(c.author === "me" ? "\u6211\u5199\u7684" : role.name + "\u5199\u7684")}</span></span>
              <b>${esc(isLetter ? c.title || c.text || "" : c.text || "")}</b>
              ${isLetter && c.text ? `<p class="v2-fav-excerpt">${esc(c.text)}</p>` : ""}
              <span class="v2-fav-date">${icon("clock")}\u6536\u85CF\u4E8E ${favDate(c.collectedAt)}</span>
            </span>
          </button>`;
    }).join("")}</div>` : emptyState({ ic: "bookmark", title: "\u8FD8\u6CA1\u6709\u6536\u85CF\u5185\u5BB9", text: "\u5148\u5728\u6D88\u606F\u3001\u4FE1\u5C01\u6216\u7559\u8A00\u4E2D\u6536\u85CF\uFF0C\u518D\u4ECE\u8FD9\u91CC\u53D1\u9001\u7ED9 TA\u3002" })}
    </div>
    ${list.length ? `<div class="v2-send-fav-foot"><button class="btn green block" id="sendFav">\u53D1\u9001\u5230\u5F53\u524D\u804A\u5929</button></div>` : ""}
  </div>`;
    root.querySelector("#btnBack").onclick = () => back("/home");
    root.querySelectorAll("[data-pick]").forEach((b) => b.onclick = () => {
      selected = b.dataset.pick;
      root.querySelectorAll("[data-pick]").forEach((x) => x.classList.toggle("on", x === b));
    });
    const send = root.querySelector("#sendFav");
    if (send) send.onclick = () => {
      const c = list.find((x) => x.id === selected);
      if (!c) return;
      sendMessage({
        roleId: role.id,
        kind: "text",
        text: c.text || c.title || "",
        meta: { collection: { id: c.id, type: c.type, title: c.title, author: c.author, text: c.text } }
      });
      back("/home");
    };
    return () => {
    };
  }

  // clip-pwa-2.2/js/v2/views/board.js
  init_ui();
  init_icons();
  init_util();
  var WEEK = ["\u4E00", "\u4E8C", "\u4E09", "\u56DB", "\u4E94", "\u516D", "\u65E5"];
  var boardOpenedThisSession = false;
  function startOfWeekMon(d) {
    const x = startOfDay(d);
    const w = (x.getDay() + 6) % 7;
    x.setDate(x.getDate() - w);
    return x;
  }
  function weekOfMonth(d) {
    const first = new Date(d.getFullYear(), d.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;
    return Math.floor((d.getDate() + offset - 1) / 7) + 1;
  }
  function dateLabel(msOrDate) {
    const d = new Date(msOrDate);
    const today = ymd(/* @__PURE__ */ new Date());
    const day = ymd(d);
    if (day === today) return "\u4ECA\u5929";
    const y = /* @__PURE__ */ new Date();
    y.setDate(y.getDate() - 1);
    if (day === ymd(y)) return "\u6628\u5929";
    return fmtDateCN(day);
  }
  function authorOf(note) {
    return note.author === "me" ? { ...db.data.profile, id: "me" } : displayRole(note.author);
  }
  function renderImagesBlock(images = []) {
    const list = (images || []).filter(Boolean);
    if (!list.length) return "";
    return `<div class="v2-note-images">${list.map((src) => `<button class="v2-note-img" data-full-image><img src="${esc(src)}" alt="\u7559\u8A00\u56FE\u7247" loading="lazy" decoding="async"></button>`).join("")}</div>`;
  }
  function noteCard(n, keyword = "") {
    const person = authorOf(n);
    const mine = n.author === "me";
    return `<article class="v2-note ${mine ? "me" : ""}" data-note="${esc(n.id)}">
    <div class="v2-note-side">${avatarHtml(person, "sm")}</div>
    <div class="v2-note-main">
      <div class="v2-note-bubble">
        ${n.text ? `<div class="v2-note-text">${keyword ? highlight(n.text, keyword) : esc(n.text)}</div>` : ""}
        ${renderImagesBlock(n.images)}
      </div>
      <div class="v2-note-meta"><span>${esc(n.time || hm(new Date(n.at)))}</span></div>
    </div>
  </article>`;
  }
  function calendarHtml(roleId, selected, expanded, notes) {
    const sel = /* @__PURE__ */ new Date(selected + "T12:00:00");
    const y = sel.getFullYear(), m = sel.getMonth();
    const counts = {};
    notes.forEach((n) => {
      counts[n.date] = (counts[n.date] || 0) + 1;
    });
    const monthLabel = `${y}\u5E74${m + 1}\u6708`;
    const sub = expanded ? y === (/* @__PURE__ */ new Date()).getFullYear() && m === (/* @__PURE__ */ new Date()).getMonth() ? "\u672C\u6708" : "\u6309\u6708" : `\u7B2C${weekOfMonth(sel)}\u5468`;
    const start2 = expanded ? new Date(y, m, 1) : startOfWeekMon(sel);
    const cells = [];
    if (expanded) {
      const firstMon = startOfWeekMon(new Date(y, m, 1));
      for (let i = 0; i < 42; i++) {
        const d = new Date(firstMon);
        d.setDate(d.getDate() + i);
        cells.push(d);
      }
    } else {
      for (let i = 0; i < 7; i++) {
        const d = new Date(start2);
        d.setDate(d.getDate() + i);
        cells.push(d);
      }
    }
    return `<div class="v2-calendar ${expanded ? "expanded" : ""}">
    <div class="v2-cal-head">
      <div class="v2-cal-title">${monthLabel} <span>${sub}</span></div>
      <div class="v2-cal-nav">
        <button data-cal="prev" aria-label="\u4E0A\u4E2A\u6708">${icon("left")}</button>
        <button data-cal="next" aria-label="\u4E0B\u4E2A\u6708">${icon("right")}</button>
      </div>
    </div>
    <div class="v2-cal-week">${WEEK.map((w) => `<span>${w}</span>`).join("")}</div>
    <div class="v2-cal-grid">${cells.map((d) => {
      const key = ymd(d);
      const out = d.getMonth() !== m;
      const isSel = key === selected;
      const count = counts[key] || 0;
      return `<button class="v2-cal-day ${out ? "out" : ""} ${isSel ? "on" : ""}" data-cal-day="${key}">
        <span>${d.getDate()}</span>${count ? `<i class="v2-cal-dot"></i>` : ""}
      </button>`;
    }).join("")}</div>
    <button class="v2-cal-toggle" data-cal="toggle">${expanded ? "\u6536\u8D77" : "\u5C55\u5F00"}${icon(expanded ? "up" : "down")}</button>
  </div>`;
  }
  function Board(root, ctx) {
    const role = activeRole();
    const todayStr = ymd(/* @__PURE__ */ new Date());
    let selected = boardOpenedThisSession ? db.data.board.meta.selectedDate || todayStr : todayStr;
    if (!boardOpenedThisSession) {
      boardOpenedThisSession = true;
      db.data.board.meta.selectedDate = todayStr;
    }
    let expanded = !!db.data.board.meta.monthExpanded;
    let dayFilter = !!db.data.board.meta.dayFilter;
    let keyword = "";
    markBoardRead(role.id);
    root.innerHTML = `<div class="page v2-board-page">
    <header class="appbar v2-board-appbar">
      <button class="icon-btn flat" id="btnBack" aria-label="\u8FD4\u56DE">${icon("back")}</button>
      <div class="appbar-title grow">\u7559\u8A00\u677F</div>
    </header>
    <div class="v2-board-search"><button class="searchbar v2-board-search-btn" id="openBoardSearch">${icon("search")}<span>\u641C\u7D22\u7559\u8A00\u5185\u5BB9</span></button></div>
    <div class="v2-board-scroll" id="boardScroll">
      <div id="calendarHost"></div>
      <div class="v2-board-bar">
        <div class="v2-board-count" id="boardCount"></div>
        <div class="v2-seg"><button data-filter="all" class="${!dayFilter ? "on" : ""}">\u5168\u90E8</button><button data-filter="day" class="${dayFilter ? "on" : ""}">\u5F53\u5929</button></div>
      </div>
      <div id="noteList"></div>
    </div>
    <button class="v2-fab" id="btnAdd" aria-label="\u5199\u7559\u8A00">${icon("plus")}</button>
  </div>`;
    const scroll = root.querySelector("#boardScroll");
    const list = root.querySelector("#noteList");
    const calHost = root.querySelector("#calendarHost");
    const countEl = root.querySelector("#boardCount");
    function allNotes() {
      return boardFor(role.id);
    }
    function filtered() {
      let items = allNotes();
      if (keyword.trim()) {
        const k = keyword.trim().toLowerCase();
        items = items.filter((n) => (n.text || "").toLowerCase().includes(k));
      } else if (dayFilter) {
        items = items.filter((n) => n.date === selected);
      }
      return items;
    }
    function drawCalendar() {
      const notes = allNotes();
      calHost.innerHTML = calendarHtml(role.id, selected, expanded, notes);
      const c = calHost.querySelector(".v2-calendar");
      c.querySelectorAll("[data-cal]").forEach((b) => b.onclick = () => {
        const k = b.dataset.cal;
        if (k === "toggle") {
          expanded = !expanded;
          db.data.board.meta.monthExpanded = expanded;
          save();
        } else if (k === "prev" || k === "next") {
          const d = /* @__PURE__ */ new Date(selected + "T12:00:00");
          d.setMonth(d.getMonth() + (k === "next" ? 1 : -1));
          selected = ymd(d);
          db.data.board.meta.selectedDate = selected;
          save();
          dayFilter = true;
          db.data.board.meta.dayFilter = true;
          save();
        }
        draw();
      });
      c.querySelectorAll("[data-cal-day]").forEach((b) => b.onclick = () => {
        selected = b.dataset.calDay;
        dayFilter = true;
        db.data.board.meta.selectedDate = selected;
        db.data.board.meta.dayFilter = true;
        save();
        draw();
      });
    }
    function drawList() {
      const items = filtered();
      countEl.textContent = dayFilter && !keyword.trim() ? `${dateLabel(selected + "T12:00:00")} \xB7 ${items.length} \u6761` : `\u5168\u90E8\u7559\u8A00 \xB7 ${items.length} \u6761`;
      if (!items.length) {
        list.innerHTML = emptyState({
          ic: "message",
          title: keyword.trim() ? "\u6CA1\u6709\u627E\u5230" : "\u8FD8\u6CA1\u6709\u7559\u8A00",
          text: keyword.trim() ? "\u6362\u4E2A\u5173\u952E\u8BCD\u8BD5\u8BD5\u3002" : "\u5199\u4E00\u6761\u7559\u8A00\uFF0C\u6216\u8005\u7B49 TA \u7684\u7B2C\u4E00\u6761\u3002",
          action: keyword.trim() ? "" : '<button class="btn primary" id="emptyWrite">\u5199\u7559\u8A00</button>'
        });
        const w = list.querySelector("#emptyWrite");
        if (w) w.onclick = () => go("/board/write");
        return;
      }
      const groups = {};
      items.forEach((n) => {
        (groups[n.date] = groups[n.date] || []).push(n);
      });
      const days = Object.keys(groups).sort((a, b) => b.localeCompare(a));
      list.innerHTML = days.map((day) => `<section class="v2-note-day">
      <div class="v2-note-daytitle"><span>${esc(dateLabel(day + "T12:00:00"))} \xB7 ${esc(day.slice(5).replace("-", "\u6708"))}\u65E5</span></div>
      ${groups[day].sort((a, b) => b.at - a.at).map(noteCard).join("")}
    </section>`).join("");
    }
    function draw() {
      drawCalendar();
      drawList();
      scroll.querySelectorAll("[data-filter]").forEach((b) => b.classList.toggle("on", b.dataset.filter === (dayFilter ? "day" : "all")));
    }
    function openNote(id) {
      const n = getBoardEntry(id);
      if (!n) return;
      const p = authorOf(n);
      let noteCollected = !!findCollection({ type: "note", sourceId: n.id, roleId: role.id });
      const api = openSheet({
        title: "\u7559\u8A00\u8BE6\u60C5",
        body: `<div class="v2-note-detail">
        <div class="v2-note-detail-date"><span>${esc(fmtDateCN(n.date))} \xB7 ${esc(n.time)}</span><button class="v2-note-collect${noteCollected ? " is-collected" : ""}" id="noteCollect" aria-label="${noteCollected ? "\u5DF2\u6536\u85CF" : "\u6536\u85CF"}">${noteCollected ? iconFill("bookmark") : icon("bookmark")}</button></div>
        <div class="v2-note-detail-head">${avatarHtml(p, "sm")}<b>${esc(n.author === "me" ? "\u6211\u7684\u7559\u8A00" : p.name + "\u7684\u7559\u8A00")}</b></div>
        <div class="v2-paper">
          ${n.text ? `<div class="v2-note-detail-text">${esc(n.text)}</div>` : ""}
          ${renderImagesBlock(n.images)}
        </div>
        <div class="v2-note-detail-actions">
          <button class="btn danger" id="noteDelete">${icon("trash")}\u5220\u9664</button>
          <button class="btn green" id="noteEdit">\u7F16\u8F91\u7559\u8A00</button>
        </div>
      </div>`,
        onMount(a) {
          a.body.querySelector("#noteCollect").onclick = () => {
            const existed = noteCollected;
            collect({ type: "note", item: n, roleId: role.id, author: n.author, text: n.text || "", sourceAt: n.at });
            if (!existed) {
              noteCollected = true;
              const btn = a.body.querySelector("#noteCollect");
              btn.classList.add("is-collected");
              btn.setAttribute("aria-label", "\u5DF2\u6536\u85CF");
              btn.innerHTML = iconFill("bookmark");
            }
          };
          a.body.querySelector("#noteDelete").onclick = async () => {
            if (!await confirmDialog({ title: "\u5220\u9664\u8FD9\u6761\u7559\u8A00\uFF1F", text: "\u5220\u9664\u540E\u4E0D\u53EF\u6062\u590D\uFF0C\u8FD9\u6761\u7559\u8A00\u4E2D\u7684\u56FE\u7247\u4E5F\u4F1A\u4E00\u5E76\u79FB\u9664\u3002", ok: "\u786E\u8BA4\u5220\u9664", danger: true })) return;
            db.data.board.entries = db.data.board.entries.filter((x) => x.id !== n.id);
            save();
            a.close(() => draw());
          };
          a.body.querySelector("#noteEdit").onclick = () => {
            a.close(() => go("/board/edit/" + n.id));
          };
        }
      });
      api.body.querySelectorAll("[data-full-image]").forEach((b) => b.onclick = () => {
        const src = b.dataset.fullImage || b.querySelector("img")?.src || "";
        if (src) openImageViewer({ src, name: "\u7559\u8A00\u56FE\u7247" });
      });
    }
    function bind() {
      root.querySelector("#btnBack").onclick = () => back("/home");
      root.querySelector("#openBoardSearch").onclick = () => go("/board/search");
      root.querySelectorAll("[data-filter]").forEach((b) => b.onclick = () => {
        dayFilter = b.dataset.filter === "day";
        db.data.board.meta.dayFilter = dayFilter;
        save();
        draw();
      });
      root.querySelector("#btnAdd").onclick = () => go("/board/write");
      list.addEventListener("click", (e) => {
        const im = e.target.closest("[data-full-image]");
        if (im) {
          const src = im.dataset.fullImage || im.querySelector("img")?.src || "";
          if (src) {
            e.stopPropagation();
            openImageViewer({ src, name: "\u7559\u8A00\u56FE\u7247" });
          }
          return;
        }
        const note = e.target.closest("[data-note]");
        if (note) openNote(note.dataset.note);
      });
    }
    draw();
    bind();
    if (ctx?.query?.note) setTimeout(() => openNote(ctx.query.note), 80);
    return () => {
    };
  }
  function BoardSearchView(root) {
    const role = activeRole();
    let keyword = "";
    root.innerHTML = `<div class="page v2-board-page">
    <header class="appbar">
      <button class="icon-btn flat" id="btnBack" aria-label="\u8FD4\u56DE">${icon("back")}</button>
      <div class="appbar-title grow">\u641C\u7D22\u7559\u8A00</div>
    </header>
    <div class="v2-board-search">
      <div class="searchbar v2-searchbar-wrap">${icon("search")}<input id="searchBoardInput" placeholder="\u641C\u7D22\u7559\u8A00\u5185\u5BB9" autocomplete="off"><button class="v2-search-cancel" id="searchCancel">\u53D6\u6D88</button></div>
    </div>
    <div class="v2-board-scroll v2-board-search-scroll" id="searchScroll"><div id="searchBody"></div></div>
  </div>`;
    const input = root.querySelector("#searchBoardInput");
    const body = root.querySelector("#searchBody");
    const draw = () => {
      const kw = keyword.trim();
      if (!kw) {
        body.innerHTML = `<div class="v2-search-hint">\u8F93\u5165\u5173\u952E\u8BCD\uFF0C\u641C\u7D22\u5F53\u524D\u89D2\u8272\u7684\u7559\u8A00\u5185\u5BB9\u3002</div>`;
        return;
      }
      const notes = boardFor(role.id).filter((n) => (n.text || "").toLowerCase().includes(kw.toLowerCase())).sort((a, b) => b.at - a.at);
      if (!notes.length) {
        body.innerHTML = emptyState({ ic: "search", title: "\u6CA1\u6709\u627E\u5230\u76F8\u5173\u7559\u8A00", text: "\u6362\u4E2A\u5173\u952E\u8BCD\u8BD5\u8BD5\u3002" });
        return;
      }
      const groups = {};
      notes.forEach((n) => {
        (groups[n.date] = groups[n.date] || []).push(n);
      });
      const days = Object.keys(groups).sort((a, b) => b.localeCompare(a));
      body.innerHTML = `<div class="v2-search-count"><b>\u627E\u5230 ${notes.length} \u6761\u76F8\u5173\u7559\u8A00</b><span>\u6309\u65F6\u95F4\u5012\u5E8F</span></div>
      ${days.map((day) => {
        const d = /* @__PURE__ */ new Date(day + "T12:00:00");
        const label = `${d.getFullYear()} \u5E74 ${d.getMonth() + 1} \u6708 ${d.getDate()} \u65E5`;
        return `<section class="v2-search-day"><div class="v2-search-date"><span>${label}</span></div>${groups[day].sort((a, b) => b.at - a.at).map((n) => noteCard(n, kw)).join("")}</section>`;
      }).join("")}`;
    };
    root.querySelector("#btnBack").onclick = () => back("/board");
    root.querySelector("#searchCancel").onclick = () => back("/board");
    input.addEventListener("input", (e) => {
      keyword = e.target.value;
      draw();
    });
    body.addEventListener("click", (e) => {
      const im = e.target.closest("[data-full-image]");
      if (im) {
        const src = im.dataset.fullImage || im.querySelector("img")?.src || "";
        if (src) {
          e.stopPropagation();
          openImageViewer({ src, name: "\u7559\u8A00\u56FE\u7247" });
        }
        return;
      }
      const note = e.target.closest("[data-note]");
      if (note) go("/board?note=" + encodeURIComponent(note.dataset.note));
    });
    draw();
    setTimeout(() => input.focus(), 60);
    return () => {
    };
  }
  function boardForm(root, existing) {
    const role = activeRole();
    const isEdit = !!existing;
    let images = Array.isArray(existing?.images) ? existing.images.slice() : [];
    const draft = !isEdit ? boardDraft(role.id) : null;
    let date = existing?.date || draft?.date || ymd(/* @__PURE__ */ new Date());
    let time = existing?.time || draft?.time || hm(/* @__PURE__ */ new Date());
    let text = existing?.text || draft?.text || "";
    if (draft?.images && !isEdit) images = draft.images.slice();
    root.innerHTML = `<div class="page v2-write-page ${isEdit ? "is-edit" : ""}">
    <header class="appbar">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">${isEdit ? "\u7F16\u8F91\u7559\u8A00" : "\u5199\u7559\u8A00"}</div>
      ${isEdit ? '<button class="pill sm green" id="btnTopSave">\u4FDD\u5B58</button>' : '<button class="pill sm" id="btnDraft">\u8349\u7A3F</button>'}
    </header>
    <div class="page-body pad">
      <div class="v2-field-head"><span>\u7559\u8A00\u5185\u5BB9</span><span id="charCount">${text.length} / 500</span></div>
      <textarea class="textarea v2-note-input" id="noteText" maxlength="500" placeholder="\u5199\u70B9\u60F3\u7559\u4E0B\u7684\u5185\u5BB9...">${esc(text)}</textarea>
      <div class="v2-write-tools">
        <button class="btn sm" id="btnAddImage">${icon("image")}\u6DFB\u52A0\u56FE\u7247</button>
        <button class="btn sm" id="btnAddCard">${icon("plus")}\u6DFB\u52A0\u5B57\u5361</button>
      </div>
      <div class="v2-write-images">
        <div class="v2-field-head" id="imageHead" hidden><span>\u5DF2\u6DFB\u52A0\u56FE\u7247</span><span id="imageCount"></span></div>
        <div id="imageList"></div>
        <button class="v2-write-photo" id="btnPhotoCard" type="button">
          <span class="v2-write-photo-thumb">${icon("image")}</span>
          <span class="v2-write-photo-text"><b>\u53EF\u6DFB\u52A0\u4E00\u5F20\u73B0\u573A\u7167\u7247</b><small>\u652F\u6301 JPG\u3001PNG\uFF0C\u6700\u591A 9 \u5F20</small></span>
        </button>
      </div>
      <div class="v2-write-section">
        <div class="v2-field-head"><span>\u7559\u8A00\u65F6\u95F4</span><span>${isEdit ? "\u4FEE\u6539\u540E\u6309\u65B0\u65F6\u95F4\u5F52\u6863" : "\u7528\u4E8E\u65E5\u671F\u7B5B\u9009"}</span></div>
        <div class="v2-picker-card">
          <label class="v2-picker-row">
            <span class="v2-picker-ico">${icon("calendar")}</span><b>\u7559\u8A00\u65E5\u671F</b>
            <span class="v2-picker-value" id="noteDateText"></span>
            <span class="v2-picker-chev">${icon("right")}</span>
            <input type="date" id="noteDate" value="${esc(date)}" aria-label="\u7559\u8A00\u65E5\u671F">
          </label>
          <label class="v2-picker-row">
            <span class="v2-picker-ico">${icon("clock")}</span><b>\u5177\u4F53\u65F6\u95F4</b>
            <span class="v2-picker-value" id="noteTimeText"></span>
            <span class="v2-picker-chev">${icon("right")}</span>
            <input type="time" id="noteTime" value="${esc(time)}" aria-label="\u7559\u8A00\u65F6\u95F4">
          </label>
        </div>
      </div>
      <div class="v2-info-box">${icon("info")} ${isEdit ? "\u7F16\u8F91\u53EA\u4FEE\u6539\u8FD9\u6761\u7559\u8A00\uFF0C\u4E0D\u4F1A\u5F71\u54CD\u5176\u4ED6\u65E5\u671F\u6216\u804A\u5929\u9875\u4E2D\u7684\u5373\u65F6\u6D88\u606F\u3002" : "\u7559\u8A00\u4E0D\u4F1A\u89E6\u53D1\u5373\u65F6\u56DE\u590D\u3002TA\u4F1A\u6309\u7167\u804A\u5929\u8BBE\u7F6E\u4E2D\u7684\u65F6\u95F4\u4E0E\u8282\u594F\uFF0C\u81EA\u7531\u67E5\u770B\u5E76\u56DE\u5E94\u3002"}</div>
      <button class="btn green block v2-write-submit" id="btnSubmit">${isEdit ? "\u4FDD\u5B58\u4FEE\u6539" : "\u5199\u5165\u7559\u8A00"}</button>
    </div>
  </div>`;
    const ta = root.querySelector("#noteText");
    const imgList = root.querySelector("#imageList");
    const imageHead = root.querySelector("#imageHead");
    const imageCount = root.querySelector("#imageCount");
    const photoCard = root.querySelector("#btnPhotoCard");
    const dateText = root.querySelector("#noteDateText");
    const timeText = root.querySelector("#noteTimeText");
    const dateInput = root.querySelector("#noteDate");
    const timeInput = root.querySelector("#noteTime");
    const fmtPickerDate = (value) => {
      const parts = String(value || "").split("-");
      if (parts.length !== 3) return value || "";
      return `${Number(parts[0])} \u5E74 ${Number(parts[1])} \u6708 ${Number(parts[2])} \u65E5`;
    };
    const syncPickerText = () => {
      dateText.textContent = fmtPickerDate(date);
      timeText.textContent = time || "";
    };
    const saveDraft = () => {
      if (isEdit) return;
      setBoardDraft(role.id, { text: ta.value, images, date, time });
    };
    const drawImages = () => {
      imageHead.hidden = !images.length;
      imageCount.textContent = `${images.length} \u5F20`;
      photoCard.hidden = !!images.length;
      imgList.innerHTML = images.map((src, i) => `<div class="v2-write-img-card">
      <img src="${esc(src)}" alt="\u73B0\u573A\u7167\u7247">
      <div class="v2-write-img-meta"><b>\u73B0\u573A\u7167\u7247 ${i + 1}</b><span>\u4FDD\u7559\u539F\u56FE\uFF0C\u53EF\u91CD\u65B0\u9009\u62E9\u6216\u79FB\u9664</span></div>
      <button class="v2-write-img-remove" data-rmimg="${i}" aria-label="\u79FB\u9664\u56FE\u7247">${icon("close")}</button>
    </div>`).join("");
    };
    const addImages = async () => {
      const picked = await pickImages({ max: 9 - images.length });
      images = images.concat(picked).slice(0, 9);
      drawImages();
      saveDraft();
    };
    const refresh = () => {
      root.querySelector("#charCount").textContent = `${ta.value.length} / 500`;
      saveDraft();
    };
    ta.addEventListener("input", refresh);
    root.querySelector("#btnAddImage").onclick = addImages;
    photoCard.onclick = addImages;
    imgList.addEventListener("click", (e) => {
      const b = e.target.closest("[data-rmimg]");
      if (!b) return;
      images.splice(+b.dataset.rmimg, 1);
      drawImages();
      saveDraft();
    });
    root.querySelector("#btnBack").onclick = () => back("/board");
    dateInput.onchange = (e) => {
      date = e.target.value;
      syncPickerText();
      saveDraft();
    };
    timeInput.onchange = (e) => {
      time = e.target.value;
      syncPickerText();
      saveDraft();
    };
    drawImages();
    syncPickerText();
    const submit = () => {
      const textValue = ta.value.trim();
      if (!textValue && !images.length) {
        toast("\u5199\u70B9\u4EC0\u4E48\u518D\u7559\u8A00\u5427", { ic: "info" });
        return;
      }
      if (isEdit) {
        existing.text = textValue;
        existing.images = images;
        existing.date = date;
        existing.time = time;
        const [Y, M, D] = date.split("-").map(Number);
        const [hh, mm] = time.split(":").map(Number);
        existing.at = new Date(Y, M - 1, D, hh, mm).getTime();
        save();
        toast("\u7559\u8A00\u5DF2\u4FDD\u5B58", { ic: "check" });
        back("/board");
      } else {
        addBoardEntry({ roleId: role.id, author: "me", text: textValue, images, date, time, source: "user" });
        setBoardDraft(role.id, null);
        toast("\u5DF2\u5199\u5165\u7559\u8A00", { ic: "check" });
        back("/board");
      }
    };
    root.querySelector("#btnSubmit").onclick = submit;
    const topSave = root.querySelector("#btnTopSave");
    if (topSave) topSave.onclick = submit;
    const draftBtn = root.querySelector("#btnDraft");
    if (draftBtn) draftBtn.onclick = () => {
      saveDraft();
      toast("\u8349\u7A3F\u5DF2\u4FDD\u5B58", { ic: "check" });
    };
    const addCard2 = root.querySelector("#btnAddCard");
    if (addCard2) addCard2.onclick = () => {
      const cards = mainCards();
      if (!cards.length) {
        toast("\u4E3B\u5B57\u5361\u4E3A\u7A7A", { ic: "info" });
        return;
      }
      openSheet({
        title: "\u6DFB\u52A0\u5B57\u5361",
        body: `<div class="sheet-actions">${cards.slice(0, 100).map((c) => `<button class="act" data-cardtext="${esc(c.text)}">${esc(c.text)}</button>`).join("")}</div>`,
        onMount(a) {
          a.body.querySelectorAll("[data-cardtext]").forEach((b) => b.onclick = () => {
            ta.value = (ta.value.trim() ? ta.value.trim() + " " : "") + b.dataset.cardtext;
            refresh();
            a.close();
          });
        }
      });
    };
  }
  function BoardWriteView(root) {
    boardForm(root, null);
    return () => {
    };
  }
  function BoardEditView(root, ctx) {
    const note = getBoardEntry(ctx.params.id);
    if (!note) {
      toast("\u8FD9\u6761\u7559\u8A00\u4E0D\u89C1\u4E86", { ic: "info" });
      back("/board");
      return () => {
      };
    }
    boardForm(root, note);
    return () => {
    };
  }
  function NoteRedirect(root, ctx) {
    go("/board?note=" + encodeURIComponent(ctx.params.id), { replace: true });
    return () => {
    };
  }

  // clip-pwa-2.2/js/v2/views/letters.js
  init_ui();
  init_icons();
  init_util();
  var composeDraft = null;
  function monthDayWeek(value) {
    const d = new Date(value);
    const week = ["\u5468\u65E5", "\u5468\u4E00", "\u5468\u4E8C", "\u5468\u4E09", "\u5468\u56DB", "\u5468\u4E94", "\u5468\u516D"][d.getDay()];
    return `${d.getMonth() + 1}\u6708${d.getDate()}\u65E5 \xB7 ${week}`;
  }
  function letterListDate(value) {
    const d = new Date(value);
    const now2 = /* @__PURE__ */ new Date();
    if (ymd(d) === ymd(now2)) return `\u4ECA\u5929 ${hm(d)}`;
    if (d.getFullYear() === now2.getFullYear()) return `${d.getMonth() + 1} \u6708 ${String(d.getDate()).padStart(2, "0")} \u65E5`;
    return `${d.getFullYear()} \u5E74 ${d.getMonth() + 1} \u6708 ${d.getDate()} \u65E5`;
  }
  function originText(letter) {
    const body = String(letter.body || "").replace(/\s+/g, " ").trim();
    return [letter.title || "", body].filter(Boolean).join("\uFF0C").slice(0, 80);
  }
  function letterCard(l, role) {
    const who = l.direction === "in" ? role : { ...db.data.profile };
    const name = l.direction === "in" ? `${role.name}\u5199\u7ED9\u6211` : `\u6211\u5199\u7ED9${role.name}`;
    const hasImg = (l.images || []).length;
    return `<button class="v2-letter-card" data-letter="${esc(l.id)}">
    <div class="v2-letter-top">
      ${avatarHtml(who, "sm")}
      <div class="v2-letter-who"><b>${esc(name)}</b><span>${esc(letterListDate(l.at))}</span></div>
      ${l.direction === "in" && !l.read ? `<i class="v2-unread-dot"></i>` : `<span class="v2-letter-chev">${icon("right")}</span>`}
    </div>
    <div class="v2-letter-title">${esc(l.title || "\u65E0\u9898")}</div>
    <div class="v2-letter-excerpt">${esc((l.body || "").replace(/\s+/g, " ").slice(0, 84))}</div>
    <div class="v2-letter-meta"><span>${hasImg ? `\u542B ${hasImg} \u5F20\u7167\u7247` : "\u6587\u5B57\u4FE1\u4EF6"}</span><span class="v2-letter-pill ${l.direction === "in" && !l.read ? "unread" : ""}">${l.direction === "out" ? "\u5DF2\u5199\u5165\u4FE1\u5C01" : l.read ? "\u5DF2\u8BFB" : "\u672A\u8BFB"}</span></div>
  </button>`;
  }
  function LettersView(root, ctx) {
    const role = activeRole();
    let tab = ["in", "out"].includes(ctx.query.tab) ? ctx.query.tab : "in";
    let readTimer = null;
    root.innerHTML = `<div class="page v2-letters-page">
    <header class="appbar v2-letter-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">\u4FE1\u5C01</div>
    </header>
    <div class="v2-seg v2-letter-tabs">
      <button data-tab="out">\u5199\u4FE1</button><button data-tab="in">\u6536\u4FE1</button>
    </div>
    <div class="v2-letters-scroll" id="letterScroll">
      <div class="v2-letter-sub"><span id="letterSub"></span><span id="letterSort"></span></div>
      <div id="letterList"></div>
    </div>
    <button class="v2-letter-compose-btn" id="btnCompose"><span>\u5199\u4E00\u5C01\u4FE1</span></button>
  </div>`;
    const scroll = root.querySelector("#letterScroll");
    const list = root.querySelector("#letterList");
    const sub = root.querySelector("#letterSub");
    function draw() {
      root.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
      const items = lettersFor(role.id).filter((l) => l.direction === (tab === "in" ? "in" : "out"));
      sub.textContent = tab === "in" ? "\u6700\u8FD1\u6536\u5230" : "\u6700\u8FD1\u5199\u4E0B";
      root.querySelector("#letterSort").textContent = tab === "in" ? "\u6309\u6536\u4FE1\u65F6\u95F4\u6392\u5E8F" : "\u6309\u65F6\u95F4\u6392\u5E8F";
      root.querySelector("#btnCompose").hidden = tab !== "out";
      list.innerHTML = items.length ? items.map((l) => letterCard(l, role)).join("") : emptyState({
        ic: "mail",
        title: tab === "in" ? "\u8FD8\u6CA1\u6709\u6536\u5230\u4FE1" : "\u8FD8\u6CA1\u6709\u5199\u8FC7\u4FE1",
        text: tab === "in" ? "\u7B49 TA \u5199\u6765\uFF0C\u6216\u8005\u5148\u5BC4\u4E00\u5C01\u3002" : "\u5199\u4E00\u5C01\u957F\u4FE1\uFF0C\u628A\u60F3\u8BF4\u7684\u8BDD\u6162\u6162\u8BF4\u5B8C\u3002",
        action: ""
      });
      list.querySelectorAll("[data-letter]").forEach((b) => b.onclick = () => go("/letter/" + b.dataset.letter));
    }
    root.querySelector("#btnBack").onclick = () => back("/home");
    root.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => {
      tab = b.dataset.tab;
      draw();
    });
    root.querySelector("#btnCompose").onclick = () => go("/compose");
    draw();
    clearTimeout(readTimer);
    if (tab === "in") readTimer = setTimeout(() => {
      const before = lettersFor(role.id).filter((l) => l.direction === "in" && !l.read).length;
      markLettersRead(role.id);
      if (before) draw();
    }, 1600);
    return () => clearTimeout(readTimer);
  }
  function ComposeView(root, ctx) {
    const role = activeRole();
    const replyTo = ctx.query.replyTo ? getLetter(ctx.query.replyTo) : null;
    const draft = composeDraft && composeDraft.roleId === role.id && composeDraft.replyToId === (replyTo?.id || null) ? composeDraft : null;
    let images = draft?.images?.slice() || [];
    let sending = false;
    root.innerHTML = `<div class="page v2-compose-page">
    <header class="appbar v2-letter-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">\u5199\u4FE1</div>
      <button class="v2-top-link" id="btnDone">\u5B8C\u6210</button>
    </header>
    <div class="page-body pad v2-compose-scroll">
      <div class="v2-compose-writer">
        ${avatarHtml({ ...db.data.profile }, "")}
        <div><div class="v2-compose-label">\u5199\u4FE1\u4EBA</div><div class="v2-compose-name">${esc(db.data.profile.name)}</div><div class="v2-compose-sub">\u5199\u7ED9${esc(role.name)} \xB7 ${esc(letterListDate(/* @__PURE__ */ new Date()))}</div></div>
      </div>
      ${replyTo ? `<div class="v2-origin-quote"><div class="v2-origin-label">\u56DE\u590D${esc(role.name)}\u7684\u6765\u4FE1</div><div class="v2-origin-text">\u201C${esc(originText(replyTo))}\u201D</div></div>` : ""}
      <div class="v2-letter-paper">
        <div class="v2-letter-date">${esc(monthDayWeek(/* @__PURE__ */ new Date()))}</div>
        <input class="v2-letter-title-input" id="letterTitle" maxlength="80" placeholder="\u7ED9\u8FD9\u5C01\u4FE1\u8D77\u4E2A\u6807\u9898" value="${esc(replyTo ? "" : "")}">
        <textarea class="v2-letter-body-input" id="letterBody" maxlength="800" placeholder="\u8FD9\u5468\u8FC7\u5F97\u600E\u4E48\u6837\uFF1F\u6162\u6162\u5199\uFF0C\u4E0D\u7740\u6025\u3002"></textarea>
        <div id="composeImages"></div>
        <div class="v2-letter-sign">\u2014\u2014 ${esc(db.data.profile.name)}</div>
        <div class="v2-letter-count"><span id="letterCount">0 / 800</span></div>
      </div>
      <div class="v2-compose-tools">
        <button data-tool="photo">${icon("image")}<span>\u7167\u7247</span></button>
        <button data-tool="camera">${icon("camera")}<span>\u62CD\u7167</span></button>
        <button data-tool="emoji">${icon("smile")}<span>\u8868\u60C5</span></button>
      </div>
    </div>
  </div>`;
    const body = root.querySelector("#letterBody");
    const title = root.querySelector("#letterTitle");
    const count = root.querySelector("#letterCount");
    const imgHost = root.querySelector("#composeImages");
    if (draft) {
      title.value = draft.title || "";
      body.value = draft.body || "";
    }
    const refresh = () => {
      count.textContent = `${body.value.length} / 800`;
      imgHost.innerHTML = images.map((src, i) => `<div class="v2-letter-img"><img src="${esc(src)}" alt="\u7167\u7247"><button data-rm="${i}">${icon("close")}</button></div>`).join("");
    };
    body.addEventListener("input", refresh);
    root.querySelector("#btnBack").onclick = () => {
      composeDraft = null;
      back("/letters");
    };
    root.querySelector("#btnDone").onclick = () => {
      if (sending) return;
      const t = title.value.trim();
      const b = body.value.trim();
      if (!b) {
        toast("\u5199\u70B9\u5185\u5BB9\u518D\u5BC4\u51FA\u5427", { ic: "info" });
        return;
      }
      sending = true;
      if (!mainCards().length) toast("\u4E3B\u5B57\u5361\u4E3A\u7A7A\uFF0CTA \u7684\u56DE\u4FE1\u53EF\u80FD\u65E0\u6CD5\u751F\u6210", { ic: "info", ms: 3e3 });
      const l = sendLetter({
        roleId: role.id,
        title: t || `\u5199\u7ED9${role.name}`,
        body: b,
        images: images.slice(),
        sign: db.data.profile.name,
        replyToId: replyTo?.id || null
      });
      toast("\u5DF2\u5BC4\u51FA", { ic: "check" });
      composeDraft = null;
      go("/letter/" + l.id, { replace: true });
    };
    root.querySelectorAll("[data-tool]").forEach((b) => b.onclick = async () => {
      if (b.dataset.tool === "emoji") {
        const tabs = ["\u6700\u8FD1", "\u52A8\u4F5C\u8BCD", "\u8868\u60C5\u5305", "Emoji"];
        let tab = "\u6700\u8FD1";
        const recent = () => {
          const ids = db.data.ui.recentCards || [];
          return ids.map((id) => db.data.wordCards.find((c) => c.id === id && !c.blocked)).filter(Boolean);
        };
        const insertText = (text) => {
          const start2 = body.selectionStart || body.value.length;
          const end = body.selectionEnd || body.value.length;
          body.value = body.value.slice(0, start2) + text + body.value.slice(end);
          body.focus();
          body.selectionStart = body.selectionEnd = start2 + text.length;
          refresh();
        };
        openSheet({
          title: "\u8868\u60C5",
          className: "v2-letter-emoji-sheet",
          headExtra: `<span class="v2-insert-note">\u63D2\u5165\u5230\u5F53\u524D\u4FE1\u4EF6</span>`,
          body: `<div class="v2-panel-tabs">${tabs.map((t) => `<button class="${t === tab ? "on" : ""}" data-tab="${t}">${t}</button>`).join("")}</div>
          <div class="v2-emoji-picker" id="letterEmojiGrid"></div>
          <div class="v2-letter-emoji-note">\u9009\u62E9\u540E\u63D2\u5165\u5149\u6807\u4F4D\u7F6E\uFF0C\u4E0D\u4F1A\u5355\u72EC\u53D1\u9001\u3002</div>`,
          onMount(a) {
            const grid = a.body.querySelector("#letterEmojiGrid");
            const drawTab = (name) => {
              tab = name;
              a.body.querySelectorAll("[data-tab]").forEach((x) => x.classList.toggle("on", x.dataset.tab === name));
              let items = [];
              if (name === "\u6700\u8FD1") {
                items = recent().filter((c) => c.cat === "emoji");
                if (items.length < 12) {
                  const seen = new Set(items.map((c) => c.id));
                  items = items.concat(emojiCards().filter((c) => !seen.has(c.id))).slice(0, 12);
                }
              }
              if (name === "\u52A8\u4F5C\u8BCD") items = actionCards();
              if (name === "\u8868\u60C5\u5305") items = stickerCards();
              if (name === "Emoji") items = emojiCards();
              if (!items.length && name === "\u6700\u8FD1") items = emojiCards().slice(0, 12);
              if (!items.length) {
                grid.innerHTML = `<div class="v2-panel-empty">\u8FD9\u91CC\u8FD8\u6CA1\u6709\u5185\u5BB9\uFF0C\u53BB\u5B57\u5361\u5E93\u6DFB\u52A0</div>`;
                return;
              }
              grid.className = "v2-emoji-picker" + (name === "\u52A8\u4F5C\u8BCD" ? " actions" : "");
              grid.innerHTML = items.map((c) => {
                if (c.cat === "sticker") return `<button class="v2-letter-emoji-cell" data-card="${esc(c.id)}"><img src="${esc(c.image || "")}" alt="${esc(c.text || "")}" loading="lazy" decoding="async"></button>`;
                if (c.cat === "poke") {
                  const label = c.label || String(c.text || "").replace(/\{target\}/g, role.name);
                  return `<button class="v2-letter-emoji-cell text" data-card="${esc(c.id)}">${esc(label)}</button>`;
                }
                return `<button class="v2-letter-emoji-cell" data-card="${esc(c.id)}">${esc(c.text || "")}</button>`;
              }).join("");
            };
            drawTab("\u6700\u8FD1");
            a.body.querySelectorAll("[data-tab]").forEach((x) => x.onclick = () => drawTab(x.dataset.tab));
            grid.addEventListener("click", (e) => {
              const btn = e.target.closest("[data-card]");
              if (!btn) return;
              const c = db.data.wordCards.find((x) => x.id === btn.dataset.card);
              if (!c) return;
              addRecentCard(c.id);
              if (c.cat === "sticker") {
                if (images.length >= 9) {
                  toast("\u6700\u591A\u6DFB\u52A0 9 \u5F20\u7167\u7247", { ic: "info" });
                  return;
                }
                images = images.concat([c.image]).slice(0, 9);
                refresh();
                a.close();
                return;
              }
              const text = c.cat === "poke" ? c.label || String(c.text || "").replace(/\{target\}/g, role.name) : c.text || "";
              insertText(text);
              a.close();
            });
          }
        });
        return;
      }
      if (b.dataset.tool === "photo") {
        composeDraft = { roleId: role.id, replyToId: replyTo?.id || null, title: title.value, body: body.value, images: images.slice() };
        go("/compose/photos");
        return;
      }
      const picked = await pickImages({ max: 9 - images.length });
      images = images.concat(picked).slice(0, 9);
      refresh();
    });
    imgHost.addEventListener("click", (e) => {
      const b = e.target.closest("[data-rm]");
      if (!b) return;
      images.splice(+b.dataset.rm, 1);
      refresh();
    });
    refresh();
    return () => {
    };
  }
  function PhotoPickView(root) {
    const draft = composeDraft;
    if (!draft) {
      go("/compose", { replace: true });
      return () => {
      };
    }
    const role = activeRole();
    const max = 9;
    let selected = (draft.images || []).slice(0, max);
    const recent = [];
    const add = (src, at) => {
      if (src) recent.push({ src, at: at || 0 });
    };
    (db.data.letters || []).filter((l) => l.roleId === role.id).forEach((l) => (l.images || []).forEach((src) => add(src, l.at)));
    (db.data.board.entries || []).filter((n) => n.roleId === role.id).forEach((n) => (n.images || []).forEach((src) => add(src, n.at)));
    Object.values(db.data.messages || {}).forEach((list2) => {
      if (!Array.isArray(list2)) return;
      list2.filter((m) => m.roleId === role.id && m.image).forEach((m) => add(m.image, m.at));
    });
    recent.sort((a, b) => b.at - a.at);
    const seen = /* @__PURE__ */ new Set();
    let candidates = [...selected, ...recent.map((x) => x.src)].filter((src) => !seen.has(src) && seen.add(src));
    const list = () => {
      const s = /* @__PURE__ */ new Set();
      return candidates.filter((src) => !s.has(src) && s.add(src));
    };
    root.innerHTML = `<div class="page v2-photo-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="photoBack" aria-label="\u8FD4\u56DE">${icon("back")}</button>
      <div class="appbar-title grow">\u9009\u62E9\u7167\u7247</div>
      <button class="v2-top-link" id="photoDone">\u5B8C\u6210</button>
    </header>
    <div class="page-body pad v2-photo-scroll">
      <div class="v2-photo-owner">${avatarHtml({ ...db.data.profile }, "sm")}<div><b>\u6DFB\u52A0\u5230${esc(db.data.profile.name)}\u7684\u4FE1</b><span id="photoCount">\u5DF2\u9009\u62E9 ${selected.length} \u5F20\uFF0C\u6700\u591A ${max} \u5F20</span></div></div>
      <div class="v2-photo-row"><span>\u6700\u8FD1\u7167\u7247</span><span>\u6309\u62CD\u6444\u65F6\u95F4\u6392\u5E8F</span></div>
      <div class="v2-photo-grid" id="photoGrid"></div>
      <div class="v2-photo-note">\u7167\u7247\u53EA\u4F1A\u5728\u8FD9\u5C01\u4FE1\u5B8C\u6210\u5199\u5165\u540E\u4E00\u5E76\u4FDD\u5B58\u3002</div>
    </div>
    <div class="v2-photo-foot"><button class="btn green block" id="photoAddDone"><span id="photoAddLabel">\u6DFB\u52A0 ${selected.length} \u5F20\u7167\u7247</span></button></div>
  </div>`;
    const grid = root.querySelector("#photoGrid");
    const draw = () => {
      root.querySelector("#photoCount").textContent = `\u5DF2\u9009\u62E9 ${selected.length} \u5F20\uFF0C\u6700\u591A ${max} \u5F20`;
      root.querySelector("#photoAddLabel").textContent = `\u6DFB\u52A0 ${selected.length} \u5F20\u7167\u7247`;
      root.querySelector("#photoAddDone").disabled = selected.length === 0;
      const addBtn = `<button class="v2-photo-tile v2-photo-add" id="photoAdd" ${selected.length >= max ? "disabled" : ""}>${icon("plus")}<span>\u4ECE\u8BBE\u5907\u9009\u62E9</span></button>`;
      grid.innerHTML = addBtn + list().map((src) => {
        const idx = selected.indexOf(src);
        return `<button class="v2-photo-tile ${idx >= 0 ? "on" : ""}" data-photo="${esc(src)}"><img src="${esc(src)}" alt="\u7167\u7247" loading="lazy" decoding="async">${idx >= 0 ? `<i>${idx + 1}</i>` : ""}</button>`;
      }).join("");
      const addTile = grid.querySelector("#photoAdd");
      if (addTile) addTile.onclick = async () => {
        const picked = await pickImages({ max: max - selected.length });
        if (!picked.length) return;
        picked.forEach((src) => {
          if (!candidates.includes(src)) candidates.unshift(src);
          if (!selected.includes(src)) selected.push(src);
        });
        candidates = [...new Set(candidates)];
        draw();
      };
      grid.querySelectorAll("[data-photo]").forEach((b) => b.onclick = () => {
        const src = b.dataset.photo;
        const idx = selected.indexOf(src);
        if (idx >= 0) selected.splice(idx, 1);
        else if (selected.length >= max) {
          toast("\u6700\u591A\u6DFB\u52A0 9 \u5F20\u7167\u7247", { ic: "info" });
          return;
        } else selected.push(src);
        draw();
      });
    };
    const commit = () => {
      if (!composeDraft) return;
      composeDraft.images = selected.slice();
      back("/compose" + (composeDraft.replyToId ? "?replyTo=" + encodeURIComponent(composeDraft.replyToId) : ""));
    };
    root.querySelector("#photoBack").onclick = () => back("/compose" + (draft.replyToId ? "?replyTo=" + encodeURIComponent(draft.replyToId) : ""));
    root.querySelector("#photoDone").onclick = commit;
    root.querySelector("#photoAddDone").onclick = commit;
    draw();
    return () => {
    };
  }
  function LetterView(root, ctx) {
    const letter = getLetter(ctx.params.id);
    if (!letter) {
      root.innerHTML = `<div class="page">${emptyState({ ic: "mail", title: "\u8FD9\u5C01\u4FE1\u4E0D\u89C1\u4E86", text: "\u53EF\u80FD\u5DF2\u7ECF\u88AB\u5220\u9664\u3002", action: '<button class="btn primary" id="b">\u56DE\u4FE1\u5C01</button>' })}</div>`;
      root.querySelector("#b").onclick = () => back("/letters");
      return () => {
      };
    }
    const role = activeRole();
    const incoming = letter.direction === "in";
    const who = incoming ? role : { ...db.data.profile };
    const orig = letter.replyToId ? getLetter(letter.replyToId) : null;
    let isCollected = !!findCollection({ type: "letter", sourceId: letter.id, roleId: role.id });
    const collectMarkup = () => `${isCollected ? iconFill("bookmark") : icon("bookmark")}<span>${isCollected ? "\u5DF2\u6536\u85CF" : "\u6536\u85CF"}</span>`;
    if (incoming && !letter.read) {
      letter.read = true;
      save();
    }
    root.innerHTML = `<div class="page v2-compose-page">
    <header class="appbar v2-letter-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">${incoming ? "\u6536\u4FE1\u8BE6\u60C5" : "\u5199\u4FE1\u8BE6\u60C5"}</div>
      ${incoming ? '<button class="v2-top-link" id="btnDone">\u5B8C\u6210</button>' : ""}
    </header>
    <div class="page-body pad v2-compose-scroll">
      <div class="v2-compose-writer">
        ${avatarHtml(who, "")}
        <div><div class="v2-compose-label">\u5199\u4FE1\u4EBA</div><div class="v2-compose-name">${esc(who.name)}</div><div class="v2-compose-sub">${orig ? `\u56DE\u590D${esc(incoming ? db.data.profile.name : role.name)} \xB7 \u4FDD\u7559\u539F\u4FE1\u5F15\u7528` : incoming ? `\u5199\u4E8E ${esc(fmtDateTime(letter.at))} \xB7 \u5BC4\u7ED9${esc(db.data.profile.name)}` : `\u5199\u7ED9${esc(role.name)} \xB7 ${esc(fmtDateTime(letter.at))}`}</div></div>
      </div>
      ${orig ? `<div class="v2-origin-quote"><div class="v2-origin-label">\u56DE\u590D${esc(incoming ? db.data.profile.name : role.name)}\u7684\u6765\u4FE1</div><div class="v2-origin-text">\u201C${esc(originText(orig))}\u201D</div></div>` : ""}
      <div class="v2-letter-paper">
        <div class="v2-letter-date">${esc(monthDayWeek(letter.at))}</div>
        <div class="v2-letter-title">${esc(letter.title || "\u65E0\u9898")}</div>
        <div class="v2-letter-body">${esc(letter.body || "")}</div>
        ${renderImages(letter.images || [], "v2-letter-img")}
        <div class="v2-letter-sign">\u2014\u2014 ${esc(letter.sign || "")}</div>
      </div>
      <div class="v2-letter-actions ${incoming ? "incoming" : ""}">
        <button class="btn light${isCollected ? " is-collected" : ""}" id="btnCollect">${collectMarkup()}</button>
        ${incoming ? `<button class="btn green" id="btnReply">\u56DE\u4FE1</button>` : `<button class="btn danger" id="btnDelete">${icon("trash")}\u5220\u9664</button>`}
      </div>
      ${incoming ? '<button class="v2-letter-delete-link" id="btnDelete">\u5220\u9664\u8FD9\u5C01\u6765\u4FE1</button>' : ""}
    </div>
  </div>`;
    root.querySelector("#btnBack").onclick = () => back("/letters");
    const done = root.querySelector("#btnDone");
    if (done) done.onclick = () => back("/letters");
    root.querySelector("#btnCollect").onclick = () => {
      const existed = isCollected;
      collect({
        type: "letter",
        item: letter,
        roleId: role.id,
        author: incoming ? role.id : "me",
        text: letter.body || "",
        title: letter.title || "",
        sourceAt: letter.at
      });
      if (!existed) {
        isCollected = true;
        const btn = root.querySelector("#btnCollect");
        btn.classList.add("is-collected");
        btn.innerHTML = collectMarkup();
      }
    };
    const reply = root.querySelector("#btnReply");
    if (reply) reply.onclick = () => go("/compose?replyTo=" + letter.id);
    root.querySelector("#btnDelete").onclick = async () => {
      if (!await confirmDialog({ title: incoming ? "\u5220\u9664\u8FD9\u5C01\u6765\u4FE1\uFF1F" : "\u5220\u9664\u8FD9\u5C01\u4FE1\uFF1F", text: incoming ? "\u5C06\u5220\u9664\u8FD9\u5C01\u4FE1\u548C\u5176\u4E2D\u7684\u56FE\u7247\uFF0C\u65E0\u6CD5\u6062\u590D\u3002" : "\u8FD9\u5C01\u4FE1\u5C06\u4ECE\u672C\u5730\u79FB\u9664\uFF0C\u65E0\u6CD5\u6062\u590D\u3002", ok: "\u786E\u8BA4\u5220\u9664", danger: true })) return;
      db.data.letters = db.data.letters.filter((l) => l.id !== letter.id);
      save();
      toast("\u5DF2\u5220\u9664", { ic: "trash" });
      back("/letters");
    };
    root.querySelectorAll("[data-full-image]").forEach((b) => b.onclick = () => {
      const src = b.dataset.fullImage || b.querySelector("img")?.src || "";
      if (src) openImageViewer({ src, name: "\u4FE1\u4EF6\u56FE\u7247" });
    });
    return () => {
    };
  }

  // clip-pwa-2.2/js/v2/views/profiles.js
  init_ui();
  init_icons();
  init_util();
  function fmtSlashDateTime(ms) {
    const d = new Date(ms);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function nameChips(names = [], isMe = false) {
    if (!names.length) return `<span class="v2-muted">\u8FD8\u6CA1\u6709\u586B\u5199</span>`;
    const text = names.join(" \xB7 ");
    return `<span class="v2-name-chip">${isMe ? "\u5C0F\u540D / \u7231\u79F0\uFF1A" : ""}${esc(text)}</span>`;
  }
  var profileDraft = null;
  var profileDraftIsMe = null;
  function profileData(isMe) {
    return isMe ? db.data.profile : activeRole();
  }
  function startProfileEdit(isMe) {
    const role = activeRole();
    const data = profileData(isMe);
    profileDraft = {
      name: data.name || "",
      emoji: data.emoji || (isMe ? "\u{1F319}" : role.emoji) || "\u{1F319}",
      color: data.color || role.color || "#7f93b3",
      avatar: data.avatar || "",
      nicknames: (data.nicknames || []).slice()
    };
    profileDraftIsMe = isMe;
  }
  function profileShell(root, ctx) {
    const isMe = ctx.path === "/profile/me";
    const role = activeRole();
    const data = isMe ? db.data.profile : role;
    const displayName = data.name || (isMe ? "\u6211" : role.name);
    const nicknames = data.nicknames || [];
    const who = { ...data, name: displayName, emoji: data.emoji || role.emoji, color: data.color || role.color };
    root.innerHTML = `<div class="page v2-profile-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">${isMe ? "\u4E2A\u4EBA\u8D44\u6599" : "TA \u8D44\u6599"}</div>
      ${isMe ? `<button class="pill sm" id="btnCollections">\u6536\u85CF</button>` : `<button class="v2-top-link" id="btnSwitchRole">\u5207\u6362\u89D2\u8272</button>`}
    </header>
    <div class="page-body pad">
      <div class="v2-profile-hero">
        <button class="v2-profile-avatar" id="avatarView">${avatarHtml(who, "xl")}</button>
        <div class="v2-profile-name">${esc(displayName)}</div>
        <div class="v2-profile-sub">${isMe ? "\u8FD9\u662F\u4F60\u81EA\u5DF1\u7684\u4E2A\u4EBA\u8D44\u6599" : "\u7531\u4F60\u586B\u5199\u7684 TA \u4EBA\u8BBE\u4FE1\u606F"}</div>
        <div class="v2-name-chips">${nameChips(nicknames, isMe)}</div>
      </div>
      <div class="v2-profile-card">
        <div class="v2-profile-row"><span>\u5934\u50CF</span><span>${data.avatar ? `<span class="v2-profile-mini">${avatarHtml(who, "sm")}</span>\u5DF2\u8BBE\u7F6E` : "\u672A\u8BBE\u7F6E"}</span></div>
        <div class="v2-profile-row"><span>\u540D\u79F0</span><span>${esc(displayName)}</span></div>
        <div class="v2-profile-row"><span>\u5C0F\u540D / \u7231\u79F0</span><span>${nicknames.length ? isMe ? `${esc(nicknames.join(" \xB7 "))} \xB7 \u9009\u586B` : `${nicknames.length} \u4E2A \xB7 \u9009\u586B` : "\u9009\u586B"}</span></div>
      </div>
      <div class="v2-profile-note">${icon(isMe ? "user" : "sparkles")}<div><b>${isMe ? "\u4E0E TA \u8D44\u6599\u5B8C\u5168\u72EC\u7ACB" : "\u63A5\u5165 AI \u65F6\u4F7F\u7528"}</b><p>${isMe ? "\u8FD9\u91CC\u53EA\u4FDD\u5B58\u4F60\u7684\u5934\u50CF\u3001\u540D\u79F0\u548C\u5C0F\u540D/\u7231\u79F0\uFF0C\u4E0D\u4F1A\u81EA\u52A8\u540C\u6B65\u5230 TA \u7684\u4EBA\u8BBE\u4FE1\u606F\u3002" : "\u5C0F\u540D / \u7231\u79F0\u4F1A\u4F5C\u4E3A TA \u7684\u4EBA\u8BBE\u4FE1\u606F\u63D0\u4F9B\u7ED9 AI\uFF0C\u5E2E\u52A9\u4FDD\u6301\u79F0\u547C\u4E00\u81F4\u3002\u4E0D\u586B\u5199\u4E5F\u4E0D\u5F71\u54CD\u57FA\u672C\u4F7F\u7528\u3002"}</p></div></div>
      <button class="v2-profile-edit" id="btnEdit">\u7F16\u8F91${isMe ? "\u4E2A\u4EBA\u8D44\u6599" : " TA \u8D44\u6599"}</button>
    </div>
  </div>`;
    root.querySelector("#btnBack").onclick = () => back("/home");
    root.querySelector("#avatarView").onclick = () => openImageViewer({ src: data.avatar || "", emoji: data.emoji || "", name: displayName });
    root.querySelector("#btnEdit").onclick = () => {
      startProfileEdit(isMe);
      go(isMe ? "/profile/me/edit" : "/profile/ta/edit");
    };
    const col = root.querySelector("#btnCollections");
    if (col) col.onclick = () => go("/collections");
    const sw = root.querySelector("#btnSwitchRole");
    if (sw) sw.onclick = () => openRolePicker(() => go("/profile/ta", { replace: true }));
    return () => {
    };
  }
  function openAvatarSheet(isMe, draft, redraw) {
    const label = draft.name || (isMe ? "\u4E2A\u4EBA\u8D44\u6599" : "TA");
    openSheet({
      title: isMe ? "\u8BBE\u7F6E\u4E2A\u4EBA\u5934\u50CF" : "\u8BBE\u7F6E TA \u5934\u50CF",
      body: `<p class="v2-edit-hint" style="margin:0 0 12px">\u53EA\u66F4\u65B0${isMe ? "\u4F60\u7684\u4E2A\u4EBA\u8D44\u6599\u5934\u50CF" : " TA \u7684\u4EBA\u8BBE\u5934\u50CF"}\u3002</p>
      <div class="v2-avatar-sheet-current">${avatarHtml({ ...draft, name: label }, "xl")}<div><b>\u5F53\u524D\u5934\u50CF</b><span>${esc(label)} \xB7 ${isMe ? "\u4E2A\u4EBA\u8D44\u6599" : "TA \u8D44\u6599"}</span></div></div>
      <div class="v2-avatar-options">
        <button data-avatar="camera"><span>${icon("camera")}</span>\u62CD\u7167</button>
        <button data-avatar="album"><span>${icon("image")}</span>\u4ECE\u76F8\u518C\u9009\u62E9</button>
        <button data-avatar="default"><span>${icon("user")}</span>\u9ED8\u8BA4\u5934\u50CF</button>
      </div>`,
      onMount(a) {
        const choose = async () => {
          const img = await pickOneImage();
          if (!img) return;
          draft.avatar = img;
          redraw();
          a.close();
        };
        a.body.querySelector('[data-avatar="camera"]').onclick = choose;
        a.body.querySelector('[data-avatar="album"]').onclick = choose;
        a.body.querySelector('[data-avatar="default"]').onclick = () => {
          draft.avatar = "";
          redraw();
          a.close();
        };
      }
    });
  }
  function ProfileEditView(root, ctx) {
    const isMe = ctx.path.startsWith("/profile/me");
    if (!profileDraft || profileDraftIsMe !== isMe) startProfileEdit(isMe);
    const draft = profileDraft;
    const who = { ...draft, name: draft.name || (isMe ? "\u6211" : activeRole().name) };
    const redrawAvatar = () => {
      const btn = root.querySelector("#editAvatarBtn");
      if (btn) btn.innerHTML = `${avatarHtml({ ...draft, name: draft.name || "\u5934\u50CF" }, "xl")}<span class="v2-avatar-camera">${icon("camera")}</span>`;
    };
    const drawNicks = () => {
      const host = root.querySelector("#editNicknames");
      host.innerHTML = draft.nicknames.length ? draft.nicknames.map((n, i) => `<span class="v2-name-chip">${esc(n)}<button data-rn="${i}" aria-label="\u5220\u9664">${icon("close")}</button></span>`).join("") : '<span class="v2-muted">\u8FD8\u6CA1\u6709\u6DFB\u52A0\u5C0F\u540D / \u7231\u79F0</span>';
      host.querySelectorAll("[data-rn]").forEach((b) => b.onclick = () => {
        draft.nicknames.splice(+b.dataset.rn, 1);
        drawNicks();
      });
    };
    root.innerHTML = `<div class="page v2-profile-page v2-profile-edit-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">${isMe ? "\u7F16\u8F91\u4E2A\u4EBA\u8D44\u6599" : "\u7F16\u8F91 TA \u8D44\u6599"}</div>
    </header>
    <div class="page-body pad">
      <div class="v2-profile-edit-card">
        <button class="v2-profile-avatar-edit" id="editAvatarBtn" aria-label="\u66F4\u6362\u5934\u50CF">${avatarHtml(who, "xl")}<span class="v2-avatar-camera">${icon("camera")}</span></button>
        <div class="v2-edit-field"><div class="v2-field-head"><span>\u540D\u79F0</span><span>\u5FC5\u586B</span></div><input class="v2-model-input" id="editName" maxlength="12" value="${esc(draft.name)}" placeholder="${isMe ? "\u4F60\u7684\u540D\u5B57" : "TA \u7684\u540D\u5B57"}"></div>
        <div class="v2-edit-field"><div class="v2-field-head"><span>\u5C0F\u540D / \u7231\u79F0</span><span>\u9009\u586B \xB7 \u53EF\u6DFB\u52A0\u591A\u4E2A</span></div>
          <div class="v2-edit-nicknames" id="editNicknames"></div>
          <button class="v2-add-nick-btn" id="goNames">${icon("plus")} \u6DFB\u52A0</button>
          <p class="v2-edit-hint">\u6BCF\u4E2A\u7231\u79F0\u5355\u72EC\u4FDD\u5B58\uFF0CAI \u4F1A\u628A\u5B83\u4EEC\u7406\u89E3\u4E3A\u540C\u4E00\u4E2A${isMe ? "\u4EBA" : " TA "}\u7684\u4E0D\u540C\u79F0\u547C\u3002</p>
        </div>
      </div>
      ${isMe ? "" : `<div class="v2-profile-note">${icon("sparkles")}<div><b>\u53EA\u4FEE\u6539 TA \u7684\u4EBA\u8BBE\u8D44\u6599</b><p>\u8FD9\u91CC\u7684\u5185\u5BB9\u4E0D\u4F1A\u5199\u5165\u4F60\u7684\u4E2A\u4EBA\u8D44\u6599\u3002</p></div></div>`}
      <button class="btn green block v2-persona-save" id="saveProfile">\u4FDD\u5B58${isMe ? "\u4E2A\u4EBA\u8D44\u6599" : " TA \u8D44\u6599"}</button>
    </div>
  </div>`;
    root.querySelector("#btnBack").onclick = () => {
      profileDraft = null;
      profileDraftIsMe = null;
      back(isMe ? "/profile/me" : "/profile/ta");
    };
    root.querySelector("#editName").addEventListener("input", (e) => {
      draft.name = e.target.value;
      redrawAvatar();
    });
    root.querySelector("#editAvatarBtn").onclick = () => openAvatarSheet(isMe, draft, redrawAvatar);
    root.querySelector("#goNames").onclick = () => go(isMe ? "/profile/me/names?from=edit" : "/profile/ta/names?from=edit");
    root.querySelector("#saveProfile").onclick = () => {
      const name = root.querySelector("#editName").value.trim();
      if (!name) {
        toast("\u5148\u8D77\u4E2A\u540D\u5B57", { ic: "info" });
        return;
      }
      draft.name = name;
      if (isMe) {
        db.data.profile.name = name;
        db.data.profile.avatar = draft.avatar;
        db.data.profile.nicknames = draft.nicknames.slice();
      } else {
        const role = activeRole();
        role.name = name;
        role.avatar = draft.avatar;
        role.nicknames = draft.nicknames.slice();
      }
      save();
      profileDraft = null;
      profileDraftIsMe = null;
      toast("\u5DF2\u4FDD\u5B58", { ic: "check" });
      back(isMe ? "/profile/me" : "/profile/ta");
    };
    drawNicks();
    return () => {
    };
  }
  function ProfileNamesView(root, ctx) {
    const isMe = ctx.path.startsWith("/profile/me");
    const fromEdit = ctx.query.from === "edit" && profileDraft && profileDraftIsMe === isMe;
    const target2 = fromEdit ? profileDraft : profileData(isMe);
    let names = (target2.nicknames || []).slice();
    const commit = () => {
      target2.nicknames = names.slice();
      if (!fromEdit) save();
      draw();
    };
    const openAdd = () => {
      openSheet({
        title: "\u6DFB\u52A0\u5C0F\u540D / \u7231\u79F0",
        body: `<div class="v2-edit-field" style="margin:0"><div class="v2-field-head"><span>\u5C0F\u540D / \u7231\u79F0</span><span>${names.length} / 12</span></div><input class="v2-model-input" id="newNickName" maxlength="12" placeholder="\u586B\u5199\u4E00\u4E2A\u79F0\u547C"></div>`,
        footer: `<button class="btn" id="nickCancel">\u53D6\u6D88</button><button class="btn green" id="nickConfirm" style="flex:1;margin-left:8px">\u6DFB\u52A0</button>`,
        onMount(a) {
          const inp = a.body.querySelector("#newNickName");
          const add = () => {
            const v = inp.value.trim();
            if (!v) {
              toast("\u5148\u586B\u5199\u4E00\u4E2A\u79F0\u547C", { ic: "info" });
              return;
            }
            if (names.includes(v)) {
              toast("\u8FD9\u4E2A\u79F0\u547C\u5DF2\u7ECF\u5B58\u5728", { ic: "info" });
              return;
            }
            names.push(v);
            commit();
            a.close();
          };
          inp.focus();
          inp.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          });
          a.el.querySelector("#nickCancel").onclick = () => a.close();
          a.el.querySelector("#nickConfirm").onclick = add;
        }
      });
    };
    const draw = () => {
      const host = root.querySelector("#nameList");
      if (!host) return;
      host.innerHTML = names.length ? names.map((n, i) => `<div class="v2-name-row"><span class="v2-name-index">${String(i + 1).padStart(2, "0")}</span><b>${esc(n)}</b><button data-nick-del="${i}" aria-label="\u5220\u9664">${icon("trash")}</button></div>`).join("") : '<div class="v2-names-empty">\u8FD8\u6CA1\u6709\u6DFB\u52A0\u5C0F\u540D / \u7231\u79F0</div>';
      host.querySelectorAll("[data-nick-del]").forEach((b) => b.onclick = () => {
        names.splice(+b.dataset.nickDel, 1);
        commit();
      });
      root.querySelector("#nameCount").textContent = `\u5DF2\u6DFB\u52A0 ${names.length} \u4E2A`;
    };
    root.innerHTML = `<div class="page v2-names-page v2-persona-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">\u5C0F\u540D</div>
    </header>
    <div class="page-body pad">
      <div class="v2-names-info">${icon("sparkles")}<div><b>\u591A\u4E2A\u79F0\u547C\uFF0C\u6307\u5411\u540C\u4E00\u4E2A${isMe ? "\u4F60" : " TA "}</b><p>\u8FD9\u4E9B\u5C0F\u540D / \u7231\u79F0\u4F1A\u968F${isMe ? "\u4E2A\u4EBA\u8D44\u6599" : " TA \u8D44\u6599"}\u4E00\u8D77\u63D0\u4F9B\u7ED9 AI\u3002\u53EF\u4EE5\u53EA\u4FDD\u7559\u4E00\u4E2A\uFF0C\u4E5F\u53EF\u4EE5\u5168\u90E8\u4E0D\u586B\u3002</p></div></div>
      <div class="v2-names-head"><b id="nameCount">\u5DF2\u6DFB\u52A0 ${names.length} \u4E2A</b><span>\u9009\u586B</span></div>
      <div class="v2-names-list" id="nameList"></div>
      <button class="v2-name-add-row" id="addNameRow">${icon("plus")} \u6DFB\u52A0\u53E6\u4E00\u4E2A\u5C0F\u540D / \u7231\u79F0</button>
      <button class="btn green block v2-persona-save" id="addNameBottom">\u6DFB\u52A0\u5C0F\u540D / \u7231\u79F0</button>
    </div>
  </div>`;
    draw();
    root.querySelector("#btnBack").onclick = () => back(fromEdit ? isMe ? "/profile/me/edit" : "/profile/ta/edit" : isMe ? "/profile/me" : "/profile/ta");
    root.querySelector("#addNameRow").onclick = openAdd;
    root.querySelector("#addNameBottom").onclick = openAdd;
    return () => {
    };
  }
  function Profile(root, ctx) {
    return profileShell(root, ctx);
  }
  var TYPE_ICON = { message: "message", letter: "mail", note: "fileText" };
  function collectionCard(c, role) {
    const who = c.author === "me" ? "\u6211\u5199\u7684" : role.name + "\u5199\u7684";
    return `<button class="v2-collection-card" data-collection="${esc(c.id)}">
    <div class="v2-collection-top"><span class="v2-collection-type">${icon(TYPE_ICON[c.type] || "bookmark")}${esc(collectionTypeText(c.type))}</span><span class="v2-collection-who">${esc(who)}</span></div>
    ${c.title ? `<div class="v2-collection-title">${esc(c.title)}</div>` : ""}
    <div class="v2-collection-text">${esc(c.text || "")}</div>
    <div class="v2-collection-time">${icon("clock")}\u6536\u85CF\u4E8E ${esc(fmtSlashDateTime(c.collectedAt))}</div>
  </button>`;
  }
  function CollectionsView(root, ctx) {
    const role = activeRole();
    let tab = ["all", "message", "letter", "note"].includes(ctx.query.type) ? ctx.query.type : "all";
    root.innerHTML = `<div class="page v2-collections-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">\u6536\u85CF</div>
    </header>
    <div class="v2-seg v2-collection-tabs">
      <button data-type="all">\u5168\u90E8</button><button data-type="message">\u6D88\u606F</button><button data-type="letter">\u4FE1\u5C01</button><button data-type="note">\u7559\u8A00</button>
    </div>
    <div class="v2-collections-scroll" id="collectionScroll">
      <div class="v2-collection-count" id="collectionCount"></div>
      <div id="collectionList"></div>
    </div>
  </div>`;
    const list = root.querySelector("#collectionList");
    const count = root.querySelector("#collectionCount");
    const draw = () => {
      root.querySelectorAll("[data-type]").forEach((b) => b.classList.toggle("on", b.dataset.type === tab));
      const all = collectionsFor(role.id);
      const items = tab === "all" ? all : all.filter((c) => c.type === tab);
      const label = { all: "\u5168\u90E8\u6536\u85CF", message: "\u6D88\u606F\u6536\u85CF", letter: "\u4FE1\u5C01\u6536\u85CF", note: "\u7559\u8A00\u6536\u85CF" }[tab];
      count.innerHTML = `<span>${esc(label)}</span><span>\u5171 ${items.length} \u6761</span>`;
      list.innerHTML = items.length ? items.map((c) => collectionCard(c, role)).join("") : emptyState({
        ic: "bookmark",
        title: "\u8FD8\u6CA1\u6709\u6536\u85CF",
        text: "\u5728\u6D88\u606F\u3001\u4FE1\u5C01\u6216\u7559\u8A00\u91CC\u70B9\u300C\u6536\u85CF\u300D\uFF0C\u5C31\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\u3002"
      });
      list.querySelectorAll("[data-collection]").forEach((b) => b.onclick = () => go("/collections/" + b.dataset.collection));
    };
    root.querySelector("#btnBack").onclick = () => back("/profile/me");
    root.querySelectorAll("[data-type]").forEach((b) => b.onclick = () => {
      tab = b.dataset.type;
      draw();
    });
    draw();
    return () => {
    };
  }
  function CollectionView(root, ctx) {
    const c = getCollection(ctx.params.id);
    if (!c) {
      root.innerHTML = `<div class="page">${emptyState({ ic: "bookmark", title: "\u8FD9\u6761\u6536\u85CF\u4E0D\u89C1\u4E86", text: "\u53EF\u80FD\u5DF2\u7ECF\u88AB\u5220\u9664\u3002", action: '<button class="btn primary" id="b">\u56DE\u6536\u85CF</button>' })}</div>`;
      root.querySelector("#b").onclick = () => back("/collections");
      return () => {
      };
    }
    const role = roleById(c.roleId) || activeRole();
    const who = c.author === "me" ? "\u6211" : role.name;
    root.innerHTML = `<div class="page v2-collection-detail-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">\u6536\u85CF\u8BE6\u60C5</div>
    </header>
    <div class="page-body pad">
      <div class="v2-collection-detail-tag"><span class="v2-collection-type-pill">${icon(TYPE_ICON[c.type] || "bookmark")}${esc(collectionTypeText(c.type))}</span><span>${esc(who)}\u5199\u7684</span></div>
      <div class="v2-collection-paper">
        <div class="v2-collection-paper-head"><span class="v2-collection-paper-ico">${icon(TYPE_ICON[c.type] || "bookmark")}</span><span class="v2-collection-ring"></span></div>
        ${c.title ? `<div class="v2-collection-title big">${esc(c.title)}</div>` : ""}
        <div class="v2-collection-detail-text">${esc(c.text || "")}</div>
        <div class="v2-collection-source">${esc(who)} \xB7 \u5199\u4E8E ${esc(fmtSlashDateTime(c.sourceAt || c.collectedAt))}</div>
      </div>
      <div class="v2-profile-card">
        <div class="v2-profile-row"><span>\u8C01\u5199\u7684</span><span>${esc(who)}</span></div>
        <div class="v2-profile-row"><span>\u6536\u85CF\u65F6\u95F4</span><span>${esc(fmtSlashDateTime(c.collectedAt))}</span></div>
        <div class="v2-profile-row"><span>\u5185\u5BB9\u7C7B\u578B</span><span>${esc(collectionTypeText(c.type))}</span></div>
      </div>
      <div class="v2-collection-actions">
        <button class="v2-collection-original" id="viewOriginal">${icon(c.type === "letter" ? "mail" : c.type === "note" ? "message" : "message")}\u67E5\u770B\u539F${c.type === "letter" ? "\u4FE1\u5C01" : c.type === "note" ? "\u7559\u8A00" : "\u6D88\u606F"}</button>
        <button class="btn danger block" id="removeCollection">\u53D6\u6D88\u6536\u85CF</button>
      </div>
    </div>
  </div>`;
    root.querySelector("#btnBack").onclick = () => back("/collections");
    root.querySelector("#viewOriginal").onclick = () => {
      if (c.type === "letter") {
        if (!getLetter(c.sourceId)) {
          toast("\u539F\u4FE1\u5C01\u5DF2\u7ECF\u4E0D\u5728\u4E86", { ic: "info" });
          return;
        }
        go("/letter/" + c.sourceId);
      } else if (c.type === "note") {
        if (!getBoardEntry(c.sourceId)) {
          toast("\u539F\u7559\u8A00\u5DF2\u7ECF\u4E0D\u5728\u4E86", { ic: "info" });
          return;
        }
        go("/board?note=" + encodeURIComponent(c.sourceId));
      } else {
        if (!getMessage(c.sourceId)) {
          toast("\u539F\u6D88\u606F\u5DF2\u7ECF\u4E0D\u5728\u4E86", { ic: "info" });
          return;
        }
        if (c.roleId !== db.data.activeRoleId) {
          db.data.activeRoleId = c.roleId;
          save();
        }
        sessionStorage.setItem("clip.focus", c.sourceId);
        go("/home");
      }
    };
    root.querySelector("#removeCollection").onclick = async () => {
      if (!await confirmDialog({ title: "\u53D6\u6D88\u6536\u85CF\uFF1F", text: "\u53EA\u4F1A\u79FB\u9664\u6536\u85CF\u8BB0\u5F55\uFF0C\u4E0D\u4F1A\u5220\u9664\u539F\u5185\u5BB9\u3002", ok: "\u53D6\u6D88\u6536\u85CF", danger: true })) return;
      removeCollection(c.id);
      toast("\u5DF2\u53D6\u6D88\u6536\u85CF", { ic: "bookmark" });
      back("/collections");
    };
    return () => {
    };
  }

  // clip-pwa-2.2/js/v2/views/cards.js
  init_ui();
  init_icons();
  init_util();

  // clip-pwa-2.2/js/v2/tool-client.js
  function toolConfig() {
    const c = db.data.ai.tools || {};
    const model = String(c.customModelId || c.model || "").trim();
    if (!model) throw new AiError("\u672A\u914D\u7F6E\u5DE5\u5177\u6A21\u578B", { code: "NO_MODEL" });
    if (!c.baseUrl) throw new AiError("\u672A\u586B\u5199\u5DE5\u5177\u63A5\u53E3\u5730\u5740", { code: "NO_URL" });
    const key = getKey("tools");
    if (!key) {
      const info = keyInfo("tools");
      throw new AiError(info.expired ? "\u5DE5\u5177\u5BC6\u94A5\u5DF2\u8FC7\u671F" : "\u672A\u914D\u7F6E\u5DE5\u5177 API \u5BC6\u94A5", { code: info.expired ? "KEY_EXPIRED" : "NO_KEY" });
    }
    return { baseUrl: c.baseUrl, apiKey: key, model };
  }
  function extractCards(content, count = 5) {
    let parsed;
    try {
      parsed = parseJsonLoose(content);
    } catch {
      parsed = null;
    }
    let list = [];
    if (Array.isArray(parsed)) list = parsed;
    else if (parsed && Array.isArray(parsed.cards)) list = parsed.cards;
    else if (parsed && Array.isArray(parsed.items)) list = parsed.items;
    else if (parsed && Array.isArray(parsed.texts)) list = parsed.texts;
    if (!list.length) {
      list = String(content || "").split(/\n+/).map((x) => x.replace(/^\s*[-*\d.、]+\s*/, "").trim()).filter(Boolean);
    }
    return list.map((x) => typeof x === "string" ? x : x?.text || x?.content || "").map((x) => String(x).trim()).filter(Boolean).slice(0, count);
  }
  async function createCards({ tags = {}, prompt = "", count = 5, mode = "manual" } = {}) {
    const cfg = toolConfig();
    const tagText = Object.entries(tags).map(([k, v]) => `${k}\uFF1A${Array.isArray(v) ? v.length ? v.join("\u3001") : "\u4E0D\u9650" : v}`).join("\n");
    const sys = `\u4F60\u5728\u4E3A\u5173\u7CFB\u6A21\u62DF\u5E94\u7528\u751F\u6210\u4E3B\u5B57\u5361\u3002\u53EA\u8FD4\u56DE JSON\uFF0C\u683C\u5F0F\u4E3A\uFF1A{"cards":["..."]}\u3002\u4E0D\u8981\u89E3\u91CA\uFF0C\u4E0D\u8981 Markdown\u3002`;
    const user = [
      "\u8BF7\u751F\u6210 " + count + " \u6761\u4E3B\u5B57\u5361\uFF0C\u6BCF\u6761\u662F\u4E00\u53E5\u81EA\u7136\u3001\u514B\u5236\u3001\u6709\u751F\u6D3B\u611F\u7684\u8BDD\uFF0C\u4F7F\u7528\u7B2C\u4E00\u4EBA\u79F0\u6216\u76F4\u63A5\u5BF9\u5BF9\u65B9\u8BF4\u3002",
      tagText ? "\u6807\u7B7E\u6761\u4EF6\uFF1A\n" + tagText : "",
      prompt ? "\u60C5\u7EEA\u4E0E\u4EBA\u8BBE\u8981\u6C42\uFF1A\n" + prompt : "",
      mode === "auto" ? "\u8FD9\u4E9B\u6807\u7B7E\u7531\u7CFB\u7EDF\u5728\u6C60\u4E2D\u62BD\u53D6\uFF1B\u300C\u65E0\u300D\u8868\u793A\u4E0D\u9650\u5236\u3002" : "\u8FD9\u4E9B\u6807\u7B7E\u7531\u7528\u6237\u624B\u52A8\u9009\u62E9\uFF1B\u300C\u65E0\u300D\u8868\u793A\u4E0D\u9650\u5236\u3002",
      "\u6BCF\u6761\u4E0D\u8D85\u8FC7 30 \u5B57\u3002\u4E0D\u8981\u7F16\u53F7\uFF0C\u4E0D\u8981\u91CD\u590D\u3002"
    ].filter(Boolean).join("\n\n");
    const res = await chatCompletion({
      ...cfg,
      messages: [{ role: "system", content: sys }, { role: "user", content: user }],
      temperature: 0.9,
      timeoutMs: 9e4
    });
    if (res.usage.input || res.usage.output) {
      recordUsage({ roleId: null, model: cfg.model, input: res.usage.input, output: res.usage.output, turns: 0, kind: "tool" });
    }
    const cards = extractCards(res.content, count);
    if (!cards.length) throw new AiError("\u6CA1\u6709\u751F\u6210\u6709\u6548\u5B57\u5361", { detail: res.content.slice(0, 300), code: "EMPTY" });
    return { cards, usage: res.usage, raw: res.content };
  }
  async function rewriteCards({ groupName: groupName2 = "", cards = [], prompt = "", timeoutMs } = {}) {
    if (!cards.length) throw new AiError("\u8FD9\u4E2A\u5206\u7EC4\u6CA1\u6709\u5B57\u5361", { code: "EMPTY_GROUP" });
    const cfg = toolConfig();
    const payload = cards.map((c, i) => ({ id: c.id, index: i + 1, text: c.text }));
    const sys = `\u4F60\u5728\u6279\u91CF\u6539\u5199\u5173\u7CFB\u6A21\u62DF\u5E94\u7528\u7684\u4E3B\u5B57\u5361\u3002\u53EA\u8FD4\u56DE JSON\uFF0C\u683C\u5F0F\u4E3A\uFF1A{"items":[{"id":"...","text":"..."}]}\u3002\u4FDD\u7559\u6BCF\u6761\u5361\u7247\u7684 id\uFF0C\u4E0D\u8981\u589E\u5220\u6761\u6570\uFF0C\u4E0D\u8981\u89E3\u91CA\uFF0C\u4E0D\u8981 Markdown\u3002`;
    const user = [
      `\u5206\u7EC4\uFF1A${groupName2 || "\u672A\u547D\u540D"}`,
      `\u5171 ${cards.length} \u6761\u5B57\u5361\u3002\u53EA\u6539\u5B57\u5361\u6B63\u6587\uFF0C\u4FDD\u6301\u539F\u6765\u7684\u5206\u7EC4\u548C\u987A\u5E8F\u3002`,
      "\u5904\u7406\u8981\u6C42\uFF1A\n" + (prompt || "\u8BA9\u8BED\u6C14\u66F4\u81EA\u7136\u3001\u6E29\u548C\u3001\u6709\u751F\u6D3B\u611F\uFF0C\u4E0D\u6539\u53D8\u539F\u610F\u3002"),
      "\u539F\u6587\uFF1A\n" + JSON.stringify(payload)
    ].join("\n\n");
    const res = await chatCompletion({
      ...cfg,
      messages: [{ role: "system", content: sys }, { role: "user", content: user }],
      temperature: 0.5,
      timeoutMs: Number(timeoutMs) > 0 ? Number(timeoutMs) : 12e4
    });
    if (res.usage.input || res.usage.output) {
      recordUsage({ roleId: null, model: cfg.model, input: res.usage.input, output: res.usage.output, turns: 0, kind: "tool" });
    }
    let parsed;
    try {
      parsed = parseJsonLoose(res.content);
    } catch {
      throw new AiError("\u6A21\u578B\u8FD4\u56DE\u5185\u5BB9\u65E0\u6CD5\u89E3\u6790", { detail: res.content.slice(0, 300), code: "PARSE" });
    }
    const items = Array.isArray(parsed) ? parsed : parsed?.items || parsed?.cards || [];
    const byId = new Map(items.map((x) => [x.id, x.text || x.content || ""]));
    const out = cards.map((c, i) => {
      const text = byId.get(c.id) || items[i]?.text || items[i]?.content || c.text;
      return { id: c.id, text: String(text || "").trim(), original: c.text };
    });
    return { items: out, usage: res.usage, raw: res.content };
  }

  // clip-pwa-2.2/js/v2/views/cards.js
  var CATS = [
    ["main", "\u4E3B\u5B57\u5361"],
    ["emoji", "Emoji"],
    ["sticker", "\u8868\u60C5\u5305"],
    ["poke", "\u62CD\u4E00\u62CD"],
    ["status", "\u5BF9\u65B9\u72B6\u6001"]
  ];
  var CAT_PLACEHOLDER = {
    main: "\u641C\u7D22\u4E3B\u5B57\u5361\u5185\u5BB9",
    emoji: "\u641C\u7D22 Emoji \u6216\u542B\u4E49",
    sticker: "\u641C\u7D22\u8868\u60C5\u5305\u6216\u60C5\u7EEA",
    poke: "\u641C\u7D22\u62CD\u4E00\u62CD\u4E92\u52A8\u8BCD",
    status: "\u641C\u7D22\u72B6\u6001\u8BCD"
  };
  var GROUP_CATS = ["main", "sticker", "poke"];
  var MAX_STICKER_IMAGES = 20;
  var EMOJI_LABELS = {
    "\u{1F60A}": "\u5F00\u5FC3",
    "\u{1F979}": "\u59D4\u5C48",
    "\u{1F634}": "\u56F0\u4E86",
    "\u{1F327}\uFE0F": "\u4E0B\u96E8",
    "\u2615\uFE0F": "\u5496\u5561",
    "\u{1F34A}": "\u6A58\u5B50",
    "\u{1F319}": "\u665A\u5B89",
    "\u{1FAE7}": "\u6CE1\u6CE1",
    "\u{1F35E}": "\u9762\u5305",
    "\u{1F408}": "\u732B",
    "\u{1F33F}": "\u7EFF\u610F",
    "\u2728": "\u661F\u661F"
  };
  function groupsWith(cat) {
    return (db.data.cardGroups || []).filter((g) => (g.cat || "main") === cat);
  }
  function groupName(id) {
    return (db.data.cardGroups || []).find((g) => g.id === id)?.name || "";
  }
  function cardTag(c) {
    return sourceText(c.source);
  }
  function actionLibraryText(text) {
    const body = String(text || "").replace(/\{target\}/g, "\u4F60").replace(/\{ta\}/g, "\u5BF9\u65B9").replace(/\{me\}/g, "\u4F60");
    return body.startsWith("\u5BF9\u65B9") ? body : `\u5BF9\u65B9${body}`;
  }
  function cardText2(c, role) {
    if (c.cat === "poke") return actionLibraryText(c.text);
    return c.text || "";
  }
  var ADD_META = {
    main: { title: "\u6279\u91CF\u6DFB\u52A0\u5B57\u5361", sub: "\u6BCF\u884C\u4E00\u6761\uFF0C\u5165\u5E93\u65F6\u81EA\u52A8\u53BB\u91CD", label: "\u5B57\u5361\u5185\u5BB9", placeholder: "\u6BCF\u884C\u4E00\u6761\uFF0C\u4F8B\u5982\uFF1A\n\u5468\u672B\u60F3\u53BB\u54EA\u91CC\u8D70\u8D70\uFF1F\n\u4E0B\u4E2A\u5047\u671F\u4E00\u8D77\u51FA\u95E8\u5427\u3002" },
    emoji: { title: "\u6279\u91CF\u6DFB\u52A0 Emoji", sub: "\u6BCF\u884C\u4E00\u6761\uFF0C\u5165\u5E93\u65F6\u81EA\u52A8\u53BB\u91CD", label: "Emoji \u5185\u5BB9", placeholder: "\u{1F319}\n\u2600\uFE0F" },
    sticker: { title: "\u6DFB\u52A0\u8868\u60C5\u5305", sub: "\u9009\u62E9\u56FE\u7247\uFF0C\u53EF\u4E00\u6B21\u6DFB\u52A0\u591A\u5F20", label: "", placeholder: "" },
    poke: { title: "\u6279\u91CF\u6DFB\u52A0\u4E92\u52A8\u8BCD", sub: "\u6BCF\u884C\u4E00\u6761\uFF0C\u521B\u5EFA\u540E\u53EF\u6309\u5206\u7EC4\u7B5B\u9009", label: "\u4E92\u52A8\u8BCD\u5185\u5BB9", placeholder: "\u6BCF\u884C\u4E00\u6761\uFF0C\u4F8B\u5982\uFF1A\n\u5BF9\u65B9\u8F7B\u8F7B\u62CD\u4E86\u62CD\u4F60\u7684\u80A9\u8180\n\u5BF9\u65B9\u5411\u4F60\u6325\u4E86\u6325\u624B" },
    status: { title: "\u6279\u91CF\u6DFB\u52A0\u72B6\u6001\u8BCD", sub: "\u6BCF\u884C\u4E00\u6761\uFF0C\u5165\u5E93\u65F6\u81EA\u52A8\u53BB\u91CD", label: "\u72B6\u6001\u8BCD\u5185\u5BB9", placeholder: "\u6BCF\u884C\u4E00\u6761\uFF0C\u4F8B\u5982\uFF1A\n\u6B63\u5728\u5FD9\n\u5728\u770B\u7535\u5F71" }
  };
  var EMPTY_META = {
    main: { all: "\u8FD8\u6CA1\u6709\u4E3B\u5B57\u5361", title: "\u8FD9\u4E2A\u5206\u7EC4\u8FD8\u6CA1\u6709\u5B57\u5361", text: "\u53EF\u4EE5\u9010\u6761\u6DFB\u52A0\uFF0C\u4E5F\u53EF\u4EE5\u6279\u91CF\u7C98\u8D34\u6587\u672C\uFF1B\u65B0\u589E\u5185\u5BB9\u4F1A\u76F4\u63A5\u8FDB\u5165\u5206\u7EC4\u3002", allText: "\u6DFB\u52A0\u7B2C\u4E00\u5F20\u4E3B\u5B57\u5361\uFF0CTA \u624D\u6709\u8BDD\u53EF\u8BF4\u3002", action: "\u6DFB\u52A0\u5B57\u5361" },
    emoji: { all: "\u8FD8\u6CA1\u6709 Emoji", title: "\u8FD9\u4E2A\u5206\u7EC4\u8FD8\u6CA1\u6709 Emoji", text: "\u70B9\u51FB\u6DFB\u52A0 Emoji\uFF0C\u804A\u5929\u65F6\u53EF\u4EE5\u76F4\u63A5\u53D1\u9001\u3002", allText: "\u70B9\u51FB\u6DFB\u52A0 Emoji\uFF0C\u804A\u5929\u65F6\u53EF\u4EE5\u76F4\u63A5\u53D1\u9001\u3002", action: "\u6DFB\u52A0 Emoji" },
    sticker: { all: "\u8FD8\u6CA1\u6709\u8868\u60C5\u5305", title: "\u8FD9\u4E2A\u5206\u7EC4\u8FD8\u6CA1\u6709\u8868\u60C5\u5305", text: "\u70B9\u51FB\u6DFB\u52A0\u8868\u60C5\u5305\uFF0C\u9009\u62E9\u56FE\u7247\u8F7D\u5165\u3002", allText: "\u70B9\u51FB\u6DFB\u52A0\u8868\u60C5\u5305\uFF0C\u9009\u62E9\u56FE\u7247\u8F7D\u5165\u3002", action: "\u6DFB\u52A0\u8868\u60C5\u5305" },
    poke: { all: "\u8FD8\u6CA1\u6709\u4E92\u52A8\u8BCD", title: "\u8FD9\u4E2A\u5206\u7EC4\u8FD8\u6CA1\u6709\u4E92\u52A8\u8BCD", text: "\u70B9\u51FB\u6DFB\u52A0\u4E92\u52A8\u8BCD\uFF0C\u804A\u5929\u65F6\u53EF\u4EE5\u8F7B\u89E6\u4E00\u4E0B\u3002", allText: "\u70B9\u51FB\u6DFB\u52A0\u4E92\u52A8\u8BCD\uFF0C\u804A\u5929\u65F6\u53EF\u4EE5\u8F7B\u89E6\u4E00\u4E0B\u3002", action: "\u6DFB\u52A0\u4E92\u52A8\u8BCD" },
    status: { all: "\u8FD8\u6CA1\u6709\u72B6\u6001\u8BCD", title: "\u8FD8\u6CA1\u6709\u72B6\u6001\u8BCD", text: "\u70B9\u51FB\u6DFB\u52A0\u72B6\u6001\u8BCD\uFF0C\u4F1A\u663E\u793A\u5728\u6D88\u606F\u9875\u540D\u79F0\u4E0B\u3002", allText: "\u70B9\u51FB\u6DFB\u52A0\u72B6\u6001\u8BCD\uFF0C\u4F1A\u663E\u793A\u5728\u6D88\u606F\u9875\u540D\u79F0\u4E0B\u3002", action: "\u6DFB\u52A0\u72B6\u6001\u8BCD" }
  };
  function normalizePokeLine(value) {
    let t = String(value || "").trim();
    if (t.startsWith("\u5BF9\u65B9")) {
      t = t.slice(2).trim();
      t = t.replace(/你的/g, "{target}\u7684").replace(/你/g, "{target}");
    }
    return t;
  }
  function cardAddSheet({ cat: initialCat = "main", groupId: initialGroup = null, onDone } = {}) {
    let cat = initialCat;
    let groupId = initialGroup;
    let selectedImages = [];
    openSheet({
      title: ADD_META[cat]?.title || "\u6DFB\u52A0\u5185\u5BB9",
      body: `<div class="v2-edit-field" id="addTextField"><div class="v2-add-sub" id="addSub">${esc(ADD_META[cat]?.sub || "")}</div>
        <div class="v2-field-head"><span id="addLabel">${esc(ADD_META[cat]?.label || "\u5185\u5BB9")}</span><span id="addLineHint">\u6BCF\u884C\u4E00\u6761</span></div>
        <textarea class="textarea v2-add-textarea" id="addText" placeholder="${esc(ADD_META[cat]?.placeholder || "")}"></textarea>
        <div class="v2-batch-hint"><span id="addCount">\u5DF2\u8BC6\u522B 0 \u6761</span><span>\u91CD\u590D\u5185\u5BB9\u4E0D\u4F1A\u91CD\u590D\u5165\u5E93</span></div>
        ${cat === "poke" ? `<div class="v2-info-box">${icon("check")} \u201C\u5BF9\u65B9 / \u4F60\u201D\u5C06\u5728\u53D1\u9001\u65F6\u66FF\u6362\u4E3A\u5F53\u524D\u5BF9\u8BDD\u53CC\u65B9\u79F0\u547C</div>` : ""}
      </div>
      <div class="v2-edit-field" id="addImageField" hidden>
        <div class="v2-field-head"><span>\u56FE\u7247</span><span>\u6700\u591A ${MAX_STICKER_IMAGES} \u5F20</span></div>
        <div class="v2-add-img-row"><button class="btn sm" id="addPickImg">${icon("image")}\u9009\u62E9\u56FE\u7247</button><span class="v2-add-img-count" id="addImgCount">\u672A\u9009\u62E9</span></div>
        <div class="v2-add-img-list" id="addImgPreview"></div>
      </div>
      <div class="v2-edit-field" id="addGroupField"><div class="v2-field-head"><span id="addGroupLabel">\u76EE\u6807\u5206\u7EC4</span><span>\u9009\u586B</span></div><button class="v2-add-group-row" id="addGroupPick">${icon("folder")}<span>\u6DFB\u52A0\u5230\u5206\u7EC4</span><b id="addGroupText">${esc(groupName(groupId) || "\u4E0D\u5206\u7EC4")}</b>${icon("right")}</button></div>`,
      footer: `<button class="btn" id="addCancel">\u53D6\u6D88</button><button class="btn green" id="addSave">\u6DFB\u52A0</button>`,
      onMount(api) {
        const text = api.body.querySelector("#addText");
        const textField = api.body.querySelector("#addTextField");
        const imgField = api.body.querySelector("#addImageField");
        const preview = api.body.querySelector("#addImgPreview");
        const imgCount = api.body.querySelector("#addImgCount");
        const countEl = api.body.querySelector("#addCount");
        const label = api.body.querySelector("#addLabel");
        const hint = api.body.querySelector("#addLineHint");
        const sub = api.body.querySelector("#addSub");
        const groupLabel = api.body.querySelector("#addGroupLabel");
        const groupField = api.body.querySelector("#addGroupField");
        const groupText = api.body.querySelector("#addGroupText");
        const groupPick = api.body.querySelector("#addGroupPick");
        const save2 = api.el.querySelector("#addSave");
        const cancel = api.el.querySelector("#addCancel");
        const lines = () => text.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
        const refreshCount = () => {
          const n = cat === "sticker" ? selectedImages.length : lines().length;
          countEl.textContent = `\u5DF2\u8BC6\u522B ${n} \u6761`;
          if (imgCount) imgCount.textContent = cat === "sticker" ? n ? `\u5DF2\u9009 ${n} \u5F20` : "\u672A\u9009\u62E9" : "";
          save2.textContent = n ? `\u6DFB\u52A0 ${n} ${cat === "sticker" ? "\u5F20" : "\u6761"}` : "\u6DFB\u52A0";
        };
        const renderImages2 = () => {
          preview.innerHTML = selectedImages.map((src) => `<img src="${esc(src)}" alt="\u8868\u60C5\u5305">`).join("");
        };
        const syncCat = () => {
          const meta = ADD_META[cat] || ADD_META.main;
          const sticker = cat === "sticker";
          textField.hidden = sticker;
          imgField.hidden = !sticker;
          sub.textContent = meta.sub;
          label.textContent = meta.label;
          hint.textContent = "\u6BCF\u884C\u4E00\u6761";
          text.placeholder = meta.placeholder;
          groupLabel.textContent = sticker ? "\u5206\u7EC4" : "\u76EE\u6807\u5206\u7EC4";
          groupField.hidden = !GROUP_CATS.includes(cat);
          renderImages2();
          refreshCount();
        };
        api.body.querySelector("#addPickImg").onclick = async () => {
          const room = MAX_STICKER_IMAGES - selectedImages.length;
          if (room <= 0) {
            toast(`\u6700\u591A\u6DFB\u52A0 ${MAX_STICKER_IMAGES} \u5F20\u8868\u60C5\u5305`, { ic: "info" });
            return;
          }
          const picked = await pickImages({ max: room, maxDim: 360, quality: 0.82 });
          if (!picked.length) return;
          for (const img of picked) {
            if (img && !selectedImages.includes(img)) selectedImages.push(img);
          }
          renderImages2();
          refreshCount();
        };
        text.addEventListener("input", refreshCount);
        groupPick.onclick = () => {
          const items = [{ label: "\u4E0D\u5206\u7EC4", icon: "folder", onClick: () => {
            groupId = null;
            groupText.textContent = "\u4E0D\u5206\u7EC4";
          } }];
          groupsWith(cat).filter((g) => !g.disabled).forEach((g) => items.push({
            label: g.name,
            icon: "folder",
            onClick: () => {
              groupId = g.id;
              groupText.textContent = g.name;
            }
          }));
          openMenu(groupPick, items, { align: "left" });
        };
        cancel.onclick = () => api.close();
        save2.onclick = () => {
          if (cat === "sticker") {
            if (!selectedImages.length) {
              toast("\u5148\u9009\u62E9\u56FE\u7247", { ic: "info" });
              return;
            }
            const seen2 = new Set(db.data.wordCards.filter((c) => c.cat === "sticker").map((c) => c.image).filter(Boolean));
            let added2 = 0, skipped2 = 0;
            selectedImages.forEach((img) => {
              if (!img || seen2.has(img)) {
                skipped2++;
                return;
              }
              seen2.add(img);
              addCard("", "handwrite", "sticker", false, { groupId: groupId || null, image: img });
              added2++;
            });
            if (!added2) {
              toast("\u8FD9\u4E9B\u56FE\u7247\u5DF2\u7ECF\u5B58\u5728\u4E86", { ic: "info" });
              return;
            }
            toast(skipped2 ? `\u5DF2\u6DFB\u52A0 ${added2} \u5F20\uFF0C\u8DF3\u8FC7 ${skipped2} \u5F20\u91CD\u590D` : `\u5DF2\u6DFB\u52A0 ${added2} \u5F20`, { ic: "check" });
            api.close(() => onDone && onDone());
            return;
          }
          const list = lines();
          if (!list.length) {
            toast("\u5148\u5199\u70B9\u5185\u5BB9", { ic: "info" });
            return;
          }
          const seen = new Set(db.data.wordCards.filter((c) => c.cat === cat).map((c) => normalizeStrict(c.text)));
          let added = 0, skipped = 0;
          list.forEach((raw) => {
            const line = cat === "poke" ? normalizePokeLine(raw) : raw;
            const key = normalizeStrict(line);
            if (!key || seen.has(key)) {
              skipped++;
              return;
            }
            seen.add(key);
            addCard(line, "handwrite", cat, cat === "main", { groupId: groupId || null, image: "" });
            added++;
          });
          if (!added) {
            toast("\u8FD9\u4E9B\u5185\u5BB9\u5DF2\u7ECF\u5B58\u5728\u4E86", { ic: "info" });
            return;
          }
          toast(skipped ? `\u5DF2\u6DFB\u52A0 ${added} \u6761\uFF0C\u8DF3\u8FC7 ${skipped} \u6761\u91CD\u590D` : `\u5DF2\u6DFB\u52A0 ${added} \u6761`, { ic: "check" });
          api.close(() => onDone && onDone());
        };
        syncCat();
        if (cat !== "sticker") text.focus();
      }
    });
  }
  function CardsView(root, ctx) {
    const role = activeRole();
    let cat = CATS.some(([k]) => k === ctx.query.cat) ? ctx.query.cat : "main";
    let manage = ctx.query.manage === "1";
    let keyword = "";
    let groupId = null;
    let selected = /* @__PURE__ */ new Set();
    root.innerHTML = `<div class="page v2-cards-page">
    <header class="appbar">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">${manage ? "\u7BA1\u7406\u5B57\u5361" : "\u5B57\u5361\u5E93"}</div>
      <button class="pill sm" id="btnManage">\u7BA1\u7406</button>
    </header>
    <div class="v2-board-search"><label class="searchbar">${icon("search")}<input id="cardSearch" placeholder="${esc(CAT_PLACEHOLDER[cat])}" autocomplete="off"></label></div>
    <div class="v2-card-scroll" id="cardScroll">
      <div class="v2-cat-tabs" id="catTabs">${CATS.map(([k, n]) => `<button data-cat="${k}">${n}</button>`).join("")}</div>
      <div class="v2-card-tools"><button id="goAuto">${icon("sparkles")}\u81EA\u52A8\u521B\u9020\u5B57\u5361</button><button id="goBatch">${icon("columns")}\u6279\u91CF\u5904\u7406\u5B57\u5361</button></div>
      <div class="v2-card-section" id="cardSection"></div>
      <div class="v2-group-chips" id="groupChips"></div>
      <div class="v2-card-count" id="cardCount"></div>
      <div class="v2-card-list" id="cardList"></div>
      ${cat === "status" ? "" : ""}
    </div>
    <button class="v2-fab" id="btnAdd" aria-label="\u6DFB\u52A0\u5185\u5BB9">${icon("plus")}</button>
    <div class="v2-card-selected" id="cardSelected" hidden></div>
    <div class="v2-manage-bar" id="cardManageBar" hidden>
      <button data-act="all">${icon("checkbox")}<b id="cardAllLabel">\u5168\u9009</b></button>
      <button data-act="delete" class="danger">${icon("trash")}<span>\u5220\u9664</span></button>
      <button data-act="move">${icon("folderIn")}<span>\u79FB\u52A8</span></button>
      <button data-act="block">${icon("lock")}<span>\u5C4F\u853D</span></button>
    </div>
  </div>`;
    const list = root.querySelector("#cardList");
    const count = root.querySelector("#cardCount");
    const chips = root.querySelector("#groupChips");
    const search = root.querySelector("#cardSearch");
    const selectedPill = root.querySelector("#cardSelected");
    function currentCards() {
      let arr = cardsFor(cat);
      if (keyword.trim()) {
        const k = keyword.trim().toLowerCase();
        arr = arr.filter((c) => {
          const text = c.cat === "sticker" ? c.text || groupName(c.groupId) || "" : c.text || "";
          return text.toLowerCase().includes(k) || c.cat === "emoji" && (EMOJI_LABELS[c.text] || "").toLowerCase().includes(k);
        });
      }
      if (groupId) arr = arr.filter((c) => c.groupId === groupId);
      return arr.sort((a, b) => b.createdAt - a.createdAt);
    }
    function dedupeCurrent() {
      const arr = cardsFor(cat);
      const seen = /* @__PURE__ */ new Set();
      const remove = [];
      arr.forEach((c) => {
        const k = c.cat === "sticker" ? c.image || "" : normalizeStrict(c.text);
        if (seen.has(k)) remove.push(c.id);
        else seen.add(k);
      });
      if (!remove.length) {
        toast("\u6CA1\u6709\u91CD\u590D\u5185\u5BB9", { ic: "check" });
        return;
      }
      deleteCards(remove);
      toast(`\u5DF2\u53BB\u91CD ${remove.length} \u6761`, { ic: "check" });
      draw();
    }
    function drawSection() {
      const host = root.querySelector("#cardSection");
      const total = cardsFor(cat).length;
      if (cat === "main") {
        host.innerHTML = `<div class="v2-card-section-title">\u6211\u7684\u5206\u7EC4</div>
        <div class="v2-card-section-actions"><button id="dedupe">${icon("filter")}\u53BB\u91CD</button><button id="manageGroups">${icon("folderIn")}\u7BA1\u7406\u5206\u7EC4</button></div>`;
      } else if (cat === "sticker") {
        host.innerHTML = `<div class="v2-card-section-title">\u8868\u60C5\u5305\u5B57\u5361<small>${total} \u5F20\u8D34\u7EB8</small></div><div class="v2-card-section-actions"><button id="manageGroups">${icon("folderIn")}\u7BA1\u7406\u5206\u7EC4</button></div>`;
      } else if (cat === "poke") {
        host.innerHTML = `<div class="v2-card-section-title">\u62CD\u4E00\u62CD\u4E92\u52A8\u8BCD<small>${total} \u6761\u8BCD\u5361 \xB7 \u7528\u4E8E\u8F7B\u91CF\u4E92\u52A8</small></div><div class="v2-card-section-actions"><button id="manageGroups">${icon("folderIn")}\u7BA1\u7406\u5206\u7EC4</button></div>`;
      } else if (cat === "emoji") {
        host.innerHTML = `<div class="v2-card-section-title">\u6700\u8FD1\u4F7F\u7528<small>${total} \u5F20</small></div>`;
      } else {
        host.innerHTML = `<div class="v2-card-section-title">\u5BF9\u65B9\u72B6\u6001\u8BCD<small>${total} \u4E2A\u72B6\u6001 \xB7 \u663E\u793A\u5728\u6D88\u606F\u9875\u540D\u79F0\u4E0B</small></div>`;
      }
      const dedupe = host.querySelector("#dedupe");
      if (dedupe) dedupe.onclick = dedupeCurrent;
      const manageBtn = host.querySelector("#manageGroups");
      if (manageBtn) manageBtn.onclick = () => openGroupManager(cat, () => draw());
    }
    function drawGroups() {
      if (!GROUP_CATS.includes(cat)) {
        groupId = null;
        chips.hidden = true;
        chips.innerHTML = "";
        return;
      }
      chips.hidden = false;
      const groups = groupsWith(cat);
      if (groupId && !groups.some((g) => g.id === groupId)) groupId = null;
      chips.innerHTML = `<button class="${!groupId ? "on" : ""}" data-group="">\u5168\u90E8 <span>${cardsFor(cat).length}</span></button>${groups.map((g) => `<button class="${groupId === g.id ? "on" : ""} ${g.disabled ? "off" : ""}" data-group="${esc(g.id)}"><i class="v2-group-dot" style="background:${esc(g.color || "#8ED125")}"></i>${esc(g.name)} <span>${cardsFor(cat).filter((c) => c.groupId === g.id).length}</span></button>`).join("")}`;
      chips.querySelectorAll("[data-group]").forEach((b) => b.onclick = () => {
        groupId = b.dataset.group || null;
        draw();
      });
    }
    function drawListHead(arr) {
      if (manage) {
        count.hidden = false;
        count.innerHTML = "<span>\u9009\u62E9\u5B57\u5361</span>";
        return;
      }
      const heads = {
        main: ["\u5168\u90E8\u5B57\u5361", "\u6309\u6700\u65B0\u6392\u5E8F"],
        sticker: ["", "\u539F\u521B\u8D34\u7EB8\u793A\u4F8B"],
        poke: ["\u4E92\u52A8\u8BCD\u5361", "\u53D1\u9001\u65F6\u81EA\u52A8\u66FF\u6362\u79F0\u547C"],
        status: ["\u5168\u90E8\u72B6\u6001", "\u5E94\u7528\u5230\u5F53\u524D\u89D2\u8272"]
      };
      if (heads[cat]) {
        count.hidden = false;
        count.innerHTML = `<span>${heads[cat][0]}</span><span>${heads[cat][1]}</span>`;
      } else {
        count.hidden = true;
        count.innerHTML = "";
      }
    }
    function drawList() {
      const arr = currentCards();
      drawListHead(arr);
      selectedPill.hidden = !manage || !selected.size;
      selectedPill.textContent = `\u5DF2\u9009\u62E9 ${selected.size} \u5F20\u5B57\u5361`;
      root.querySelector("#catTabs").querySelectorAll("[data-cat]").forEach((b) => b.classList.toggle("on", b.dataset.cat === cat));
      if (!arr.length) {
        const meta = EMPTY_META[cat];
        if (!keyword.trim() && meta) {
          const grouped = GROUP_CATS.includes(cat) && !!groupId;
          list.innerHTML = `<div class="v2-card-empty">
          <div class="v2-card-empty-ico">${icon("folder")}${icon("plus")}</div>
          <b>${grouped ? meta.title : meta.all}</b>
          <p>${grouped ? meta.text : meta.allText}</p>
          <button class="btn green" id="emptyAddCard">${meta.action}</button>
        </div>`;
          list.querySelector("#emptyAddCard").onclick = () => cardAddSheet({ cat, groupId, onDone: draw });
        } else {
          list.innerHTML = emptyState({
            ic: "bookmark",
            title: keyword.trim() ? "\u6CA1\u6709\u627E\u5230" : "\u8FD9\u91CC\u8FD8\u6CA1\u6709\u5185\u5BB9",
            text: keyword.trim() ? "\u6362\u4E2A\u5173\u952E\u8BCD\u8BD5\u8BD5\u3002" : cat === "main" ? "\u6DFB\u52A0\u7B2C\u4E00\u5F20\u4E3B\u5B57\u5361\uFF0CTA \u624D\u6709\u8BDD\u53EF\u8BF4\u3002" : "\u6DFB\u52A0\u7B2C\u4E00\u5F20\u5185\u5BB9\u3002"
          });
        }
      } else if (cat === "sticker") {
        list.innerHTML = `<div class="v2-sticker-library">${arr.map((c) => `<button class="v2-library-sticker ${selected.has(c.id) ? "on" : ""}" data-card="${esc(c.id)}">${c.image ? `<img src="${esc(c.image)}" alt="${esc(c.text || "\u8868\u60C5")}" loading="lazy" decoding="async">` : `<span class="v2-sticker-ph">${icon("image")}</span>`}${c.text ? `<b>${esc(c.text)}</b>` : ""}<span>${esc(groupName(c.groupId) || cardTag(c))}</span></button>`).join("")}</div>`;
      } else if (cat === "emoji") {
        list.innerHTML = `<div class="v2-emoji-library">${arr.map((c) => `<button class="v2-library-emoji ${selected.has(c.id) ? "on" : ""}" data-card="${esc(c.id)}"><span>${esc(c.text || "")}</span><small>${esc(EMOJI_LABELS[c.text] || cardTag(c))}</small></button>`).join("")}</div>`;
      } else {
        const statusColor = (c) => {
          const t = String(c.text || "");
          if (t === "\u5728\u7EBF") return "#8ED125";
          if (t === "\u5DE5\u4F5C\u4E2D" || t === "\u5FD9\u788C\u4E2D") return "#E25B45";
          return "#B0B0B5";
        };
        list.innerHTML = arr.map((c) => {
          const sub = c.cat === "status" ? "" : groupName(c.groupId) || (c.cat === "poke" ? "\u52A8\u4F5C\u8BCD" : "\u672A\u5206\u7EC4");
          const source = c.cat === "main" ? `<span class="v2-card-source ${c.source === "ai" ? "ai" : ""}">${esc(cardTag(c))}</span>` : "";
          return `<button class="v2-card-row ${selected.has(c.id) ? "on" : ""}" data-card="${esc(c.id)}">
          ${manage ? `<span class="v2-card-check">${selected.has(c.id) ? icon("check") : ""}</span>` : ""}
          ${c.cat === "status" ? `<i class="v2-card-status-dot" style="background:${statusColor(c)}"></i>` : ""}
          <span class="v2-card-row-main">
            <b>${esc(cardText2(c, role))}</b>
            ${sub ? `<span>${esc(sub)}</span>` : ""}
          </span>
          ${source}
        </button>`;
        }).join("");
      }
      if (cat === "status") {
        list.insertAdjacentHTML("afterbegin", `<div class="v2-status-preview">
        <div class="v2-preview-head"><small>\u6D88\u606F\u9875\u6548\u679C\u9884\u89C8</small><small>\u5B9E\u65F6\u72B6\u6001</small></div>
        <div class="v2-preview-role">${avatarHtml(role, "sm")}<div><b>${esc(role.name)}</b><span><i class="v2-status-dot"></i>${esc(statusCard(role).text || "\u5728\u7EBF")}</span></div></div>
      </div>`);
      }
      if (cat === "poke") {
        const preview = arr[0] ? actionText(arr[0].text, role, "ta") : "\u8FD8\u6CA1\u6709\u52A8\u4F5C\u8BCD";
        list.insertAdjacentHTML("afterbegin", `<div class="v2-status-preview poke-preview">
        <div class="v2-preview-head"><small>\u6D88\u606F\u9875\u6548\u679C\u9884\u89C8</small><small>\u7CFB\u7EDF\u6D88\u606F</small></div>
        <div class="v2-preview-bubble">${esc(preview)}</div>
      </div>`);
      }
      list.querySelectorAll("[data-card]").forEach((b) => b.onclick = () => {
        const id = b.dataset.card;
        if (manage) {
          if (selected.has(id)) selected.delete(id);
          else selected.add(id);
          draw();
          return;
        }
        const c = db.data.wordCards.find((x) => x.id === id);
        if (!c) return;
        if (c.cat === "status") {
          setRoleStatus(role.id, c.id);
          toast(`\u5F53\u524D\u72B6\u6001\u5DF2\u8BBE\u4E3A\u201C${c.text}\u201D`, { ic: "check" });
          draw();
        } else {
          openCardEdit(c, () => draw());
        }
      });
      root.querySelector("#cardManageBar").hidden = !manage;
      root.querySelector("#cardAllLabel").textContent = arr.length && arr.every((c) => selected.has(c.id)) ? "\u53D6\u6D88\u5168\u9009" : "\u5168\u9009";
      if (manage) root.querySelector("#cardManageBar").querySelectorAll("[data-act]").forEach((b) => b.onclick = () => manageAct(b.dataset.act));
    }
    function draw() {
      drawSection();
      drawGroups();
      drawList();
      const tools = root.querySelector(".v2-card-tools");
      if (tools) tools.hidden = cat !== "main";
      const title = root.querySelector(".appbar-title");
      if (title) title.textContent = manage ? "\u7BA1\u7406\u5B57\u5361" : "\u5B57\u5361\u5E93";
      root.querySelector("#btnManage").textContent = manage ? "\u5B8C\u6210" : "\u7BA1\u7406";
      root.querySelector("#btnManage").classList.toggle("green", manage);
      root.querySelector("#btnAdd").hidden = manage;
    }
    function manageAct(act) {
      const arr = currentCards().filter((c) => selected.has(c.id));
      if (act === "all") {
        const all = currentCards();
        if (all.every((c) => selected.has(c.id))) selected = /* @__PURE__ */ new Set();
        else selected = new Set(all.map((c) => c.id));
        draw();
        return;
      }
      if (!arr.length) {
        toast("\u5148\u9009\u62E9\u5B57\u5361", { ic: "info" });
        return;
      }
      if (act === "delete") {
        confirmDialog({ title: `\u5220\u9664\u9009\u4E2D\u7684 ${arr.length} \u5F20\u5B57\u5361\uFF1F`, text: "\u5220\u9664\u540E\u4E0D\u53EF\u6062\u590D\u3002", ok: "\u5220\u9664", danger: true }).then((ok) => {
          if (!ok) return;
          deleteCards(arr.map((c) => c.id));
          selected = /* @__PURE__ */ new Set();
          draw();
          toast("\u5DF2\u5220\u9664", { ic: "trash" });
        });
      } else if (act === "block") {
        arr.forEach((c) => {
          c.blocked = true;
        });
        save();
        selected = /* @__PURE__ */ new Set();
        draw();
        toast("\u5DF2\u5C4F\u853D", { ic: "lock" });
      } else if (act === "move") {
        openSheet({
          title: "\u79FB\u52A8\u5230\u5206\u7EC4",
          body: `<div class="sheet-actions"><button class="act" data-g="">\u4E0D\u5206\u7EC4</button>${(db.data.cardGroups || []).filter((g) => (g.cat || "main") === cat && !g.disabled).map((g) => `<button class="act" data-g="${esc(g.id)}">${esc(g.name)}</button>`).join("")}</div>`,
          onMount(a) {
            a.body.querySelectorAll("[data-g]").forEach((b) => b.onclick = () => {
              arr.forEach((c) => {
                c.groupId = b.dataset.g || null;
              });
              save();
              selected = /* @__PURE__ */ new Set();
              a.close(() => draw());
              toast("\u5DF2\u79FB\u52A8", { ic: "check" });
            });
          }
        });
      }
    }
    root.querySelector("#catTabs").querySelectorAll("[data-cat]").forEach((b) => b.onclick = () => {
      cat = b.dataset.cat;
      groupId = null;
      selected = /* @__PURE__ */ new Set();
      keyword = "";
      search.value = "";
      search.placeholder = CAT_PLACEHOLDER[cat];
      draw();
    });
    search.addEventListener("input", (e) => {
      keyword = e.target.value;
      drawList();
    });
    root.querySelector("#btnManage").onclick = () => {
      manage = !manage;
      selected = /* @__PURE__ */ new Set();
      draw();
    };
    root.querySelector("#btnBack").onclick = () => back("/home");
    root.querySelector("#btnAdd").onclick = () => cardAddSheet({ cat, onDone: draw });
    root.querySelector("#goAuto").onclick = () => go("/cards/auto");
    root.querySelector("#goBatch").onclick = () => go("/cards/batch");
    const offStatus = bus.on("role:status", (r) => {
      if (r && r.id === role.id && cat === "status") draw();
    });
    draw();
    return () => {
      offStatus();
    };
  }
  var GROUP_COLORS = ["#8ED125", "#F5C94E", "#F5A623", "#FF7A7A", "#6E9BFF", "#B58CFF", "#F49AC1", "#2E2E2E"];
  var GROUP_META = {
    main: { title: "\u65B0\u5EFA\u4E3B\u5B57\u5361\u5206\u7EC4", sub: "\u7528\u4E8E\u6574\u7406\u666E\u901A\u56DE\u590D\u4E0E\u957F\u6587\u672C\u5B57\u5361" },
    emoji: { title: "\u65B0\u5EFA Emoji \u5206\u7EC4", sub: "\u7528\u4E8E\u6574\u7406 Emoji \u5206\u7EC4" },
    sticker: { title: "\u65B0\u5EFA\u8868\u60C5\u5305\u5206\u7EC4", sub: "\u7528\u4E8E\u6574\u7406\u8868\u60C5\u5305\u5206\u7EC4" },
    poke: { title: "\u65B0\u5EFA\u62CD\u4E00\u62CD\u5206\u7EC4", sub: "\u7528\u4E8E\u6574\u7406\u62CD\u4E00\u62CD\u4E92\u52A8\u8BCD" },
    status: { title: "\u65B0\u5EFA\u72B6\u6001\u5206\u7EC4", sub: "\u7528\u4E8E\u6574\u7406\u5BF9\u65B9\u72B6\u6001\u8BCD" }
  };
  function groupCount(cat, gid) {
    return db.data.wordCards.filter((c) => c.cat === cat && c.groupId === gid).length;
  }
  function openGroupForm(cat, existing, onDone) {
    const meta = GROUP_META[cat] || GROUP_META.main;
    let color = existing?.color || GROUP_COLORS[0];
    const api = openSheet({
      title: existing ? "\u7F16\u8F91\u5206\u7EC4" : meta.title,
      body: `<p class="v2-edit-hint" style="margin-bottom:14px">${esc(meta.sub)}</p>
      <div class="v2-edit-field"><div class="v2-field-head"><span>\u5206\u7EC4\u540D\u79F0</span><span><span id="groupNameCount">${(existing?.name || "").length}</span> / 12</span></div><input class="input" id="groupName" maxlength="12" value="${esc(existing?.name || "")}" placeholder="\u8F93\u5165\u5206\u7EC4\u540D\u79F0"></div>
      <div class="v2-edit-field"><div class="v2-field-head"><span>\u5206\u7EC4\u989C\u8272</span><span>\u7528\u4E8E\u5206\u7EC4\u6807\u7B7E\u4E0E\u8BC6\u522B\u5706\u70B9</span></div>
        <div class="v2-color-swatches" id="groupColors">${GROUP_COLORS.map((c) => `<button class="${c === color ? "on" : ""}" data-color="${c}" style="background:${c}" aria-label="\u989C\u8272 ${c}"></button>`).join("")}
          <label class="v2-color-wheel"><input type="color" id="groupColorPicker" value="${esc(color)}"><span>+</span></label>
        </div>
      </div>
      <div class="v2-color-preview-row"><span class="v2-color-preview" id="groupColorPreview" style="background:${color}"></span><b id="groupColorHex">${esc(color.toUpperCase())}</b><span>\u9884\u89C8</span></div>`,
      footer: `<button class="btn" id="groupFormCancel">\u53D6\u6D88</button><button class="btn primary" id="groupFormSave" style="flex:1;margin-left:8px">${existing ? "\u4FDD\u5B58\u4FEE\u6539" : "\u521B\u5EFA\u5206\u7EC4"}</button>`,
      onMount(a) {
        const name = a.body.querySelector("#groupName");
        const count = a.body.querySelector("#groupNameCount");
        const preview = a.body.querySelector("#groupColorPreview");
        const hex = a.body.querySelector("#groupColorHex");
        const syncColor = () => {
          a.body.querySelectorAll("[data-color]").forEach((b) => b.classList.toggle("on", b.dataset.color === color));
          preview.style.background = color;
          hex.textContent = color.toUpperCase();
          a.body.querySelector("#groupColorPicker").value = color;
        };
        name.addEventListener("input", () => {
          count.textContent = name.value.length;
        });
        a.body.querySelectorAll("[data-color]").forEach((b) => b.onclick = () => {
          color = b.dataset.color;
          syncColor();
        });
        a.body.querySelector("#groupColorPicker").addEventListener("input", (e) => {
          color = e.target.value;
          syncColor();
        });
        a.el.querySelector("#groupFormCancel").onclick = () => a.close();
        a.el.querySelector("#groupFormSave").onclick = () => {
          const val = name.value.trim();
          if (!val) {
            toast("\u5148\u586B\u5206\u7EC4\u540D\u79F0", { ic: "info" });
            return;
          }
          const groups = db.data.cardGroups.filter((g) => (g.cat || "main") === cat);
          if (groups.some((g) => g.name === val && g.id !== existing?.id)) {
            toast("\u8FD9\u4E2A\u6A21\u5757\u91CC\u5DF2\u7ECF\u6709\u540C\u540D\u5206\u7EC4", { ic: "info" });
            return;
          }
          if (existing) {
            existing.name = val;
            existing.color = color;
          } else {
            db.data.cardGroups.push({ id: uid("g"), name: val, color, disabled: false, cat });
          }
          save();
          a.close(() => {
            toast(existing ? "\u5206\u7EC4\u5DF2\u66F4\u65B0" : "\u5206\u7EC4\u5DF2\u521B\u5EFA", { ic: "check" });
            onDone && onDone(existing || db.data.cardGroups[db.data.cardGroups.length - 1]);
          });
        };
        syncColor();
        name.focus();
        name.selectionStart = name.selectionEnd = name.value.length;
      }
    });
    return api;
  }
  function openGroupManager(cat, after) {
    const meta = GROUP_META[cat] || GROUP_META.main;
    const api = openSheet({
      title: "\u5206\u7EC4\u7BA1\u7406",
      body: `<p class="v2-edit-hint" style="margin-bottom:12px">\u7528\u4E8E\u6574\u7406\u5185\u5BB9\u5206\u7EC4</p><div class="v2-group-manager" id="groupManager"></div>`,
      footer: `<button class="btn" id="groupManagerCancel">\u53D6\u6D88</button><button class="btn green" id="groupManagerNew" style="flex:1;margin-left:8px">\u65B0\u5EFA\u5206\u7EC4</button>`,
      onMount(a) {
        const host = a.body.querySelector("#groupManager");
        const draw = () => {
          const groups = (db.data.cardGroups || []).filter((g) => (g.cat || "main") === cat);
          host.innerHTML = groups.length ? groups.map((g) => `<div class="v2-gm-row">
          <span class="v2-gm-dot" style="background:${esc(g.color || "#8ED125")}"></span>
          <span class="v2-gm-main"><b>${esc(g.name)}</b><span>${groupCount(cat, g.id)} \u6761</span></span>
          <button class="v2-gm-act ${g.disabled ? "on" : ""}" data-toggle="${esc(g.id)}" title="${g.disabled ? "\u53D6\u6D88\u5C4F\u853D" : "\u5C4F\u853D"}">${icon(g.disabled ? "eyeOff" : "eye")}<small>${g.disabled ? "\u53D6\u6D88\u5C4F\u853D" : "\u5C4F\u853D"}</small></button>
          <button class="v2-gm-act" data-edit="${esc(g.id)}" title="\u7F16\u8F91">${icon("edit")}<small>\u7F16\u8F91</small></button>
          <button class="v2-gm-act danger" data-del="${esc(g.id)}" title="\u5220\u9664">${icon("trash")}<small>\u5220\u9664</small></button>
        </div>`).join("") : '<div class="v2-empty-line">\u8FD9\u4E2A\u6A21\u5757\u8FD8\u6CA1\u6709\u5206\u7EC4\u3002\u70B9\u51FB\u201C\u65B0\u5EFA\u5206\u7EC4\u201D\u521B\u5EFA\u7B2C\u4E00\u4E2A\u3002</div>';
          host.querySelectorAll("[data-toggle]").forEach((b) => b.onclick = () => {
            const g = db.data.cardGroups.find((x) => x.id === b.dataset.toggle);
            if (!g) return;
            g.disabled = !g.disabled;
            save();
            draw();
            after && after();
            toast(g.disabled ? "\u5206\u7EC4\u5DF2\u5C4F\u853D" : "\u5206\u7EC4\u5DF2\u6062\u590D", { ic: g.disabled ? "eyeOff" : "eye" });
          });
          host.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => {
            const g = db.data.cardGroups.find((x) => x.id === b.dataset.edit);
            if (!g) return;
            openGroupForm(cat, g, () => {
              draw();
              after && after();
            });
          });
          host.querySelectorAll("[data-del]").forEach((b) => b.onclick = async () => {
            const g = db.data.cardGroups.find((x) => x.id === b.dataset.del);
            if (!g) return;
            if (!await confirmDialog({ title: `\u5220\u9664\u201C${g.name}\u201D\uFF1F`, text: "\u53EA\u5220\u9664\u5206\u7EC4\uFF0C\u5206\u7EC4\u91CC\u7684\u5B57\u5361\u4F1A\u79FB\u5230\u201C\u672A\u5206\u7EC4\u201D\uFF0C\u4E0D\u4F1A\u5220\u9664\u5B57\u5361\u3002", ok: "\u5220\u9664", danger: true })) return;
            db.data.cardGroups = db.data.cardGroups.filter((x) => x.id !== g.id);
            db.data.wordCards.forEach((c) => {
              if (c.groupId === g.id) c.groupId = null;
            });
            save();
            draw();
            after && after();
          });
        };
        a.el.querySelector("#groupManagerCancel").onclick = () => a.close();
        a.el.querySelector("#groupManagerNew").onclick = () => openGroupForm(cat, null, () => {
          draw();
          after && after();
        });
        draw();
      }
    });
    return api;
  }
  function openCardEdit(c, after) {
    let image = c.image || "";
    const isSticker = c.cat === "sticker";
    const groupField = GROUP_CATS.includes(c.cat) ? `<div class="v2-edit-field"><div class="v2-field-head"><span>\u5206\u7EC4</span><span>\u9009\u586B</span></div><select class="input" id="editCardGroup"><option value="">\u4E0D\u5206\u7EC4</option>${(db.data.cardGroups || []).filter((g) => (g.cat || "main") === c.cat && !g.disabled).map((g) => `<option value="${esc(g.id)}" ${g.id === c.groupId ? "selected" : ""}>${esc(g.name)}</option>`).join("")}</select></div>` : "";
    const contentField = isSticker ? "" : `<div class="v2-edit-field"><div class="v2-field-head"><span>\u5185\u5BB9</span><span>${esc(sourceText(c.source))}</span></div><textarea class="textarea" id="editCardText" maxlength="200">${esc(c.text || "")}</textarea></div>`;
    const imageField = isSticker ? `<div class="v2-edit-field"><div class="v2-field-head"><span>\u56FE\u7247</span><span>\u53EF\u66FF\u6362</span></div><div class="v2-add-img-row"><button class="btn sm" id="editPickImg">${icon("image")}\u9009\u62E9\u56FE\u7247</button><span id="editImgPreview">${c.image ? `<img src="${esc(c.image)}" alt="\u8868\u60C5\u5305">` : ""}</span></div></div>` : "";
    openSheet({
      title: isSticker ? "\u7F16\u8F91\u8868\u60C5\u5305" : "\u7F16\u8F91\u5B57\u5361",
      body: `${contentField}${imageField}${groupField}
      <div class="form-actions" style="display:flex;gap:8px"><button class="btn danger" id="editDelete">\u5220\u9664</button><button class="btn primary" id="editSave" style="flex:1">\u4FDD\u5B58</button></div>`,
      onMount(a) {
        a.body.querySelector("#editPickImg")?.addEventListener("click", async () => {
          image = await pickOneImage();
          a.body.querySelector("#editImgPreview").innerHTML = image ? `<img src="${esc(image)}" alt="\u8868\u60C5\u5305">` : "";
        });
        a.body.querySelector("#editSave").onclick = () => {
          let text = isSticker ? "" : a.body.querySelector("#editCardText")?.value.trim() || "";
          if (!isSticker && !text) {
            toast("\u5148\u5199\u70B9\u5185\u5BB9", { ic: "info" });
            return;
          }
          if (isSticker && !image) {
            toast("\u5148\u9009\u62E9\u56FE\u7247", { ic: "info" });
            return;
          }
          if (c.cat === "poke") text = normalizePokeLine(text);
          const groupEl = a.body.querySelector("#editCardGroup");
          updateCard(c.id, { text, groupId: groupEl ? groupEl.value || null : c.groupId || null, image });
          toast("\u5DF2\u4FDD\u5B58", { ic: "check" });
          a.close(() => after && after());
        };
        a.body.querySelector("#editDelete").onclick = async () => {
          if (!await confirmDialog({ title: "\u5220\u9664\u8FD9\u5F20\u5B57\u5361\uFF1F", text: "\u5220\u9664\u540E\u4E0D\u53EF\u6062\u590D\u3002", ok: "\u5220\u9664", danger: true })) return;
          deleteCards([c.id]);
          toast("\u5DF2\u5220\u9664", { ic: "trash" });
          a.close(() => after && after());
        };
      }
    });
  }
  function tagChips(dim, selected, mode = "manual") {
    return `<div class="v2-auto-chips">${["\u65E0", ...dim.options].map((opt) => {
      let on = false;
      if (opt === "\u65E0") on = mode === "manual" && !selected.length;
      else on = selected.includes(opt);
      return `<button class="${on ? "on" : ""}" data-opt="${esc(opt)}">${esc(opt)}</button>`;
    }).join("")}</div>`;
  }
  function AutoCardsView(root, ctx) {
    const role = activeRole();
    let mode = ctx.path.endsWith("/history") ? "history" : ["manual", "auto", "history"].includes(ctx.query.tab) ? ctx.query.tab : "manual";
    const selectedTags = /* @__PURE__ */ Object.create(null);
    function pruneSelectedTags() {
      const dims = autoTagDims();
      const byId = new Map(dims.map((d) => [d.id, d]));
      for (const id of Object.keys(selectedTags)) {
        const dim = byId.get(id);
        if (!dim) {
          delete selectedTags[id];
          continue;
        }
        const allowed = new Set(dim.options);
        const kept = (selectedTags[id] || []).filter((x) => allowed.has(x));
        if (kept.length) selectedTags[id] = kept;
        else delete selectedTags[id];
      }
    }
    function selectedLabels() {
      const labels = {};
      for (const dim of autoTagDims()) {
        const picked = selectedTags[dim.id] || [];
        labels[dim.name] = picked.length ? [...picked] : ["\u65E0"];
      }
      return labels;
    }
    let prompt = db.data.ai.cardPrompt || "";
    let result = [];
    let resultAt = 0;
    let error = "";
    let loading = false;
    let selectedGroup = (db.data.cardGroups || []).find((g) => (g.cat || "main") === "main")?.id || "";
    let usedTags = {};
    let history2 = db.data.ai.autoHistory || [];
    const histBase = history2[0] ? new Date(history2[0].at) : /* @__PURE__ */ new Date();
    let histSelected = /^\d{4}-\d{2}-\d{2}$/.test(ctx.query.day || "") ? ctx.query.day : ymd(histBase);
    const histSelDate = /* @__PURE__ */ new Date(`${histSelected}T00:00:00`);
    let histMonth = new Date(histSelDate.getFullYear(), histSelDate.getMonth(), 1);
    let histManage = false;
    function openHistoryDetail(h, refresh) {
      const items = (h.items || []).map((it) => {
        const c = it.cardId ? db.data.wordCards.find((x) => x.id === it.cardId) : null;
        return { text: c?.text || it.text, groupId: c?.groupId ?? it.groupId, deleted: !c };
      });
      openSheet({
        title: "\u751F\u6210\u6279\u6B21",
        body: `<div class="v2-ai-hero small">
          <small>${esc(h.mode === "auto" ? "\u81EA\u52A8\u6A21\u5F0F" : "\u624B\u52A8\u6A21\u5F0F")} \xB7 ${esc(fmtDateTime(h.at))}</small>
          <h2>\u672C\u6279 ${esc(String(h.count || 0))} \u6761\uFF0C\u6210\u529F\u586B\u5165 ${esc(String(h.filled || 0))} \u6761\u3002</h2>
          <div class="v2-ai-hero-tags">${Object.entries(h.tags || {}).map(([k, v]) => `<span>${esc(k)}\uFF1A${esc(Array.isArray(v) ? v.join(" + ") : v)}</span>`).join("")}</div>
        </div>
        <div class="v2-auto-prompt"><div class="v2-field-head"><span>\u5F53\u6B21\u60C5\u7EEA\u63D0\u793A\u8BCD</span><span>\u53C2\u6570\u5FEB\u7167</span></div><div class="v2-history-prompt">${esc(h.prompt || "")}</div></div>
        <div class="v2-section-label">\u5B57\u5361\u4E0E\u5F53\u524D\u4F4D\u7F6E <span>\u968F\u4E3B\u5B57\u5361\u5E93\u540C\u6B65</span></div>
        <div class="v2-history-items">${items.length ? items.map((it) => `<div class="v2-card-row ${it.deleted ? "deleted" : ""}">
          <span class="v2-card-row-main"><b>${esc(it.text)}</b><span>${it.deleted ? "\u5DF2\u5220\u9664" : "\u751F\u6210\u4E8E " + esc(fmtDateTime(h.at))}</span></span>
          <span class="v2-card-source">${it.deleted ? "\u5DF2\u5220\u9664" : esc(groupName(it.groupId) || "\u672A\u5206\u7EC4")}</span>
        </div>`).join("") : '<div class="v2-empty-line">\u8FD9\u4E2A\u6279\u6B21\u6CA1\u6709\u4FDD\u5B58\u5B57\u5361\u660E\u7EC6\uFF08\u65E7\u8BB0\u5F55\uFF09\u3002</div>'}</div>
        <button class="btn danger block" id="histDetailDelete" style="margin-top:14px">\u5220\u9664\u8FD9\u4E2A\u6279\u6B21</button>`,
        onMount(a) {
          a.body.querySelector("#histDetailDelete").onclick = async () => {
            if (!await confirmDialog({ title: "\u5220\u9664\u8FD9\u4E2A\u6279\u6B21\u8BB0\u5F55\uFF1F", text: "\u53EA\u5220\u9664\u751F\u6210\u8BB0\u5F55\uFF0C\u5DF2\u7ECF\u586B\u5165\u7684\u5B57\u5361\u4E0D\u4F1A\u5220\u9664\u3002", ok: "\u5220\u9664", danger: true })) return;
            db.data.ai.autoHistory = db.data.ai.autoHistory.filter((x) => x.id !== h.id);
            save();
            a.close(() => refresh && refresh());
          };
        }
      });
    }
    function openPromptSheet() {
      const refs = [
        ["\u6E29\u67D4\u966A\u4F34", `\u8BED\u6C14\u6E29\u548C\u3001\u771F\u8BDA\uFF0C\u50CF${role.name}\u5728\u8BA4\u771F\u56DE\u5E94\u7528\u6237\u3002\u4FDD\u7559\u751F\u6D3B\u611F\u548C\u7275\u6302\uFF0C\u4E0D\u4F7F\u7528\u673A\u68B0\u5BA2\u670D\u8BED\u6C14\uFF0C\u4E0D\u523B\u610F\u717D\u60C5\u3002`],
        ["\u8F7B\u5FEB\u4FCF\u76AE", "\u8BED\u6C14\u8F7B\u5FEB\u3001\u4FCF\u76AE\uFF0C\u5076\u5C14\u5F00\u4E2A\u5C0F\u73A9\u7B11\uFF0C\u4F46\u4E0D\u8981\u55A7\u5BBE\u593A\u4E3B\u3002"],
        ["\u5B89\u9759\u514B\u5236", "\u8BED\u6C14\u5B89\u9759\u514B\u5236\uFF0C\u53E5\u5B50\u7B80\u77ED\uFF0C\u7559\u4E00\u70B9\u7A7A\u767D\uFF0C\u4E0D\u6025\u7740\u7ED9\u5EFA\u8BAE\u3002"]
      ];
      openSheet({
        title: "\u5B57\u5361\u60C5\u7EEA\u63D0\u793A\u8BCD",
        body: `<div class="v2-auto-default-note">${icon("fileText")}<div><b>\u5168\u5C40\u9ED8\u8BA4\u63D0\u793A\u8BCD</b><span>\u6BCF\u6B21\u751F\u6210\u81EA\u52A8\u643A\u5E26\uFF0C\u5F53\u6B21\u8C03\u6574\u4E0D\u4F1A\u8986\u76D6\u8FD9\u91CC</span></div></div>
        <div class="v2-auto-prompt-sheet"><div class="v2-field-head"><span>\u60C5\u7EEA\u4E0E\u4EBA\u8BBE\u8981\u6C42</span><span id="promptSheetCount">${prompt.length} / 300</span></div><textarea class="textarea v2-auto-prompt-input" id="autoPromptSheet" maxlength="300">${esc(prompt)}</textarea></div>
        <div class="v2-section-label">\u5FEB\u901F\u53C2\u8003 <span>\u70B9\u51FB\u53EA\u4F1A\u66FF\u6362\u7F16\u8F91\u5185\u5BB9</span></div>
        <div class="v2-auto-refs">${refs.map(([name], i) => `<button data-ref="${i}">${name}</button>`).join("")}</div>
        <div class="v2-auto-ai-note">${icon("sparkles")}<div><b>\u4E0E\u6807\u7B7E\u4E00\u8D77\u4EA4\u7ED9 AI</b><p>\u6807\u7B7E\u8D1F\u8D23\u5185\u5BB9\u6761\u4EF6\uFF0C\u63D0\u793A\u8BCD\u8D1F\u8D23\u60C5\u611F\u548C\u4EBA\u8BBE\uFF0C\u4E24\u8005\u5171\u540C\u5F71\u54CD\u672C\u6279 5 \u6761\u5B57\u5361\u3002</p></div></div>`,
        footer: `<button class="btn" id="promptUse">\u4F7F\u7528\u672C\u6B21</button><button class="btn green" id="promptSaveDefault" style="flex:1;margin-left:8px">\u4FDD\u5B58\u9ED8\u8BA4\u63D0\u793A\u8BCD</button>`,
        onMount(a) {
          const ta = a.body.querySelector("#autoPromptSheet");
          const count = a.body.querySelector("#promptSheetCount");
          ta.addEventListener("input", () => {
            count.textContent = `${ta.value.length} / 300`;
          });
          a.body.querySelectorAll("[data-ref]").forEach((b) => b.onclick = () => {
            ta.value = refs[+b.dataset.ref][1];
            count.textContent = `${ta.value.length} / 300`;
            ta.focus();
          });
          a.el.querySelector("#promptUse").onclick = () => {
            prompt = ta.value;
            a.close(() => draw());
          };
          a.el.querySelector("#promptSaveDefault").onclick = () => {
            prompt = ta.value;
            db.data.ai.cardPrompt = prompt;
            save();
            a.close(() => {
              draw();
              toast("\u5DF2\u4FDD\u5B58\u9ED8\u8BA4\u63D0\u793A\u8BCD", { ic: "check" });
            });
          };
        }
      });
    }
    function openTagManager() {
      if (!Array.isArray(db.data.ai.autoTagDims)) db.data.ai.autoTagDims = autoTagDims();
      pruneSelectedTags();
      const managerHtml = () => {
        const dims = autoTagDims();
        return `<div class="v2-auto-tag-manager">
        <div class="v2-auto-default-note">${icon("fileText")}<div><b>\u6807\u7B7E\u8D1F\u8D23\u5185\u5BB9\u6761\u4EF6</b><span>\u6BCF\u4E2A\u5927\u6807\u7B7E\u662F\u4E00\u7EC4\u6761\u4EF6\uFF1B\u81EA\u52A8\u6A21\u5F0F\u6BCF\u7EC4\u968F\u673A\u62BD 1 \u4E2A\u5C0F\u6807\u7B7E\uFF0C\u6CA1\u6709\u5C0F\u6807\u7B7E\u65F6\u62BD\u5230\u300C\u65E0\u300D\u3002</span></div></div>
        ${dims.length ? dims.map((dim) => `<section class="v2-auto-tag-group" data-dim="${esc(dim.id)}">
          <header class="v2-auto-tag-head">
            <div><b>${esc(dim.name)}</b><span>\u62BD\u53D6\u6C60 ${dim.options.length + 1} \u9879</span></div>
            <div class="v2-auto-tag-ops">
              <button data-tag-rename="${esc(dim.id)}" aria-label="\u91CD\u547D\u540D\u5927\u6807\u7B7E">${icon("edit")}</button>
              <button data-tag-delete-group="${esc(dim.id)}" aria-label="\u5220\u9664\u5927\u6807\u7B7E">${icon("trash")}</button>
            </div>
          </header>
          <div class="v2-auto-chips v2-auto-tag-chips">
            <span class="v2-auto-tag-chip default">\u65E0</span>
            ${dim.options.map((opt, i) => `<span class="v2-auto-tag-chip">${esc(opt)}<button data-tag-remove="${i}" data-dim="${esc(dim.id)}" aria-label="\u5220\u9664\u6807\u7B7E ${esc(opt)}">${icon("close")}</button></span>`).join("")}
          </div>
          <button class="v2-auto-add-tag" data-add-tags="${esc(dim.id)}">${icon("plus")}\u6DFB\u52A0\u6807\u7B7E</button>
        </section>`).join("") : `<div class="v2-auto-tag-empty">\u8FD8\u6CA1\u6709\u5927\u6807\u7B7E\u3002\u70B9\u51FB\u4E0B\u65B9\u6309\u94AE\u521B\u5EFA\u7B2C\u4E00\u7EC4\uFF0C\u518D\u6DFB\u52A0\u5C0F\u6807\u7B7E\u3002</div>`}
        <button class="btn block v2-auto-tag-addgroup" id="autoTagAddGroup">${icon("plus")}\u65B0\u589E\u5927\u6807\u7B7E</button>
      </div>`;
      };
      openSheet({
        title: "\u81EA\u52A8\u521B\u9020\u6807\u7B7E",
        className: "v2-auto-tag-sheet",
        body: '<div id="autoTagManager"></div>',
        footer: `<button class="btn green block" id="autoTagDone">\u5B8C\u6210</button>`,
        onMount(a) {
          const host = a.body.querySelector("#autoTagManager");
          const commit = () => {
            save();
            pruneSelectedTags();
            refresh();
            draw();
          };
          const refresh = () => {
            host.innerHTML = managerHtml();
            bind();
          };
          const addTags = (id) => {
            const dim = autoTagDims().find((d) => d.id === id);
            if (!dim) return;
            openSheet({
              title: `\u6DFB\u52A0\u6807\u7B7E \xB7 ${esc(dim.name)}`,
              body: `<p class="v2-edit-hint" style="margin:0 0 12px">\u6BCF\u884C\u4E00\u6761\uFF1B\u7A7A\u884C\u3001\u91CD\u590D\u6807\u7B7E\u548C\u5185\u7F6E\u300C\u65E0\u300D\u4F1A\u81EA\u52A8\u8DF3\u8FC7\u3002</p>
              <div class="v2-edit-field" style="margin:0"><div class="v2-field-head"><span>\u5C0F\u6807\u7B7E</span><span>\u6BCF\u884C\u4E00\u6761</span></div><textarea class="textarea v2-add-textarea" id="autoTagBatchInput" placeholder="\u4F8B\u5982\uFF1A
\u52A0\u73ED
\u65C5\u884C"></textarea></div>`,
              footer: `<button class="btn" id="autoTagBatchCancel">\u53D6\u6D88</button><button class="btn green" id="autoTagBatchSave" style="flex:1;margin-left:8px">\u6DFB\u52A0\u6807\u7B7E</button>`,
              onMount(b) {
                const ta = b.body.querySelector("#autoTagBatchInput");
                ta.focus();
                b.el.querySelector("#autoTagBatchCancel").onclick = () => b.close();
                b.el.querySelector("#autoTagBatchSave").onclick = () => {
                  const seen = new Set(dim.options.map(normalizeStrict));
                  const lines = String(ta.value || "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
                  let added = 0;
                  for (const line of lines) {
                    const key = normalizeStrict(line);
                    if (!key || key === "\u65E0" || seen.has(key)) continue;
                    seen.add(key);
                    dim.options.push(line);
                    added++;
                  }
                  if (!added) {
                    toast("\u6CA1\u6709\u53EF\u6DFB\u52A0\u7684\u65B0\u6807\u7B7E", { ic: "info" });
                    return;
                  }
                  b.close(() => {
                    commit();
                    toast(`\u5DF2\u6DFB\u52A0 ${added} \u4E2A\u6807\u7B7E`, { ic: "check" });
                  });
                };
              }
            });
          };
          const renameDim = (id) => {
            const dim = autoTagDims().find((d) => d.id === id);
            if (!dim) return;
            openSheet({
              title: "\u91CD\u547D\u540D\u5927\u6807\u7B7E",
              body: `<div class="v2-edit-field" style="margin:0"><div class="v2-field-head"><span>\u5927\u6807\u7B7E\u540D\u79F0</span><span>\u6700\u591A 12 \u5B57</span></div><input class="input" id="autoTagDimName" maxlength="12" value="${esc(dim.name)}" placeholder="\u586B\u5199\u5927\u6807\u7B7E\u540D\u79F0"></div>`,
              footer: `<button class="btn" id="autoTagDimCancel">\u53D6\u6D88</button><button class="btn green" id="autoTagDimSave" style="flex:1;margin-left:8px">\u4FDD\u5B58\u4FEE\u6539</button>`,
              onMount(b) {
                const input = b.body.querySelector("#autoTagDimName");
                const saveRename = () => {
                  const name = input.value.trim();
                  if (!name) {
                    toast("\u5148\u586B\u5199\u5927\u6807\u7B7E\u540D\u79F0", { ic: "info", ms: 2e3 });
                    return;
                  }
                  if (autoTagDims().some((d) => d.id !== id && normalizeStrict(d.name) === normalizeStrict(name))) {
                    toast("\u5DF2\u7ECF\u6709\u540C\u540D\u7684\u5927\u6807\u7B7E", { ic: "info" });
                    return;
                  }
                  dim.name = name;
                  b.close(() => {
                    commit();
                    toast("\u5927\u6807\u7B7E\u5DF2\u91CD\u547D\u540D", { ic: "check" });
                  });
                };
                input.addEventListener("keydown", (e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    saveRename();
                  }
                });
                input.focus();
                b.el.querySelector("#autoTagDimCancel").onclick = () => b.close();
                b.el.querySelector("#autoTagDimSave").onclick = saveRename;
              }
            });
          };
          const addDim = () => {
            openSheet({
              title: "\u65B0\u589E\u5927\u6807\u7B7E",
              body: `<p class="v2-edit-hint" style="margin:0 0 12px">\u5927\u6807\u7B7E\u662F\u4E00\u7EC4\u5185\u5BB9\u6761\u4EF6\uFF1B\u65B0\u5EFA\u540E\u518D\u4E3A\u5B83\u6DFB\u52A0\u5C0F\u6807\u7B7E\u3002</p>
              <div class="v2-edit-field" style="margin:0"><div class="v2-field-head"><span>\u5927\u6807\u7B7E\u540D\u79F0</span><span>\u6700\u591A 12 \u5B57</span></div><input class="input" id="autoTagNewDim" maxlength="12" placeholder="\u4F8B\u5982\uFF1A\u8BDD\u9898"></div>`,
              footer: `<button class="btn" id="autoTagNewCancel">\u53D6\u6D88</button><button class="btn green" id="autoTagNewSave" style="flex:1;margin-left:8px">\u521B\u5EFA\u5927\u6807\u7B7E</button>`,
              onMount(b) {
                const input = b.body.querySelector("#autoTagNewDim");
                const create = () => {
                  const name = input.value.trim();
                  if (!name) {
                    toast("\u5148\u586B\u5199\u5927\u6807\u7B7E\u540D\u79F0", { ic: "info" });
                    return;
                  }
                  if (autoTagDims().some((d) => normalizeStrict(d.name) === normalizeStrict(name))) {
                    toast("\u5DF2\u7ECF\u6709\u540C\u540D\u7684\u5927\u6807\u7B7E", { ic: "info" });
                    return;
                  }
                  db.data.ai.autoTagDims.push({ id: uid("tag"), name, options: [] });
                  b.close(() => {
                    commit();
                    toast("\u5927\u6807\u7B7E\u5DF2\u521B\u5EFA", { ic: "check" });
                  });
                };
                input.addEventListener("keydown", (e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    create();
                  }
                });
                input.focus();
                b.el.querySelector("#autoTagNewCancel").onclick = () => b.close();
                b.el.querySelector("#autoTagNewSave").onclick = create;
              }
            });
          };
          const bind = () => {
            host.querySelectorAll("[data-tag-rename]").forEach((b) => b.onclick = () => renameDim(b.dataset.tagRename));
            host.querySelectorAll("[data-tag-delete-group]").forEach((b) => b.onclick = async () => {
              const dim = autoTagDims().find((d) => d.id === b.dataset.tagDeleteGroup);
              if (!dim) return;
              const ok = await confirmDialog({ title: `\u5220\u9664\u300C${dim.name}\u300D\uFF1F`, text: "\u8FD9\u4E2A\u6761\u4EF6\u7EC4\u548C\u5176\u4E2D\u7684\u5C0F\u6807\u7B7E\u4F1A\u88AB\u5220\u9664\uFF1B\u5DF2\u6709\u5B57\u5361\u3001\u751F\u6210\u7ED3\u679C\u548C\u5386\u53F2\u8BB0\u5F55\u4E0D\u53D7\u5F71\u54CD\u3002", ok: "\u5220\u9664\u5927\u6807\u7B7E", danger: true });
              if (!ok) return;
              db.data.ai.autoTagDims = autoTagDims().filter((d) => d.id !== dim.id);
              delete selectedTags[dim.id];
              commit();
              toast("\u5927\u6807\u7B7E\u5DF2\u5220\u9664", { ic: "trash" });
            });
            host.querySelectorAll("[data-tag-remove]").forEach((b) => b.onclick = () => {
              const dim = autoTagDims().find((d) => d.id === b.dataset.dim);
              if (!dim) return;
              const [removed] = dim.options.splice(Number(b.dataset.tagRemove), 1);
              commit();
              toast(`\u5DF2\u5220\u9664\u6807\u7B7E\u300C${removed || ""}\u300D`, { ic: "trash" });
            });
            host.querySelectorAll("[data-add-tags]").forEach((b) => b.onclick = () => addTags(b.dataset.addTags));
            host.querySelector("#autoTagAddGroup").onclick = addDim;
          };
          refresh();
          a.el.querySelector("#autoTagDone").onclick = () => a.close();
        }
      });
    }
    function openResultEdit(i) {
      const r = result[i];
      openSheet({
        title: "\u7F16\u8F91\u751F\u6210\u5B57\u5361",
        body: `<p class="v2-edit-hint" style="margin:0 0 14px">\u4FDD\u5B58\u540E\u624D\u4F1A\u5199\u5165\u6700\u7EC8\u751F\u6210\u7ED3\u679C</p>
        <div class="v2-edit-field"><div class="v2-field-head"><span>\u5B57\u5361\u5185\u5BB9</span><span><span id="resultEditCount">${r.text.length}</span> / 200</span></div><textarea class="v2-auto-prompt-input" id="resultEditText" maxlength="200">${esc(r.text)}</textarea></div>`,
        footer: `<button class="btn" id="resultEditCancel">\u53D6\u6D88</button><button class="btn green" id="resultEditSave">\u4FDD\u5B58\u4FEE\u6539</button>`,
        onMount(a) {
          const ta = a.body.querySelector("#resultEditText");
          ta.addEventListener("input", () => {
            a.body.querySelector("#resultEditCount").textContent = ta.value.length;
          });
          a.el.querySelector("#resultEditCancel").onclick = () => a.close();
          a.el.querySelector("#resultEditSave").onclick = () => {
            const text = ta.value.trim();
            if (!text) {
              toast("\u5148\u5199\u70B9\u5185\u5BB9", { ic: "info" });
              return;
            }
            r.text = text;
            a.close(() => draw());
          };
        }
      });
    }
    function openResultGroupPicker(i) {
      const r = result[i];
      let picked = r.groupId || null;
      const rows = () => `<button class="v2-group-opt ${picked === null ? "on" : ""}" data-pickgroup=""><span class="v2-batch-radio">${picked === null ? icon("check") : ""}</span><span class="v2-group-opt-main"><b>\u672A\u5206\u7EC4</b><small>\u5148\u586B\u5165\uFF0C\u4E4B\u540E\u518D\u6574\u7406</small></span>${icon("folder")}</button>
      ${(db.data.cardGroups || []).filter((g) => (g.cat || "main") === "main" && !g.disabled).map((g) => `<button class="v2-group-opt ${picked === g.id ? "on" : ""}" data-pickgroup="${esc(g.id)}"><span class="v2-batch-radio">${picked === g.id ? icon("check") : ""}</span><span class="v2-group-opt-main"><b>${esc(g.name)}</b><small>\u5DF2\u6709 ${mainCards().filter((c) => c.groupId === g.id).length} \u6761\u5B57\u5361</small></span>${icon("folder")}</button>`).join("")}`;
      openSheet({
        title: "\u9009\u62E9\u586B\u5165\u5206\u7EC4",
        body: `<p class="v2-edit-hint" style="margin-bottom:12px">\u4E3A\u5F53\u524D\u5B57\u5361\u9009\u62E9\u4E3B\u5B57\u5361\u5E93\u4E2D\u7684\u4F4D\u7F6E</p><div class="v2-group-picker" id="resultGroupRows">${rows()}</div><button class="btn block" id="pickNewGroup" style="margin-top:12px">${icon("plus")}\u65B0\u5EFA\u5206\u7EC4</button>`,
        footer: `<button class="btn" id="groupCancel">\u53D6\u6D88</button><button class="btn green" id="groupConfirm">\u786E\u8BA4\u5206\u7EC4</button>`,
        onMount(a) {
          const bind = () => {
            a.body.querySelectorAll("[data-pickgroup]").forEach((x) => x.onclick = () => {
              picked = x.dataset.pickgroup || null;
              a.body.querySelector("#resultGroupRows").innerHTML = rows();
              bind();
            });
          };
          bind();
          a.el.querySelector("#groupCancel").onclick = () => a.close();
          a.el.querySelector("#groupConfirm").onclick = () => {
            r.groupId = picked;
            a.close(() => draw());
          };
          a.body.querySelector("#pickNewGroup").onclick = () => {
            a.close(() => openGroupForm("main", null, (g) => {
              if (!g) return;
              r.groupId = g.id;
              save();
              draw();
            }));
          };
        }
      });
    }
    async function confirmResultDelete(i) {
      const r = result[i];
      const ok = await confirmDialog({
        title: "\u5220\u9664\u8FD9\u6761\u751F\u6210\u7ED3\u679C\uFF1F",
        iconHtml: icon("trash"),
        bodyHtml: `<p>\u5B83\u8FD8\u6CA1\u6709\u586B\u5165\u4E3B\u5B57\u5361\u5E93\uFF0C\u5220\u9664\u540E\u4E0D\u4F1A\u8FDB\u5165\u5386\u53F2\u8BB0\u5F55\uFF0C\u4E5F\u4E0D\u5F71\u54CD\u5176\u4ED6 ${Math.max(0, result.length - 1)} \u6761\u7ED3\u679C\u3002</p>
        <div class="v2-result-del-quote">${esc(r.text)}</div>
        <div class="v2-result-del-meta">\u672C\u6279\u7B2C ${i + 1} \u6761 \xB7 ${r.groupId ? esc(groupName(r.groupId)) : "\u5C1A\u672A\u9009\u62E9\u5206\u7EC4"}</div>`,
        ok: "\u786E\u8BA4\u5220\u9664",
        cancel: "\u4FDD\u7559",
        danger: true
      });
      if (!ok) return;
      result.splice(i, 1);
      if (!result.length) {
        resultAt = 0;
      }
      draw();
      toast("\u5DF2\u5220\u9664\u751F\u6210\u7ED3\u679C", { ic: "trash" });
    }
    async function generateCardsNow() {
      loading = true;
      error = "";
      result = [];
      resultAt = 0;
      draw();
      try {
        pruneSelectedTags();
        const tags = {};
        for (const dim of autoTagDims()) {
          if (mode === "auto") {
            const pool = ["\u65E0", ...dim.options];
            tags[dim.name] = [pool[Math.floor(Math.random() * pool.length)]];
          } else {
            const list = selectedTags[dim.id] || [];
            tags[dim.name] = list.length ? [...list] : ["\u65E0"];
          }
        }
        usedTags = JSON.parse(JSON.stringify(tags));
        const out = await createCards({ tags, prompt, count: 5, mode });
        result = (out.cards || []).map((text) => ({ text, selected: true, groupId: selectedGroup || null }));
        resultAt = Date.now();
      } catch (e) {
        error = e.message || "\u751F\u6210\u5931\u8D25";
      }
      loading = false;
      draw();
    }
    function historyCalendarHtml() {
      const counts = {};
      history2.forEach((h) => {
        const key = ymd(new Date(h.at));
        counts[key] = (counts[key] || 0) + (Number(h.filled) || 0);
      });
      const y = histMonth.getFullYear();
      const m = histMonth.getMonth();
      const first = new Date(y, m, 1);
      const start2 = new Date(y, m, 1 - (first.getDay() + 6) % 7);
      const cells = [];
      for (let i = 0; i < 42; i++) {
        const d = new Date(start2);
        d.setDate(start2.getDate() + i);
        const key = ymd(d);
        const other = d.getMonth() !== m;
        const count = counts[key] || 0;
        cells.push(`<button class="v2-history-day ${other ? "other" : ""} ${key === histSelected ? "on" : ""}" data-day="${key}"><span>${d.getDate()}</span>${count ? `<i>${count}</i>` : ""}</button>`);
      }
      return `<div class="v2-history-cal">
      <div class="v2-history-cal-head"><b>${y} \u5E74 ${m + 1} \u6708</b><div class="v2-history-cal-nav"><button id="histPrev" aria-label="\u4E0A\u4E2A\u6708">${icon("left")}</button><button id="histNext" aria-label="\u4E0B\u4E2A\u6708">${icon("right")}</button></div></div>
      <div class="v2-history-week">${["\u4E00", "\u4E8C", "\u4E09", "\u56DB", "\u4E94", "\u516D", "\u65E5"].map((d) => `<span>${d}</span>`).join("")}</div>
      <div class="v2-history-days">${cells.join("")}</div>
    </div>`;
    }
    function historyListHtml() {
      const rows = history2.filter((h) => ymd(new Date(h.at)) === histSelected);
      if (!history2.length) {
        return `<div class="v2-history-empty"><div class="v2-history-empty-ico">${icon("fileText")}<i></i></div><b>\u8FD8\u6CA1\u6709\u5B57\u5361\u5386\u53F2</b><p>\u6210\u529F\u586B\u5165\u5206\u7EC4\u7684\u751F\u6210\u5B57\u5361\uFF0C\u624D\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\u3002\u666E\u901A\u751F\u6210\u7ED3\u679C\u4E0D\u4F1A\u4E00\u76F4\u5360\u7528\u8BB0\u5F55\u7A7A\u95F4\u3002</p></div>
        <button class="btn green block" id="histCreate">\u53BB\u521B\u9020\u5B57\u5361</button>`;
      }
      const [yy, mm, dd] = histSelected.split("-").map(Number);
      const total = rows.reduce((n, h) => n + (Number(h.filled) || 0), 0);
      const cards = rows.map((h) => {
        const tags = Object.entries(h.tags || {}).map(([k, v]) => `${k}\uFF1A${Array.isArray(v) ? v.join(" + ") : v}`).join(" \xB7 ");
        return `<div class="v2-history-card" data-hist="${esc(h.id)}">
        <div class="v2-history-top"><b>${esc(hm(new Date(h.at)))}</b><div class="v2-history-top-right"><span class="v2-history-mode">${h.mode === "auto" ? "\u81EA\u52A8" : "\u624B\u52A8"}</span>${histManage ? `<button class="v2-history-del" data-hist-del="${esc(h.id)}" aria-label="\u5220\u9664\u5386\u53F2">${icon("trash")}</button>` : icon("right")}</div></div>
        <div class="v2-history-tags">${esc(tags)}</div>
        <div class="v2-history-meta"><span>${esc(String(h.filled || 0))} \u6761\u6210\u529F\u586B\u5165</span><span>\u67E5\u770B\u6279\u6B21\u8BE6\u60C5</span></div>
      </div>`;
      }).join("");
      return `<div class="v2-history-day-head"><b>${mm} \u6708 ${dd} \u65E5</b><span>${rows.length} \u4E2A\u6279\u6B21 \xB7 \u5171 ${total} \u6761</span></div>
      ${rows.length ? cards : '<div class="v2-history-day-empty">\u8FD9\u4E00\u5929\u8FD8\u6CA1\u6709\u751F\u6210\u8BB0\u5F55\u3002</div>'}`;
    }
    function draw() {
      const resultView = result.length > 0;
      const failureView = !!error && !result.length;
      root.innerHTML = `<div class="page v2-auto-page">
      <header class="appbar">
        <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
        <div class="appbar-title grow">${resultView ? "\u751F\u6210\u7ED3\u679C" : failureView ? "\u751F\u6210\u672A\u5B8C\u6210" : "\u81EA\u52A8\u521B\u9020\u5B57\u5361"}</div>
        <div class="v2-top-links">
          <button class="v2-top-link" id="autoTagsTop">\u6807\u7B7E</button>
          <button class="v2-top-link" id="autoPromptTop">\u63D0\u793A\u8BCD</button>
        </div>
      </header>
      ${resultView || failureView ? "" : `<div class="v2-seg v2-auto-tabs"><button data-mode="manual" class="${mode === "manual" ? "on" : ""}">\u624B\u52A8</button><button data-mode="auto" class="${mode === "auto" ? "on" : ""}">\u81EA\u52A8</button><button data-mode="history" class="${mode === "history" ? "on" : ""}">\u5386\u53F2\u8BB0\u5F55</button></div>`}
      <div class="v2-auto-scroll page-body pad" id="autoScroll"></div>
    </div>`;
      const box = root.querySelector("#autoScroll");
      root.querySelector("#btnBack").onclick = () => {
        if (result.length) {
          result = [];
          resultAt = 0;
          error = "";
          draw();
          return;
        }
        if (error) {
          error = "";
          draw();
          return;
        }
        back("/cards");
      };
      const topLinks = root.querySelector(".v2-top-links");
      const topTags = root.querySelector("#autoTagsTop");
      const topPrompt = root.querySelector("#autoPromptTop");
      if (topLinks) topLinks.hidden = resultView || failureView || mode === "history" && !history2.length;
      if (topTags) {
        topTags.hidden = mode === "history";
        topTags.onclick = () => openTagManager();
      }
      if (topPrompt) {
        topPrompt.hidden = mode === "history" && !history2.length;
        topPrompt.textContent = mode === "history" ? histManage ? "\u5B8C\u6210" : "\u7BA1\u7406" : "\u63D0\u793A\u8BCD";
        topPrompt.onclick = () => {
          if (mode === "history") {
            histManage = !histManage;
            draw();
          } else openPromptSheet();
        };
      }
      root.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => {
        const next = b.dataset.mode;
        if (next === "history" && !ctx.path.endsWith("/history")) {
          go("/cards/auto/history");
          return;
        }
        if (next !== "history" && ctx.path.endsWith("/history")) {
          go("/cards/auto?tab=" + next);
          return;
        }
        mode = next;
        error = "";
        result = [];
        resultAt = 0;
        usedTags = {};
        histManage = false;
        if (mode === "history") {
          history2 = db.data.ai.autoHistory || [];
          const base = history2[0] ? new Date(history2[0].at) : /* @__PURE__ */ new Date();
          histMonth = new Date(base.getFullYear(), base.getMonth(), 1);
          histSelected = ymd(base);
        }
        draw();
      });
      if (mode === "history") {
        box.innerHTML = `<div class="v2-history-view">${historyCalendarHtml()}${historyListHtml()}</div>`;
        const goMonth = (delta) => {
          const d = new Date(histMonth.getFullYear(), histMonth.getMonth() + delta, 1);
          const inMonth = history2.filter((h) => {
            const x = new Date(h.at);
            return x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth();
          });
          histMonth = d;
          histSelected = inMonth[0] ? ymd(new Date(inMonth[0].at)) : ymd(d);
          draw();
        };
        const prev = box.querySelector("#histPrev");
        if (prev) prev.onclick = () => goMonth(-1);
        const next = box.querySelector("#histNext");
        if (next) next.onclick = () => goMonth(1);
        box.querySelectorAll("[data-day]").forEach((b) => b.onclick = () => {
          histSelected = b.dataset.day;
          const [y, m] = histSelected.split("-").map(Number);
          histMonth = new Date(y, m - 1, 1);
          draw();
        });
        const create = box.querySelector("#histCreate");
        if (create) create.onclick = () => {
          mode = "manual";
          draw();
        };
        box.querySelectorAll("[data-hist-del]").forEach((b) => b.onclick = async (e) => {
          e.stopPropagation();
          if (!await confirmDialog({ title: "\u5220\u9664\u8FD9\u6761\u751F\u6210\u8BB0\u5F55\uFF1F", text: "\u53EA\u5220\u9664\u5386\u53F2\u8BB0\u5F55\uFF0C\u5DF2\u7ECF\u586B\u5165\u7684\u5B57\u5361\u4E0D\u4F1A\u5220\u9664\u3002", ok: "\u5220\u9664", danger: true })) return;
          db.data.ai.autoHistory = db.data.ai.autoHistory.filter((h) => h.id !== b.dataset.histDel);
          save();
          history2 = db.data.ai.autoHistory;
          draw();
        });
        box.querySelectorAll("[data-hist]").forEach((card) => card.onclick = (e) => {
          if (e.target.closest("[data-hist-del]")) return;
          const h = history2.find((x) => x.id === card.dataset.hist);
          if (h) go(`/cards/auto/history/${encodeURIComponent(h.id)}?day=${histSelected}`);
        });
        return;
      }
      if (result.length) {
        const selectedCount = result.filter((r) => r.selected).length;
        box.innerHTML = `<div class="v2-result-view">
        <div class="v2-auto-result-head"><b>\u672C\u6279\u751F\u6210 ${result.length} \u6761</b><span>${mode === "auto" ? "\u81EA\u52A8\u6A21\u5F0F" : "\u624B\u52A8\u6A21\u5F0F"} \xB7 ${hm(new Date(resultAt || Date.now()))}</span></div>
        <div class="v2-result-selectbar"><span>\u5DF2\u9009\u62E9 ${selectedCount} \u6761</span><span>\u53EF\u5206\u522B\u9009\u62E9\u5206\u7EC4</span><button id="resultAll">${icon("check")} \u5168\u9009</button></div>
        ${result.map((r, i) => `<div class="v2-result-card ${r.selected ? "on" : ""}" data-ri="${i}">
          <span class="v2-result-check">${r.selected ? icon("check") : ""}</span>
          <div class="v2-result-card-main">
            <div class="v2-result-text">${esc(r.text)}</div>
            <div class="v2-result-card-foot">
              <button class="v2-result-group" data-rg="${i}">${icon("folder")}<span>${esc(r.groupId ? groupName(r.groupId) : "\u672A\u9009\u62E9\u5206\u7EC4")}</span>${icon("right")}</button>
              <div class="v2-result-actions"><button data-re="${i}" aria-label="\u7F16\u8F91">${icon("edit")}</button><button data-rdel="${i}" aria-label="\u5220\u9664">${icon("trash")}</button></div>
            </div>
          </div>
        </div>`).join("")}
        <div class="v2-result-footnote">\u53EA\u6709\u6210\u529F\u586B\u5165\u7684\u5B57\u5361\u624D\u4F1A\u8FDB\u5165\u5386\u53F2\u8BB0\u5F55</div>
        <button class="btn green block" id="fillCards">\u586B\u5165\u5DF2\u9009 ${selectedCount} \u6761</button>
      </div>`;
        box.querySelectorAll("[data-ri]").forEach((card) => card.addEventListener("click", (e) => {
          if (e.target.closest("[data-rg]") || e.target.closest("[data-re]") || e.target.closest("[data-rdel]")) return;
          const i = +card.dataset.ri;
          result[i].selected = !result[i].selected;
          draw();
        }));
        box.querySelectorAll("[data-re]").forEach((b) => b.onclick = (e) => {
          e.stopPropagation();
          openResultEdit(+b.dataset.re);
        });
        box.querySelectorAll("[data-rdel]").forEach((b) => b.onclick = (e) => {
          e.stopPropagation();
          confirmResultDelete(+b.dataset.rdel);
        });
        box.querySelectorAll("[data-rg]").forEach((b) => b.onclick = (e) => {
          e.stopPropagation();
          openResultGroupPicker(+b.dataset.rg);
        });
        box.querySelector("#resultAll").onclick = () => {
          const all = result.every((r) => r.selected);
          result.forEach((r) => r.selected = !all);
          draw();
        };
        box.querySelector("#fillCards").onclick = () => {
          const picked = result.filter((r) => r.selected && r.text.trim());
          if (!picked.length) {
            toast("\u5148\u9009\u62E9\u8981\u586B\u5165\u7684\u5B57\u5361", { ic: "info" });
            return;
          }
          const items = picked.map((r) => {
            const card = addCard(r.text.trim(), "ai", "main", true, { groupId: r.groupId || null });
            return { cardId: card?.id || null, text: r.text.trim(), groupId: r.groupId || null, at: Date.now() };
          });
          const batchTags = mode === "auto" && Object.keys(usedTags || {}).length ? usedTags : selectedLabels();
          const batch = { id: uid("auto"), at: Date.now(), mode, tags: JSON.parse(JSON.stringify(batchTags)), prompt, count: result.length, filled: picked.length, items, groupIds: [...new Set(picked.map((r) => r.groupId || ""))] };
          db.data.ai.autoHistory.unshift(batch);
          save();
          result = [];
          resultAt = 0;
          error = "";
          draw();
          toast(`\u5DF2\u586B\u5165 ${picked.length} \u6761\u5B57\u5361`, { ic: "check" });
        };
        return;
      }
      if (failureView) {
        const tags = Object.keys(usedTags || {}).length ? usedTags : selectedLabels();
        box.innerHTML = `<div class="v2-generate-fail">
        <div class="v2-generate-fail-ico">${icon("fileText")}<i></i></div>
        <h2>\u8FD9\u6B21\u6CA1\u6709\u751F\u6210\u6210\u529F</h2>
        <p>\u6807\u7B7E\u548C\u5F53\u6B21\u63D0\u793A\u8BCD\u90FD\u5DF2\u4FDD\u7559\uFF0C<br>\u4E0D\u9700\u8981\u91CD\u65B0\u9009\u62E9\uFF0C\u53EF\u4EE5\u76F4\u63A5\u91CD\u8BD5\u3002</p>
        <div class="v2-generate-fail-card">
          ${Object.entries(tags || {}).map(([k, v]) => `<div class="v2-generate-fail-tag"><i></i><span>${esc(k)}\uFF1A${esc(Array.isArray(v) ? v.join(" + ") : v)}</span></div>`).join("")}
          <div class="v2-generate-fail-tag error"><i></i><span>${esc(error)}</span></div>
        </div>
        <button class="btn green block" id="retryGenerate">\u91CD\u65B0\u751F\u6210 5 \u6761</button>
      </div>`;
        box.querySelector("#retryGenerate").onclick = () => generateCardsNow();
        return;
      }
      const intro = mode === "manual" ? "\u6BCF\u4E2A\u5927\u6807\u7B7E\u53EF\u4E0D\u9009\u3001\u5355\u9009\u6216\u591A\u9009\uFF1B\u300C\u65E0\u300D\u8868\u793A\u4E0D\u9650\u5236\u8FD9\u4E2A\u7EF4\u5EA6\u3002" : "\u81EA\u52A8\u6A21\u5F0F\uFF1A\u7CFB\u7EDF\u4F1A\u4ECE\u6BCF\u4E2A\u5927\u6807\u7B7E\u4E0B\u968F\u673A\u62BD\u53D6 1 \u4E2A\u5C0F\u6807\u7B7E\uFF0C\u300C\u65E0\u300D\u4E5F\u4F1A\u53C2\u4E0E\uFF1B\u4F60\u53EA\u9700\u8981\u586B\u5199\u63D0\u793A\u8BCD\u3002";
      const dims = autoTagDims();
      box.innerHTML = `<div class="v2-auto-intro">${intro}</div>
      ${dims.length ? dims.map((dim) => `<div class="v2-auto-dim ${mode === "auto" ? "readonly" : ""}" data-dim="${esc(dim.id)}"><div class="v2-auto-dim-head"><b>${esc(dim.name)}</b><span>${mode === "auto" ? `\u7CFB\u7EDF\u968F\u673A \xB7 \u62BD\u53D6\u6C60 ${dim.options.length + 1} \u4E2A` : `\u5DF2\u9009 ${(selectedTags[dim.id] || []).length} \u4E2A`}</span></div>${mode === "auto" ? `<div class="v2-auto-chips readonly">${["\u65E0", ...dim.options].map((opt) => `<button class="on" disabled>${esc(opt)}</button>`).join("")}</div>` : tagChips(dim, selectedTags[dim.id] || [], "manual")}</div>`).join("") : `<div class="v2-auto-tag-empty">\u8FD8\u6CA1\u6709\u5927\u6807\u7B7E\u3002\u70B9\u51FB\u53F3\u4E0A\u89D2\u300C\u6807\u7B7E\u300D\u6DFB\u52A0\u6761\u4EF6\u7EC4\u548C\u6807\u7B7E\u3002</div>`}
      <button class="v2-auto-prompt-row" id="openPromptRow">${icon("fileText")}<span><b>\u5B57\u5361\u60C5\u7EEA\u63D0\u793A\u8BCD</b><small>${esc(prompt || "\u586B\u5199\u5B57\u5361\u7684\u60C5\u7EEA\u4E0E\u4EBA\u8BBE\u8981\u6C42")}</small></span>${icon("right")}</button>
      <div class="v2-auto-footnote">\u6807\u7B7E\u53EF\u81EA\u7531\u7EC4\u5408\uFF0C\u751F\u6210\u540E\u518D\u4FEE\u6539\u548C\u5206\u7EC4</div>
      ${error ? `<div class="v2-error-box">${icon("alert")} ${esc(error)}</div>` : ""}
      <button class="btn green block" id="autoGen" ${loading ? "disabled" : ""}>${loading ? "\u6B63\u5728\u751F\u6210\u2026" : `\u751F\u6210 5 \u6761\u5B57\u5361`}</button>`;
      box.querySelectorAll(".v2-auto-dim").forEach((el) => {
        el.querySelectorAll("[data-opt]").forEach((b) => b.onclick = () => {
          const dim = dims.find((d) => d.id === el.dataset.dim);
          if (!dim) return;
          const opt = b.dataset.opt;
          const list = selectedTags[dim.id] || [];
          if (opt === "\u65E0") {
            if (mode === "auto") return;
            delete selectedTags[dim.id];
          } else if (list.includes(opt)) {
            const next = list.filter((x) => x !== opt);
            if (next.length) selectedTags[dim.id] = next;
            else delete selectedTags[dim.id];
          } else {
            selectedTags[dim.id] = [...list, opt];
          }
          draw();
        });
      });
      box.querySelector("#openPromptRow").onclick = () => openPromptSheet();
      box.querySelector("#autoGen").onclick = generateCardsNow;
    }
    draw();
    return () => {
    };
  }
  function AutoHistoryDetailView(root, ctx) {
    const h = (db.data.ai.autoHistory || []).find((x) => x.id === ctx.params.id);
    const day = h ? ymd(new Date(h.at)) : ymd(/* @__PURE__ */ new Date());
    if (!h) {
      root.innerHTML = `<div class="page v2-auto-page">
      <header class="appbar">
        <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
        <div class="appbar-title grow">\u751F\u6210\u6279\u6B21</div>
      </header>
      <div class="page-body pad">${emptyState({ ic: "archive", title: "\u8BB0\u5F55\u4E0D\u89C1\u4E86", text: "\u8FD9\u4E2A\u751F\u6210\u6279\u6B21\u53EF\u80FD\u5DF2\u7ECF\u88AB\u5220\u9664\u3002" })}</div>
    </div>`;
      root.querySelector("#btnBack").onclick = () => back("/cards/auto/history");
      return () => {
      };
    }
    const items = (h.items || []).map((it) => {
      const c = it.cardId ? db.data.wordCards.find((x) => x.id === it.cardId) : null;
      return { text: c?.text || it.text, groupId: c?.groupId ?? it.groupId, deleted: !c };
    });
    root.innerHTML = `<div class="page v2-auto-page">
    <header class="appbar">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">\u751F\u6210\u6279\u6B21</div>
      <button class="v2-top-link" id="histDetailDelete">\u5220\u9664</button>
    </header>
    <div class="page-body pad">
      <div class="v2-ai-hero small">
        <small>${esc(h.mode === "auto" ? "\u81EA\u52A8\u6A21\u5F0F" : "\u624B\u52A8\u6A21\u5F0F")} \xB7 ${esc(fmtDateTime(h.at))}</small>
        <h2>\u672C\u6279 ${esc(String(h.count || 0))} \u6761\uFF0C<br>\u6210\u529F\u586B\u5165 ${esc(String(h.filled || 0))} \u6761\u3002</h2>
        <div class="v2-ai-hero-tags">${Object.entries(h.tags || {}).map(([k, v]) => `<span>${esc(k)}\uFF1A${esc(Array.isArray(v) ? v.join(" + ") : v)}</span>`).join("")}</div>
      </div>
      <div class="v2-history-detail-prompt">${icon("fileText")}<div><b>\u5F53\u6B21\u60C5\u7EEA\u63D0\u793A\u8BCD</b><p>${esc(h.prompt || "\u6CA1\u6709\u4FDD\u5B58\u63D0\u793A\u8BCD")}</p></div></div>
      <div class="v2-section-label">\u5B57\u5361\u4E0E\u5F53\u524D\u4F4D\u7F6E <span>\u968F\u4E3B\u5B57\u5361\u5E93\u540C\u6B65</span></div>
      <div class="v2-history-detail-items">${items.length ? items.map((it) => `<div class="v2-history-detail-item ${it.deleted ? "deleted" : ""}">
        <b>${esc(it.text)}</b>
        <div class="v2-history-detail-meta"><span>\u751F\u6210\u4E8E ${esc(hm(new Date(h.at)))}</span>${it.deleted ? `<span class="deleted">${icon("trash")}\u5DF2\u5220\u9664</span>` : `<span>${icon("folder")}${esc(groupName(it.groupId) || "\u672A\u5206\u7EC4")}</span>`}</div>
      </div>`).join("") : '<div class="v2-empty-line">\u8FD9\u4E2A\u6279\u6B21\u6CA1\u6709\u4FDD\u5B58\u5B57\u5361\u660E\u7EC6\u3002</div>'}</div>
    </div>
  </div>`;
    root.querySelector("#btnBack").onclick = () => back(`/cards/auto/history?day=${day}`);
    root.querySelector("#histDetailDelete").onclick = async () => {
      if (!await confirmDialog({ title: "\u5220\u9664\u8FD9\u4E2A\u6279\u6B21\u8BB0\u5F55\uFF1F", text: "\u53EA\u5220\u9664\u751F\u6210\u8BB0\u5F55\uFF0C\u5DF2\u7ECF\u586B\u5165\u7684\u5B57\u5361\u4E0D\u4F1A\u5220\u9664\u3002", ok: "\u5220\u9664", danger: true })) return;
      db.data.ai.autoHistory = db.data.ai.autoHistory.filter((x) => x.id !== h.id);
      save();
      toast("\u5DF2\u5220\u9664\u751F\u6210\u8BB0\u5F55", { ic: "trash" });
      back(`/cards/auto/history?day=${day}`);
    };
    return () => {
    };
  }
  function BatchCardsView(root) {
    const BATCH_SIZE = 30;
    let groupId = "";
    let prompt = "";
    let stage = "pick";
    let result = [];
    let batchShowAll = false;
    let done = null;
    let error = "";
    let loading = false;
    let alive = true;
    let progress = null;
    const groups = (db.data.cardGroups || []).filter((g) => (g.cat || "main") === "main").map((g) => ({ ...g, count: mainCards().filter((c) => c.groupId === g.id).length }));
    const cardsOf = (gid) => mainCards().filter((c) => gid ? c.groupId === gid : !c.groupId);
    const groupLabel = (gid) => gid ? db.data.cardGroups.find((g) => g.id === gid)?.name || "\u5206\u7EC4" : "\u672A\u5206\u7EC4";
    const HIST_MAX = 20;
    const HIST_SHOW = 3;
    const histList = () => (Array.isArray(db.data.batchPrompts) ? db.data.batchPrompts : []).filter((x) => x && typeof x.text === "string" && x.text.trim());
    function histPush(text) {
      const t = String(text || "").trim();
      if (!t) return;
      const rest = histList().filter((x) => x.text !== t);
      rest.unshift({ id: uid("bp"), text: t, at: Date.now() });
      db.data.batchPrompts = rest.slice(0, HIST_MAX);
      save();
    }
    function histRemove(id) {
      db.data.batchPrompts = histList().filter((x) => x.id !== id);
      save();
    }
    const chunkOf = (arr) => {
      const out = [];
      for (let i = 0; i < arr.length; i += BATCH_SIZE) out.push(arr.slice(i, i + BATCH_SIZE));
      return out.length ? out : [[]];
    };
    function paintProgress() {
      if (!progress) return;
      const t = root.querySelector("#batchProgText");
      const s = root.querySelector("#batchProgSub");
      const b = root.querySelector("#batchProgBar");
      if (t) t.textContent = `\u7B2C ${progress.cur} / ${progress.total} \u6279`;
      if (s) s.textContent = `\u5DF2\u5B8C\u6210 ${progress.doneCount} / ${progress.totalCount} \u6761`;
      if (b) b.style.width = (progress.totalCount ? progress.doneCount / progress.totalCount * 100 : 0) + "%";
    }
    async function runBatch() {
      const all = cardsOf(groupId);
      const chunks = chunkOf(all);
      progress = { total: chunks.length, cur: 0, doneCount: 0, totalCount: all.length };
      const merged = [];
      let stopped = "";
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
            timeoutMs: Math.max(12e4, chunks[i].length * 6e3)
          });
          if (!alive) return;
          merged.push(...out.items);
          progress.doneCount += chunks[i].length;
          paintProgress();
        } catch (e) {
          stopped = e && e.message || "\u5904\u7406\u5931\u8D25";
          break;
        }
      }
      if (!alive) return;
      loading = false;
      if (!merged.length) {
        error = stopped || "\u5904\u7406\u5931\u8D25";
        stage = "prompt";
        draw();
        return;
      }
      result = merged.map((it) => ({ ...it, selected: it.text !== it.original }));
      batchShowAll = false;
      error = stopped ? `\u7B2C ${progress.cur} \u6279\u4E2D\u65AD\uFF1A${stopped}\u3002\u5DF2\u5B8C\u6210\u7684 ${merged.length} \u6761\u4ECD\u53EF\u786E\u8BA4\u8986\u76D6\u3002` : "";
      stage = "result";
      draw();
    }
    function draw() {
      root.innerHTML = `<div class="page v2-batch-page">
      <header class="appbar v2-center-head">
        <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
        <div class="appbar-title grow">${stage === "confirm" ? "\u786E\u8BA4\u5904\u7406" : stage === "result" ? "\u5904\u7406\u7ED3\u679C" : stage === "done" ? "\u8986\u76D6\u5B8C\u6210" : "\u6279\u91CF\u5904\u7406"}</div>
      </header>
      <div class="v2-auto-scroll page-body pad" id="batchBox"></div>
    </div>`;
      const box = root.querySelector("#batchBox");
      root.querySelector("#btnBack").onclick = () => {
        if (stage === "processing") return;
        if (stage === "prompt") {
          stage = "pick";
          draw();
          return;
        }
        if (stage === "confirm") {
          stage = "prompt";
          draw();
          return;
        }
        if (stage === "result") {
          stage = "prompt";
          draw();
          return;
        }
        if (stage === "done") {
          back("/cards");
          return;
        }
        back("/cards");
      };
      if (stage === "pick") {
        box.innerHTML = `<div class="v2-batch-step"><small>\u6B65\u9AA4 01 / 03 \xB7 \u9009\u62E9\u8303\u56F4</small><h2>\u9009\u62E9\u8981\u5904\u7406\u7684\u5B57\u5361\u7EC4</h2><p>\u6BCF\u6B21\u5904\u7406\u4E00\u4E2A\u7EC4\uFF0CAI \u53EA\u8BFB\u53D6\u7EC4\u5185\u5B57\u5361\u6B63\u6587\u3002</p></div>
        <div class="sheet-actions v2-batch-groups">${groups.map((g) => `<button class="act ${g.id === groupId ? "on" : ""}" data-group="${esc(g.id)}" ${g.count ? "" : "disabled"}><span class="v2-batch-radio">${g.id === groupId ? icon("check") : ""}</span><span class="v2-batch-group-main"><b>${esc(g.name)}</b>${g.count ? "" : "<small>\u7A7A\u7EC4\u6682\u4E0D\u80FD\u8FDB\u884C\u6279\u91CF\u5904\u7406</small>"}</span><span>${g.count} \u6761</span></button>`).join("")}</div>
        ${!groups.some((g) => g.count) ? '<div class="v2-info-box">\u8FD8\u6CA1\u6709\u53EF\u5904\u7406\u7684\u4E3B\u5B57\u5361\u7EC4\u3002</div>' : ""}
        <button class="btn green block" id="batchNext" ${groupId ? "" : "disabled"}>\u9884\u89C8\u7EC4\u5185 ${groupId ? cardsOf(groupId).length : 0} \u6761\u5B57\u5361</button>`;
        box.querySelectorAll("[data-group]").forEach((b) => b.onclick = () => {
          if (b.disabled) return;
          groupId = b.dataset.group;
          draw();
        });
        box.querySelector("#batchNext").onclick = () => {
          const previewCards = cardsOf(groupId);
          openSheet({
            title: `\u9884\u89C8\u7EC4\u5185 ${previewCards.length} \u6761\u5B57\u5361`,
            body: `<div class="v2-batch-preview-list">${previewCards.map((c, i) => `<div class="v2-batch-preview-row"><span>${i + 1}</span><p>${esc(c.text)}</p></div>`).join("")}</div>`,
            footer: `<button class="btn" id="previewClose">\u8FD4\u56DE</button><button class="btn green" id="previewNext" style="flex:1;margin-left:8px">\u4E0B\u4E00\u6B65\uFF1A\u586B\u5199\u5904\u7406\u63D0\u793A\u8BCD</button>`,
            onMount(a) {
              a.el.querySelector("#previewClose").onclick = () => a.close();
              a.el.querySelector("#previewNext").onclick = () => a.close(() => {
                stage = "prompt";
                error = "";
                draw();
              });
            }
          });
        };
        return;
      }
      if (stage === "prompt") {
        const cards = cardsOf(groupId);
        const hist = histList().slice(0, HIST_SHOW);
        box.innerHTML = `<div class="v2-batch-step"><small>\u6B65\u9AA4 02 / 03 \xB7 \u586B\u5199\u63D0\u793A\u8BCD</small></div>
        <div class="v2-batch-group-card">${icon("folder")}<div><b>${esc(groupLabel(groupId))}</b><span>\u5904\u7406\u8303\u56F4\u5DF2\u786E\u8BA4</span></div><strong>${cards.length} \u6761</strong></div>
        <div class="v2-batch-title-row"><h2>\u60F3\u600E\u4E48\u5904\u7406\u8FD9\u7EC4\u5B57\u5361\uFF1F</h2><span>\u5FC5\u586B</span></div>
        <div class="v2-batch-prompt-card">
          <textarea class="v2-batch-prompt-input" id="batchPrompt" maxlength="300" placeholder="\u4F8B\u5982\uFF1A\u628A\u8BED\u6C14\u6539\u5F97\u66F4\u6E29\u548C\u81EA\u7136\uFF0C\u51CF\u5C11\u547D\u4EE4\u5F0F\u8868\u8FBE\uFF1B\u6BCF\u6761\u4E0D\u8D85\u8FC7 24 \u5B57\u3002">${esc(prompt)}</textarea>
          <div class="v2-batch-prompt-count" id="batchPromptCount">${prompt.length} / 300</div>
        </div>
        ${hist.length ? `<div class="v2-batch-history">
          <div class="v2-batch-history-head">${icon("clock")}<span>\u5386\u53F2\u63D0\u793A\u8BCD</span><em>\u70B9\u4E00\u4E0B\u586B\u5165</em></div>
          ${hist.map((h) => `<div class="v2-batch-history-row" data-hp="${esc(h.id)}"><p>${esc(h.text)}</p><button class="v2-batch-history-del" data-hpd="${esc(h.id)}" aria-label="\u5220\u9664\u8FD9\u6761\u63D0\u793A\u8BCD">${icon("trash")}</button></div>`).join("")}
        </div>` : ""}
        <div class="v2-section-label">\u672C\u6B21\u5904\u7406\u8FB9\u754C <span>\u907F\u514D\u8BEF\u6539</span></div>
        <div class="v2-batch-boundaries">
          <div>${icon("fileText")}<span>\u5904\u7406\u5185\u5BB9</span><b>\u4EC5\u5B57\u5361\u6B63\u6587</b></div>
          <div>${icon("folder")}<span>\u6240\u5C5E\u5206\u7EC4</span><b>\u4FDD\u6301\u4E0D\u53D8</b></div>
          <div>${icon("sort")}<span>\u7EC4\u5185\u987A\u5E8F</span><b>\u4FDD\u6301\u4E0D\u53D8</b></div>
        </div>
        ${error ? `<div class="v2-error-box">${icon("alert")} ${esc(error)}</div>` : ""}
        <div class="v2-batch-footnote">AI \u5148\u7ED9\u51FA\u4FEE\u6539\u5EFA\u8BAE\uFF0C\u4E0D\u4F1A\u76F4\u63A5\u8986\u76D6</div>
        <button class="btn green block" id="batchRun" ${loading ? "disabled" : ""}>${loading ? "\u6B63\u5728\u5206\u6790\u2026" : "\u751F\u6210\u524D\u540E\u5BF9\u6BD4"}</button>`;
        const ta = box.querySelector("#batchPrompt");
        ta.addEventListener("input", () => {
          prompt = ta.value;
          box.querySelector("#batchPromptCount").textContent = `${prompt.length} / 300`;
        });
        box.querySelectorAll("[data-hp]").forEach((el) => el.addEventListener("click", (e) => {
          if (e.target.closest("[data-hpd]")) return;
          const hit = histList().find((x) => x.id === el.dataset.hp);
          if (hit) {
            prompt = hit.text;
            draw();
          }
        }));
        box.querySelectorAll("[data-hpd]").forEach((b) => b.addEventListener("click", (e) => {
          e.stopPropagation();
          histRemove(b.dataset.hpd);
          draw();
        }));
        box.querySelector("#batchRun").onclick = () => {
          if (!prompt.trim()) {
            error = "\u5148\u5199\u5904\u7406\u8981\u6C42";
            draw();
            return;
          }
          histPush(prompt);
          error = "";
          stage = "confirm";
          draw();
        };
        return;
      }
      if (stage === "confirm") {
        const cards = cardsOf(groupId);
        const batches = Math.ceil(cards.length / BATCH_SIZE) || 1;
        box.innerHTML = `<div class="v2-batch-confirm-hero">
        <span>\u672C\u6B21\u5904\u7406\u8303\u56F4</span>
        <div class="v2-batch-confirm-top"><h2>${esc(groupLabel(groupId))}</h2><div><b>${cards.length}</b><small>\u6761\u5B57\u5361</small></div></div>
        <p>AI \u5C06\u9010\u6761\u5206\u6790\u5E76\u8FD4\u56DE\u65B0\u6B63\u6587\uFF0C\u540C\u65F6\u8BF4\u660E\u6BCF\u4E00\u6761\u5177\u4F53\u6539\u4E86\u4EC0\u4E48\u3002</p>
      </div>
      <div class="v2-batch-confirm-card"><b>\u5904\u7406\u63D0\u793A\u8BCD</b><p>${esc(prompt)}</p></div>
      ${batches > 1 ? `<div class="v2-batch-confirm-tip">${icon("alert")}<div><b>\u5C06\u5206\u4E3A ${batches} \u6279\u4F9D\u6B21\u5904\u7406</b><p>\u6BCF\u6279 ${BATCH_SIZE} \u6761\uFF0C\u5168\u7A0B\u7EA6 ${Math.ceil(batches * 0.7)}\u2013${Math.ceil(batches * 1.6)} \u5206\u949F\u3002\u5904\u7406\u671F\u95F4\u8BF7\u4E0D\u8981\u79BB\u5F00\u672C\u9875\u3002</p></div></div>` : ""}
      <div class="v2-batch-confirm-tip">${icon("eye")}<div><b>\u5148\u9884\u89C8\uFF0C\u518D\u51B3\u5B9A\u662F\u5426\u8986\u76D6</b><p>\u6B64\u6B65\u53EA\u751F\u6210\u5BF9\u6BD4\u7ED3\u679C\u3002\u53EA\u6709\u4F60\u6700\u7EC8\u786E\u8BA4\u540E\uFF0C\u539F\u6587\u624D\u4F1A\u88AB\u66FF\u6362\u3002</p></div></div>
      <div class="v2-batch-confirm-steps">
        <div class="v2-batch-confirm-step"><i>1</i><span>\u8BFB\u53D6 ${cards.length} \u6761</span></div>
        <em>${icon("right")}</em>
        <div class="v2-batch-confirm-step"><i>2</i><span>\u751F\u6210\u5BF9\u6BD4${batches > 1 ? ` \xB7 ${batches} \u6279` : ""}</span></div>
        <em>${icon("right")}</em>
        <div class="v2-batch-confirm-step"><i>3</i><span>\u7B49\u5F85\u786E\u8BA4</span></div>
      </div>
      <div class="v2-batch-confirm-note">\u6B64\u6B65\u4ECD\u4E0D\u4F1A\u4FEE\u6539\u4E3B\u5B57\u5361</div>
      <button class="btn v2-batch-start" id="batchStart">${icon("sparkles")}\u5F00\u59CB AI \u5904\u7406</button>`;
        box.querySelector("#batchStart").onclick = () => {
          loading = true;
          error = "";
          const allCards = cardsOf(groupId);
          progress = { total: chunkOf(allCards).length, cur: 1, doneCount: 0, totalCount: allCards.length };
          stage = "processing";
          draw();
          runBatch();
        };
        return;
      }
      if (stage === "processing") {
        const cards = cardsOf(groupId);
        const multi = !!progress && progress.total > 1;
        box.innerHTML = `<div class="v2-batch-processing">
        <div class="v2-batch-processing-orb"></div>
        <h2>\u6B63\u5728\u5904\u7406\u300C${esc(groupLabel(groupId))}\u300D</h2>
        <p>\u5171 ${cards.length} \u6761\u5B57\u5361${multi ? `\uFF0C\u5DF2\u81EA\u52A8\u5206\u6210 ${progress.total} \u6279\u4F9D\u6B21\u5904\u7406\u3002` : "\uFF0C\u6B63\u5728\u9010\u6761\u751F\u6210\u65B0\u6B63\u6587\u4E0E\u4FEE\u6539\u8BF4\u660E\u3002"}</p>
        ${multi ? `<div class="v2-batch-progress">
          <div class="v2-batch-progress-head"><b id="batchProgText">\u7B2C ${progress.cur} / ${progress.total} \u6279</b><span id="batchProgSub">\u5DF2\u5B8C\u6210 ${progress.doneCount} / ${progress.totalCount} \u6761</span></div>
          <div class="v2-batch-progress-track"><i id="batchProgBar" style="width:${progress.totalCount ? progress.doneCount / progress.totalCount * 100 : 0}%"></i></div>
        </div>` : ""}
        <div class="v2-batch-processing-list">
          <div class="done"><i></i>\u8BFB\u53D6\u7EC4\u5185 ${cards.length} \u6761\u5B57\u5361</div>
          <div class="done"><i></i>${multi ? `\u6309\u6BCF\u6279 ${BATCH_SIZE} \u6761\u81EA\u52A8\u5207\u5206` : "\u5E94\u7528\u5904\u7406\u63D0\u793A\u8BCD\u4E0E\u5B57\u6570\u7EA6\u675F"}</div>
          <div class="active"><i></i>\u751F\u6210\u65B0\u6B63\u6587\u4E0E\u4FEE\u6539\u8BF4\u660E</div>
          <div><i></i>\u6C47\u603B\u524D\u540E\u5BF9\u6BD4\u7ED3\u679C</div>
        </div>
        <div class="v2-batch-processing-foot">\u5904\u7406\u5B8C\u6210\u524D\uFF0C\u4E3B\u5B57\u5361\u4FDD\u6301\u539F\u6837${multi ? "\uFF1B\u8BF7\u52FF\u79BB\u5F00\u6B64\u9875\u9762" : ""}</div>
      </div>`;
        return;
      }
      if (stage === "done" && done) {
        box.innerHTML = `<div class="v2-batch-done">
        <div class="v2-batch-done-check">${icon("check")}</div>
        <h2>\u5DF2\u8986\u76D6 ${done.updated} \u6761\u5B57\u5361</h2>
        <p>\u300C${esc(done.groupName)}\u300D\u5DF2\u66F4\u65B0\u4E3A\u672C\u6B21\u786E\u8BA4\u7684\u65B0\u6B63\u6587\uFF0C<br>\u53E6\u5916 ${done.unchanged} \u6761\u65E0\u9700\u4FEE\u6539\u7684\u5B57\u5361\u4FDD\u6301\u539F\u6837\u3002</p>
        <div class="v2-batch-done-stats"><div><b>${done.updated}</b><span>\u6210\u529F\u66F4\u65B0</span></div><div><b>${done.unchanged}</b><span>\u4FDD\u6301\u539F\u6587</span></div></div>
        ${done.firstText ? `<div class="v2-batch-done-card"><span>\u66F4\u65B0\u540E\u7684\u5B57\u5361 01</span><p>${esc(done.firstText)}</p></div>` : ""}
        <div class="v2-batch-done-note">${icon("check")}<div><b>\u5206\u7EC4\u4E0E\u6392\u5E8F\u5747\u672A\u6539\u53D8</b><p>\u672C\u6B21\u4EC5\u66FF\u6362\u5B57\u5361\u6B63\u6587\uFF0C\u4ECD\u53EF\u5728\u300C${esc(done.groupName)}\u300D\u4E2D\u67E5\u770B\u3002</p></div></div>
      </div>
      <button class="btn primary block" id="batchDoneBack" style="margin-top:auto;flex:none">${icon("folder")}\u8FD4\u56DE\u300C${esc(done.groupName)}\u300D</button>`;
        box.querySelector("#batchDoneBack").onclick = () => back("/cards");
        return;
      }
      const changed = result.filter((r) => r.text !== r.original);
      const unchanged = result.length - changed.length;
      const entries = changed.map((r, idx) => ({ r, i: result.indexOf(r), n: idx + 1 }));
      const shown = batchShowAll ? entries : entries.slice(0, 3);
      const selectedChanged = changed.filter((r) => r.selected && r.text.trim()).length;
      const allChangedSelected = changed.length > 0 && changed.every((r) => r.selected);
      box.innerHTML = `<div class="v2-batch-step"><small>\u6B65\u9AA4 03 / 03 \xB7 \u7F16\u8F91\u5904\u7406\u7ED3\u679C</small></div>
      <div class="v2-batch-summary"><div><b>${result.length}</b><span>\u5DF2\u5206\u6790</span></div><div><b>${changed.length}</b><span>\u5EFA\u8BAE\u4FEE\u6539</span></div><div><b>${unchanged}</b><span>\u4FDD\u6301\u539F\u6587</span></div></div>
      <div class="v2-batch-changes"><b>\u672C\u6279\u5904\u7406\u6539\u4E86\u4EC0\u4E48</b>
        <div><span>\u5EFA\u8BAE\u4FEE\u6539</span><em>${changed.length} \u6761\u5DF2\u6309\u63D0\u793A\u8BCD\u8C03\u6574\u8868\u8FBE</em></div>
        <div><span>\u4FDD\u6301\u539F\u6587</span><em>${unchanged} \u6761\u65E0\u9700\u4FEE\u6539</em></div>
        <div><span>\u5904\u7406\u8FB9\u754C</span><em>\u4EC5\u5B57\u5361\u6B63\u6587\uFF0C\u5206\u7EC4\u4E0E\u987A\u5E8F\u4E0D\u53D8</em></div>
      </div>
      <div class="v2-batch-suggestions-head"><b>\u9010\u6761\u4FEE\u6539\u5EFA\u8BAE</b><span>\u70B9\u51FB\u8BCD\u6761\u4FEE\u6539</span><span>\u5171 ${changed.length} \u6761</span></div>
      <div class="v2-batch-list">${shown.map(({ r, i, n }) => `<div class="v2-batch-item ${r.selected ? "on" : ""}" data-r="${i}">
        <span class="v2-batch-num">${String(n).padStart(2, "0")}</span>
        <div class="v2-batch-suggestion">
          <div class="v2-batch-original"><span>\u539F\u6587</span>${esc(r.original)}</div>
          <div class="v2-batch-new-row"><span>\u65B0\u6587</span><textarea class="v2-batch-new" data-ri="${i}">${esc(r.text)}</textarea></div>
        </div>
      </div>`).join("")}</div>
      ${changed.length > 3 ? `<button class="v2-batch-more" id="batchMore">${batchShowAll ? "\u6536\u8D77\u4FEE\u6539\u5EFA\u8BAE" : `\u67E5\u770B\u5176\u4F59 ${changed.length - 3} \u6761\u4FEE\u6539\u5EFA\u8BAE`}</button>` : ""}
      ${error ? `<div class="v2-error-box">${icon("alert")} ${esc(error)}</div>` : ""}
      <div class="v2-batch-warning">\u8986\u76D6\u540E\u539F\u6587\u65E0\u6CD5\u6062\u590D\uFF1B${unchanged} \u6761\u65E0\u9700\u4FEE\u6539\u7684\u5B57\u5361\u4E0D\u53D8</div>
      <button class="btn v2-batch-cover" id="batchApply" ${selectedChanged ? "" : "disabled"}>${icon("alert")}${allChangedSelected ? `\u8986\u76D6\u5168\u90E8 ${changed.length} \u6761\u4FEE\u6539` : `\u8986\u76D6\u5DF2\u9009 ${selectedChanged} \u6761\u4FEE\u6539`}</button>`;
      box.querySelectorAll("[data-r]").forEach((el) => el.addEventListener("click", (e) => {
        if (e.target.closest("textarea")) return;
        const i = +el.dataset.r;
        result[i].selected = !result[i].selected;
        draw();
      }));
      box.querySelectorAll("[data-ri]").forEach((ta) => ta.addEventListener("input", () => {
        result[+ta.dataset.ri].text = ta.value;
      }));
      const more = box.querySelector("#batchMore");
      if (more) more.onclick = () => {
        batchShowAll = !batchShowAll;
        draw();
      };
      box.querySelector("#batchApply").onclick = async () => {
        const list = result.filter((r) => r.selected && r.text.trim() && r.text !== r.original);
        if (!list.length) {
          toast("\u5148\u9009\u62E9\u8981\u8986\u76D6\u7684\u5B57\u5361", { ic: "info" });
          return;
        }
        const remain = result.length - list.length;
        const allChanged = changed.length > 0 && changed.every((r) => r.selected);
        const ok = await confirmDialog({
          title: `\u786E\u8BA4\u8986\u76D6 ${list.length} \u6761\u5B57\u5361\uFF1F`,
          iconHtml: icon("alertCircle"),
          bodyHtml: `<p>\u5C06\u628A${allChanged ? "\u5168\u90E8" : "\u5DF2\u9009"} ${list.length} \u6761\u4FEE\u6539\u5EFA\u8BAE\u5199\u56DE\u300C${esc(groupLabel(groupId))}\u300D\uFF0C\u539F\u6709\u6B63\u6587\u4F1A\u88AB\u65B0\u5185\u5BB9\u66FF\u6362\u3002</p>
          <div class="v2-del-warning"><b>\u8986\u76D6\u540E\u65E0\u6CD5\u56DE\u5230\u4E0A\u4E00\u7248</b><p>\u672C\u6B21\u64CD\u4F5C\u4E0D\u4FDD\u7559\u65E7\u7248\u672C\u3002\u82E5\u4ECD\u9700\u539F\u6587\uFF0C\u8BF7\u5148\u53D6\u6D88\u5E76\u8FD4\u56DE\u5BF9\u6BD4\u9875\u67E5\u770B\u3002</p></div>
          <div class="v2-del-meta"><span>\u66FF\u6362 ${list.length} \u6761\u6709\u4FEE\u6539\u7684\u5B57\u5361</span><span>${remain} \u6761\u4FDD\u6301\u4E0D\u53D8</span></div>`,
          ok: "\u786E\u8BA4\u8986\u76D6",
          danger: true
        });
        if (!ok) return;
        list.forEach((r) => {
          const c = db.data.wordCards.find((x) => x.id === r.id);
          if (c) c.text = r.text.trim();
        });
        done = { groupName: groupLabel(groupId), updated: list.length, unchanged: result.length - list.length, firstText: list[0].text.trim() };
        save();
        toast(`\u5DF2\u8986\u76D6 ${list.length} \u6761\u5B57\u5361`, { ic: "check" });
        stage = "done";
        result = [];
        batchShowAll = false;
        prompt = "";
        error = "";
        draw();
      };
    }
    draw();
    return () => {
      alive = false;
    };
  }

  // clip-pwa-2.2/js/v2/views/wordbank.js
  init_ui();
  init_icons();
  init_util();
  function wbDate(ms) {
    const d = new Date(ms);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function WordbankView(root) {
    const role = activeRole();
    let manage = false;
    let keyword = "";
    let selected = /* @__PURE__ */ new Set();
    root.innerHTML = `<div class="page v2-wordbank-page">
    <header class="appbar">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">\u9020\u8BCD\u5939</div>
      <button class="pill sm ${manage ? "green" : ""}" id="btnManage">${manage ? "\u5B8C\u6210" : "\u7BA1\u7406"}</button>
    </header>
    <div class="v2-board-search"><label class="searchbar">${icon("search")}<input id="wbSearch" placeholder="\u641C\u7D22\u62FC\u8BCD\u5185\u5BB9" autocomplete="off"></label></div>
    <div class="v2-wordbank-scroll">
      <div class="v2-wordbank-head"><span id="wbCount"></span><span id="wbSort">\u6309\u6700\u65B0\u6392\u5E8F</span></div>
      <div id="wbList"></div>
    </div>
    <div class="v2-wb-selected" id="wbSelected" hidden></div>
    <div class="v2-manage-bar" id="manageBar" hidden>
      <button data-act="all">${icon("checkbox")}<b id="allLabel">\u5168\u9009</b></button>
      <button data-act="delete" class="danger">${icon("trash")}<span>\u5220\u9664</span></button>
      <button data-act="move">${icon("folderIn")}<span>\u79FB\u52A8\u5230\u4E3B\u5B57\u5361</span></button>
      <button data-act="block">${icon("lock")}<span>\u5C4F\u853D</span></button>
    </div>
  </div>`;
    const list = root.querySelector("#wbList");
    const count = root.querySelector("#wbCount");
    const sort = root.querySelector("#wbSort");
    const selectedPill = root.querySelector("#wbSelected");
    const bar = root.querySelector("#manageBar");
    function items() {
      let arr = wordBankFor(role.id).filter((w) => !w.blocked);
      if (keyword.trim()) {
        const k = keyword.trim().toLowerCase();
        arr = arr.filter((w) => (w.text || "").toLowerCase().includes(k));
      }
      return arr;
    }
    function draw() {
      const arr = items();
      count.textContent = manage ? "\u9009\u62E9\u62FC\u8BCD" : "\u5168\u90E8\u62FC\u8BCD";
      sort.hidden = manage;
      if (!arr.length) {
        list.innerHTML = emptyState({ ic: "text", title: keyword.trim() ? "\u6CA1\u6709\u627E\u5230" : "\u8FD8\u6CA1\u6709\u9020\u8BCD", text: keyword.trim() ? "\u6362\u4E2A\u8BCD\u8BD5\u8BD5\u3002" : "AI \u5173\u95ED\u65F6\uFF0CTA \u7528\u4E3B\u5B57\u5361\u62FC\u51FA\u7684\u53E5\u5B50\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\u3002" });
        bar.hidden = true;
        selectedPill.hidden = true;
        return;
      }
      list.innerHTML = arr.map((w) => `<button class="v2-wb-card ${selected.has(w.id) ? "on" : ""}" data-wb="${esc(w.id)}">
      ${manage ? `<span class="v2-wb-check">${selected.has(w.id) ? icon("check") : ""}</span>` : ""}
      <span class="v2-wb-main"><b>${esc(w.text)}</b><span>${esc(wbDate(w.createdAt))}</span></span>
      <span class="v2-wb-source">\u6765\u6E90 ${esc(role.name)}</span>
    </button>`).join("");
      bar.hidden = !manage;
      selectedPill.hidden = !manage || !selected.size;
      selectedPill.textContent = `\u5DF2\u9009\u62E9 ${selected.size} \u5F20\u62FC\u8BCD`;
      root.querySelector("#allLabel").textContent = arr.length && arr.every((w) => selected.has(w.id)) ? "\u53D6\u6D88\u5168\u9009" : "\u5168\u9009";
      list.querySelectorAll("[data-wb]").forEach((b) => b.onclick = () => {
        if (!manage) return;
        const id = b.dataset.wb;
        if (selected.has(id)) selected.delete(id);
        else selected.add(id);
        draw();
      });
    }
    function toggleManage() {
      manage = !manage;
      selected = /* @__PURE__ */ new Set();
      root.querySelector("#btnManage").textContent = manage ? "\u5B8C\u6210" : "\u7BA1\u7406";
      root.querySelector("#btnManage").classList.toggle("green", manage);
      draw();
    }
    root.querySelector("#btnBack").onclick = () => back("/home");
    root.querySelector("#btnManage").onclick = toggleManage;
    root.querySelector("#wbSearch").addEventListener("input", (e) => {
      keyword = e.target.value;
      draw();
    });
    bar.querySelectorAll("[data-act]").forEach((b) => b.onclick = async () => {
      const arr = items();
      if (b.dataset.act === "all") {
        if (arr.every((w) => selected.has(w.id))) selected = /* @__PURE__ */ new Set();
        else selected = new Set(arr.map((w) => w.id));
        draw();
        return;
      }
      const ids = [...selected];
      if (!ids.length) {
        toast("\u5148\u9009\u62E9\u62FC\u8BCD", { ic: "info" });
        return;
      }
      if (b.dataset.act === "delete") {
        if (!await confirmDialog({ title: `\u5220\u9664\u9009\u4E2D\u7684 ${ids.length} \u6761\u62FC\u8BCD\uFF1F`, text: "\u5220\u9664\u540E\u4E0D\u53EF\u6062\u590D\u3002", ok: "\u5220\u9664", danger: true })) return;
        removeWordBank(ids);
        selected = /* @__PURE__ */ new Set();
        draw();
        toast("\u5DF2\u5220\u9664", { ic: "trash" });
      } else if (b.dataset.act === "move") {
        ids.forEach((id) => moveWordBankToCard(id));
        selected = /* @__PURE__ */ new Set();
        draw();
        toast(`\u5DF2\u79FB\u52A8 ${ids.length} \u6761\u5230\u4E3B\u5B57\u5361`, { ic: "check" });
      } else if (b.dataset.act === "block") {
        ids.forEach((id) => {
          const w = db.data.wordBank.find((x) => x.id === id);
          if (w) w.blocked = true;
        });
        save();
        selected = /* @__PURE__ */ new Set();
        draw();
        toast("\u5DF2\u5C4F\u853D", { ic: "lock" });
      }
    });
    draw();
    return () => {
    };
  }

  // clip-pwa-2.2/js/v2/views/ai.js
  init_ui();
  init_icons();
  init_util();
  var MEMORY_TYPES = ["\u504F\u597D", "\u4E60\u60EF", "\u5173\u7CFB", "\u91CD\u8981\u4E8B\u9879"];
  function modelName2(config) {
    return config?.customModelId || config?.model || "\u672A\u8BBE\u7F6E";
  }
  function failureCount() {
    return (db.data.ai.failures || []).filter((f) => f.status !== "resolved").length;
  }
  function retentionDefault(kind) {
    return kind === "chat" ? 15 : 30;
  }
  function retentionLabel(days) {
    if (!days) return "\u6C38\u4E45";
    return days === 30 ? "1 \u4E2A\u6708" : `${days} \u5929`;
  }
  function maskKey(key) {
    if (!key) return "";
    if (key.length <= 8) return "\u2022\u2022\u2022\u2022\u2022\u2022";
    return `${key.slice(0, 3)}\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022${key.slice(-4)}`;
  }
  function openRetentionPicker(kind, initial, after) {
    let chosen = initial;
    const options = [
      [3, "3 \u5929", "\u9002\u5408\u4E34\u65F6\u8C03\u8BD5\u6216\u77ED\u671F\u4F7F\u7528"],
      [15, "15 \u5929", "\u517C\u987E\u4FBF\u5229\u4E0E\u5B9A\u671F\u66F4\u6362"],
      [30, "1 \u4E2A\u6708", "\u9002\u5408\u76F8\u5BF9\u7A33\u5B9A\u7684\u4F7F\u7528\u5468\u671F"],
      [0, "\u6C38\u4E45", "\u6301\u7EED\u4FDD\u7559\uFF0C\u76F4\u5230\u624B\u52A8\u5220\u9664"]
    ];
    const draw = (host) => {
      host.innerHTML = options.map(([days, label, desc]) => `<button class="v2-retention-option ${chosen === days ? "on" : ""}" data-days="${days}">
      <span class="v2-batch-radio">${chosen === days ? "<i></i>" : ""}</span>
      <span class="v2-retention-main"><b${days === 0 ? ' style="color:var(--red)"' : ""}>${label}</b><small>${desc}</small></span>
      ${chosen === days ? icon("check") : ""}
    </button>`).join("");
      host.querySelectorAll("[data-days]").forEach((b) => b.onclick = () => {
        chosen = Number(b.dataset.days);
        draw(host);
      });
    };
    openSheet({
      title: kind === "chat" ? "\u804A\u5929\u5BC6\u94A5\u4FDD\u5B58\u591A\u4E45\uFF1F" : "API \u5BC6\u94A5\u4FDD\u5B58\u591A\u4E45\uFF1F",
      body: `<p class="v2-edit-hint" style="margin:0 0 10px">\u4ECE\u672C\u6B21\u4FDD\u5B58\u65F6\u8D77\u8BA1\u7B97\uFF0C\u5230\u671F\u540E\u9700\u8981\u91CD\u65B0\u586B\u5199</p>
      <div class="v2-retention-options" id="retentionOptions"></div>
      <p class="v2-edit-hint" style="margin:12px 0 0">\u6C38\u4E45\u4FDD\u7559\u4F1A\u589E\u52A0\u5BC6\u94A5\u6CC4\u9732\u540E\u7684\u98CE\u9669\u3002\u4E0E ${kind === "chat" ? "API" : "\u804A\u5929"} \u5BC6\u94A5\u7684\u4FDD\u5B58\u65F6\u957F\u4E92\u4E0D\u5F71\u54CD\u3002</p>`,
      footer: `<button class="btn" id="retCancel">\u53D6\u6D88</button><button class="btn green" id="retConfirm" style="flex:1;margin-left:8px">\u786E\u8BA4\u65F6\u957F</button>`,
      onMount(a) {
        const host = a.body.querySelector("#retentionOptions");
        draw(host);
        a.el.querySelector("#retCancel").onclick = () => a.close();
        a.el.querySelector("#retConfirm").onclick = () => {
          a.close(() => {
            toast(`\u4FDD\u5B58\u65F6\u957F\u5DF2\u8BBE\u4E3A${retentionLabel(chosen)}`, { ic: "check" });
            after && after(chosen);
          });
        };
      }
    });
  }
  function AiAgentView(root) {
    const role = activeRole();
    const c = db.data.ai.chat;
    const key = keyInfo("chat");
    const aiRole = db.data.ai.roles?.[role.id] || {};
    const fail = failureCount();
    const mem = memoriesFor(role.id).length;
    root.innerHTML = `<div class="page v2-ai-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">AI \u667A\u80FD\u4F53</div>
    </header>
    <div class="page-body pad">
      <div class="v2-ai-hero">
        <small>CHAT OUTPUT ONLY</small>
        <h2>AI \u667A\u80FD\u4F53</h2>
        <p>\u8FD9\u91CC\u7684\u6A21\u578B\u4E0E\u8FDE\u63A5\u8BBE\u7F6E\u53EA\u5F71\u54CD\u804A\u5929\u56DE\u590D\uFF0C\u4E0D\u63A7\u5236\u8F6F\u4EF6\u5185\u5DE5\u5177\u3002</p>
        <div class="v2-ai-hero-tags"><span>\u804A\u5929\u8F93\u51FA</span><span>\u4EBA\u8BBE\u4E0E\u8BB0\u5FC6</span><span>\u5931\u8D25\u8BB0\u5F55</span></div>
      </div>
      <div class="v2-ai-switch-row">
        <div><b>AI \u667A\u80FD\u4F53\u5F00\u5173</b><span>\u5F53\u524D\u89D2\u8272\uFF1A${esc(role.name)} \xB7 \u5F00\u542F\u540E\u4F18\u5148\u4F7F\u7528\u804A\u5929\u6A21\u578B\uFF1B\u672A\u914D\u7F6E\u65F6\u4ECD\u8D70\u4E3B\u5B57\u5361</span></div>
        <button class="switch ${c.enabled ? "on" : ""}" id="aiPageToggle" aria-label="AI \u667A\u80FD\u4F53\u5F00\u5173"></button>
      </div>
      <div class="v2-section-label">\u804A\u5929\u6A21\u578B</div>
      <div class="v2-ai-links">
        <button data-to="/ai-agent/model">${icon("chip")}<span><b>\u6A21\u578B\u4E0E\u8FDE\u63A5</b><small>\u5F53\u524D\u6A21\u578B\u3001\u5BC6\u94A5\u4FDD\u5B58\u65F6\u957F\u4E0E\u5730\u5740</small></span><em>${esc(modelName2(c))} \u203A</em></button>
        <button data-to="/ai-agent/failures">${icon("alertCircle")}<span><b>\u751F\u6210\u5931\u8D25\u8BB0\u5F55</b><small>\u67E5\u770B\u539F\u56E0\u3001\u65F6\u95F4\u4E0E\u5904\u7406\u5EFA\u8BAE</small></span><em>${fail} \u6761 \u203A</em></button>
      </div>
      <div class="v2-section-label">\u4EBA\u8BBE\u4E0E\u8BB0\u5FC6</div>
      <div class="v2-ai-links">
        <button data-to="/ai-agent/persona">${icon("brain")}<span><b>\u4EBA\u8BBE\u8BBE\u7F6E</b><small>TA \u4FE1\u606F\u3001\u4EBA\u8BBE\u63D0\u793A\u8BCD\u4E0E\u6E29\u5EA6</small></span><em>${Number(aiRole.temperature ?? 0.7).toFixed(2)} \u203A</em></button>
        <button data-to="/ai-agent/memory">${icon("memoryChip")}<span><b>\u8BB0\u5FC6\u7BA1\u7406</b><small>\u4FEE\u6539\u6216\u5220\u9664\u7528\u4E8E\u804A\u5929\u7684\u8BB0\u5FC6</small></span><em>${mem} \u6761 \u203A</em></button>
      </div>
      <div class="v2-info-box">${icon("shield")}<div>\u6A21\u578B\u548C\u5BC6\u94A5\u5728\u804A\u5929\u3001API \u4E24\u4E2A\u5165\u53E3\u5171\u7528\uFF0C\u53EA\u6709\u300C\u5F53\u524D\u4F7F\u7528\u300D\u5404\u81EA\u72EC\u7ACB\u3002${key.expired ? `<br><span style="color:var(--red)">\u804A\u5929\u5BC6\u94A5\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u586B\u5199\u3002</span>` : !key.configured ? `<br><span style="color:var(--orange)">\u8FD8\u6CA1\u6709\u914D\u7F6E\u804A\u5929 API \u5BC6\u94A5\u3002</span>` : ""}</div></div>
    </div>
  </div>`;
    root.querySelector("#btnBack").onclick = () => back("/home");
    root.querySelectorAll("[data-to]").forEach((b) => b.onclick = () => go(b.dataset.to));
    root.querySelector("#aiPageToggle").onclick = () => {
      db.data.ai.chat.enabled = !db.data.ai.chat.enabled;
      save();
      root.querySelector("#aiPageToggle").classList.toggle("on", db.data.ai.chat.enabled);
      const on = db.data.ai.chat.enabled;
      toast(on ? "AI \u667A\u80FD\u4F53\u5DF2\u5F00\u542F" : "AI \u667A\u80FD\u4F53\u5DF2\u5173\u95ED", { ic: "sparkles" });
      refreshAiConfigReminder(on);
    };
    return () => {
    };
  }
  function modelRoutes(kind) {
    const isChat = kind === "chat";
    return {
      isChat,
      list: isChat ? "/ai-agent/model" : "/api-model",
      edit: isChat ? "/ai-agent/model/connection" : "/api-model/connection",
      parent: isChat ? "/ai-agent" : "/home"
    };
  }
  function modelListPage(root, kind) {
    const isChat = kind === "chat";
    const c = isChat ? db.data.ai.chat : db.data.ai.tools;
    const routes2 = modelRoutes(kind);
    root.innerHTML = `<div class="page v2-ai-page v2-persona-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">${isChat ? "\u9009\u62E9\u804A\u5929\u6A21\u578B" : "\u9009\u62E9 API \u6A21\u578B"}</div>
      <button class="pill" id="newModel">\u65B0\u589E</button>
    </header>
    <div class="page-body pad">
      <div class="v2-model-select-intro">
        <span class="v2-model-eyebrow"><i></i>${isChat ? "\u4EC5\u7528\u4E8E\u804A\u5929\u8F93\u51FA" : "\u4EC5\u7528\u4E8E\u5DE5\u5177\u8C03\u7528"}</span>
        <h2>${isChat ? "\u9009\u62E9\u804A\u5929\u6A21\u578B" : "\u9009\u62E9 API \u6A21\u578B"}</h2>
        <p>${isChat ? "\u5207\u6362\u540E\u53EA\u5F71\u54CD\u540E\u7EED\u804A\u5929\u56DE\u590D\uFF0C\u4E0D\u6539\u53D8\u5DE5\u5177\u8C03\u7528\u6A21\u578B\u3002\u6A21\u578B\u5217\u8868\u4E24\u8FB9\u5171\u7528\u3002" : "\u5207\u6362\u540E\u53EA\u5F71\u54CD\u540E\u7EED\u5DE5\u5177\u8C03\u7528\uFF0C\u4E0D\u6539\u53D8\u804A\u5929\u8F93\u51FA\u6A21\u578B\u3002\u6A21\u578B\u5217\u8868\u4E24\u8FB9\u5171\u7528\u3002"}</p>
      </div>
      <div class="v2-section-label">\u53EF\u7528\u6A21\u578B <span>\u5355\u9009</span></div>
      <div class="v2-model-options" id="modelOptions"></div>
    </div>
  </div>`;
    const host = root.querySelector("#modelOptions");
    const draw = () => {
      const models = c.models || [];
      if (!models.length) {
        host.innerHTML = `<div class="v2-empty-line">\u8FD8\u6CA1\u6709\u6A21\u578B\uFF0C\u70B9\u51FB\u53F3\u4E0A\u89D2\u201C\u65B0\u589E\u201D\u3002</div>`;
        return;
      }
      host.innerHTML = models.map((m) => {
        const on = m.id === c.activeId;
        const sub = on ? isChat ? "\u5F53\u524D\u804A\u5929\u4F7F\u7528" : "\u5F53\u524D\u5DE5\u5177\u4F7F\u7528" : isChat ? "\u53EF\u4F5C\u4E3A\u804A\u5929\u5907\u9009\u6A21\u578B" : "\u53EF\u4F5C\u4E3A\u5DE5\u5177\u5907\u9009\u6A21\u578B";
        return `<div class="v2-model-option ${on ? "on" : ""}">
        <button type="button" class="v2-model-radio" data-select="${esc(m.id)}" aria-label="${on ? "\u5F53\u524D\u4F7F\u7528" : "\u4F7F\u7528\u6B64\u6A21\u578B"}">${on ? "<i></i>" : ""}</button>
        <button type="button" class="v2-model-option-main" data-edit="${esc(m.id)}"><b>${esc(m.model || "\u672A\u547D\u540D\u6A21\u578B")}</b><small>${sub}</small></button>
        ${on ? `<span class="v2-model-check">${icon("check")}</span>` : ""}
      </div>`;
      }).join("");
      host.querySelectorAll("[data-select]").forEach((b) => b.onclick = () => {
        if (activateModel(kind, b.dataset.select)) {
          draw();
          toast("\u5DF2\u5207\u6362\u6A21\u578B", { ic: "check" });
          if (kind === "chat") refreshAiConfigReminder();
        }
      });
      host.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => {
        go(`${routes2.edit}?id=${encodeURIComponent(b.dataset.edit)}`);
      });
    };
    draw();
    root.querySelector("#btnBack").onclick = () => back(routes2.parent);
    root.querySelector("#newModel").onclick = () => go(`${routes2.edit}?new=1`);
    return () => {
    };
  }
  function modelConnectionPage(root, kind, ctx) {
    const isChat = kind === "chat";
    const c = isChat ? db.data.ai.chat : db.data.ai.tools;
    const routes2 = modelRoutes(kind);
    const query = ctx && ctx.query ? ctx.query : {};
    const models = c.models || [];
    let existing = query.id ? models.find((m) => m.id === query.id) : null;
    if (!existing && query.new !== "1") existing = models.find((m) => m.id === c.activeId) || models[0] || null;
    const info = existing ? modelKeyInfo(kind, existing.id) : { configured: false, expired: false, days: 0 };
    const draft = {
      model: existing ? existing.model : "",
      baseUrl: existing ? existing.baseUrl : "",
      retention: info.configured ? info.days : existing ? existing.retentionDays : retentionDefault(kind),
      key: ""
    };
    const draw = () => {
      const keyInfo2 = existing ? modelKeyInfo(kind, existing.id) : { configured: false, expired: false, days: 0 };
      const masked = existing ? maskKey(getModelKey(kind, existing.id)) : "";
      const days = keyInfo2.configured ? keyInfo2.days : draft.retention;
      const isCurrent = existing && existing.id === c.activeId;
      root.innerHTML = `<div class="page v2-ai-page v2-persona-page">
      <header class="appbar v2-center-head">
        <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
        <div class="appbar-title grow">\u6A21\u578B\u8BBE\u7F6E</div>
      </header>
      <div class="page-body pad">
        <div class="v2-ai-hero">
          <small>${isChat ? "CHAT MODEL" : "API MODEL"}</small>
          <h2>${esc(draft.model || (existing ? "\u672A\u547D\u540D\u6A21\u578B" : "\u65B0\u589E\u6A21\u578B"))}</h2>
          <p>${isCurrent ? isChat ? "\u5F53\u524D\u804A\u5929\u8F93\u51FA\u6A21\u578B\u3002\u6A21\u578B\u548C\u5BC6\u94A5\u4E0E API \u5165\u53E3\u5171\u7528\uFF0C\u4E0D\u7528\u91CD\u590D\u586B\u5199\u3002" : "\u5F53\u524D API \u5DE5\u5177\u6A21\u578B\u3002\u6A21\u578B\u548C\u5BC6\u94A5\u4E0E\u804A\u5929\u5165\u53E3\u5171\u7528\uFF0C\u4E0D\u7528\u91CD\u590D\u586B\u5199\u3002" : existing ? "\u4FDD\u5B58\u540E\u53EF\u5728\u6A21\u578B\u5217\u8868\u4E2D\u5207\u6362\u4F7F\u7528\u3002\u6A21\u578B\u548C\u5BC6\u94A5\u4E24\u4E2A\u5165\u53E3\u5171\u7528\u3002" : isChat ? "\u4FDD\u5B58\u540E\u5C06\u8BBE\u4E3A\u5F53\u524D\u804A\u5929\u8F93\u51FA\u6A21\u578B\u3002\u6A21\u578B\u548C\u5BC6\u94A5\u4E24\u4E2A\u5165\u53E3\u5171\u7528\u3002" : "\u4FDD\u5B58\u540E\u5C06\u8BBE\u4E3A\u5F53\u524D API \u5DE5\u5177\u6A21\u578B\u3002\u6A21\u578B\u548C\u5BC6\u94A5\u4E24\u4E2A\u5165\u53E3\u5171\u7528\u3002"}</p>
        </div>
        <div class="v2-connection-card">
          <div class="v2-field-head"><span>${isChat ? "\u804A\u5929\u6A21\u578B\u5BC6\u94A5" : "\u5DE5\u5177\u6A21\u578B\u5BC6\u94A5"}</span><span>${keyInfo2.configured ? "\u5DF2\u4FDD\u5B58" : keyInfo2.expired ? "\u5DF2\u8FC7\u671F" : "\u672A\u914D\u7F6E"}</span></div>
          <div class="v2-key-field"><input id="apiKey" type="password" autocomplete="off" value="${esc(draft.key)}" placeholder="${keyInfo2.configured ? masked : "\u586B\u5199 API \u5BC6\u94A5"}"><button id="toggleKey" aria-label="\u663E\u793A\u5BC6\u94A5">${icon("eye")}</button></div>
          ${keyInfo2.configured ? `<button class="v2-key-clear" id="clearKey">\u6E05\u9664\u5DF2\u4FDD\u5B58\u5BC6\u94A5</button>` : ""}
          <button class="v2-connection-row" id="connRetention"><span>\u5BC6\u94A5\u4FDD\u5B58\u65F6\u957F</span><em>${retentionLabel(days)} \u203A</em></button>
          <div class="v2-connection-field"><div class="v2-field-head"><span>\u63A5\u53E3\u5730\u5740</span><span>\u5FC5\u586B</span></div><input class="v2-model-input" id="baseUrl" value="${esc(draft.baseUrl)}" placeholder="https://api.example.com/v1"></div>
          <div class="v2-connection-field"><div class="v2-field-head"><span>\u6A21\u578B ID</span><span>${existing ? "\u5F53\u524D\u9009\u62E9" : "\u5FC5\u586B"}</span></div><input class="v2-model-input" id="modelId" maxlength="80" value="${esc(draft.model)}" placeholder="\u586B\u5199\u670D\u52A1\u5546\u63D0\u4F9B\u7684\u6A21\u578B ID"></div>
        </div>
        <div class="v2-persona-note">\u4FDD\u5B58\u65F6\u957F\u53EA\u51B3\u5B9A\u5F53\u524D\u8BBE\u5907\u4FDD\u7559\u5BC6\u94A5\u7684\u65F6\u95F4\uFF0C\u804A\u5929\u548C API \u4E24\u4E2A\u5165\u53E3\u5171\u7528\u540C\u4E00\u628A\u5BC6\u94A5\u3002\u5BC6\u94A5\u4E0D\u8FDB\u5165\u672C\u5730\u5BFC\u51FA\u548C WebDAV \u5907\u4EFD\u3002</div>
        <button class="v2-connect-test" id="testConnection">${icon("link")} \u6D4B\u8BD5\u8FDE\u63A5</button>
        <div class="v2-test-result" id="testResult" hidden></div>
        <button class="btn green block v2-persona-save" id="saveConnection">${isChat ? "\u4FDD\u5B58\u804A\u5929\u8FDE\u63A5\u8BBE\u7F6E" : "\u4FDD\u5B58 API \u8FDE\u63A5\u8BBE\u7F6E"}</button>
      </div>
    </div>`;
      root.querySelector("#btnBack").onclick = () => back(routes2.list);
      root.querySelector("#toggleKey").onclick = () => {
        const input = root.querySelector("#apiKey");
        input.type = input.type === "password" ? "text" : "password";
      };
      root.querySelector("#apiKey").oninput = (e) => {
        draft.key = e.target.value;
      };
      root.querySelector("#baseUrl").oninput = (e) => {
        draft.baseUrl = e.target.value;
      };
      root.querySelector("#modelId").oninput = (e) => {
        draft.model = e.target.value;
      };
      root.querySelector("#connRetention").onclick = () => openRetentionPicker(kind, draft.retention, (chosen) => {
        draft.retention = chosen;
        if (existing) {
          existing.retentionDays = chosen;
          if (existing.id === c.activeId) c.retentionDays = chosen;
          if (modelKeyInfo(kind, existing.id).configured) setModelKeyRetention(kind, existing.id, chosen);
          save();
        }
        const em = root.querySelector("#connRetention em");
        if (em) em.textContent = retentionLabel(chosen) + " \u203A";
      });
      const clear = root.querySelector("#clearKey");
      if (clear) clear.onclick = async () => {
        if (!await confirmDialog({ title: "\u6E05\u9664\u5BC6\u94A5\uFF1F", text: "\u6E05\u9664\u540E\u9700\u8981\u91CD\u65B0\u586B\u5199\u624D\u80FD\u7EE7\u7EED\u4F7F\u7528\u3002", ok: "\u6E05\u9664", danger: true })) return;
        clearModelKey(kind, existing.id);
        draft.key = "";
        toast("\u5BC6\u94A5\u5DF2\u6E05\u9664", { ic: "trash" });
        if (isChat) refreshAiConfigReminder();
        draw();
      };
      root.querySelector("#testConnection").onclick = async () => {
        const btn = root.querySelector("#testConnection");
        const box = root.querySelector("#testResult");
        const url = root.querySelector("#baseUrl").value.trim();
        const model = root.querySelector("#modelId").value.trim();
        const typed = root.querySelector("#apiKey").value.trim();
        const key = typed || (existing ? getModelKey(kind, existing.id) : "");
        const show = (state, text) => {
          box.hidden = false;
          box.className = "v2-test-result " + state;
          box.innerHTML = `<span>${esc(text)}</span>`;
        };
        if (!url) {
          show("bad", "\u5148\u586B\u5199\u63A5\u53E3\u5730\u5740");
          return;
        }
        if (!model) {
          show("bad", "\u5148\u586B\u5199\u6A21\u578B ID");
          return;
        }
        if (!key) {
          show("bad", "\u5148\u586B\u5199 API \u5BC6\u94A5");
          return;
        }
        const label = btn.innerHTML;
        btn.disabled = true;
        btn.textContent = "\u6D4B\u8BD5\u4E2D\u2026";
        show("pending", "\u6B63\u5728\u8FDE\u63A5\uFF0C\u6700\u591A\u7B49 20 \u79D2\u2026");
        const t0 = Date.now();
        try {
          const r = await chatCompletion({
            baseUrl: url,
            apiKey: key,
            model,
            messages: [{ role: "user", content: "\u8FD9\u662F\u4E00\u6B21\u8FDE\u63A5\u6D4B\u8BD5\uFF0C\u8BF7\u53EA\u56DE\u590D\u4E24\u4E2A\u5B57\u7B26\uFF1Aok" }],
            temperature: 0,
            timeoutMs: 2e4
          });
          const sec = ((Date.now() - t0) / 1e3).toFixed(1);
          const savedKey = existing ? getModelKey(kind, existing.id) : "";
          const dirty = !existing || url !== String(existing.baseUrl || "").trim() || model !== String(existing.model || "").trim() || !!typed && typed !== savedKey;
          show("ok", `\u8FDE\u63A5\u6B63\u5E38 \xB7 \u8017\u65F6 ${sec}s \xB7 \u6A21\u578B\u56DE\u590D\u300C${r.content.slice(0, 30)}\u300D${dirty ? " \xB7 \u8FD8\u6CA1\u4FDD\u5B58\uFF0C\u8BB0\u5F97\u70B9\u4E0B\u9762\u7684\u4FDD\u5B58\u6309\u94AE" : ""}`);
          toast("\u8FDE\u63A5\u6D4B\u8BD5\u901A\u8FC7", { ic: "check" });
        } catch (e) {
          const msg = e && e.message ? e.message : "\u6D4B\u8BD5\u5931\u8D25";
          const detail = e && e.detail ? `\uFF08${String(e.detail).slice(0, 120)}\uFF09` : "";
          show("bad", msg + detail);
          toast("\u8FDE\u63A5\u6D4B\u8BD5\u5931\u8D25", { ic: "info" });
        } finally {
          btn.disabled = false;
          btn.innerHTML = label;
        }
      };
      root.querySelector("#saveConnection").onclick = () => {
        const name = root.querySelector("#modelId").value.trim();
        const url = root.querySelector("#baseUrl").value.trim();
        const key = root.querySelector("#apiKey").value.trim();
        const days2 = draft.retention;
        if (!name) {
          toast("\u586B\u5199\u6A21\u578B ID", { ic: "info" });
          return;
        }
        if (!url) {
          toast("\u586B\u5199\u63A5\u53E3\u5730\u5740", { ic: "info" });
          return;
        }
        const isNew = !existing;
        if (existing) {
          existing.model = name;
          existing.baseUrl = url;
          existing.retentionDays = days2;
        } else {
          existing = { id: uid("m"), model: name, baseUrl: url, retentionDays: days2, createdAt: Date.now() };
          c.models.push(existing);
        }
        if (key) setModelKey(kind, existing.id, key, days2);
        if (isNew || !c.activeId) {
          c.activeId = existing.id;
          activateModel(kind, existing.id);
        } else if (c.activeId === existing.id) {
          activateModel(kind, existing.id);
        } else {
          save();
        }
        toast("\u6A21\u578B\u8BBE\u7F6E\u5DF2\u4FDD\u5B58", { ic: "check" });
        if (isChat) refreshAiConfigReminder();
        back(routes2.list);
      };
    };
    draw();
    return () => {
    };
  }
  function AiModelEditView(root, ctx) {
    return modelConnectionPage(root, "chat", ctx);
  }
  function ApiModelEditView(root, ctx) {
    return modelConnectionPage(root, "tools", ctx);
  }
  function AiModelSelectView(root) {
    return modelListPage(root, "chat");
  }
  function ApiModelSelectView(root) {
    return modelListPage(root, "tools");
  }
  function AiTokenView(root) {
    const chatModel = modelName2(db.data.ai.chat) || "\u672A\u8BBE\u7F6E\u6A21\u578B";
    const toolModel = modelName2(db.data.ai.tools) || "\u672A\u8BBE\u7F6E\u6A21\u578B";
    const usage = db.data.ai.tokenUsage || [];
    const groups = [];
    const seen = /* @__PURE__ */ new Set();
    const addGroup = (kind, model) => {
      const key = kind + "::" + model;
      if (seen.has(key)) return;
      seen.add(key);
      groups.push({ kind, model });
    };
    addGroup("chat", chatModel);
    addGroup("tool", toolModel);
    usage.forEach((x) => addGroup(x.kind === "tool" ? "tool" : "chat", x.model || "\u672A\u77E5\u6A21\u578B"));
    const sum = (list) => list.reduce((a, x) => ({
      input: a.input + (x.input || 0),
      output: a.output + (x.output || 0),
      turns: a.turns + (x.turns || 0)
    }), { input: 0, output: 0, turns: 0 });
    function stats(group) {
      const isTool = group.kind === "tool";
      const list = usage.filter((x) => (isTool ? x.kind === "tool" : x.kind !== "tool") && (x.model || "\u672A\u77E5\u6A21\u578B") === group.model);
      const todayKey = ymd(/* @__PURE__ */ new Date());
      const monthKey = todayKey.slice(0, 7);
      const todayList = list.filter((x) => ymd(new Date(x.at)) === todayKey);
      const monthList = list.filter((x) => ymd(new Date(x.at)).startsWith(monthKey));
      const today = sum(todayList), month = sum(monthList);
      return {
        isTool,
        today,
        month,
        todayTotal: today.input + today.output,
        monthTotal: month.input + month.output,
        monthCount: isTool ? monthList.length : month.turns
      };
    }
    function series(group) {
      const isTool = group.kind === "tool";
      const out = [];
      for (let i = 6; i >= 0; i--) {
        const d = /* @__PURE__ */ new Date();
        d.setDate(d.getDate() - i);
        const key = ymd(d);
        const total = usage.filter((x) => (isTool ? x.kind === "tool" : x.kind !== "tool") && (x.model || "\u672A\u77E5\u6A21\u578B") === group.model && ymd(new Date(x.at)) === key).reduce((a, x) => a + (x.input || 0) + (x.output || 0), 0);
        out.push({ key, label: `${d.getMonth() + 1}/${d.getDate()}`, total });
      }
      return out;
    }
    function tokenBlock(group) {
      const s = stats(group);
      const isTool = s.isTool;
      const days = series(group);
      const max = Math.max(1, ...days.map((x) => x.total));
      return `<div class="v2-token-block">
      <div class="v2-section-label">${isTool ? "API \u6A21\u578B\u5DE5\u5177 Token" : "\u804A\u5929 Token"} <span>\u6A21\u578B\uFF1A${esc(group.model)}</span></div>
      <div class="v2-token-hero">
        <small>${isTool ? "\u4ECA\u65E5 API \u6A21\u578B\u5DE5\u5177 TOKEN" : "\u4ECA\u65E5\u804A\u5929 TOKEN"}</small>
        <div class="v2-token-big">${esc(s.todayTotal.toLocaleString())}</div>
        <div class="v2-token-sub">${esc(fmtDateCN(/* @__PURE__ */ new Date()))} \xB7 ${isTool ? "API \u6A21\u578B\u5DE5\u5177\u8C03\u7528" : "\u4EC5\u804A\u5929\u8F93\u5165\u4E0E\u8F93\u51FA"}</div>
        <div class="v2-token-split"><div><b>${esc(s.today.input.toLocaleString())}</b><span>\u8F93\u5165 Token</span></div><div><b>${esc(s.today.output.toLocaleString())}</b><span>\u8F93\u51FA Token</span></div></div>
      </div>
      <div class="v2-token-numbers">
        <div><b>${esc(s.monthTotal.toLocaleString())}</b><span>${isTool ? "\u672C\u6708\u5DE5\u5177 Token" : "\u672C\u6708\u804A\u5929 Token"}</span></div>
        <div><b>${esc(String(s.monthCount))}</b><span>${isTool ? "\u672C\u6708\u5DE5\u5177\u8C03\u7528" : "\u672C\u6708\u804A\u5929\u8F6E\u6B21"}</span></div>
        <div><b>${esc(s.month.input.toLocaleString())}</b><span>${isTool ? "\u672C\u6708\u5DE5\u5177\u8F93\u5165" : "\u672C\u6708\u804A\u5929\u8F93\u5165"}</span></div>
      </div>
      <div class="v2-card pad">
        <div class="v2-chart-head"><b>${isTool ? "\u8FD1 7 \u5929\u5DE5\u5177\u7528\u91CF" : "\u8FD1 7 \u5929\u804A\u5929\u7528\u91CF"}</b><span>\u5355\u4F4D\uFF1AToken</span></div>
        <div class="v2-bars">${days.map((d) => `<div class="v2-bar-col"><span>${d.total ? esc(String(d.total)) : ""}</span><i style="height:${Math.max(4, Math.round(d.total / max * 100))}%"></i><small>${esc(d.label)}</small></div>`).join("")}</div>
      </div>
    </div>`;
    }
    root.innerHTML = `<div class="page v2-ai-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">Token \u7528\u91CF</div>
    </header>
    <div class="page-body pad">
      <div class="v2-info-box">${icon("info")} \u804A\u5929\u4E0E API \u6A21\u578B\u5DE5\u5177\u5206\u5F00\u7EDF\u8BA1\uFF0C\u4E0D\u5408\u5E76\u603B\u7528\u91CF\uFF1B\u4E0D\u540C\u6A21\u578B\u4E5F\u4F1A\u5404\u81EA\u6210\u5217\u3002</div>
      ${groups.map(tokenBlock).join("")}
      <div class="v2-info-box">${icon("info")} \u6BCF\u4E2A\u533A\u5757\u5404\u81EA\u7D2F\u8BA1\uFF0C\u4E0D\u663E\u793A\u201C\u804A\u5929 + \u5DE5\u5177\u201D\u7684\u5408\u5E76\u603B\u6570\uFF1B\u5B9E\u9645\u8BA1\u8D39\u4EE5\u5404\u81EA\u6A21\u578B\u670D\u52A1\u5546\u8BB0\u5F55\u4E3A\u51C6\u3002</div>
    </div>
  </div>`;
    root.querySelector("#btnBack").onclick = () => back("/home");
    return () => {
    };
  }
  function AiFailuresView(root) {
    const failures = db.data.ai.failures || [];
    root.innerHTML = `<div class="page v2-ai-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">\u5931\u8D25\u8BB0\u5F55</div>
    </header>
    <div class="page-body pad">
      <div class="v2-failure-intro">
        <span class="v2-model-eyebrow"><i></i>\u4EC5\u804A\u5929\u8F93\u51FA</span>
        <h2>\u751F\u6210\u5931\u8D25\u8BB0\u5F55</h2>
        <p>\u6BCF\u6B21\u5931\u8D25\u90FD\u4F1A\u4FDD\u7559\u539F\u56E0\u3001\u53D1\u751F\u65F6\u95F4\u548C\u4E0B\u4E00\u6B65\u5904\u7406\u5EFA\u8BAE\u3002</p>
      </div>
      <div class="v2-failure-section"><b>\u6700\u8FD1\u5931\u8D25</b><span>${failures.length} \u6761</span></div>
      ${failures.length ? failures.map((f) => `<button class="v2-failure-card" data-failure="${esc(f.id)}">
        <div class="v2-failure-head"><span class="v2-failure-ico">${icon("alertCircle")}</span><div><b>${esc(f.reason || "\u751F\u6210\u5931\u8D25")}</b><span>${esc(failureDate(f.at))} \xB7 ${esc(f.model || "\u672A\u8BBE\u7F6E\u6A21\u578B")}</span></div></div>
        <p>${esc(f.detail || "")}</p>
        <div class="v2-failure-link"><span>${failureAction(f)}</span>${icon("right")}</div>
      </button>`).join("") : emptyState({ ic: "checkCircle", title: "\u8FD8\u6CA1\u6709\u5931\u8D25\u8BB0\u5F55", text: "\u804A\u5929\u6B63\u5E38\u8FD0\u884C\u65F6\uFF0C\u8FD9\u91CC\u4F1A\u4FDD\u6301\u7A7A\u767D\u3002" })}
      <div class="v2-persona-note">\u5931\u8D25\u8BB0\u5F55\u53EA\u7528\u4E8E\u804A\u5929\u6392\u969C\uFF1B\u81EA\u52A8\u9020\u5B57\u3001\u6279\u91CF\u5904\u7406\u7684\u9519\u8BEF\u5728\u5B83\u4EEC\u5404\u81EA\u7684\u6D41\u7A0B\u91CC\u5904\u7406\u3002</div>
    </div>
  </div>`;
    root.querySelector("#btnBack").onclick = () => back("/ai-agent");
    root.querySelectorAll("[data-failure]").forEach((b) => b.onclick = () => go("/ai-agent/failures/" + b.dataset.failure));
    return () => {
    };
  }
  function AiFailureView(root, ctx) {
    const f = (db.data.ai.failures || []).find((x) => x.id === ctx.params.id);
    if (!f) {
      root.innerHTML = `<div class="page">${emptyState({ ic: "alert", title: "\u8BB0\u5F55\u4E0D\u89C1\u4E86", text: "\u53EF\u80FD\u5DF2\u7ECF\u88AB\u6E05\u7406\u3002", action: '<button class="btn primary" id="b">\u56DE\u5931\u8D25\u8BB0\u5F55</button>' })}</div>`;
      root.querySelector("#b").onclick = () => back("/ai-agent/failures");
      return () => {
      };
    }
    root.innerHTML = `<div class="page v2-ai-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">\u5931\u8D25\u8BE6\u60C5</div>
    </header>
    <div class="page-body pad">
      <div class="v2-failure-detail ${f.status === "resolved" ? "ok" : ""}">
        <small>${f.status === "resolved" ? "RESOLVED" : "GENERATION FAILED"}</small>
        <h2>${esc(f.reason || "\u751F\u6210\u5931\u8D25")}</h2>
        <p>${esc(f.detail || "")}</p>
      </div>
      <div class="v2-profile-card">
        <div class="v2-profile-row"><span>\u53D1\u751F\u65F6\u95F4</span><span>${esc(failureDate(f.at))}</span></div>
        <div class="v2-profile-row"><span>\u4F7F\u7528\u6A21\u578B</span><span>${esc(f.model || "\u672A\u8BBE\u7F6E")}</span></div>
        <div class="v2-profile-row"><span>\u5931\u8D25\u9636\u6BB5</span><span>${esc(f.stage || "\u804A\u5929\u8F93\u51FA")}</span></div>
        <div class="v2-profile-row long"><span>\u670D\u52A1\u8FD4\u56DE</span><span>${esc(f.detail || "\u2014")}</span></div>
      </div>
      ${f.originalText ? `<div class="v2-info-box">${icon("message")} \u539F\u804A\u5929\u5185\u5BB9\uFF1A${esc(f.originalText)}</div>` : ""}
      <div class="v2-section-label">\u53EF\u4EE5\u600E\u4E48\u5904\u7406 <span>${f.originalText ? "\u539F\u5185\u5BB9\u5DF2\u4FDD\u7559" : "\u5DF2\u4FDD\u7559\u5931\u8D25\u4E0A\u4E0B\u6587"}</span></div>
      <div class="v2-ai-links">
        <div class="v2-scope-row">${icon("refresh")}<span><b>\u4F7F\u7528\u539F\u804A\u5929\u5185\u5BB9\u91CD\u8BD5</b><small>\u4ECD\u4F7F\u7528\u804A\u5929\u6A21\u578B\uFF0C\u4E0D\u8C03\u7528\u5DE5\u5177 API</small></span></div>
        <div class="v2-scope-row">${icon("settings")}<span><b>\u68C0\u67E5\u6A21\u578B\u670D\u52A1\u6216\u5207\u6362\u804A\u5929\u6A21\u578B</b><small>\u5728 AI \u667A\u80FD\u4F53 \u2192 \u6A21\u578B\u4E0E\u8FDE\u63A5\u4E2D\u4FEE\u6539</small></span></div>
        <div class="v2-scope-row">${icon("grid")}<span><b>Token \u662F\u5426\u8BA1\u5165</b><small>\u4EE5\u670D\u52A1\u5546\u8FD4\u56DE\u7ED3\u679C\u4E3A\u51C6</small></span></div>
      </div>
      <div class="v2-failure-footnote">\u91CD\u8BD5\u4ECD\u4F7F\u7528\u804A\u5929\u6A21\u578B\uFF0C\u4E0D\u8C03\u7528\u5DE5\u5177 API\u3002</div>
      <button class="btn primary block" id="retryFailure">${icon("refresh")}\u4F7F\u7528\u539F\u5185\u5BB9\u91CD\u8BD5</button>
      <button class="btn danger block v2-failure-del" id="deleteFailure">\u5220\u9664\u8FD9\u6761\u8BB0\u5F55</button>
    </div>
  </div>`;
    root.querySelector("#btnBack").onclick = () => back("/ai-agent/failures");
    root.querySelector("#deleteFailure").onclick = async () => {
      if (!await confirmDialog({ title: "\u5220\u9664\u8FD9\u6761\u5931\u8D25\u8BB0\u5F55\uFF1F", text: "\u53EA\u5220\u9664\u672C\u5730\u8BB0\u5F55\uFF0C\u4E0D\u5F71\u54CD\u5DF2\u53D1\u9001\u7684\u804A\u5929\u5185\u5BB9\u548C\u6A21\u578B\u670D\u52A1\u3002", ok: "\u786E\u8BA4\u5220\u9664", danger: true })) return;
      db.data.ai.failures = (db.data.ai.failures || []).filter((x) => x.id !== f.id);
      save();
      toast("\u5DF2\u5220\u9664", { ic: "trash" });
      back("/ai-agent/failures");
    };
    root.querySelector("#retryFailure").onclick = () => {
      if (!retryFailure(f.id)) {
        toast("\u8FD9\u6761\u5931\u8D25\u8BB0\u5F55\u65E0\u6CD5\u91CD\u8BD5", { ic: "info" });
        return;
      }
      toast("\u5DF2\u91CD\u65B0\u53D1\u9001\u8BF7\u6C42\uFF0C\u7A0D\u540E\u67E5\u770B\u56DE\u590D", { ic: "refresh" });
      go("/home");
    };
    return () => {
    };
  }
  function AiPersonaView(root) {
    const role = activeRole();
    const cfg = db.data.ai.roles?.[role.id] || (db.data.ai.roles[role.id] = { personaPrompt: `\u4F60\u662F${role.name}\u3002`, temperature: 0.7 });
    const nick = (role.nicknames || []).join(" \xB7 ");
    const memCount = memoriesFor(role.id).length;
    const temp = Number(cfg.temperature ?? 0.7).toFixed(2);
    root.innerHTML = `<div class="page v2-ai-page v2-persona-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">\u4EBA\u8BBE\u8BBE\u7F6E</div>
    </header>
    <div class="page-body pad">
      <div class="v2-profile-hero small">
        ${avatarHtml(role, "xl")}
        <div class="v2-profile-name">${esc(role.name)}</div>
        <div class="v2-profile-sub">${esc(nick || "\u8FD8\u6CA1\u6709\u6DFB\u52A0\u5C0F\u540D / \u7231\u79F0")}</div>
      </div>
      <div class="v2-persona-preview"><b>\u4EBA\u8BBE\u63D0\u793A\u8BCD</b><p>${esc(cfg.personaPrompt || "\u8FD8\u6CA1\u6709\u586B\u5199\u4EBA\u8BBE\u63D0\u793A\u8BCD")}</p></div>
      <div class="v2-section-label">\u804A\u5929\u751F\u6210\u53C2\u6570</div>
      <div class="v2-ai-links">
        <button data-to="/ai-agent/persona/edit">${icon("fileText")}<span><b>\u4EBA\u8BBE\u63D0\u793A\u8BCD</b><small>\u63A7\u5236\u804A\u5929\u4E2D\u7684\u8868\u8FBE\u4E0E\u4EBA\u8BBE\u4E00\u81F4\u6027</small></span><em>${cfg.personaPrompt ? "\u5DF2\u8BBE\u7F6E" : "\u672A\u8BBE\u7F6E"} \u203A</em></button>
        <button data-to="/ai-agent/persona/temperature">${icon("thermo")}<span><b>\u6E29\u5EA6</b><small>\u5F53\u524D\u4E3A\u5E73\u8861\u7A33\u5B9A\u4E0E\u53D1\u6563</small></span><em>${temp} \u203A</em></button>
        <button data-to="/ai-agent/memory">${icon("memoryChip")}<span><b>\u8BB0\u5FC6\u7BA1\u7406</b><small>\u7528\u4E8E\u540E\u7EED\u804A\u5929\u7684\u957F\u671F\u4FE1\u606F</small></span><em>${memCount} \u6761 \u203A</em></button>
      </div>
      <div class="v2-info-box">${icon("sparkles")} \u4EBA\u8BBE\u3001\u6E29\u5EA6\u548C\u8BB0\u5FC6\u53EA\u5F71\u54CD\u804A\u5929\u8F93\u51FA\uFF0C\u4E0D\u5F71\u54CD API \u6A21\u578B\u548C\u5B57\u5361\u5DE5\u5177\u3002</div>
    </div>
  </div>`;
    root.querySelector("#btnBack").onclick = () => back("/ai-agent");
    root.querySelectorAll("[data-to]").forEach((b) => b.onclick = () => go(b.dataset.to));
    return () => {
    };
  }
  function memDate(ms) {
    const d = new Date(ms);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())}`;
  }
  function failureDate(ms) {
    const d = new Date(ms);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function failureAction(f) {
    const r = String(f.reason || "");
    if (r.includes("\u5BC6\u94A5")) return "\u68C0\u67E5\u5BC6\u94A5";
    if (r.includes("\u7F51\u7EDC") || r.includes("\u8D85\u65F6") || r.includes("\u63A5\u53E3")) return "\u68C0\u67E5\u5730\u5740\u4E0E\u7F51\u7EDC";
    return "\u67E5\u770B\u8BE6\u60C5\u4E0E\u91CD\u8BD5";
  }
  function tempWord(v) {
    const n = Number(v);
    if (n < 0.45) return "\u66F4\u7A33\u5B9A";
    if (n < 0.95) return "\u5E73\u8861\u7A33\u5B9A\u4E0E\u53D1\u6563";
    return "\u66F4\u53D1\u6563";
  }
  function AiPersonaEditView(root) {
    const role = activeRole();
    const cfg = db.data.ai.roles?.[role.id] || (db.data.ai.roles[role.id] = { personaPrompt: `\u4F60\u662F${role.name}\u3002`, temperature: 0.7 });
    const nick = (role.nicknames || []).join(" \xB7 ");
    root.innerHTML = `<div class="page v2-ai-page v2-persona-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">\u7F16\u8F91\u4EBA\u8BBE\u63D0\u793A\u8BCD</div>
    </header>
    <div class="page-body pad">
      <div class="v2-persona-prompt-card">
        <div class="v2-field-head"><span>\u4EBA\u8BBE\u63D0\u793A\u8BCD</span><span id="personaCount">${cfg.personaPrompt.length} / 800</span></div>
        <textarea class="v2-persona-textarea" id="personaPrompt" maxlength="800">${esc(cfg.personaPrompt || "")}</textarea>
        <p class="v2-edit-hint">\u7528\u4E8E\u63CF\u8FF0 TA \u5728\u804A\u5929\u4E2D\u7684\u8EAB\u4EFD\u3001\u8868\u8FBE\u65B9\u5F0F\u548C\u56DE\u5E94\u8FB9\u754C\u3002</p>
      </div>
      <div class="v2-section-label">\u5F53\u524D\u5173\u8054\u4FE1\u606F <span>\u6765\u81EA TA \u8D44\u6599</span></div>
      <div class="v2-ai-links">
        <button data-to="/profile/ta">${icon("user")}<span><b>TA \u540D\u79F0</b><small>\u4EBA\u8BBE\u79F0\u547C\u57FA\u7840</small></span><em>${esc(role.name)} \u203A</em></button>
        <button data-to="/profile/ta">${icon("users")}<span><b>\u5C0F\u540D / \u7231\u79F0</b><small>\u5E2E\u52A9 AI \u4FDD\u6301\u79F0\u547C\u4E00\u81F4</small></span><em>${(role.nicknames || []).length} \u4E2A \u203A</em></button>
      </div>
      <div class="v2-persona-note">\u8FD9\u91CC\u4FDD\u5B58\u7684\u662F\u804A\u5929\u4EBA\u8BBE\uFF0C\u4E0D\u4F1A\u81EA\u52A8\u540C\u6B65\u5230 TA \u8D44\u6599\u3002</div>
      <button class="btn green block v2-persona-save" id="savePersona">\u4FDD\u5B58\u4EBA\u8BBE\u63D0\u793A\u8BCD</button>
    </div>
  </div>`;
    root.querySelector("#btnBack").onclick = () => back("/ai-agent/persona");
    root.querySelectorAll("[data-to]").forEach((b) => b.onclick = () => go(b.dataset.to));
    const ta = root.querySelector("#personaPrompt");
    ta.addEventListener("input", () => {
      root.querySelector("#personaCount").textContent = `${ta.value.length} / 800`;
    });
    root.querySelector("#savePersona").onclick = () => {
      cfg.personaPrompt = ta.value.trim();
      save();
      toast("\u4EBA\u8BBE\u5DF2\u4FDD\u5B58", { ic: "check" });
      back("/ai-agent/persona");
    };
    return () => {
    };
  }
  function AiTemperatureView(root) {
    const role = activeRole();
    const cfg = db.data.ai.roles?.[role.id] || (db.data.ai.roles[role.id] = { personaPrompt: `\u4F60\u662F${role.name}\u3002`, temperature: 0.7 });
    root.innerHTML = `<div class="page v2-ai-page v2-persona-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">\u6E29\u5EA6\u8BBE\u7F6E</div>
    </header>
    <div class="page-body pad">
      <div class="v2-temp-hero">
        <strong id="tempBig">${Number(cfg.temperature ?? 0.7).toFixed(2)}</strong>
        <span id="tempDesc">${tempWord(cfg.temperature ?? 0.7)} \xB7 \u5F53\u524D\u804A\u5929\u6E29\u5EA6</span>
        <input type="range" min="0" max="2" step="0.05" value="${Number(cfg.temperature ?? 0.7)}" id="tempRange" class="v2-persona-range">
        <div class="v2-temp-scale"><span>0.0</span><span>0.5</span><span>1.0</span><span>1.5</span><span>2.0</span></div>
      </div>
      <div class="v2-section-label">\u53C2\u8003\u6863\u4F4D <span>\u4ECD\u53EF\u624B\u52A8\u8C03\u6574</span></div>
      <div class="v2-temp-choices">${[["0.20", "\u66F4\u7A33\u5B9A"], ["0.70", "\u8F83\u5747\u8861"], ["1.20", "\u66F4\u53D1\u6563"]].map(([v, n]) => `<button data-temp="${v}" class="${Math.abs(Number(cfg.temperature ?? 0.7) - Number(v)) < 0.01 ? "on" : ""}"><b>${v}</b><span>${n}</span></button>`).join("")}</div>
      <div class="v2-info-box">${icon("sparkles")} \u5B9E\u9645\u8868\u73B0\u56E0\u804A\u5929\u6A21\u578B\u800C\u5F02\uFF0C\u9AD8\u6E29\u901A\u5E38\u66F4\u5177\u53D8\u5316\u3002</div>
      <div class="v2-persona-note">\u6E29\u5EA6\u53EA\u4F5C\u7528\u4E8E\u540E\u7EED\u804A\u5929\u8F93\u51FA\uFF0C\u4E0D\u5F71\u54CD\u5DF2\u751F\u6210\u7684\u5386\u53F2\u6D88\u606F\u3002</div>
      <button class="btn green block v2-persona-save" id="saveTemp">\u4FDD\u5B58\u6E29\u5EA6 \xB7 ${Number(cfg.temperature ?? 0.7).toFixed(2)}</button>
    </div>
  </div>`;
    root.querySelector("#btnBack").onclick = () => back("/ai-agent/persona");
    const range = root.querySelector("#tempRange");
    const big = root.querySelector("#tempBig");
    const desc = root.querySelector("#tempDesc");
    const saveBtn = root.querySelector("#saveTemp");
    const sync = () => {
      const v = Number(range.value);
      big.textContent = v.toFixed(2);
      desc.textContent = `${tempWord(v)} \xB7 \u5F53\u524D\u804A\u5929\u6E29\u5EA6`;
      saveBtn.innerHTML = `${icon("check")} \u4FDD\u5B58\u6E29\u5EA6 \xB7 ${v.toFixed(2)}`;
      root.querySelectorAll("[data-temp]").forEach((b) => b.classList.toggle("on", Math.abs(v - Number(b.dataset.temp)) < 0.01));
    };
    range.addEventListener("input", sync);
    range.addEventListener("click", (e) => {
      const rect = range.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const min = Number(range.min), max = Number(range.max), step = Number(range.step) || 0.01;
      const current2 = Number(range.value);
      if (Math.abs(ratio - (current2 - min) / (max - min)) * rect.width < 14) return;
      let v = min + ratio * (max - min);
      v = Math.min(max, Math.max(min, Math.round((v - min) / step) * step + min));
      range.value = String(v);
      range.dispatchEvent(new Event("input", { bubbles: true }));
    });
    root.querySelectorAll("[data-temp]").forEach((b) => b.onclick = () => {
      range.value = b.dataset.temp;
      sync();
    });
    root.querySelector("#saveTemp").onclick = () => {
      cfg.temperature = Number(range.value);
      save();
      toast("\u6E29\u5EA6\u5DF2\u4FDD\u5B58", { ic: "check" });
      back("/ai-agent/persona");
    };
    return () => {
    };
  }
  function AiMemoryView(root) {
    const role = activeRole();
    let keyword = "";
    root.innerHTML = `<div class="page v2-ai-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">\u8BB0\u5FC6\u7BA1\u7406</div>
    </header>
    <div class="page-body pad">
      <div class="v2-memory-head"><span class="v2-memory-ico">${icon("memoryChip")}</span><div class="v2-memory-title"><b>\u804A\u5929\u8BB0\u5FC6</b><span>\u53EF\u9010\u6761\u4FEE\u6539\u6216\u5220\u9664</span></div><strong id="memCount"></strong></div>
      <div class="v2-board-search" style="padding:0 0 12px"><label class="searchbar">${icon("search")}<input id="memSearch" placeholder="\u641C\u7D22\u8BB0\u5FC6\u5185\u5BB9"></label></div>
      <div class="v2-memory-sub"><span>\u6700\u8FD1\u66F4\u65B0</span><span>\u7528\u4E8E\u540E\u7EED\u804A\u5929</span></div>
      <div id="memList"></div>
      <div class="v2-persona-note">\u5220\u9664\u8BB0\u5FC6\u4E0D\u4F1A\u5220\u9664\u539F\u59CB\u804A\u5929\u8BB0\u5F55\uFF0C\u53EA\u4F1A\u8BA9\u540E\u7EED\u804A\u5929\u4E0D\u518D\u4F7F\u7528\u8BE5\u4FE1\u606F\u3002</div>
    </div>
  </div>`;
    const list = root.querySelector("#memList");
    const draw = () => {
      let arr = memoriesFor(role.id);
      if (keyword.trim()) arr = arr.filter((m) => (m.text || "").toLowerCase().includes(keyword.trim().toLowerCase()));
      root.querySelector("#memCount").textContent = `${arr.length} \u6761`;
      list.innerHTML = arr.length ? arr.map((m) => `<div class="v2-memory-card" data-mem="${esc(m.id)}">
      <div class="v2-memory-top"><span class="v2-memory-type">${esc(m.type || "\u504F\u597D")}</span><span>\u66F4\u65B0\u4E8E ${esc(memDate(m.updatedAt))}</span><button data-mem-edit="${esc(m.id)}" aria-label="\u7F16\u8F91">${icon("edit")}</button><button data-mem-del="${esc(m.id)}" aria-label="\u5220\u9664">${icon("trash")}</button></div>
      <div class="v2-memory-text">${esc(m.text)}</div>
    </div>`).join("") : emptyState({ ic: "database", title: keyword.trim() ? "\u6CA1\u6709\u627E\u5230" : "\u8FD8\u6CA1\u6709\u8BB0\u5FC6", text: keyword.trim() ? "\u6362\u4E2A\u8BCD\u8BD5\u8BD5\u3002" : "AI \u4F1A\u5728\u804A\u5929\u4E2D\u9010\u6E10\u8BB0\u4F4F\u5173\u4E8E\u4F60\u7684\u957F\u671F\u4FE1\u606F\u3002" });
      list.querySelectorAll("[data-mem-edit]").forEach((b) => b.onclick = () => openMemoryEdit(b.dataset.memEdit, draw));
      list.querySelectorAll("[data-mem-del]").forEach((b) => b.onclick = async () => {
        const m = db.data.ai.memories.find((x) => x.id === b.dataset.memDel);
        if (!m) return;
        const d = new Date(m.updatedAt);
        const md = `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`;
        if (!await confirmDialog({
          title: "\u5220\u9664\u8FD9\u6761\u8BB0\u5FC6\uFF1F",
          iconHtml: icon("trash"),
          bodyHtml: `<p class="v2-del-quote">\u201C${esc(m.text)}\u201D</p>
          <div class="v2-del-warning"><b>\u5220\u9664\u540E\u65E0\u6CD5\u6062\u590D</b><p>\u540E\u7EED\u804A\u5929\u5C06\u4E0D\u518D\u4F7F\u7528\u8FD9\u6761\u8BB0\u5FC6\uFF0C\u4F46\u539F\u59CB\u804A\u5929\u8BB0\u5F55\u4E0D\u4F1A\u88AB\u5220\u9664\u3002</p></div>
          <div class="v2-del-meta"><span>\u8BB0\u5FC6\u7C7B\u578B <b>${esc(m.type || "\u504F\u597D")}</b></span><span>\u66F4\u65B0\u4E8E ${md}</span></div>`,
          ok: "\u786E\u8BA4\u5220\u9664",
          danger: true
        })) return;
        deleteMemory(m.id);
        draw();
        toast("\u5DF2\u5220\u9664\u8BB0\u5FC6", { ic: "trash" });
      });
    };
    root.querySelector("#btnBack").onclick = () => back("/ai-agent");
    root.querySelector("#memSearch").addEventListener("input", (e) => {
      keyword = e.target.value;
      draw();
    });
    draw();
    return () => {
    };
  }
  function openMemoryEdit(id, after) {
    const m = db.data.ai.memories.find((x) => x.id === id);
    if (!m) return;
    openSheet({
      title: "\u7F16\u8F91\u8BB0\u5FC6",
      body: `<p class="v2-edit-hint" style="margin:0 0 14px">\u4FDD\u5B58\u540E\u7528\u4E8E\u540E\u7EED\u804A\u5929\u8F93\u51FA</p>
      <div class="v2-edit-field"><div class="v2-field-head"><span>\u8BB0\u5FC6\u7C7B\u578B</span><span id="memTypeLabel">${esc(m.type || "\u504F\u597D")}</span></div><select class="v2-memory-type-select" id="memType">${MEMORY_TYPES.map((t) => `<option ${t === m.type ? "selected" : ""}>${t}</option>`).join("")}</select></div>
      <div class="v2-edit-field"><div class="v2-field-head"><span>\u8BB0\u5FC6\u5185\u5BB9</span><span><span id="memChars">${m.text.length}</span> / 300</span></div><textarea class="v2-memory-textarea" id="memText" maxlength="300">${esc(m.text)}</textarea></div>`,
      footer: `<button class="btn" id="memCancel">\u53D6\u6D88</button><button class="btn green" id="memSave">\u4FDD\u5B58\u4FEE\u6539</button>`,
      onMount(a) {
        const ta = a.body.querySelector("#memText");
        const sel = a.body.querySelector("#memType");
        ta.addEventListener("input", () => {
          a.body.querySelector("#memChars").textContent = ta.value.length;
        });
        sel.addEventListener("change", () => {
          a.body.querySelector("#memTypeLabel").textContent = sel.value;
        });
        a.el.querySelector("#memCancel").onclick = () => a.close();
        a.el.querySelector("#memSave").onclick = () => {
          const text = ta.value.trim();
          if (!text) {
            toast("\u5148\u5199\u70B9\u5185\u5BB9", { ic: "info" });
            return;
          }
          updateMemory(m.id, { type: sel.value, text });
          a.close(() => {
            after && after();
          });
          toast("\u5DF2\u4FDD\u5B58", { ic: "check" });
        };
      }
    });
  }

  // clip-pwa-2.2/js/v2/views/settings-chat.js
  init_ui();
  init_icons();
  init_util();
  var REPLY_OPTIONS = [["1", "1 \u6761"], ["2", "2 \u6761"], ["3", "3 \u6761"], ["random", "\u968F\u673A"]];
  function fmtWait(v) {
    const n = Number(v) || 0;
    if (n < 60) return `${n}\u79D2`;
    if (n < 3600) return `${n % 60 === 0 ? n / 60 : (n / 60).toFixed(1)}\u5206`;
    const h = n / 3600;
    return `${h % 1 === 0 ? h : h.toFixed(1)}\u5C0F\u65F6`;
  }
  function fmtProactiveInterval(v) {
    const n = Math.max(1, Math.round(Number(v) || 1));
    if (n < 60) return `${n}\u79D2`;
    const m = Math.floor(n / 60), s = n % 60;
    return s ? `${m}\u5206${s}\u79D2` : `${m}\u5206\u949F`;
  }
  function dualRange({ key, min, max, value, unit, title, sub, fmt }) {
    const f = fmt === "wait" ? fmtWait : ((v) => String(v));
    const [a, b] = value;
    const unitTag = fmt === "wait" ? "" : ` <span class="v2-range-unit">${esc(unit)}</span>`;
    return `<div class="v2-range-card" data-range="${key}" data-min="${min}" data-max="${max}" data-fmt="${fmt || ""}">
    <div class="v2-range-head"><div><b>${esc(title)}</b><span>${esc(sub)}</span></div><em><span data-vmin>${esc(f(a))}</span>\u2013<span data-vmax>${esc(f(b))}</span>${unitTag} <small data-mode>${a === b ? "\u56FA\u5B9A" : "\u968F\u673A"}</small></em></div>
    <div class="v2-range-values"><span>${esc(f(min))}</span><span>${esc(f(max))}</span></div>
    <div class="v2-range"><input type="range" min="${min}" max="${max}" value="${a}" data-r1><input type="range" min="${min}" max="${max}" value="${b}" data-r2><div class="v2-range-track"></div></div>
  </div>`;
  }
  function ChatSettings(root, ctx) {
    let tab = ["msg", "board", "letter"].includes(ctx.query.tab) ? ctx.query.tab : "msg";
    root.innerHTML = `<div class="page v2-settings-page">
    <header class="appbar">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">\u804A\u5929\u8BBE\u7F6E</div>
      <button class="icon-btn flat" id="btnHelp">${icon("help")}</button>
    </header>
    <div class="v2-settings-tabs"><button data-tab="msg">\u6D88\u606F\u9875</button><button data-tab="board">\u7559\u8A00\u677F</button><button data-tab="letter">\u4FE1\u5C01</button></div>
    <div class="page-body pad" id="settingsBody"></div>
  </div>`;
    const body = root.querySelector("#settingsBody");
    root.querySelector("#btnBack").onclick = () => back("/home");
    root.querySelector("#btnHelp").onclick = () => openSheet({
      title: "\u804A\u5929\u8BBE\u7F6E\u600E\u4E48\u7406\u89E3",
      body: `<div class="v2-help-text">
      <p><b>\u6D88\u606F\u9875</b>\uFF1A\u5373\u65F6\u804A\u5929\u3002\u6BCF\u6761\u7528\u6237\u6D88\u606F\u72EC\u7ACB\u89E6\u53D1\u56DE\u590D\uFF1BAI \u5F00\u542F\u65F6\u56DE\u590D\u6570\u91CF\u3001\u7B49\u5F85\u533A\u95F4\u751F\u6548\uFF0C\u5355\u6761\u5B57\u5361\u6570\u91CF\u4E0D\u751F\u6548\u3002\u5BF9\u65B9\u6BCF\u6761\u6587\u672C\u56DE\u590D\u72EC\u7ACB\u6709 20% \u6982\u7387\u9644\u5E26\u8868\u60C5\u5305\u300120% \u6982\u7387\u9644\u5E26 Emoji\uFF1B\u8868\u60C5\u6DF7\u5165\u5F00\u542F\u65F6 Emoji \u4E0E\u6587\u5B57\u540C\u6761\u53D1\u9001\uFF0C\u5173\u95ED\u5219\u5355\u72EC\u53D1\u9001\u3002\u4E3B\u52A8\u56DE\u590D\u6309\u56FA\u5B9A\u95F4\u9694\u68C0\u67E5\uFF1B\u8BA1\u5212\u65F6\u95F4\u6BB5\u5185\u6BCF\u6B21\u68C0\u67E5 100% \u89E6\u53D1\uFF0C\u4E0D\u5728\u4EFB\u4F55\u8BA1\u5212\u65F6\u95F4\u6BB5\u5185\u65F6\u6BCF\u6B21\u68C0\u67E5\u6709 3% \u6982\u7387\u89E6\u53D1\uFF1B\u4EC5\u53D1\u9001\u7ED9\u5F53\u524D\u5BF9\u8BDD\u89D2\u8272\u3002</p>
      <p><b>\u7559\u8A00\u677F</b>\uFF1A\u6BCF\u5929\u56FA\u5B9A 1 \u6761\uFF0C\u989D\u5916\u8BA1\u5212\u662F\u53EF\u589E\u52A0\u7684\u5F02\u6B65\u7559\u8A00\uFF1B\u6BCF\u6761\u7559\u8A00\u72EC\u7ACB\u62BD\u4E3B\u5B57\u5361\u3002\u5230\u9ED8\u8BA4\u53D1\u9001\u65F6\u95F4\u65F6\uFF0C\u4E5F\u4F1A\u4E3A\u6BCF\u4E2A\u89D2\u8272\u968F\u673A\u5207\u6362\u4E00\u6B21\u5BF9\u65B9\u72B6\u6001\u3002</p>
      <p><b>\u4FE1\u5C01</b>\uFF1A\u5B8C\u6210\u5373\u5BC4\u51FA\uFF1B\u56DE\u4FE1\u7B49\u5F85\u4ECE\u7528\u6237\u5BC4\u51FA\u540E\u5F00\u59CB\uFF1B\u4E3B\u52A8\u5199\u4FE1\u4E0E\u56DE\u4FE1\u7B49\u5F85\u4E92\u4E0D\u66FF\u4EE3\u3002</p>
      <p>\u6ED1\u5757\u7684\u603B\u533A\u95F4\u7531\u7528\u6237\u8BBE\u7F6E\uFF1B\u5F53\u524D\u663E\u793A\u7684\u662F\u533A\u95F4\u5185\u7684\u793A\u4F8B\u503C\u3002</p>
    </div>`
    });
    function draw() {
      root.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
      if (tab === "msg") drawMsg();
      else if (tab === "board") drawBoard();
      else drawLetter();
    }
    function drawMsg() {
      const st = db.data.settings.chat;
      const aiOn = !!db.data.ai.chat.enabled && chatConfigReady().ok;
      body.innerHTML = `<div class="v2-set-card">
        ${toggleRow("\u5F15\u7528\u56DE\u590D", "", st.quote, "quote")}
        ${toggleRow("\u5DF2\u8BFB\u56DE\u6267", "", st.readReceipt, "readReceipt")}
        <div class="v2-sub-choice"><span>\u56DE\u6267\u6837\u5F0F</span><div class="v2-seg"><button data-style="text" class="${st.receiptStyle === "text" ? "on" : ""}">\u6587\u5B57</button><button data-style="icon" class="${st.receiptStyle === "icon" ? "on" : ""}">\u56FE\u5F62</button></div></div>
        ${toggleRow("\u5DF2\u8BFB\u4E0D\u56DE", "", st.readNoReply, "readNoReply")}
        ${toggleRow("\u6B63\u5728\u8F93\u5165", "", st.typing, "typing")}
        ${toggleRow("\u8868\u60C5\u6DF7\u5165\u6D88\u606F", "\u5F00\u542F\u540E\u5BF9\u65B9\u7684\u8868\u60C5\u4F1A\u4E0E\u6587\u5B57\u540C\u6761\u53D1\u9001\uFF1B\u5173\u95ED\u5219\u5355\u72EC\u53D1\u9001", st.emojiMixEnabled !== false, "emojiMixEnabled")}
        ${toggleRow("\u968F\u673A\u6765\u7535", "\u6BCF\u9694\u4E00\u6BB5\u65F6\u95F4\u6709\u6982\u7387\u4E3B\u52A8\u6765\u7535", st.callIncoming !== false, "callIncoming")}
      </div>
      <div class="v2-section-label">\u56DE\u590D\u8282\u594F <span>\u9488\u5BF9\u6BCF\u6B21\u89E6\u53D1</span></div>
      <div class="v2-set-card">
        <div class="v2-choice-row"><div><b>\u6D88\u606F\u56DE\u590D\u6570\u91CF</b></div></div>
        <div class="v2-choice-row" style="margin-top:10px">${REPLY_OPTIONS.map(([v, n]) => `<button class="${String(st.replyCount) === v ? "on" : ""}" data-reply="${v}">${n}</button>`).join("")}</div>
        ${aiOn ? "" : dualRange({ key: "chatCard", min: 1, max: 6, value: [st.cardMin, st.cardMax], unit: "\u6761", title: "\u5355\u6761\u5B57\u5361\u62FC\u63A5\u6570\u91CF", sub: "" })}
        ${dualRange({ key: "chatWait", min: 5, max: 600, value: [st.waitMin, st.waitMax], unit: "\u79D2", title: "\u7B49\u5F85\u901F\u5EA6\u533A\u95F4", sub: "", fmt: "wait" })}
      </div>
      <div class="v2-section-label">\u4E3B\u52A8\u56DE\u590D <span>\u4EC5\u5F53\u524D\u5BF9\u8BDD</span></div>
      <div class="v2-set-card">
        ${toggleRow("\u4E3B\u52A8\u56DE\u590D", "\u5F00\u542F\u540E TA \u4F1A\u6309\u95F4\u9694\u4E3B\u52A8\u53D1\u6D88\u606F", st.proactive, "proactive")}
        <div class="v2-range-card" id="chatProactiveIntervalCard">
          <div class="v2-range-head"><div><b>\u4E3B\u52A8\u56DE\u590D\u95F4\u9694</b><span>\u56FA\u5B9A\u95F4\u9694\uFF0C\u6BCF\u6B21\u5230\u671F\u68C0\u67E5\u4E00\u6B21</span></div><em><span id="chatProactiveIntervalValue">${fmtProactiveInterval(st.proactiveInterval)}</span></em></div>
          <div class="v2-range-values"><span>1\u79D2</span><span>120\u5206\u949F</span></div>
          <div class="v2-range" id="chatProactiveRange"><input type="range" min="1" max="7200" step="1" value="${Math.min(7200, Math.max(1, Number(st.proactiveInterval) || 300))}" aria-label="\u4E3B\u52A8\u56DE\u590D\u95F4\u9694"><div class="v2-range-track"></div></div>
        </div>
        <div class="v2-plan-head"><span>\u5B9A\u65F6\u8BA1\u5212</span><span>${(st.proactivePlans || []).length} / 3</span></div>
        ${(st.proactivePlans || []).length ? st.proactivePlans.map((p, i) => `<button class="v2-plan-row" data-chat-plan="${i}"><span class="v2-plan-main"><b>${esc(p.name || "\u4E3B\u52A8\u56DE\u590D\u8BA1\u5212")}</b><span>${esc(p.start)} \u2013 ${esc(p.end)}</span></span><span class="v2-plan-side"><span class="v2-plan-max">\u6BCF\u5929</span><span>\u6BCF\u6B21\u68C0\u67E5 100%</span></span></button>`).join("") : '<div class="v2-empty-line">\u8FD8\u6CA1\u6709\u8BA1\u5212\u3002\u6BCF\u6B21\u95F4\u9694\u6309 3% \u6982\u7387\u968F\u673A\u89E6\u53D1\uFF1B\u6DFB\u52A0\u8BA1\u5212\u540E\uFF0C\u65F6\u6BB5\u5185\u6BCF\u6B21\u68C0\u67E5 100%\uFF0C\u65F6\u6BB5\u5916\u4ECD\u6309 3% \u6982\u7387\u3002</div>'}
        <button class="v2-add-plan" id="addChatProactivePlan" ${(st.proactivePlans || []).length >= 3 ? "disabled" : ""}>${icon("plus")}\u65B0\u5EFA\u8BA1\u5212</button>
      </div>
      <div class="v2-letter-note">\u8BA1\u5212\u65F6\u95F4\u6BB5\u5185\uFF0C\u6BCF\u6B21\u95F4\u9694\u68C0\u67E5 100% \u89E6\u53D1\uFF1B\u4E0D\u5728\u4EFB\u4F55\u8BA1\u5212\u65F6\u95F4\u6BB5\u5185\u65F6\uFF0C\u6BCF\u6B21\u95F4\u9694\u6709 3% \u6982\u7387\u89E6\u53D1\u3002\u8BA1\u5212\u6309\u5F53\u524D\u5BF9\u8BDD\u89D2\u8272\u53D1\u9001\u3002</div>`;
      bindMsg();
    }
    function bindMsg() {
      const st = db.data.settings.chat;
      body.querySelectorAll("[data-sw]").forEach((b) => b.onclick = () => {
        const k = b.dataset.sw;
        if (!(k in st)) return;
        st[k] = !st[k];
        save();
        b.classList.toggle("on", st[k]);
        if (k === "quote" || k === "readReceipt" || k === "readNoReply" || k === "typing") {
          onSettingsChanged();
        }
        if (k === "callIncoming") refreshCallScheduler();
        if (k === "proactive") refreshChatProactiveJobs();
      });
      body.querySelectorAll("[data-style]").forEach((b) => b.onclick = () => {
        st.receiptStyle = b.dataset.style;
        save();
        body.querySelectorAll("[data-style]").forEach((x) => x.classList.toggle("on", x === b));
      });
      body.querySelectorAll("[data-reply]").forEach((b) => b.onclick = () => {
        st.replyCount = b.dataset.reply;
        save();
        body.querySelectorAll("[data-reply]").forEach((x) => x.classList.toggle("on", x === b));
      });
      bindRange("chatCard", (a, b) => {
        st.cardMin = a;
        st.cardMax = b;
      });
      bindRange("chatWait", (a, b) => {
        st.waitMin = a;
        st.waitMax = b;
      });
      const proactiveRange = body.querySelector('#chatProactiveRange input[type="range"]');
      if (proactiveRange) {
        const label = body.querySelector("#chatProactiveIntervalValue");
        const setValue = (value) => {
          const v = Math.min(7200, Math.max(1, Math.round(Number(value) || 300)));
          proactiveRange.value = String(v);
          st.proactiveInterval = v;
          save();
          if (label) label.textContent = fmtProactiveInterval(v);
        };
        proactiveRange.addEventListener("input", () => setValue(proactiveRange.value));
        proactiveRange.addEventListener("change", () => refreshChatProactiveJobs());
        const wrap = proactiveRange.closest(".v2-range");
        if (wrap) {
          wrap.addEventListener("click", (e) => {
            if (e.target.closest('input[type="range"]')) return;
            const rect = wrap.getBoundingClientRect();
            if (!rect.width) return;
            const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
            setValue(1 + ratio * 7199);
            refreshChatProactiveJobs();
          });
        }
      }
      body.querySelectorAll("[data-chat-plan]").forEach((b) => b.onclick = () => editChatProactivePlan(+b.dataset.chatPlan));
      const add = body.querySelector("#addChatProactivePlan");
      if (add) add.onclick = () => {
        if ((st.proactivePlans || []).length >= 3) return;
        editChatProactivePlan(-1);
      };
    }
    function editChatProactivePlan(index) {
      const st = db.data.settings.chat;
      if (!Array.isArray(st.proactivePlans)) st.proactivePlans = [];
      const existing = index >= 0 ? st.proactivePlans[index] : null;
      const draft = existing ? { ...existing } : { name: "", start: "09:00", end: "10:00" };
      openSheet({
        title: existing ? "\u7F16\u8F91\u4E3B\u52A8\u56DE\u590D\u8BA1\u5212" : "\u65B0\u5EFA\u4E3B\u52A8\u56DE\u590D\u8BA1\u5212",
        body: `<div class="v2-edit-field"><div class="v2-field-head"><span>\u8BA1\u5212\u540D\u79F0</span><span>\u6700\u591A 12 \u5B57</span></div><input class="input" id="chatPlanName" maxlength="12" value="${esc(draft.name)}" placeholder="\u4F8B\u5982\uFF1A\u5348\u95F4\u7A7A\u9699"></div>
        <div class="v2-edit-field"><div class="v2-field-head"><span>\u6BCF\u5929\u65F6\u95F4\u6BB5</span><span>\u65F6\u6BB5\u5185\u6BCF\u6B21\u68C0\u67E5 100%</span></div><div class="v2-time-row"><input type="time" id="chatPlanStart" value="${esc(draft.start)}"><span>\u81F3</span><input type="time" id="chatPlanEnd" value="${esc(draft.end)}"></div></div>
        <p class="v2-edit-hint">\u8BA1\u5212\u65F6\u6BB5\u5185\u6BCF\u6B21\u95F4\u9694\u68C0\u67E5 100%\uFF1B\u4E0D\u5728\u4EFB\u4F55\u8BA1\u5212\u65F6\u6BB5\u5185\u65F6\u6309 3% \u968F\u673A\u89E6\u53D1\u3002\u5B9E\u9645\u89E6\u53D1\u65F6\u523B\u4ECD\u53D7\u4E3B\u52A8\u56DE\u590D\u95F4\u9694\u5F71\u54CD\u3002</p>
        <div class="form-actions" style="display:flex;gap:8px;margin-top:14px">${existing ? '<button class="btn danger" id="chatPlanDel">\u5220\u9664</button>' : '<button class="btn" id="chatPlanCancel">\u53D6\u6D88</button>'}<button class="btn primary" id="chatPlanSave" style="flex:1">${existing ? "\u4FDD\u5B58\u4FEE\u6539" : "\u521B\u5EFA\u8BA1\u5212"}</button></div>`,
        onMount(a) {
          a.body.querySelector("#chatPlanCancel")?.addEventListener("click", () => a.close());
          a.body.querySelector("#chatPlanSave").onclick = () => {
            const name = a.body.querySelector("#chatPlanName").value.trim() || "\u4E3B\u52A8\u56DE\u590D\u8BA1\u5212";
            const start2 = a.body.querySelector("#chatPlanStart").value || "09:00";
            const end = a.body.querySelector("#chatPlanEnd").value || "10:00";
            if (start2 >= end) {
              toast("\u7ED3\u675F\u65F6\u95F4\u8981\u665A\u4E8E\u5F00\u59CB\u65F6\u95F4", { ic: "info" });
              return;
            }
            if (existing) Object.assign(existing, { name, start: start2, end });
            else st.proactivePlans.push({ id: "pp" + Date.now(), name, start: start2, end });
            save();
            a.close(() => {
              refreshChatProactiveJobs();
              drawMsg();
            });
            toast(existing ? "\u8BA1\u5212\u5DF2\u66F4\u65B0" : "\u8BA1\u5212\u5DF2\u6DFB\u52A0", { ic: "check" });
          };
          a.body.querySelector("#chatPlanDel")?.addEventListener("click", async () => {
            if (!await confirmDialog({ title: "\u5220\u9664\u8FD9\u4E2A\u4E3B\u52A8\u56DE\u590D\u8BA1\u5212\uFF1F", text: "\u5220\u9664\u540E\u4E0D\u518D\u6309\u8FD9\u4E2A\u65F6\u6BB5\u53D1\u9001\u3002", ok: "\u5220\u9664", danger: true })) return;
            st.proactivePlans.splice(index, 1);
            save();
            a.close(() => {
              refreshChatProactiveJobs();
              drawMsg();
            });
          });
        }
      });
    }
    function drawBoard() {
      const st = db.data.settings.board;
      body.innerHTML = `<div class="v2-section-label">\u6BCF\u65E5\u7559\u8A00 <span>\u59CB\u7EC8\u4FDD\u7559</span></div>
      <div class="v2-set-card">
        <div class="v2-read-row"><div><b>\u6BCF\u5929 1 \u6761</b></div><span class="tag green">\u9ED8\u8BA4</span></div>
        <div class="v2-read-row"><div><b>\u9ED8\u8BA4\u53D1\u9001\u65F6\u95F4</b></div><input type="time" id="boardDailyTime" value="${esc(st.dailyTime || "21:30")}"></div>
      </div>
      <div class="v2-letter-note">\u6BCF\u5929\u5230\u8FBE\u9ED8\u8BA4\u53D1\u9001\u65F6\u95F4\u65F6\uFF0C\u4E5F\u4F1A\u4ECE\u300C\u5BF9\u65B9\u72B6\u6001\u300D\u91CC\u4E3A\u6BCF\u4E2A\u89D2\u8272\u968F\u673A\u62BD\u4E00\u4E2A\u53EF\u7528\u72B6\u6001\uFF1B\u6CA1\u6709\u53EF\u7528\u72B6\u6001\u65F6\u4FDD\u6301\u539F\u6837\u3002</div>
      <div class="v2-section-label">\u989D\u5916\u4E3B\u52A8\u53D1\u9001 <span>\u6700\u591A 3 \u4E2A\u8BA1\u5212</span></div>
      <div class="v2-set-card">
        ${toggleRow("\u4E3B\u52A8\u53D1\u9001", "\u5728\u6BCF\u65E5\u7559\u8A00\u4E4B\u5916\uFF0C\u6309\u8BA1\u5212\u989D\u5916\u53D1\u9001", st.proactiveExtra, "boardProactiveExtra")}
        <div class="v2-plan-head"><span>\u5B9A\u65F6\u8BA1\u5212</span><span>${st.plans.length} / 3</span></div>
        ${st.plans.length ? st.plans.map((p, i) => `<button class="v2-plan-row" data-plan="${i}"><span class="v2-plan-main"><b>${esc(p.name)}</b><span>${esc(p.start)} \u2013 ${esc(p.end)}</span></span><span class="v2-plan-side"><span class="v2-plan-max">\u6700\u591A ${p.maxCount} \u6761</span><span>\u65F6\u95F4\u6BB5\u5185\u968F\u673A</span></span></button>`).join("") : '<div class="v2-empty-line">\u8FD8\u6CA1\u6709\u8BA1\u5212\u3002\u5F00\u542F\u4E3B\u52A8\u53D1\u9001\u540E\uFF0C\u53EF\u4EE5\u6309\u65F6\u95F4\u6BB5\u589E\u52A0\u7559\u8A00\u3002</div>'}
        <button class="v2-add-plan" id="addPlan" ${st.plans.length >= 3 ? "disabled" : ""}>${icon("plus")}\u65B0\u5EFA\u8BA1\u5212</button>
      </div>
      <div class="v2-section-label">\u5185\u5BB9\u7EC4\u6210 <span>\u6BCF\u6761\u7559\u8A00</span></div>
      <div class="v2-set-card">${dualRange({ key: "boardCard", min: 1, max: 20, value: [st.cardMin, st.cardMax], unit: "\u6761", title: "\u5355\u6761\u5B57\u5361\u62FC\u63A5\u6570\u91CF", sub: "" })}</div>`;
      body.querySelector("#boardDailyTime").onchange = (e) => {
        st.dailyTime = e.target.value || "21:30";
        save();
        onSettingsChanged();
        toast("\u9ED8\u8BA4\u7559\u8A00\u65F6\u95F4\u5DF2\u4FDD\u5B58", { ic: "check" });
      };
      body.querySelectorAll("[data-sw]").forEach((b) => b.onclick = () => {
        st.proactiveExtra = !st.proactiveExtra;
        save();
        b.classList.toggle("on", st.proactiveExtra);
        onSettingsChanged();
        refreshBoardPlanJobs();
        drawBoard();
      });
      body.querySelectorAll("[data-plan]").forEach((b) => b.onclick = () => editPlan(+b.dataset.plan));
      const add = body.querySelector("#addPlan");
      if (add) add.onclick = () => {
        if (st.plans.length >= 3) return;
        editPlan(-1);
      };
      bindRange("boardCard", (a, b) => {
        st.cardMin = a;
        st.cardMax = b;
      });
    }
    function drawLetter() {
      const st = db.data.settings.letter;
      body.innerHTML = `<div class="v2-section-label">\u5BC4\u4FE1\u4E0E\u56DE\u590D <span>\u957F\u671F\u8282\u594F</span></div>
      <div class="v2-set-card">${dualRange({ key: "letterWait", min: 4, max: 24, value: [st.waitMin, st.waitMax], unit: "\u5C0F\u65F6", title: "\u5BC4\u4FE1\u540E\u7684\u56DE\u4FE1\u7B49\u5F85", sub: "" })}</div>
      <div class="v2-section-label">\u4E3B\u52A8\u5199\u4FE1 <span>\u65E0\u9700\u7528\u6237\u5148\u5BC4\u4FE1</span></div>
      <div class="v2-set-card">
        ${toggleRow("\u4E3B\u52A8\u5199\u4FE1", "\u5230\u8FBE\u8BBE\u5B9A\u5468\u671F\u540E\uFF0C\u7CFB\u7EDF\u81EA\u52A8\u5199\u4E00\u5C01", st.proactive, "letterProactive")}
        <div class="v2-choice-row"><div><b>\u5199\u4FE1\u95F4\u9694</b></div></div>
        <div class="v2-choice-row" style="margin-top:10px">${[1, 3, 7, 14, 30].map((d) => `<button class="${Number(st.interval) === d ? "on" : ""}" data-interval="${d}">${d} \u5929</button>`).join("")}</div>
        <div class="v2-info-box">${icon("info")} \u5F53\u524D\u6BCF ${st.interval} \u5929\u89E6\u53D1\u4E00\u5C01\uFF1B\u5BC4\u4FE1\u540E\u7684\u56DE\u4FE1\u7B49\u5F85\u89C4\u5219\u4E0D\u53D7\u5F71\u54CD\u3002</div>
      </div>
      <div class="v2-section-label">\u5185\u5BB9\u7EC4\u6210 <span>\u6BCF\u5C01\u4FE1</span></div>
      <div class="v2-set-card">${dualRange({ key: "letterCard", min: 1, max: 20, value: [st.cardMin, st.cardMax], unit: "\u6761", title: "\u5355\u6761\u5B57\u5361\u62FC\u63A5\u6570\u91CF", sub: "" })}</div>
      <div class="v2-letter-note">\u4FE1\u5C01\u4E0D\u8FFD\u6C42\u5373\u65F6\u56DE\u590D\uFF0C\u7B49\u5F85\u4ECE\u7528\u6237\u5BC4\u51FA\u4FE1\u4EF6\u540E\u5F00\u59CB\u8BA1\u7B97\u3002</div>`;
      body.querySelectorAll("[data-sw]").forEach((b) => b.onclick = () => {
        st.proactive = !st.proactive;
        save();
        b.classList.toggle("on", st.proactive);
        onSettingsChanged();
        refreshLetterProactiveJobs();
        drawLetter();
      });
      body.querySelectorAll("[data-interval]").forEach((b) => b.onclick = () => {
        st.interval = +b.dataset.interval;
        save();
        body.querySelectorAll("[data-interval]").forEach((x) => x.classList.toggle("on", x === b));
        onSettingsChanged();
        refreshLetterProactiveJobs();
      });
      bindRange("letterWait", (a, b) => {
        st.waitMin = a;
        st.waitMax = b;
      });
      bindRange("letterCard", (a, b) => {
        st.cardMin = a;
        st.cardMax = b;
      });
    }
    function bindRange(key, apply) {
      const card = body.querySelector(`[data-range="${key}"]`);
      if (!card) return;
      const r1 = card.querySelector("[data-r1]"), r2 = card.querySelector("[data-r2]");
      const vmin = card.querySelector("[data-vmin]"), vmax = card.querySelector("[data-vmax]"), mode = card.querySelector("[data-mode]");
      const f = card.dataset.fmt === "wait" ? fmtWait : ((v) => String(v));
      const paint = () => {
        let a = +r1.value, b = +r2.value;
        vmin.textContent = f(a);
        vmax.textContent = f(b);
        mode.textContent = a === b ? "\u56FA\u5B9A" : "\u968F\u673A";
      };
      const saveRange = (which) => {
        let a = +r1.value, b = +r2.value;
        if (a > b) {
          if (which === "min") {
            b = a;
            r2.value = b;
          } else {
            a = b;
            r1.value = a;
          }
        }
        paint();
        apply(a, b);
      };
      r1.addEventListener("input", () => {
        saveRange("min");
        save();
      });
      r2.addEventListener("input", () => {
        saveRange("max");
        save();
      });
      const wrap = r1.closest(".v2-range");
      if (wrap) {
        wrap.addEventListener("click", (e) => {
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
            r1.dispatchEvent(new Event("input", { bubbles: true }));
          } else {
            r2.value = String(Math.max(v, a));
            r2.dispatchEvent(new Event("input", { bubbles: true }));
          }
        });
      }
      paint();
    }
    function editPlan(index) {
      const st = db.data.settings.board;
      const existing = index >= 0 ? st.plans[index] : null;
      const draft = existing ? { ...existing } : { name: "", start: "09:00", end: "10:00", maxCount: 1 };
      const api = openSheet({
        title: existing ? "\u7F16\u8F91\u5B9A\u65F6\u8BA1\u5212" : "\u65B0\u5EFA\u5B9A\u65F6\u8BA1\u5212",
        body: `<div class="v2-edit-field"><div class="v2-field-head"><span>\u8BA1\u5212\u540D\u79F0</span><span>\u6700\u591A 12 \u5B57</span></div><input class="input" id="planName" maxlength="12" value="${esc(draft.name)}" placeholder="\u4F8B\u5982\uFF1A\u5348\u95F4\u7A7A\u9699"></div>
        <div class="v2-edit-field"><div class="v2-field-head"><span>\u53D1\u9001\u65F6\u95F4\u6BB5</span><span>\u8BE5\u65F6\u95F4\u6BB5\u5185\u968F\u673A\u53D1\u9001</span></div><div class="v2-time-row"><input type="time" id="planStart" value="${esc(draft.start)}"><span>\u81F3</span><input type="time" id="planEnd" value="${esc(draft.end)}"></div></div>
        <div class="v2-edit-field"><div class="v2-field-head"><span>\u5141\u8BB8\u53D1\u9001\u6761\u6570</span><span>\u6700\u591A\u4E0D\u8D85\u8FC7\u6240\u9009\u6761\u6570</span></div><div class="v2-choice-row" id="planCounts">${[1, 2, 3].map((n) => `<button class="${draft.maxCount === n ? "on" : ""}" data-n="${n}">${n} \u6761</button>`).join("")}</div></div>
        <p class="v2-edit-hint">\u6BCF\u5929\u5728\u8BE5\u65F6\u95F4\u6BB5\u5185\u968F\u673A\u53D1\u9001\uFF1B\u5B9E\u9645\u53D1\u9001\u53EF\u5C11\u4E8E\u4E0A\u9650\u3002</p>
        <div class="form-actions" style="display:flex;gap:8px;margin-top:14px">${existing ? '<button class="btn danger" id="planDel">\u5220\u9664</button>' : '<button class="btn" id="planCancel">\u53D6\u6D88</button>'}<button class="btn primary" id="planSave" style="flex:1">${existing ? "\u4FDD\u5B58\u4FEE\u6539" : "\u521B\u5EFA\u8BA1\u5212"}</button></div>`,
        onMount(a) {
          let count = draft.maxCount;
          a.body.querySelectorAll("[data-n]").forEach((b) => b.onclick = () => {
            count = +b.dataset.n;
            a.body.querySelectorAll("[data-n]").forEach((x) => x.classList.toggle("on", x === b));
          });
          a.body.querySelector("#planCancel")?.addEventListener("click", () => a.close());
          a.body.querySelector("#planSave").onclick = () => {
            const name = a.body.querySelector("#planName").value.trim() || "\u65B0\u8BA1\u5212";
            const start2 = a.body.querySelector("#planStart").value || "09:00";
            const end = a.body.querySelector("#planEnd").value || "10:00";
            if (start2 >= end) {
              toast("\u7ED3\u675F\u65F6\u95F4\u8981\u665A\u4E8E\u5F00\u59CB\u65F6\u95F4", { ic: "info" });
              return;
            }
            if (existing) Object.assign(existing, { name, start: start2, end, maxCount: count });
            else st.plans.push({ id: "p" + Date.now(), name, start: start2, end, maxCount: count });
            save();
            a.close(() => {
              onSettingsChanged();
              refreshBoardPlanJobs();
              drawBoard();
            });
            toast(existing ? "\u8BA1\u5212\u5DF2\u66F4\u65B0" : "\u8BA1\u5212\u5DF2\u6DFB\u52A0", { ic: "check" });
          };
          a.body.querySelector("#planDel")?.addEventListener("click", async () => {
            if (!await confirmDialog({ title: "\u5220\u9664\u8FD9\u4E2A\u8BA1\u5212\uFF1F", text: "\u5220\u9664\u540E\u4E0D\u518D\u6309\u8FD9\u4E2A\u65F6\u6BB5\u53D1\u9001\u3002", ok: "\u5220\u9664", danger: true })) return;
            st.plans.splice(index, 1);
            save();
            a.close(() => {
              onSettingsChanged();
              refreshBoardPlanJobs();
              drawBoard();
            });
          });
        }
      });
      return api;
    }
    function toggleRow(title, sub, on, key) {
      return `<div class="v2-set-row"><div><b>${esc(title)}</b><span>${esc(sub)}</span></div><button class="switch ${on ? "on" : ""}" data-sw="${key}"></button></div>`;
    }
    root.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => {
      tab = b.dataset.tab;
      draw();
    });
    draw();
    return () => {
    };
  }

  // clip-pwa-2.2/js/v2/views/settings-data.js
  init_ui();
  init_icons();
  init_util();
  function DataSettings(root) {
    root.innerHTML = `<div class="page v2-data-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">\u6570\u636E\u8BBE\u7F6E</div>
    </header>
    <div class="page-body pad">
      <div class="v2-data-hero">
        <small>YOUR DATA</small>
        <h2>\u672C\u5730\u6570\u636E\u4E0E\u5907\u4EFD</h2>
        <p>\u5BFC\u5165\u3001\u5BFC\u51FA\u548C\u5907\u4EFD\u7684\u5BF9\u8C61\u662F\u4F60\u7684\u804A\u5929\u4E0E\u7528\u6237\u5185\u5BB9\uFF0C\u5305\u542B\u804A\u5929\u3001\u4FE1\u5C01\u3001\u7559\u8A00\u3001\u6536\u85CF\uFF0C\u4EE5\u53CA\u89D2\u8272\u4E0E\u5B57\u5361\u3001\u5BF9\u65B9\u72B6\u6001\u3001AI \u914D\u7F6E\u4E0E\u8BB0\u5FC6\u3001\u4E3B\u52A8\u56DE\u590D\u8BA1\u5212\u3001\u901A\u8BDD\u5E03\u5C40\u548C\u5404\u7C7B\u8BBE\u7F6E\u3002\u672C\u5730\u6570\u636E\u4FDD\u5B58\u5728\u6D4F\u89C8\u5668 IndexedDB \u4E2D\uFF1BAI \u5BC6\u94A5\u548C WebDAV \u5BC6\u7801\u4E0D\u4F1A\u5199\u5165\u5907\u4EFD\u3002</p>
        <div class="v2-data-stats"><div><b>${esc(fmtBytes(storageUsed()))}</b><span>\u5F53\u524D\u672C\u5730\u6570\u636E</span></div><div><b>${esc(lastBackupLabel())}</b><span>\u6700\u8FD1\u6210\u529F\u5907\u4EFD</span></div></div>
      </div>
      <div class="v2-section-label">\u672C\u5730\u5BFC\u5165\u5BFC\u51FA</div>
      <div class="v2-ai-links">
        <button id="localExport">${icon("download")}<span><b>\u672C\u5730\u5BFC\u51FA</b><small>\u751F\u6210\u5305\u542B\u7528\u6237\u6570\u636E\u7684\u672C\u5730\u5907\u4EFD\u5305</small></span><em>\u203A</em></button>
        <button id="localImport">${icon("upload")}<span><b>\u672C\u5730\u5BFC\u5165</b><small>\u4ECE\u53EF\u4FE1\u7684\u5907\u4EFD\u6587\u4EF6\u6062\u590D\u5185\u5BB9</small></span><em>\u203A</em></button>
      </div>
      <div class="v2-section-label">WebDAV \u5907\u4EFD</div>
      <div class="v2-ai-links">
        <button id="webdavSettings">${icon("cloud")}<span><b>WebDAV \u8BBE\u7F6E</b><small>\u670D\u52A1\u5668\u3001\u8D26\u53F7\u4E0E\u8FDC\u7A0B\u76EE\u5F55</small></span><em>${db.data.settings.data.webdav?.url ? "\u5DF2\u8BBE\u7F6E \u203A" : "\u672A\u8BBE\u7F6E \u203A"}</em></button>
        <button id="backupRecords">${icon("fileText")}<span><b>\u5907\u4EFD\u8BB0\u5F55</b><small>\u67E5\u770B\u624B\u52A8\u5907\u4EFD\u7ED3\u679C\u4E0E\u6587\u4EF6</small></span><em>${(db.data.settings.data.backupRecords || []).length} \u6B21 \u203A</em></button>
      </div>
      <div class="v2-section-label">\u63D0\u9192</div>
      <div class="v2-ai-links">
        <button id="backupReminder">${icon("bell")}<span><b>\u5907\u4EFD\u63D0\u9192</b><small>\u6309\u8BBE\u5B9A\u5468\u671F\u63D0\u9192\u4F60\u68C0\u67E5\u5907\u4EFD</small></span><em>${esc(reminderLabel())} \u203A</em></button>
      </div>
    </div>
  </div>`;
    root.querySelector("#btnBack").onclick = () => back("/home");
    root.querySelector("#localExport").onclick = () => go("/settings/data/export");
    root.querySelector("#localImport").onclick = beginLocalImport;
    root.querySelector("#webdavSettings").onclick = () => go("/settings/data/webdav");
    root.querySelector("#backupRecords").onclick = () => go("/settings/data/records");
    root.querySelector("#backupReminder").onclick = () => go("/settings/data/reminder");
    return () => {
    };
  }
  function lastBackupLabel() {
    const s = db.data.settings;
    const rec = (s.data.backupRecords || []).find((r) => r.status === "ok");
    if (rec?.at) return fmtDateCN(new Date(rec.at));
    return s.sidebar.lastBackupAt ? fmtDateCN(new Date(s.sidebar.lastBackupAt)) : "\u8FD8\u6CA1\u6709";
  }
  function reminderLabel() {
    const r = db.data.settings.data.reminder || {};
    if (!r.on) return "\u5F53\u524D\u5173\u95ED";
    if (r.freq === "daily") return `\u6BCF\u5929 ${r.time || "20:00"}`;
    if (r.freq === "monthly") return `\u6BCF\u6708 ${r.day || 1} \u65E5 ${r.time || "20:00"}`;
    return `\u6BCF\u5468${["\u65E5", "\u4E00", "\u4E8C", "\u4E09", "\u56DB", "\u4E94", "\u516D"][r.day || 0]} ${r.time || "20:00"}`;
  }
  function slashDateTime(ms) {
    const d = new Date(ms);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function clockLabel(ms) {
    const d = new Date(ms);
    const p = (n) => String(n).padStart(2, "0");
    return `${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  var pendingImport = null;
  function beginLocalImport() {
    pendingImport = null;
    const inp = document.createElement("input");
    inp.type = "file";
    inp.accept = ".json,.zip,application/json,application/zip,application/x-zip-compressed";
    inp.onchange = async () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      try {
        const obj = await loadImportFile(f);
        pendingImport = { obj, fileName: f.name, size: f.size };
        go("/settings/data/import");
      } catch (e) {
        toast(e.message || "\u6587\u4EF6\u8BFB\u53D6\u5931\u8D25", { ic: "alert" });
      }
    };
    inp.click();
  }
  function DataImportView(root) {
    if (!pendingImport) {
      root.innerHTML = `<div class="page v2-persona-page">
      <header class="appbar v2-center-head">
        <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
        <div class="appbar-title grow">\u672C\u5730\u5BFC\u5165</div>
      </header>
      <div class="page-body pad">
        <div class="v2-model-select-intro">
          <span class="v2-model-eyebrow"><i></i>\u672C\u5730\u5BFC\u5165\u5BFC\u51FA</span>
          <h2>\u5BFC\u5165\u5907\u4EFD\u6587\u4EF6</h2>
          <p>\u5148\u68C0\u67E5\u6587\u4EF6\u5185\u5BB9\uFF0C\u786E\u8BA4\u540E\u624D\u4F1A\u5199\u5165\u672C\u5730\u6570\u636E\u3002</p>
        </div>
        <button class="btn primary block" id="chooseImport">${icon("upload")}\u9009\u62E9\u5907\u4EFD\u6587\u4EF6</button>
      </div>
    </div>`;
      root.querySelector("#btnBack").onclick = () => back("/settings/data");
      root.querySelector("#chooseImport").onclick = beginLocalImport;
      return () => {
      };
    }
    const { obj, fileName, size } = pendingImport;
    const src = obj.data || obj;
    const counts = {
      chat: (src.messages || []).length,
      letter: (src.letters || []).length,
      board: (src.board?.entries || []).length,
      collection: (src.collections || []).length,
      meta: src.meta || src.profile || src.settings ? 1 : 0
    };
    const units = { chat: "\u6761", letter: "\u5C01", board: "\u6761", collection: "\u6761", meta: "\u4EFD" };
    const identified = SCOPES.filter(([k]) => counts[k] > 0).length;
    const at = obj.exportedAt ? Date.parse(obj.exportedAt) : src.meta?.createdAt || 0;
    let mode = "merge";
    const draw = () => {
      root.innerHTML = `<div class="page v2-persona-page">
      <header class="appbar v2-center-head">
        <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
        <div class="appbar-title grow">\u672C\u5730\u5BFC\u5165</div>
      </header>
      <div class="page-body pad">
        <div class="v2-model-select-intro">
          <span class="v2-model-eyebrow"><i></i>\u672C\u5730\u5BFC\u5165\u5BFC\u51FA</span>
          <h2>\u5BFC\u5165\u5907\u4EFD\u6587\u4EF6</h2>
          <p>\u5148\u68C0\u67E5\u6587\u4EF6\u5185\u5BB9\uFF0C\u786E\u8BA4\u540E\u624D\u4F1A\u5199\u5165\u672C\u5730\u6570\u636E\u3002</p>
        </div>
        <div class="v2-import-file">${icon("fileText")}<div><b>${esc(fileName)}</b><span>\u5DF2\u8BC6\u522B ${identified} \u7C7B\u6570\u636E${at ? ` \xB7 \u5907\u4EFD\u4E8E ${esc(slashDateTime(at))}` : ""}</span></div><em>${esc(fmtBytes(size || 0))}</em></div>
        <div class="v2-section-label">\u6587\u4EF6\u5185\u5BB9 <span>\u7B49\u5F85\u786E\u8BA4</span></div>
        <div class="v2-export-card">${SCOPES.map(([k, name]) => `<div class="v2-export-row on"><span class="v2-export-check">${icon("check")}</span><span class="v2-export-name">${name}</span><em>${counts[k]} ${units[k]}</em></div>`).join("")}</div>
        <div class="v2-import-mode">
          <span>\u5BFC\u5165\u65B9\u5F0F</span>
          <div class="v2-seg"><button data-import-mode="merge" class="${mode === "merge" ? "on" : ""}">\u5408\u5E76\u5230\u73B0\u6709\u6570\u636E</button><button data-import-mode="overwrite" class="${mode === "overwrite" ? "on" : ""}">\u8986\u76D6\u73B0\u6709\u6570\u636E</button></div>
        </div>
        <div class="v2-export-footnote">\u4E0B\u4E00\u6B65\u4ECD\u4F1A\u8981\u6C42\u4F60\u518D\u6B21\u786E\u8BA4</div>
        <button class="btn primary block" id="checkImport" style="margin-top:auto;flex:none">${icon("upload")}\u68C0\u67E5\u5E76\u7EE7\u7EED</button>
      </div>
    </div>`;
      root.querySelector("#btnBack").onclick = () => back("/settings/data");
      root.querySelectorAll("[data-import-mode]").forEach((b) => b.onclick = () => {
        mode = b.dataset.importMode;
        draw();
      });
      root.querySelector("#checkImport").onclick = async () => {
        const ok = await confirmDialog({
          title: "\u5BFC\u5165\u8FD9\u4EFD\u5907\u4EFD\uFF1F",
          iconHtml: icon("upload"),
          bodyHtml: `<p>\u5907\u4EFD\u5305\u4E2D\u7684\u804A\u5929\u6D88\u606F\u3001\u4FE1\u5C01\u3001\u7559\u8A00\u3001\u6536\u85CF\u548C\u8D44\u6599\u8BBE\u7F6E\u5C06\u5199\u5165\u5F53\u524D\u672C\u5730\u6570\u636E\u3002\u8D44\u6599\u4E0E\u8BBE\u7F6E\u5305\u542B\u89D2\u8272\u3001\u5B57\u5361\u5E93\u3001AI\u3001\u5BF9\u65B9\u72B6\u6001\u3001\u4E3B\u52A8\u56DE\u590D\u3001\u901A\u8BDD\u5E03\u5C40\u7B49\uFF1BAI \u5BC6\u94A5\u548C WebDAV \u5BC6\u7801\u4E0D\u5728\u5907\u4EFD\u4E2D\u3002</p>
          <div class="v2-import-warning"><b>\u5EFA\u8BAE\u5148\u5BFC\u51FA\u5F53\u524D\u6570\u636E</b><p>\u5BFC\u5165\u4F1A\u6539\u53D8\u73B0\u6709\u672C\u5730\u5185\u5BB9\u3002\u7EE7\u7EED\u524D\uFF0C\u8BF7\u786E\u8BA4\u6587\u4EF6\u6765\u6E90\u53EF\u4FE1\uFF0C\u5E76\u5DF2\u7ECF\u5907\u4EFD\u9700\u8981\u4FDD\u7559\u7684\u6570\u636E\u3002</p></div>
          <div class="v2-import-meta"><span>\u6587\u4EF6\u5927\u5C0F <b>${esc(fmtBytes(size || 0))}</b></span><span>${identified} \u7C7B\u7528\u6237\u6570\u636E</span></div>`,
          ok: "\u786E\u8BA4\u5BFC\u5165",
          cancel: "\u53D6\u6D88"
        });
        if (!ok) return;
        try {
          importData(obj, mode);
          await flushSave();
          pendingImport = null;
          toast("\u5BFC\u5165\u5B8C\u6210\uFF0C\u6B63\u5728\u91CD\u65B0\u8F7D\u5165", { ic: "checkCircle" });
          setTimeout(() => location.reload(), 500);
        } catch (e) {
          toast(e.message || "\u5BFC\u5165\u5931\u8D25", { ic: "alert" });
        }
      };
    };
    draw();
    return () => {
    };
  }
  function DataExportView(root) {
    const metaCount = 1;
    const counts = {
      chat: (db.data.messages || []).length,
      letter: (db.data.letters || []).length,
      board: (db.data.board?.entries || []).length,
      collection: (db.data.collections || []).length,
      meta: metaCount
    };
    const units = { chat: "\u6761", letter: "\u5C01", board: "\u6761", collection: "\u6761", meta: "\u4EFD" };
    let scopes = (db.data.settings.data.scopes || SCOPES.map((s) => s[0])).filter((k) => SCOPES.some((s) => s[0] === k));
    if (!scopes.length) scopes = SCOPES.map((s) => s[0]);
    const draw = () => {
      root.innerHTML = `<div class="page v2-persona-page">
      <header class="appbar v2-center-head">
        <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
        <div class="appbar-title grow">\u672C\u5730\u5BFC\u51FA</div>
      </header>
      <div class="page-body pad">
        <div class="v2-model-select-intro">
          <span class="v2-model-eyebrow"><i></i>\u672C\u5730\u5BFC\u5165\u5BFC\u51FA</span>
          <h2>\u5BFC\u51FA\u7528\u6237\u6570\u636E</h2>
          <p>\u9009\u62E9\u8981\u5305\u542B\u5728\u672C\u5730\u5907\u4EFD\u5305\u91CC\u7684\u5185\u5BB9\u3002</p>
        </div>
        <div class="v2-section-label">\u5BFC\u51FA\u8303\u56F4 <span>\u5DF2\u9009 ${scopes.length} \u7C7B</span></div>
        <div class="v2-export-card">${SCOPES.map(([k, name]) => {
        const on = scopes.includes(k);
        return `<button class="v2-export-row ${on ? "on" : ""}" data-scope="${k}">
            <span class="v2-export-check">${on ? icon("check") : ""}</span>
            <span class="v2-export-name">${name}</span>
            <em>${counts[k]} ${units[k]}</em>
          </button>`;
      }).join("")}</div>
        <div class="v2-export-bundle">${icon("fileText")}<div><b>\u5939\u5B50\u672C\u5730\u5907\u4EFD\u5305</b><p>\u5305\u542B\u4E0A\u8FF0 ${scopes.length} \u7C7B\u6570\u636E\uFF0C\u751F\u6210\u540E\u53EF\u81EA\u884C\u4FDD\u5B58\u6216\u8F6C\u79FB\u3002</p></div></div>
        <div class="v2-export-footnote">\u751F\u6210\u6587\u4EF6\u540E\u7531\u4F60\u81EA\u884C\u4FDD\u5B58\u3002\u8D44\u6599\u3001\u5B57\u5361\u4E0E\u8BBE\u7F6E\u5305\u542B\u89D2\u8272\u3001\u5B57\u5361\u5E93\u3001AI \u914D\u7F6E\u4E0E\u8BB0\u5FC6\u3001\u5BF9\u65B9\u72B6\u6001\u3001\u4E3B\u52A8\u56DE\u590D\u8BA1\u5212\u3001\u901A\u8BDD\u5E03\u5C40\u7B49\uFF1BAI \u5BC6\u94A5\u548C WebDAV \u5BC6\u7801\u4E0D\u8FDB\u5165\u5907\u4EFD\u3002</div>
        <button class="btn green block v2-persona-save" id="doExport">\u751F\u6210\u672C\u5730\u5907\u4EFD\u5305</button>
      </div>
    </div>`;
      root.querySelector("#btnBack").onclick = () => back("/settings/data");
      root.querySelectorAll("[data-scope]").forEach((b) => b.onclick = () => {
        const k = b.dataset.scope;
        if (scopes.includes(k)) scopes = scopes.filter((x) => x !== k);
        else scopes.push(k);
        draw();
      });
      root.querySelector("#doExport").onclick = () => {
        if (!scopes.length) {
          toast("\u81F3\u5C11\u9009\u62E9\u4E00\u7C7B\u5185\u5BB9", { ic: "info" });
          return;
        }
        db.data.settings.data.scopes = scopes.slice();
        save();
        exportSnapshotFile(scopes);
      };
    };
    draw();
    return () => {
    };
  }
  async function probeWebdav(url, user, pass) {
    const controller = new AbortController();
    const timer2 = setTimeout(() => controller.abort(), 9e3);
    try {
      const auth = "Basic " + btoa(unescape(encodeURIComponent(`${user || ""}:${pass || ""}`)));
      const res = await fetch(url, {
        method: "PROPFIND",
        headers: { Depth: "0", Authorization: auth },
        signal: controller.signal
      });
      if (res.status === 401 || res.status === 403) throw new Error("\u8D26\u53F7\u6216\u5BC6\u7801\u4E0D\u6B63\u786E");
      if (res.status === 404) throw new Error("\u5730\u5740\u6216\u8FDC\u7A0B\u76EE\u5F55\u4E0D\u5B58\u5728");
      if (!res.ok && res.status !== 405 && res.status !== 501) throw new Error(`\u670D\u52A1\u5668\u8FD4\u56DE HTTP ${res.status}`);
    } catch (e) {
      if (e && e.name === "AbortError") throw new Error("\u8FDE\u63A5\u8D85\u65F6");
      if (e && /Failed to fetch|NetworkError|fetch/i.test(e.message || "")) throw new Error("\u7F51\u7EDC\u8FDE\u63A5\u5931\u8D25\uFF0C\u6216\u670D\u52A1\u4E0D\u5141\u8BB8\u8DE8\u57DF\u8BF7\u6C42");
      throw e;
    } finally {
      clearTimeout(timer2);
    }
  }
  function WebdavSettingsView(root) {
    const w = db.data.settings.data.webdav || { url: "", user: "", path: "/Clip/" };
    const pass = getWebdavPass();
    let lastTest = {
      at: w.lastTestAt || 0,
      ok: !!w.lastTestOk,
      message: w.lastTestMessage || "",
      url: w.lastTestUrl || "",
      user: w.lastTestUser || ""
    };
    if (!(lastTest.at && lastTest.url === (w.url || "") && lastTest.user === (w.user || ""))) {
      lastTest = { at: 0, ok: false, message: "", url: "", user: "" };
    }
    let testing = false;
    const testHtml = () => {
      if (testing) return `<span class="v2-webdav-dot"></span><div><b>\u6B63\u5728\u6D4B\u8BD5\u8FDE\u63A5\u2026</b><span>\u8BF7\u7A0D\u5019</span></div><em>\u6D4B\u8BD5\u4E2D</em>`;
      if (lastTest.at) {
        return `<span class="v2-webdav-dot"></span><div><b>${lastTest.ok ? "\u8FDE\u63A5\u6D4B\u8BD5\u53EF\u7528" : "\u8FDE\u63A5\u6D4B\u8BD5\u4E0D\u53EF\u7528"}</b><span>${esc(lastTest.message || (lastTest.ok ? "\u670D\u52A1\u5668\u5DF2\u54CD\u5E94" : "\u8BF7\u68C0\u67E5\u5730\u5740\u3001\u8D26\u53F7\u6216\u7F51\u7EDC"))}</span></div><em>${clockLabel(lastTest.at)} \u6D4B\u8BD5</em>`;
      }
      return `<span class="v2-webdav-dot"></span><div><b>\u8FDE\u63A5\u6D4B\u8BD5</b><span>\u70B9\u51FB\u6D4B\u8BD5\u670D\u52A1\u5668\u8FDE\u63A5</span></div><em>\u6D4B\u8BD5</em>`;
    };
    const renderTest = () => {
      const el = root.querySelector("#webdavTest");
      if (!el) return;
      el.className = `v2-webdav-test ${lastTest.at ? lastTest.ok ? "ok" : "err" : ""}`;
      el.innerHTML = testHtml();
    };
    root.innerHTML = `<div class="page v2-persona-page">
    <header class="appbar v2-center-head">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">WebDAV \u8BBE\u7F6E</div>
    </header>
    <div class="page-body pad">
      <div class="v2-webdav-card">
        <div class="v2-edit-field"><div class="v2-field-head"><span>WebDAV \u5730\u5740</span><span>\u5FC5\u586B</span></div><input class="v2-model-input" id="wUrl" value="${esc(w.url || "")}" placeholder="https://dav.example.com/remote.php"></div>
        <div class="v2-edit-field"><div class="v2-field-head"><span>\u8D26\u53F7</span><span>\u5FC5\u586B</span></div><input class="v2-model-input" id="wUser" value="${esc(w.user || "")}" placeholder="username"></div>
        <div class="v2-edit-field"><div class="v2-field-head"><span>\u5BC6\u7801</span><span>\u63A9\u7801\u663E\u793A</span></div><div class="v2-key-field"><input id="wPass" type="password" autocomplete="off" placeholder="${pass ? "\u5DF2\u4FDD\u5B58\uFF0C\u7559\u7A7A\u4E0D\u4FEE\u6539" : "\u586B\u5199 WebDAV \u5BC6\u7801"}"><button id="togglePass" aria-label="\u663E\u793A\u5BC6\u7801">${icon("eye")}</button></div></div>
        <div class="v2-edit-field"><div class="v2-field-head"><span>\u8FDC\u7A0B\u76EE\u5F55</span><span>\u5907\u4EFD\u4FDD\u5B58\u4F4D\u7F6E</span></div><input class="v2-model-input" id="wPath" value="${esc(w.path || "/Clip/")}" placeholder="/Clip/"></div>
      </div>
      <button class="v2-webdav-test ${lastTest.at ? lastTest.ok ? "ok" : "err" : ""}" id="webdavTest">${testHtml()}</button>
      <button class="btn green block v2-persona-save" id="saveWebdav">\u4FDD\u5B58 WebDAV \u8BBE\u7F6E</button>
    </div>
  </div>`;
    root.querySelector("#btnBack").onclick = () => back("/settings/data");
    root.querySelector("#togglePass").onclick = () => {
      const inp = root.querySelector("#wPass");
      inp.type = inp.type === "password" ? "text" : "password";
    };
    root.querySelector("#webdavTest").onclick = async () => {
      const url = root.querySelector("#wUrl").value.trim();
      const user = root.querySelector("#wUser").value.trim();
      const newPass = root.querySelector("#wPass").value;
      if (!url) {
        toast("\u5148\u586B\u5199 WebDAV \u5730\u5740", { ic: "info" });
        return;
      }
      testing = true;
      renderTest();
      try {
        await probeWebdav(url, user, newPass || getWebdavPass());
        lastTest = { at: Date.now(), ok: true, message: "\u670D\u52A1\u5668\u5DF2\u54CD\u5E94", url, user };
        w.lastTestAt = lastTest.at;
        w.lastTestOk = true;
        w.lastTestMessage = lastTest.message;
        w.lastTestUrl = url;
        w.lastTestUser = user;
        save();
        testing = false;
        renderTest();
        toast("\u8FDE\u63A5\u6D4B\u8BD5\u53EF\u7528", { ic: "check" });
      } catch (e) {
        lastTest = { at: Date.now(), ok: false, message: e.message || "\u8FDE\u63A5\u5931\u8D25", url, user };
        w.lastTestAt = lastTest.at;
        w.lastTestOk = false;
        w.lastTestMessage = lastTest.message;
        w.lastTestUrl = url;
        w.lastTestUser = user;
        save();
        testing = false;
        renderTest();
        toast(lastTest.message || "\u8FDE\u63A5\u6D4B\u8BD5\u5931\u8D25", { ic: "alert" });
      }
    };
    root.querySelector("#saveWebdav").onclick = () => {
      const url = root.querySelector("#wUrl").value.trim();
      const user = root.querySelector("#wUser").value.trim();
      const path = root.querySelector("#wPath").value.trim() || "/Clip/";
      const newPass = root.querySelector("#wPass").value;
      if (!url) {
        toast("\u5148\u586B\u5199 WebDAV \u5730\u5740", { ic: "info" });
        return;
      }
      if (!user) {
        toast("\u5148\u586B\u5199\u8D26\u53F7", { ic: "info" });
        return;
      }
      const changed = url !== (w.url || "") || user !== (w.user || "");
      w.url = url;
      w.user = user;
      w.path = path;
      if (changed) {
        w.lastTestAt = 0;
        w.lastTestOk = false;
        w.lastTestMessage = "";
        w.lastTestUrl = "";
        w.lastTestUser = "";
      }
      if (newPass) setWebdavPass(newPass);
      save();
      toast("WebDAV \u8BBE\u7F6E\u5DF2\u4FDD\u5B58", { ic: "check" });
      back("/settings/data");
    };
    return () => {
    };
  }
  function BackupRecordsView(root) {
    let busy = false;
    const draw = () => {
      const records = db.data.settings.data.backupRecords || [];
      const latest = records[0];
      root.innerHTML = `<div class="page v2-persona-page">
      <header class="appbar v2-center-head">
        <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
        <div class="appbar-title grow">WebDAV \u5907\u4EFD</div>
      </header>
      <div class="page-body pad">
        <div class="v2-backup-hero">
          <small>WEBDAV BACKUP</small>
          <h2>${latest ? latest.status === "ok" ? "\u6700\u8FD1\u5907\u4EFD\u6210\u529F" : "\u6700\u8FD1\u5907\u4EFD\u5931\u8D25" : "\u8FD8\u6CA1\u6709\u5907\u4EFD"}</h2>
          <p>${latest ? `${esc(slashDateTime(latest.at))} \xB7 \u5DF2\u4FDD\u5B58\u5230 ${esc(latest.path || "/")}` : "\u4FDD\u5B58\u5230\u4E00\u4E2A\u4F60\u81EA\u5DF1\u7684 WebDAV \u76EE\u5F55\u3002"}</p>
          <div class="v2-backup-stats"><div><b>${latest ? esc(fmtBytes(latest.size || 0)) : "\u2014"}</b><span>\u6700\u8FD1\u5907\u4EFD\u5927\u5C0F</span></div><div><b>${records.length} \u6B21</b><span>\u672C\u5730\u4FDD\u7559\u8BB0\u5F55</span></div></div>
        </div>
        <div class="v2-failure-section"><b>\u5907\u4EFD\u8BB0\u5F55</b><span>\u6700\u8FD1 ${records.length} \u6B21</span></div>
        ${records.length ? records.map((r) => `<div class="v2-record-row"><span class="v2-record-ico">${icon("fileText")}</span><div><b>${esc(r.filename || "\u5907\u4EFD")}</b><span>${esc(slashDateTime(r.at))} \xB7 ${esc(fmtBytes(r.size || 0))}</span></div><em class="${r.status === "ok" ? "" : "err"}">${r.status === "ok" ? "\u6210\u529F" : "\u5931\u8D25"}</em></div>`).join("") : '<div class="v2-empty-line">\u8FD8\u6CA1\u6709\u5907\u4EFD\u8BB0\u5F55\u3002</div>'}
        <div class="v2-export-footnote">\u5907\u4EFD\u8FC7\u7A0B\u4E0D\u4F1A\u4FEE\u6539\u804A\u5929\u6216\u6A21\u578B\u8BBE\u7F6E</div>
        <button class="btn primary block" id="recordsBackup" style="margin-top:auto;flex:none" ${busy ? "disabled" : ""}>${icon("cloud")}${busy ? "\u6B63\u5728\u5907\u4EFD\u2026" : "\u7ACB\u5373\u5907\u4EFD\u5230 WebDAV"}</button>
      </div>
    </div>`;
      root.querySelector("#btnBack").onclick = () => back("/settings/data");
      root.querySelector("#recordsBackup").onclick = async () => {
        if (busy) return;
        busy = true;
        draw();
        try {
          await backupToWebdav();
          busy = false;
          draw();
        } catch (e) {
          busy = false;
          toast(e.message || "\u5907\u4EFD\u5931\u8D25", { ic: "alert" });
          draw();
        }
      };
    };
    draw();
    return () => {
    };
  }
  function BackupReminderView(root) {
    const r = db.data.settings.data.reminder || { on: true, freq: "weekly", day: 0, time: "20:00" };
    let on = !!r.on;
    let freq = r.freq || "weekly";
    let day = r.freq === "monthly" ? Math.max(1, Math.min(31, Number(r.day) || 1)) : Math.max(0, Math.min(6, Number(r.day) || 0));
    let time = r.time || "20:00";
    const dayOptions = () => {
      if (freq === "monthly") return Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${i + 1 === day ? "selected" : ""}>${i + 1} \u65E5</option>`).join("");
      return ["\u5468\u65E5", "\u5468\u4E00", "\u5468\u4E8C", "\u5468\u4E09", "\u5468\u56DB", "\u5468\u4E94", "\u5468\u516D"].map((n, i) => `<option value="${i}" ${i === day ? "selected" : ""}>${n}</option>`).join("");
    };
    const notifyStatus = () => {
      if (!("Notification" in window)) return "\u4E0D\u652F\u6301";
      if (Notification.permission === "granted") return "\u5DF2\u5141\u8BB8";
      if (Notification.permission === "denied") return "\u5DF2\u62D2\u7EDD";
      return "\u672A\u5141\u8BB8";
    };
    const draw = () => {
      root.innerHTML = `<div class="page v2-persona-page">
      <header class="appbar v2-center-head">
        <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
        <div class="appbar-title grow">\u5907\u4EFD\u63D0\u9192</div>
      </header>
      <div class="page-body pad">
        <div class="v2-rem-toggle">${icon("bell")}<div><b>\u5907\u4EFD\u63D0\u9192</b><span>\u6309\u4E0B\u9762\u7684\u5468\u671F\u663E\u793A\u63D0\u9192</span></div><button class="switch ${on ? "on" : ""}" id="remOn" aria-label="\u5907\u4EFD\u63D0\u9192\u5F00\u5173"></button></div>
        <div class="v2-section-label">\u63D0\u9192\u9891\u7387 <span>\u5355\u9009</span></div>
        <div class="v2-model-options" id="remFreq">${[["daily", "\u6BCF\u5929", "\u6BCF\u5929\u63D0\u9192\u68C0\u67E5\u4E00\u6B21\u6570\u636E\u5907\u4EFD"], ["weekly", "\u6BCF\u5468", "\u5728\u6307\u5B9A\u661F\u671F\u548C\u65F6\u95F4\u63D0\u9192"], ["monthly", "\u6BCF\u6708", "\u6BCF\u6708\u56FA\u5B9A\u65E5\u671F\u63D0\u9192"]].map(([k, n, d]) => `<button class="v2-model-option ${freq === k ? "on" : ""}" data-freq="${k}"><span class="v2-model-radio">${freq === k ? "<i></i>" : ""}</span><span class="v2-model-option-main"><b>${n}</b><small>${d}</small></span>${freq === k ? `<span class="v2-model-check">${icon("check")}</span>` : ""}</button>`).join("")}</div>
        <div class="v2-section-label">\u63D0\u9192\u65F6\u95F4</div>
        <div class="v2-rem-time-card">
          ${freq === "daily" ? "" : `<div class="v2-rem-row"><span class="v2-rem-ico">${icon("clock")}</span><div><b>${freq === "monthly" ? "\u63D0\u9192\u65E5\u671F" : "\u63D0\u9192\u661F\u671F"}</b><small>${freq === "monthly" ? "\u4EC5\u5728\u6BCF\u6708\u9891\u7387\u4E0B\u4F7F\u7528" : "\u4EC5\u5728\u6BCF\u5468\u9891\u7387\u4E0B\u4F7F\u7528"}</small></div><select class="v2-rem-select" id="remDay">${dayOptions()}</select>${icon("right")}</div>`}
          <div class="v2-rem-row"><span class="v2-rem-ico">${icon("bell")}</span><div><b>\u63D0\u9192\u65F6\u95F4</b><small>\u672C\u5730\u8BBE\u5907\u65F6\u95F4</small></div><input class="v2-rem-time" type="time" id="remTime" value="${esc(time)}">${icon("right")}</div>
          <button class="v2-rem-row" id="notifyRow"><span class="v2-rem-ico">${icon("check")}</span><div><b>\u7CFB\u7EDF\u901A\u77E5\u6743\u9650</b><small>\u7528\u4E8E\u663E\u793A\u5907\u4EFD\u63D0\u9192</small></div><em>${notifyStatus()}</em>${icon("right")}</button>
        </div>
        <button class="btn green block v2-persona-save" id="saveReminder">\u4FDD\u5B58\u5907\u4EFD\u63D0\u9192</button>
      </div>
    </div>`;
      root.querySelector("#btnBack").onclick = () => back("/settings/data");
      root.querySelector("#remOn").onclick = () => {
        on = !on;
        draw();
      };
      root.querySelectorAll("[data-freq]").forEach((b) => b.onclick = () => {
        freq = b.dataset.freq;
        if (freq === "monthly") day = 1;
        else if (freq === "weekly") day = 0;
        draw();
      });
      const daySel = root.querySelector("#remDay");
      if (daySel) daySel.onchange = () => {
        day = +daySel.value;
      };
      const timeInput = root.querySelector("#remTime");
      if (timeInput) timeInput.onchange = () => {
        time = timeInput.value;
      };
      root.querySelector("#notifyRow").onclick = async () => {
        if (!("Notification" in window)) {
          toast("\u5F53\u524D\u6D4F\u89C8\u5668\u4E0D\u652F\u6301\u7CFB\u7EDF\u901A\u77E5", { ic: "info" });
          return;
        }
        if (Notification.permission === "denied") {
          toast("\u7CFB\u7EDF\u901A\u77E5\u6743\u9650\u5DF2\u88AB\u62D2\u7EDD", { ic: "info" });
          return;
        }
        try {
          await Notification.requestPermission();
        } catch {
        }
        draw();
      };
      root.querySelector("#saveReminder").onclick = async () => {
        const timeValue = root.querySelector("#remTime")?.value || time;
        const dayValue = root.querySelector("#remDay") ? +root.querySelector("#remDay").value : day;
        time = timeValue;
        day = dayValue;
        db.data.settings.data.reminder = { ...r, on, freq, day, time };
        save();
        toast("\u5907\u4EFD\u63D0\u9192\u5DF2\u4FDD\u5B58", { ic: "check" });
        if (on && "Notification" in window && Notification.permission === "default") {
          try {
            await Notification.requestPermission();
          } catch {
          }
        }
        back("/settings/data");
      };
    };
    draw();
    return () => {
    };
  }

  // clip-pwa-2.2/js/v2/views/misc.js
  init_ui();
  init_icons();
  init_util();
  function SearchView(root) {
    const role = activeRole();
    let scope = "all";
    let kw = "";
    let timer2 = null;
    root.innerHTML = `<div class="page v2-search-page">
    <header class="appbar">
      <button class="icon-btn flat" id="btnBack">${icon("back")}</button>
      <div class="appbar-title grow">\u641C\u7D22\u5F53\u524D\u5BF9\u8BDD</div>
    </header>
    <div class="v2-search-box"><label class="searchbar">${icon("search")}<input id="searchInput" placeholder="\u641C\u7D22\u6D88\u606F\u3001\u4FE1\u5C01\u3001\u7559\u8A00" autocomplete="off"></label></div>
    <div class="v2-search-scopes"><button data-scope="all" class="on">\u5168\u90E8</button><button data-scope="message">\u6D88\u606F</button><button data-scope="letter">\u4FE1\u5C01</button><button data-scope="note">\u7559\u8A00</button></div>
    <div class="page-body pad" id="searchResults"></div>
  </div>`;
    const input = root.querySelector("#searchInput");
    const box = root.querySelector("#searchResults");
    root.querySelector("#btnBack").onclick = () => back("/home");
    root.querySelectorAll("[data-scope]").forEach((b) => b.onclick = () => {
      scope = b.dataset.scope;
      root.querySelectorAll("[data-scope]").forEach((x) => x.classList.toggle("on", x === b));
      render2();
    });
    input.addEventListener("input", () => {
      clearTimeout(timer2);
      timer2 = setTimeout(() => {
        kw = input.value.trim();
        render2();
      }, 220);
    });
    function collect2() {
      const out = [];
      if (scope === "all" || scope === "message") {
        messagesFor(role.id).forEach((m) => {
          if (m.kind === "system" || m.kind === "action") return;
          if (!(m.text || "").trim()) return;
          out.push({ type: "message", id: m.id, text: m.text, at: m.at, from: m.from === "me" ? "\u6211" : role.name, title: "" });
        });
      }
      if (scope === "all" || scope === "letter") {
        lettersFor(role.id).forEach((l) => {
          out.push({ type: "letter", id: l.id, text: (l.title ? l.title + " \xB7 " : "") + (l.body || ""), at: l.at, from: l.direction === "in" ? "\u6765\u81EA " + role.name : "\u5BC4\u7ED9 " + role.name, title: l.title || "" });
        });
      }
      if (scope === "all" || scope === "note") {
        boardFor(role.id).forEach((n) => {
          out.push({ type: "note", id: n.id, text: n.text || "", at: n.at, from: n.author === "me" ? "\u6211" : role.name, title: "" });
        });
      }
      return out.sort((a, b) => b.at - a.at);
    }
    function render2() {
      if (!kw) {
        box.innerHTML = emptyState({ ic: "search", title: "\u627E\u4E00\u53E5\u8BDD", text: `\u53EA\u641C\u7D22\u5F53\u524D\u89D2\u8272\u300C${esc(role.name)}\u300D\u7684\u6D88\u606F\u3001\u4FE1\u5C01\u548C\u7559\u8A00\u3002` });
        return;
      }
      const k = kw.toLowerCase();
      const items = collect2().filter((x) => x.text.toLowerCase().includes(k));
      if (!items.length) {
        box.innerHTML = emptyState({ ic: "search", title: `\u6CA1\u6709\u627E\u5230\u300C${esc(kw)}\u300D`, text: "\u6362\u4E2A\u5173\u952E\u8BCD\uFF0C\u6216\u8005\u5207\u6362\u641C\u7D22\u8303\u56F4\u8BD5\u8BD5\u3002" });
        return;
      }
      const label = { message: "\u6D88\u606F", letter: "\u4FE1\u5C01", note: "\u7559\u8A00" };
      box.innerHTML = `<div class="v2-search-count">\u627E\u5230 ${items.length} \u6761 \xB7 \u70B9\u5F00\u8DF3\u5230\u539F\u6587</div>${items.slice(0, 80).map((i) => `<button class="v2-search-result" data-id="${esc(i.id)}" data-type="${i.type}">
      <div class="v2-search-meta"><span class="tag blue">${label[i.type]}</span><span>${esc(fmtDateTime(i.at))}</span><span>${esc(i.from)}</span></div>
      <div class="v2-search-text">${highlight(i.text, kw)}</div>
    </button>`).join("")}`;
      box.querySelectorAll(".v2-search-result").forEach((b) => b.onclick = () => {
        if (b.dataset.type === "note") go("/board?note=" + encodeURIComponent(b.dataset.id));
        else if (b.dataset.type === "letter") go("/letter/" + b.dataset.id);
        else {
          sessionStorage.setItem("clip.focus", b.dataset.id);
          go("/home");
        }
      });
    }
    render2();
    input.focus();
    return () => clearTimeout(timer2);
  }
  function CallView(root) {
    const role = activeRole();
    if (!getCall()) startCall(role.id);
    let off = null;
    let backTimer = null;
    function draw(state) {
      const st = state || getCall();
      if (!st) {
        root.innerHTML = `<div class="v2-call-page"><div class="v2-call-top"><div class="v2-call-name">${esc(role.name)}</div><div class="v2-call-status">\u5DF2\u7ED3\u675F</div></div></div>`;
        return;
      }
      const r = { ...role };
      const sec = st.seconds || 0;
      const mm = String(Math.floor(sec / 60)).padStart(2, "0");
      const ss = String(sec % 60).padStart(2, "0");
      const status = st.state === "calling" ? "\u6B63\u5728\u547C\u53EB\u2026" : st.state === "connected" ? `${mm}:${ss}` : st.state === "incoming" ? "\u6765\u7535" : st.state === "rejected" ? "\u5BF9\u65B9\u62D2\u7EDD\u4E86\u901A\u8BDD" : st.state === "missed" ? "\u672A\u63A5\u542C" : st.state === "cancelled" ? "\u5DF2\u53D6\u6D88" : "\u901A\u8BDD\u7ED3\u675F";
      const sub = st.state === "calling" ? "\u7B49\u5F85\u5BF9\u65B9\u63A5\u542C\uFF0C\u901A\u8BDD\u5185\u5BB9\u4E0D\u4F1A\u81EA\u52A8\u5F55\u97F3" : st.state === "connected" ? "\u6B63\u5728\u901A\u8BDD" : st.state === "incoming" ? "\u63A5\u542C\u6216\u62D2\u63A5\u8FD9\u901A\u6765\u7535" : "";
      const endLabel = st.state === "calling" ? "\u53D6\u6D88\u547C\u53EB" : "\u7ED3\u675F\u901A\u8BDD";
      root.innerHTML = `<div class="v2-call-page">
      <div class="v2-call-top">
        <button class="v2-call-min" id="callMin" aria-label="\u6536\u8D77">${icon("minus")}</button>
        <div class="v2-call-kind">\u8BED\u97F3\u901A\u8BDD</div>
      </div>
      <div class="v2-call-center">
        ${avatarHtml(r, "v2-call-avatar")}
        <div class="v2-call-name">${esc(r.name)}</div>
        <div class="v2-call-status ${st.state === "connected" ? "live" : ""}">${esc(status)}</div>
        <div class="v2-call-sub">${esc(sub)}</div>
      </div>
      <div class="v2-call-bottom">
        <button class="v2-call-hang" id="callHang" aria-label="${esc(endLabel)}">${icon("phone")}</button>
        <div class="v2-call-endlabel">${esc(endLabel)}</div>
      </div>
    </div>`;
      root.querySelector("#callMin").onclick = () => {
        setCallMinimized(true);
        back("/home");
      };
      root.querySelector("#callHang").onclick = () => {
        hangupCall();
      };
      if (["rejected", "missed", "ended", "cancelled"].includes(st.state) && !backTimer) {
        backTimer = setTimeout(() => {
          if (location.hash.includes("/call")) back("/home");
        }, 1100);
      }
    }
    off = bus.on("call:state", (s) => draw(s));
    draw(getCall());
    return () => {
      if (off) off();
      clearTimeout(backTimer);
    };
  }

  // clip-pwa-2.2/js/v2/main.js
  var Redirect = (to) => () => {
    go(to, { replace: true });
    return () => {
    };
  };
  route("/home", () => Home);
  route("/home/send-collection", () => SendCollectionView);
  route("/board", () => Board);
  route("/board/search", () => BoardSearchView);
  route("/board/write", () => BoardWriteView);
  route("/board/edit/:id", () => BoardEditView);
  route("/note/:id", () => NoteRedirect);
  route("/letters", () => LettersView);
  route("/compose", () => ComposeView);
  route("/compose/photos", () => PhotoPickView);
  route("/letter/:id", () => LetterView);
  route("/collections", () => CollectionsView);
  route("/collections/:id", () => CollectionView);
  route("/profile/me", () => Profile);
  route("/profile/ta", () => Profile);
  route("/profile/me/edit", () => ProfileEditView);
  route("/profile/ta/edit", () => ProfileEditView);
  route("/profile/me/names", () => ProfileNamesView);
  route("/profile/ta/names", () => ProfileNamesView);
  route("/cards", () => CardsView);
  route("/cards/auto", () => AutoCardsView);
  route("/cards/auto/history", () => AutoCardsView);
  route("/cards/auto/history/:id", () => AutoHistoryDetailView);
  route("/cards/batch", () => BatchCardsView);
  route("/wordbank", () => WordbankView);
  route("/ai-agent", () => AiAgentView);
  route("/ai-agent/model", () => AiModelSelectView);
  route("/ai-agent/model/select", () => Redirect("/ai-agent/model"));
  route("/ai-agent/model/connection", () => AiModelEditView);
  route("/ai-agent/model/edit", () => Redirect("/ai-agent/model"));
  route("/ai-agent/token", () => Redirect("/api-model/token"));
  route("/ai-agent/failures", () => AiFailuresView);
  route("/ai-agent/failures/:id", () => AiFailureView);
  route("/ai-agent/persona", () => AiPersonaView);
  route("/ai-agent/persona/edit", () => AiPersonaEditView);
  route("/ai-agent/persona/temperature", () => AiTemperatureView);
  route("/ai-agent/memory", () => AiMemoryView);
  route("/api-model", () => ApiModelSelectView);
  route("/api-model/select", () => Redirect("/api-model"));
  route("/api-model/connection", () => ApiModelEditView);
  route("/api-model/model", () => Redirect("/api-model/connection"));
  route("/api-model/edit", () => Redirect("/api-model/connection"));
  route("/api-model/token", () => AiTokenView);
  route("/settings/chat", () => ChatSettings);
  route("/settings/data", () => DataSettings);
  route("/settings/data/import", () => DataImportView);
  route("/settings/data/export", () => DataExportView);
  route("/settings/data/webdav", () => WebdavSettingsView);
  route("/settings/data/records", () => BackupRecordsView);
  route("/settings/data/reminder", () => BackupReminderView);
  route("/search", () => SearchView);
  route("/call", () => CallView);
  route("/dict", () => Redirect("/wordbank"));
  route("/settings/api", () => Redirect("/api-model"));
  route("/roles", () => Redirect("/home"));
  window.addEventListener("clip:route", (e) => {
    const { path } = e.detail;
    if (path === "/call") mountCallOverlay();
  });
  bus.on("letter:new", (l) => {
    if (l.direction !== "in") return;
    if (!location.hash.includes("/letters") && !location.hash.includes("/letter/")) {
      toast(`${displayRole(l.roleId).name} \u5BC4\u6765\u4E86\u4E00\u5C01\u4FE1`, { ic: "mail", ms: 2800 });
    }
  });
  bus.on("board:new", (e) => {
    if (!location.hash.includes("/board")) {
      toast(`${displayRole(e.author).name} \u5728\u7559\u8A00\u677F\u7559\u4E86\u8A00`, { ic: "message", ms: 2600 });
    }
  });
  bus.on("role:change", (r) => {
    if (r) mountCallOverlay();
  });
  window.addEventListener("online", () => toast("\u7F51\u7EDC\u5DF2\u6062\u590D", { ic: "wifiOff" }));
  window.addEventListener("offline", () => toast("\u7F51\u7EDC\u4E0D\u53EF\u7528\uFF0CAI \u8BF7\u6C42\u4F1A\u5931\u8D25\uFF1B\u4E3B\u5B57\u5361\u6A21\u5F0F\u4ECD\u53EF\u4F7F\u7528", { ic: "wifiOff", ms: 2800 }));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) save(true);
  });
  window.addEventListener("pagehide", () => save(true));
  function syncAppHeight() {
    const h = window.innerHeight;
    if (h > 0) document.documentElement.style.setProperty("--app-h", h + "px");
  }
  syncAppHeight();
  window.addEventListener("resize", syncAppHeight);
  window.addEventListener("orientationchange", syncAppHeight);
  function waitForSplashImages() {
    const imgs = Array.from(document.querySelectorAll("#bootSplash img"));
    return Promise.all(imgs.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise((resolve) => {
        img.addEventListener("load", resolve, { once: true });
        img.addEventListener("error", resolve, { once: true });
      });
    }));
  }
  function showBootError(message) {
    const screen = document.getElementById("screen");
    if (!screen) return;
    screen.innerHTML = '<div style="padding:72px 28px;text-align:center"><h3 style="margin:0 0 8px;font-size:18px">\u52A0\u8F7D\u5931\u8D25</h3><p style="margin:0 0 20px;font-size:14px;color:var(--ink-2)">' + message + '</p><button type="button" id="bootRetry" class="btn primary">\u91CD\u65B0\u52A0\u8F7D</button></div>';
    const retry = document.getElementById("bootRetry");
    if (retry) retry.addEventListener("click", () => location.reload());
  }
  function dismissBootSplash() {
    if (typeof window.__removeBootSplash === "function") window.__removeBootSplash();
  }
  (async function boot() {
    try {
      await dbReady;
    } catch (e) {
      console.error("\u6570\u636E\u52A0\u8F7D\u5931\u8D25", e);
      showBootError("\u65E0\u6CD5\u8BFB\u53D6\u672C\u673A\u6570\u636E\uFF0C\u8BF7\u786E\u8BA4\u6D4F\u89C8\u5668\u5141\u8BB8\u5B58\u50A8\u540E\u91CD\u8BD5\u3002");
      dismissBootSplash();
      return;
    }
    try {
      await start();
      mountCallOverlay();
      refreshCallScheduler();
      await Promise.race([waitForSplashImages(), new Promise((resolve) => setTimeout(resolve, 1500))]);
    } catch (e) {
      console.error("\u9996\u5C4F\u6E32\u67D3\u5931\u8D25", e);
      showBootError("\u9996\u5C4F\u6E32\u67D3\u51FA\u9519\uFF0C\u8BF7\u91CD\u8BD5\u3002");
    }
    dismissBootSplash();
    refreshAiConfigReminder(true);
    window.__clip = { db, go, save, fastForward, tick };
    setTimeout(() => {
      try {
        bootEngine();
      } catch (e) {
        console.error("bootEngine", e);
      }
    }, 600);
    setTimeout(() => {
      try {
        fastForward(0);
        tick();
      } catch {
      }
    }, 900);
    setTimeout(() => {
      try {
        maybeAutoBackup();
      } catch (e) {
        console.warn("auto backup", e);
      }
    }, 2400);
    setTimeout(() => {
      try {
        runReminderIfDue();
      } catch (e) {
        console.warn("reminder", e);
      }
    }, 3200);
    const compact = () => {
      try {
        compactMediaStorage();
      } catch (e) {
        console.warn("\u5A92\u4F53\u5B58\u50A8\u6574\u7406", e);
      }
    };
    if ("requestIdleCallback" in window) requestIdleCallback(compact, { timeout: 4e3 });
    else setTimeout(compact, 1500);
    setInterval(() => {
      try {
        runReminderIfDue();
      } catch {
      }
    }, 6e4);
  })();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    let hadController = !!navigator.serviceWorker.controller;
    let swReloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController) {
        hadController = true;
        return;
      }
      if (swReloading) return;
      swReloading = true;
      location.reload();
    });
    window.addEventListener("load", () => {
      navigator.serviceWorker.register(new URL("./sw.js", document.baseURI)).then((reg) => {
        reg.addEventListener("updatefound", () => {
          const sw = reg.installing;
          if (!sw) return;
          sw.addEventListener("statechange", () => {
            if (sw.state === "installed" && navigator.serviceWorker.controller) {
              toast("\u6709\u65B0\u7248\u672C\uFF0C\u91CD\u65B0\u6253\u5F00\u540E\u751F\u6548", { ic: "refresh", ms: 3200 });
            }
          });
        });
      }).catch((e) => console.warn("SW \u6CE8\u518C\u5931\u8D25", e));
    });
  }
})();
