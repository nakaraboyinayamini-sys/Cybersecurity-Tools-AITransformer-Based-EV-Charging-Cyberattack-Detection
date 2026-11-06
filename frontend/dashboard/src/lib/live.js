/* ============================================================================
   Live-data layer
   - Tries the FastAPI backend (REST) + WebSocket stream.
   - Falls back to a clearly-labelled DEMO / SIMULATION engine.
   Events carry the same schema as backend /api/telemetry/simulate results so
   pages render identical data in either mode.
   ========================================================================== */

import { get } from 'svelte/store';
import { api } from './api.js';
import { settings } from './settings.js';
import { mode, backendInfo, wsStatus, overview, kpiHistory, packets, streamPaused, events, alerts, alertStatusOverrides, notifications, modelInfo, latencySamples, pushToast, pushNotification } from './stores.js';
import { DEMO_CLASSES, LIVE_CLASSES, genPacket, genPredictionEvents, genDemoAlerts, genDemoOverview, demoCounters, DEMO_STATIONS, demoStation } from './demo.js';
import { clamp } from './format.js';
import { NAV_ITEMS } from './router.js';

let ws = null;
let wsRetry = 0;
let overviewTimer = null;
let alertsTimer = null;
let demoTimer = null;
let demoAlertPool = [];
let destroyed = false;

/* ------------------------------------------------------------------ */
/* Public helpers                                                      */
/* ------------------------------------------------------------------ */

/** Normalize an overview payload into KPI card definitions. */
export function extractKpis(ov, m, severityCounts = null) {
  const k = ov?.kpis || {};
  const critical = severityCounts ? severityCounts.CRITICAL || 0 : k.critical_alerts ?? 0;
  return [
    { key: 'stations',    label: 'Charging Stations',        value: k.total_stations ?? 0,     icon: 'server',    color: 'var(--ac-cyan)' },
    { key: 'active',      label: 'Active Stations',          value: k.active_sessions ?? 0,    icon: 'wifi',      color: 'var(--ac-emerald)' },
    { key: 'packets',     label: 'Packets Analyzed',         value: k.network_events ?? 0,     icon: 'database',  color: 'var(--ac-blue)' },
    { key: 'threats',     label: 'Threats Detected',         value: k.threats_detected ?? 0,   icon: 'shield-alert', color: 'var(--ac-amber)' },
    { key: 'critical',    label: 'Critical Alerts',          value: critical,                  icon: 'octagon-alert', color: 'var(--ac-red)' },
    { key: 'blocked',     label: 'Blocked Connections',      value: k.blocked_connections ?? null, icon: 'ban',  color: 'var(--ac-purple)', unavailable: (k.blocked_connections ?? null) === null }
  ];
}

/** Record a KPI snapshot (for deltas + sparklines). */
function snapKpis(kpis) {
  kpiHistory.update((h) => {
    const next = { ...h };
    for (const k of kpis) {
      if (k.value === null || k.value === undefined) continue;
      const series = next[k.key] || [];
      const last = series[series.length - 1];
      if (last !== k.value) next[k.key] = [...series.slice(-23), k.value];
    }
    return next;
  });
}

export function kpiDelta(historyArr) {
  if (!historyArr || historyArr.length < 2) return null;
  const first = historyArr[0];
  const last = historyArr[historyArr.length - 1];
  if (first === 0) return null;
  return Math.round(((last - first) / first) * 1000) / 10;
}

/* ------------------------------------------------------------------ */
/* Event ingestion (shared by WS + demo engine + manual inject)         */
/* ------------------------------------------------------------------ */

