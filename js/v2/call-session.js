import { addSystemEvent, roleById, activeRole, db } from './store.js';
import { bus } from '../bus.js';
import { rand, uid } from '../util.js';

let session = null;
let answerTimer = null;
let incomingTimer = null;
let tick = null;
let closeTimer = null;
let randomCallTimer = null;

function snapshot() {
  if (!session) return null;
  return {
    id: session.id,
    roleId: session.roleId,
    state: session.state,
    seconds: session.startedAt ? Math.max(0, Math.floor((Date.now() - session.startedAt) / 1000)) : 0,
    startedAt: session.startedAt || 0,
    minimized: !!session.minimized,
  };
}
function emit() { bus.emit('call:state', snapshot()); }
function clearTimers() {
  clearTimeout(answerTimer); answerTimer = null;
  clearTimeout(incomingTimer); incomingTimer = null;
  clearInterval(tick); tick = null;
  clearTimeout(closeTimer); closeTimer = null;
}
function startTick(roleId) {
  clearInterval(tick);
  tick = setInterval(() => { if (session && session.roleId === roleId) emit(); }, 1000);
}
function finishClose(delay = 1400) {
  clearTimeout(closeTimer);
  closeTimer = setTimeout(() => {
    const s = session;
    if (!s) return;
    clearTimers();
    session = null;
    bus.emit('call:state', null);
    refreshCallScheduler();
  }, delay);
}
function mmss(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function addCallEvent(roleId, eventType, reason, meta = {}) {
  addSystemEvent(roleId, eventType, { reason, meta });
}

export function startCall(roleId) {
  if (session) return snapshot();
  if (!roleById(roleId)) return null;
  const id = uid('call');
  session = { id, roleId, state: 'calling', startedAt: 0, createdAt: Date.now(), minimized: false };
  emit();
  answerTimer = setTimeout(() => {
    if (!session || session.id !== id || session.state !== 'calling') return;
    const r = Math.random();
    if (r < 0.2) {
      session.state = 'rejected';
      addCallEvent(roleId, 'call_rejected', '语音通话 · 已拒接', { callId: id });
      emit();
      finishClose(1500);
      return;
    }
    if (r < 0.35) {
      session.state = 'missed';
      addCallEvent(roleId, 'call_missed', '语音通话 · 未接听', { callId: id });
      emit();
      finishClose(1500);
      return;
    }
    session.state = 'connected';
    session.startedAt = Date.now();
    emit();
    startTick(roleId);
  }, rand(5000, 8000));
  return snapshot();
}

// 旧版主动来电：间隔 15–60 分钟，到点有 25% 概率发起；来电 30% 会在 4–10 秒后自动错过，
// 否则最多等待 22 秒。用户接听/拒接后分别进入接通和拒接状态。
export function startIncomingCall(roleId = activeRole()?.id) {
  if (session) return snapshot();
  if (!roleId || !roleById(roleId)) return null;
  const id = uid('call');
  session = { id, roleId, state: 'incoming', startedAt: 0, createdAt: Date.now(), minimized: false };
  emit();
  const autoMiss = Math.random() < 0.3;
  const delay = autoMiss ? rand(4000, 10000) : 22000;
  incomingTimer = setTimeout(() => {
    if (!session || session.id !== id || session.state !== 'incoming') return;
    incomingTimer = null;
    session.state = 'missed';
    addCallEvent(roleId, 'call_missed', '语音通话 · 未接听', { callId: id });
    emit();
    finishClose(1400);
  }, delay);
  return snapshot();
}

export function acceptIncomingCall() {
  if (!session || session.state !== 'incoming') return snapshot();
  clearTimeout(incomingTimer);
  incomingTimer = null;
  session.state = 'connected';
  session.startedAt = Date.now();
  emit();
  startTick(session.roleId);
  return snapshot();
}

export function rejectIncomingCall() {
  if (!session || session.state !== 'incoming') return snapshot();
  clearTimeout(incomingTimer);
  incomingTimer = null;
  session.state = 'rejected';
  addCallEvent(session.roleId, 'call_rejected', '语音通话 · 已拒接', { callId: session.id });
  emit();
  finishClose(1400);
  return snapshot();
}

export function triggerIncomingCall(roleId = activeRole()?.id) {
  if (session) return null;
  return startIncomingCall(roleId);
}

export function hangupCall() {
  if (!session) return null;
  const s = session;
  if (s.state === 'incoming') {
    clearTimeout(incomingTimer);
    incomingTimer = null;
    s.state = 'missed';
    addCallEvent(s.roleId, 'call_missed', '语音通话 · 未接听', { callId: s.id });
    emit();
    finishClose(1200);
    return snapshot();
  }
  if (s.state === 'calling') {
    s.state = 'cancelled';
    addCallEvent(s.roleId, 'call_cancelled', '语音通话 · 已取消', { callId: s.id });
    emit();
    finishClose(1200);
    return snapshot();
  }
  if (s.state === 'connected') {
    const sec = s.startedAt ? Math.floor((Date.now() - s.startedAt) / 1000) : 0;
    s.state = 'ended';
    addCallEvent(s.roleId, 'call_ended', `语音通话 · 已结束 ${mmss(sec)}`, { callId: s.id, seconds: sec });
    s.endedAt = Date.now();
    emit();
    finishClose(1200);
    return snapshot();
  }
  return snapshot();
}

export function setCallMinimized(minimized) {
  if (!session || !['calling', 'connected'].includes(session.state)) return;
  if (!!session.minimized === !!minimized) return;
  session.minimized = !!minimized;
  emit();
}

function scheduleRandomCall() {
  clearTimeout(randomCallTimer);
  randomCallTimer = null;
  if (!db.data || db.data.settings?.chat?.callIncoming === false) return;
  const ms = (15 + Math.random() * 45) * 60 * 1000;
  randomCallTimer = setTimeout(() => {
    if (db.data?.settings?.chat?.callIncoming !== false && !session && Math.random() < 0.25) {
      triggerIncomingCall();
    }
    scheduleRandomCall();
  }, ms);
}

export function refreshCallScheduler() {
  clearTimeout(randomCallTimer);
  randomCallTimer = null;
  if (!db.data || db.data.settings?.chat?.callIncoming === false) return;
  if (!session) scheduleRandomCall();
}

export function getCall() { return snapshot(); }
export function isCallOpen() { return !!session && ['incoming', 'calling', 'connected'].includes(session.state); }
export function isCallRunning() { return !!session; }
export function closeCall() {
  if (!session) return;
  clearTimers();
  session = null;
  bus.emit('call:state', null);
  refreshCallScheduler();
}
