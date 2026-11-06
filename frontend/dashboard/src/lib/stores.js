/* Central reactive state for the dashboard */

import { writable, derived } from 'svelte/store';

/** connection mode: 'connecting' | 'live' (backend + WS) | 'demo' (simulation) */
export const mode = writable('connecting');
export const backendInfo = writable(null);
export const wsStatus = writable('idle'); // idle | connecting | open | closed

/** analytics overview payload (mirrors /api/analytics/overview data) */
export const overview = writable(null);

/** rolling KPI snapshots for trending (per key, newest last) */
export const kpiHistory = writable({});

/** packet activity stream */
export const packets = writable([]);
export const streamPaused = writable(false);

/** prediction events (transformer classifications), newest first */
export const events = writable([]);

/** security alerts */
export const alerts = writable([]);
export const alertStatusOverrides = writable({}); // id -> NEW | INVESTIGATING | RESOLVED
export const incidentLog = writable([]);          // local workflow audit trail

/** notifications & toasts */
export const notifications = writable([]);
export const toasts = writable([]);

/** AI model info (live: /api/model/info; demo: simulated comparison) */
export const modelInfo = writable(null);

/** measured pipeline latency samples (live) */
export const latencySamples = writable([]);
export const retraining = writable(false);

export const unreadCount = derived(notifications, ($n) => $n.filter((x) => !x.read).length);

let toastSeq = 0;
export function pushToast(sev, title, msg) {
  const id = ++toastSeq;
  toasts.update((t) => [...t.slice(-4), { id, sev, title, msg }]);
  setTimeout(() => toasts.update((t) => t.filter((x) => x.id !== id)), 5200);
}

export function pushNotification(sev, title, msg, linkId = null) {
  const n = { id: ++toastSeq, sev, title, msg, ts: Date.now(), read: false, linkId };
  notifications.update((list) => [n, ...list].slice(0, 40));
  return n;
}

export function markAllNotificationsRead() {
  notifications.update((list) => list.map((n) => ({ ...n, read: true })));
}

export function markNotification(id) {
  notifications.update((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));
}

/* ---- Alert workflow helpers (local session view) ------------------------- */
export function setAlertStatus(id, status, note = '') {
  alertStatusOverrides.update((m) => ({ ...m, [id]: status }));
  incidentLog.update((l) => [{ id, status, ts: Date.now(), note }, ...l].slice(0, 200));
}