export function handlePredictionEvent(result, ts = null) {
  if (!result || !result.prediction) return;
  const tsMs = ts ?? Date.now();
  events.update((evs) => [result, ...evs].slice(0, 60));

  /* packet row mapped from the event so the network table streams */
  const raw = result.raw_telemetry || {};
  let row;
  if (get(mode) === 'demo') {
    row = { ...genPacketBase(), prediction: result.prediction,
      status: result.prediction !== 'NORMAL' ? (Math.random() < 0.34 ? 'BLOCKED' : 'FLAGGED') : 'OK',
      flagged: result.prediction !== 'NORMAL' };
    if (row.status === 'BLOCKED') demoCounters.blocked++;
  } else {
    const stIdx = Math.max(0, DEMO_STATIONS.findIndex((s) => s.id === raw.charging_station_id));
    row = {
      ts: tsMs,
      src: `10.8.0.${stIdx + 11}`,
      dst: '172.16.8.2',
      proto: 'TCP',
      port: 8080,
      size: 640 + (Math.abs(String(raw.session_id || '').length * 97)) % 900,
      classification: raw.protocol_message_type || 'OCPP',
      prediction: result.prediction,
      status: result.prediction !== 'NORMAL' ? (result.confidence >= 96 ? 'BLOCKED' : 'FLAGGED') : 'OK',
      flagged: result.prediction !== 'NORMAL',
      station: raw.charging_station_id
    };
  }

  streamPausedSub((paused) => {
    if (!paused) {
      packets.update((rows) => [ { ...row, ts: row.ts ?? tsMs, fresh: true }, ...rows ].slice(0, 120));
    }
  });

  /* alert distribution counts keep the Alerts page fresh in live mode */
  if (get(mode) === 'live') refreshAlerts();

  /* notifications + toasts for threats */
  if (result.prediction !== 'NORMAL') {
    const atk = result.prediction;
    const station = raw.charging_station_id || '—';
    const sev = (result.severity || 'MEDIUM').toLowerCase();
    const alarmTitle = `${atk} · ${station}`;
    pushNotification(result.severity === 'CRITICAL' ? 'critical' : 'high', alarmTitle, `Confidence ${result.confidence}% — ${result.alert?.recommended_response || 'Investigate.'}`);
    const s = get(settings);
    const allowed = (s.toastCritical && sev === 'critical') || (s.toastHigh && sev === 'high') || (s.toastMedium && sev === 'medium');
    if (allowed) pushToast(sev, alarmTitle, result.alert?.recommended_response || 'Investigate immediately.');
  }
}

function streamPausedSub(fn) {
  fn(streamPausedValue);
}
let streamPausedValue = false;
streamPaused.subscribe((v) => { streamPausedValue = v; });

function genPacketBase() {
  // In demo mode a packet accompanies every prediction event.
  const p = genPacket();
  return { ts: p.ts, src: p.src, dst: p.dst, proto: p.proto, port: p.port, size: p.size, classification: p.classification, station: p.station, fresh: false };
}

/* ------------------------------------------------------------------ */
/* Fetchers                                                            */
/* ------------------------------------------------------------------ */

let alertsCache = [];
let severityCountVal = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
let lastAlertsFetch = 0;
let alertsFetchInFlight = null;
const ALERTS_MIN_INTERVAL = 10000; // stream-driven refreshes are throttled

export function getSeverityCounts() { return severityCountVal; }

export async function refreshOverview() {
  if (get(mode) === 'demo') {
    const payload = genDemoOverview(null, null, demoAlertPool);
    payload.recent_traffic_series = buildDemoTrafficSeries();
    payload.recent_alerts = demoAlertPool.slice(0, 6);
    /* realistic classification mix assembled from the actual alert pool */
    const dist = { NORMAL: Math.max(12, Math.round(demoCounters.packets * 0.94)) };
    for (const a of demoAlertPool) dist[a.detected_attack_type] = (dist[a.detected_attack_type] || 0) + 1;
    payload.attack_distribution = dist;
    overview.set(payload);
    snapKpis(extractKpis(payload, 'demo'));
    return;
  }
  const res = await api.overview();
  if (res.ok && res.data?.status === 'success') {
    overview.set(res.data.data);
    snapKpis(extractKpis(res.data.data, 'live', severityCountVal));
  }
}

