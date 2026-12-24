import { addSystemEvent, roleById } from './store.js';
import { bus } from '../bus.js';
import { rand, uid } from '../util.js';

let session = null;
let answerTimer = null;
let tick = null;
let closeTimer = null;

function snapshot() {
  if (!session) return null;
  return {
    id: session.id,
    roleId: session.roleId,
    state: session.state,
    seconds: session.startedAt ? Math.max(0, Math.floor((Date.now() - session.startedAt) / 1000)) : 0,
    startedAt: session.startedAt || 0,
  };
}
function emit() { bus.emit('call:state', snapshot()); }
function clearTimers() {
  clearTimeout(answerTimer); answerTimer = null;
  clearInterval(tick); tick = null;
  clearTimeout(closeTimer); closeTimer = null;
}
function finishClose(delay = 1400) {
  clearTimeout(closeTimer);
  closeTimer = setTimeout(() => {
    const s = session;
    if (!s) return;
    clearTimers();
    session = null;
    bus.emit('call:state', null);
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
  session = { id, roleId, state: 'calling', startedAt: 0, createdAt: Date.now() };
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
    tick = setInterval(() => { if (session && session.roleId === roleId) emit(); }, 1000);
  }, rand(5000, 8000));
  return snapshot();
}

export function hangupCall() {
  if (!session) return null;
  const s = session;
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

export function getCall() { return snapshot(); }
export function isCallOpen() { return !!session && ['calling', 'connected'].includes(session.state); }
export function isCallRunning() { return !!session; }
export function closeCall() {
  if (!session) return;
  clearTimers();
  session = null;
  bus.emit('call:state', null);
}
