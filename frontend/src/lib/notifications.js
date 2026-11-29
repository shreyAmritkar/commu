// In-app notifications: live over SSE, with polling as the fallback. The database is the source of truth,
// so a dropped stream or missed event only delays a notification, it never loses one.
import { useSyncExternalStore } from 'react';
import { Api } from './api';

const POLL_MS = 60000, WATCHDOG_MS = 15000, STALE_MS = 70000;   // heartbeat is every 25s, so 70s of silence means a dead connection

let state = { items: [], unread: 0, toasts: [] };
const subscribers = new Set();
function set(patch) {
  state = { ...state, ...patch };
  subscribers.forEach((fn) => fn());
}

let live = false, running = false, paused = false;
let controller = null, reconnectTimer = null, retry = 0, lastActivity = 0, tick = 0;
let timers = [], viewing = null, toastSeq = 0;

// ---- state
async function refresh() {
  try {
    const d = await Api.notifications();
    if (!running) return;
    set({ items: d.items, unread: d.unreadCount });
    markViewingRead();
  } catch { /* quiet: the next poll or reconnect retries */ }
}
function markRead(id) {
  const n = state.items.find((x) => x.id === id);
  if (!n || n.read) return;
  set({ items: state.items.map((x) => (x.id === id ? { ...x, read: true } : x)), unread: Math.max(0, state.unread - 1) });
  Api.markNotificationRead(id).catch(() => {});
}
function markAllRead() {
  set({ items: state.items.map((x) => ({ ...x, read: true })), unread: 0 });
  Api.markAllNotificationsRead().catch(() => {});
}
// Someone looking at a results page does not need an unread badge for it.
function markViewingRead() {
  if (!viewing) return;
  state.items.filter((n) => String(n.sessionId) === viewing && !n.read).forEach((n) => markRead(n.id));
}
function setViewing(sessionId) {
  viewing = sessionId ? String(sessionId) : null;
  markViewingRead();
}
function dismissToast(key) { set({ toasts: state.toasts.filter((t) => t.key !== key) }); }
function pushToast(n) {
  const key = ++toastSeq;
  set({ toasts: [...state.toasts, { key, n }] });
  setTimeout(() => dismissToast(key), 10000);
}
function onIncoming(n) {
  if (state.items.some((x) => x.id === n.id)) return;
  set({ items: [n, ...state.items].slice(0, 30), unread: state.unread + (n.read ? 0 : 1) });
  if (n.sessionId && String(n.sessionId) === viewing) markRead(n.id); else pushToast(n);
}

// ---- stream
function handleFrame(frame) {
  let event = 'message';
  const data = [];
  for (const line of frame.split('\n')) {
    if (!line || line.startsWith(':')) continue;       // blank or heartbeat comment
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''));
  }
  if (event === 'notification') { try { onIncoming(JSON.parse(data.join('\n'))); } catch { /* ignore a bad frame */ } }
  else if (event === 'replaced') paused = true;        // another tab took this slot: do not fight for it
}

async function connect() {
  if (!running || controller) return;
  const mine = new AbortController();
  controller = mine;
  try {
    const res = await Api.openStream(mine.signal);
    if (res.status === 401) { Api.logout(); window.dispatchEvent(new Event('engish:logout')); return; }
    if (!res.ok || !res.body) throw new Error('stream unavailable');
    live = true; retry = 0; lastActivity = Date.now();
    await refresh();                                    // catch up on anything missed while disconnected
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      lastActivity = Date.now();
      buf += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) { handleFrame(buf.slice(0, i)); buf = buf.slice(i + 2); }
    }
  } catch { /* network drop or abort: reconnect below */ }
  finally { if (controller === mine) controller = null; live = false; }
  if (!running || paused) return;
  retry += 1;
  reconnectTimer = setTimeout(connect, Math.min(30000, 1000 * 2 ** Math.min(retry, 5)) + Math.random() * 1000);
}

function onVisible() {
  if (!running || document.visibilityState !== 'visible') return;
  paused = false;
  refresh();
  if (!controller) { clearTimeout(reconnectTimer); retry = 0; connect(); }
}

// ---- lifecycle
function start() {
  if (running) return;
  running = true;
  document.addEventListener('visibilitychange', onVisible);
  refresh();
  connect();
  timers = [
    setInterval(() => { tick += 1; if (!live || tick % 5 === 0) refresh(); }, POLL_MS),                    // fallback poll
    setInterval(() => { if (live && controller && Date.now() - lastActivity > STALE_MS) controller.abort(); }, WATCHDOG_MS),
  ];
}
function stop() {
  if (!running) return;
  running = false; live = false; paused = false; retry = 0;
  document.removeEventListener('visibilitychange', onVisible);
  timers.forEach(clearInterval); timers = [];
  clearTimeout(reconnectTimer);
  if (controller) controller.abort();
  controller = null;
  set({ items: [], unread: 0, toasts: [] });
}

export const notifications = {
  start, stop, markRead, markAllRead, setViewing, dismissToast,
  subscribe(fn) { subscribers.add(fn); return () => subscribers.delete(fn); },
  getState: () => state,
};

export const useNotifications = () => useSyncExternalStore(notifications.subscribe, notifications.getState);