export async function refreshAlerts(force = false) {
  if (get(mode) === 'demo') return; // demo alerts are generated locally
  const now = Date.now();
  if (!force) {
    /* Throttle: WS events arrive ~every 2s; a full table fetch per event
       would hammer the backend. Stream-driven refreshes run at most once
       every ALERTS_MIN_INTERVAL, and never concurrently. */
    if (now - lastAlertsFetch < ALERTS_MIN_INTERVAL) return;
  }
  if (alertsFetchInFlight) return alertsFetchInFlight;
  lastAlertsFetch = now;
  alertsFetchInFlight = (async () => {
    const res = await api.alerts({ limit: 200 });
    if (res.ok && res.data?.status === 'success') {
      alertsCache = res.data.data || [];
      const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
      for (const a of alertsCache) counts[a.severity] = (counts[a.severity] || 0) + 1;
      severityCountVal = counts;
      alerts.set(mergeAlertStates(alertsCache));
      const ov = get(overview);
      if (ov) snapKpis(extractKpis({ kpis: ov.kpis }, 'live', counts));
    }
  })().finally(() => { alertsFetchInFlight = null; });
  return alertsFetchInFlight;
}

function mergeAlertStates(list) {
  const overrides = get(alertStatusOverrides);
  return list.map((a) => (overrides[a.id] ? { ...a, status: overrides[a.id] } : a));
}

export function overrideAlert(id, status) {
  alertStatusOverrides.update((m) => ({ ...m, [id]: status }));
  alerts.update((list) => list.map((a) => (a.id === id ? { ...a, status } : a)));
}

export async function refreshModelInfo(force = false) {
  if (get(mode) === 'demo') {
    modelInfo.set({ demo: true, ...getDemoModelInfo() });
    return;
  }
  const res = await api.modelInfo();
  if (res.ok && res.data?.status === 'success') {
    modelInfo.set({ demo: false, ...res.data.data });
  } else if (!get(modelInfo) || force) {
    modelInfo.set({ demo: true, ...getDemoModelInfo(), unavailable: true });
  }
}

function getDemoModelInfo() {
  // Demo mode: plausible transformer details, clearly labelled as simulated by callers.
  return {
    architecture: { type: 'Tabular Transformer Encoder with Multi-Head Self-Attention', d_model: 64, n_heads: 4, n_layers: 3, dim_feedforward: 128, dropout: 0.15, num_features: 16 },
    evaluation_mode: 'Simulated evaluation (DEMO — not a real benchmark)',
    overall_metrics: { accuracy: 99.1, precision: 99.0, recall: 98.9, f1_score: 98.9 },
    per_class_metrics: Object.fromEntries(LIVE_CLASSES.map((c) => [c, { precision: 99.0, recall: 98.9, f1_score: 98.9, support: 160 }])),
    confusion_matrix: LIVE_CLASSES.map(() => LIVE_CLASSES.map(() => 0)).map((r, i) => r.map((v, j) => (i === j ? 158 + i : 0))),
    confusion_matrix_labels: LIVE_CLASSES,
    training_history: {
      epochs: Array.from({ length: 20 }, (_, i) => i + 1),
      train_loss: Array.from({ length: 20 }, (_, i) => +(1.05 * Math.exp(-0.34 * i) + 0.017).toFixed(4)),
      val_loss: Array.from({ length: 20 }, (_, i) => +(1.12 * Math.exp(-0.3 * i) + 0.024).toFixed(4))
    },
    training_samples: 3200,
    validation_samples: 800
  };
}

/* ------------------------------------------------------------------ */
/* Demo engine                                                         */
/* ------------------------------------------------------------------ */

function stopDemo() {
  if (demoTimer) { clearInterval(demoTimer); demoTimer = null; }
}

function startDemo() {
  stopDemo();
  // seed demo alerts once so history pages aren't empty
  if (demoAlertPool.length === 0) {
    demoAlertPool = genDemoAlerts(28);
    alerts.set(mergeAlertStates(demoAlertPool));
    const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
    for (const a of demoAlertPool) counts[a.severity] = (counts[a.severity] || 0) + 1;
    severityCountVal = counts;
  }
  const tick = () => {
    const attackRate = get(settings).demoAttackRate / 100;
    const attack = Math.random() < attackRate
      ? DEMO_CLASSES[1 + Math.floor(Math.random() * (DEMO_CLASSES.length - 1))]
      : 'NORMAL';
    const result = genPredictionEvents(attack);
    demoCounters.packets += 1 + Math.floor(Math.random() * 3);
    if (result.prediction !== 'NORMAL') {
      demoAlertPool = [{ ...result.alert, id: result.alert?.id || 'AL-' + Date.now().toString().slice(-4) }, ...demoAlertPool].slice(0, 120);
      severityCountVal[result.severity] = (severityCountVal[result.severity] || 0) + 1;
      alerts.set(mergeAlertStates(demoAlertPool));
    }
    handlePredictionEvent(result);
    refreshOverview();
  };
  tick();
  demoTimer = setInterval(tick, clamp(get(settings).demoSpeed, 400, 6000));
}

// react to demo speed changes
settings.subscribe((s) => {
  if (!destroyed && get(mode) === 'demo' && demoTimer) startDemo();
});

/* Demo traffic series builder (rolling) */
const demoSeries = [];
function buildDemoTrafficSeries() {
  const inB = 660 + Math.sin(Date.now() / 5200) * 140 + Math.random() * 90;
  const outB = 470 + Math.sin(Date.now() / 6100 + 1) * 110 + Math.random() * 70;
  const lat = 21 + Math.random() * 26 + (Math.random() < 0.08 ? 190 : 0);
  demoSeries.push({
    t: Date.now(),
    timestamp: new Date().toISOString().slice(0, 19),
    request_frequency: +inB.toFixed(1),
    response_time: Math.round(lat),
    inbound: inB, outbound: outB, latency: lat,
    pps: 240 + Math.random() * 410,
    bandwidth: clamp(38 + Math.random() * 42, 5, 99)
  });
  if (demoSeries.length > 90) demoSeries.shift();
  return demoSeries;
}

/* ------------------------------------------------------------------ */
/* WebSocket (live)                                                    */
/* ------------------------------------------------------------------ */

function wsUrl() {
  const s = get(settings);
  return s.wsUrl || (location.origin.replace(/^http/, 'ws') + '/ws');
}

function connectWS() {
  if (get(mode) !== 'live' || destroyed) return;
  try { ws?.close?.(); } catch (e) { /* ignore */ }
  const url = wsUrl();
  try {
    ws = new WebSocket(url);
  } catch (e) {
    wsStatus.set('closed');
    return;
  }
  wsStatus.set('connecting');
  ws.onopen = () => { wsStatus.set('open'); wsRetry = 0; };
  ws.onmessage = (msg) => {
    try {
      const payload = JSON.parse(msg.data);
      if (payload.type === 'event' && payload.data) {
        handlePredictionEvent(payload.data, Date.now());
      }
    } catch (e) { /* ignore malformed frame */ }
  };
  ws.onerror = () => wsStatus.set('closed');
  ws.onclose = () => {
    wsStatus.set('closed');
    if (get(mode) === 'live' && !destroyed) {
      wsRetry++;
      if (wsRetry <= 5) setTimeout(connectWS, 4000);
      else degradeToDemo('WebSocket stream unavailable after 5 attempts.');
    }
  };
}

function degradeToDemo(reason) {
  if (get(mode) === 'demo') return;
  stopLive();
  backendInfo.set(null);
  startDemoMode();
  pushToast('info', 'Switched to DEMO mode', reason || 'Backend unreachable — showing simulated data.');
}

/* ------------------------------------------------------------------ */
/* Mode switching                                                      */
/* ------------------------------------------------------------------ */

function stopLive() {
  try { ws?.close?.(); } catch (e) { /* ignore */ }
  ws = null;
  if (overviewTimer) { clearInterval(overviewTimer); overviewTimer = null; }
  if (alertsTimer) { clearInterval(alertsTimer); alertsTimer = null; }
}

function stopAll() { stopDemo(); stopLive(); }

export async function init() {
  destroyed = false;
  const health = await api.health();
  if (health.ok && health.data) {
    startLiveMode(health.data);
  } else {
    startDemoMode();
  }
}

function startLiveMode(info) {
  backendInfo.set(info);
  mode.set('live');
  refreshOverview();
  refreshAlerts(true); // initial load is not throttled
  refreshModelInfo(true);
  connectWS();
  overviewTimer = setInterval(refreshOverview, 10000);
  alertsTimer = setInterval(refreshAlerts, 15000);
  pushToast('ok', 'Backend connected', 'FastAPI + Transformer inference pipeline online.');
}

function startDemoMode() {
  mode.set('demo');
  backendInfo.set(null);
  wsStatus.set('closed');
  startDemo();
  refreshOverview();
  refreshModelInfo();
}

export async function retestConnection() {
  const wasMode = get(mode);
  stopAll();
  mode.set('connecting');
  const health = await api.health();
  if (health.ok && health.data) {
    startLiveMode(health.data);
    return { ok: true, info: health.data };
  }
  startDemoMode();
  return { ok: false, reason: `Backend not reachable (${health.error || 'no response'})` };
}

/** Manual attack injection (Simulation controls). Returns { ok, data, ms } */
export async function injectAttack(attackType = 'RANDOM', stationId = null) {
  const start = performance.now();
  if (get(mode) === 'demo') {
    await new Promise((r) => setTimeout(r, 140 + Math.random() * 420)); // simulated pipeline latency
    const result = genPredictionEvents(attackType === 'RANDOM' ? null : attackType);
    demoCounters.packets += 1;
    if (result.prediction !== 'NORMAL') {
      demoAlertPool = [{ ...result.alert }, ...demoAlertPool].slice(0, 120);
      alerts.set(mergeAlertStates(demoAlertPool));
    }
    handlePredictionEvent(result);
    refreshOverview();
    return { ok: true, data: { status: 'success', data: result }, ms: Math.round(performance.now() - start) };
  }
  const res = await api.simulate(attackType, stationId);
  if (res.ok && res.data?.status === 'success' && res.data.data) {
    handlePredictionEvent(res.data.data, Date.now());
    latencySamples.update((s) => [...s.slice(-49), res.ms]);
    refreshOverview();
  }
  return { ...res, ms: res.ms };
}

/* Global search index (pages + stations + recent alerts) */
export function resultsFor(q) {
  const query = String(q).trim().toLowerCase();
  if (!query) return [];
  const out = [];
  for (const item of NAV_ITEMS) {
    if (item.label.toLowerCase().includes(query)) {
      out.push({ kind: 'page', id: item.id, icon: item.icon, title: item.label, sub: 'navigate' });
    }
  }
  for (const st of (get(overview)?.stations || [])) {
    if (String(st.id).toLowerCase().includes(query) || String(st.name || '').toLowerCase().includes(query)) {
      out.push({ kind: 'station', id: st.id, icon: 'plug-zap', title: st.id, sub: st.name || 'charging station' });
    }
  }
  for (const a of get(alerts).slice(0, 50)) {
    const hay = String(a.id || '') + ' ' + String(a.detected_attack_type || '');
    if (hay.toLowerCase().includes(query)) {
      out.push({ kind: 'alert', id: a.id, icon: 'shield-alert', title: `${a.id} — ${a.detected_attack_type}`, sub: `alert · ${a.severity || ''}` });
    }
  }
  return out.slice(0, 9);
}

export function pauseStream(v) {
  streamPaused.set(v);
}

export function clearStream() {
  packets.set([]);
}

export function destroyLive() {
  destroyed = true;
  stopAll();
}
