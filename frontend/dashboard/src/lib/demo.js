/* ============================================================================
   DEMO / SIMULATION data engine
   Generates data that mirrors the real FastAPI backend contract exactly so
   UI code paths are identical. Everything produced here is SIMULATED and the
   UI must display it behind a clearly-labelled DEMO banner.
   ========================================================================== */

import { fmtNum } from './format.js';

/* --- Taxonomy (backend classes + prompt's "False Charging Commands") -------
    LIVE mode uses the backend's 4 attack classes; DEMO adds the 5th. */
export const LIVE_CLASSES = ['NORMAL', 'DoS ATTACK', 'DATA TAMPERING', 'UNAUTHORIZED ACCESS', 'MALWARE ACTIVITY'];
export const DEMO_CLASSES = [...LIVE_CLASSES, 'FALSE CHARGING'];

export const ATTACK_META = {
  'NORMAL':                 { label: 'Normal Traffic',            short: 'NORMAL',   color: 'var(--ac-emerald)', hex: '#0e7a5f' },
  'DoS ATTACK':             { label: 'Denial of Service (DoS)',    short: 'DoS',      color: 'var(--ac-red)',     hex: '#d92d20' },
  'DATA TAMPERING':         { label: 'Data Tampering',             short: 'TAMPER',   color: 'var(--ac-amber)',   hex: '#b45309' },
  'UNAUTHORIZED ACCESS':    { label: 'Unauthorized Access',        short: 'UNAUTH',   color: 'var(--ac-orange)',  hex: '#c2410c' },
  'FALSE CHARGING':         { label: 'False Charging Commands',    short: 'FALSE-CMDS', color: 'var(--ac-cyan)',  hex: '#2f6fd6' },
  'MALWARE ACTIVITY':       { label: 'Malware Activity',           short: 'MALWARE',  color: 'var(--ac-purple)',  hex: '#6941c6' }
};

export const TAXONOMY = [
  { type: 'DoS ATTACK',           severity: 'CRITICAL', desc: 'High-frequency request flooding, packet bursts and latency surges on station controllers.', indicators: ['RPS spike 180–600 req/s', 'Latency > 300 ms', 'Packet surge > 20k', 'Session suspension'] },
  { type: 'DATA TAMPERING',       severity: 'HIGH',     desc: 'Physical–electrical inconsistency: recorded voltage, current or energy violate conservation laws.', indicators: ['P ≠ V·I mismatch', 'Energy skew 15–380%', 'Integrity score < 0.70', 'Checksum failure'] },
  { type: 'UNAUTHORIZED ACCESS',  severity: 'HIGH',     desc: 'Repeated authentication failures, rogue IP/MAC and invalid RFID authorization tokens.', indicators: ['Auth status failed (0)', 'Rogue IP identifier', 'OCPP_Authorize loop', 'Brute-force stuffing'] },
  { type: 'FALSE CHARGING',       severity: 'MEDIUM',   desc: 'RemoteStart / contactor commands issued outside an authorized charging session or tariff window.', indicators: ['StartTransaction w/o Authorize', 'Contactor cycle abnormal', 'Off-window remote start', 'Meter divergence'] },
  { type: 'MALWARE ACTIVITY',     severity: 'CRITICAL', desc: 'Out-of-order OCPP command sequences, rogue firmware triggers and unexpected relay control.', indicators: ['Cmd freq 45–140/min', 'Out-of-order firmware call', 'Abnormal relay cycle', 'Integrity drops'] }
];

export const FEATURES = ['voltage_dev', 'energy_rate_dev', 'packet_rate', 'request_freq', 'response_time_ms', 'auth_fail_rate', 'command_freq', 'integrity_score', 'traffic_intensity', 'protocol_type_idx', 'station_load_factor'];

/* --- Utilities ------------------------------------------------------------ */
let seeder = 99;
export const rnd = () => { seeder = (seeder * 1103515245 + 12345) % 2147483648; return seeder / 2147483648; };
export const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
export const between = (a, b) => a + rnd() * (b - a);
export const iBetween = (a, b) => Math.floor(between(a, b + 1));

const randIp = (fakePublic = 0) => {
  if (rnd() < fakePublic) return pick(['203.0.113.', '198.51.100.', '45.33.', '185.220.']) + iBetween(2, 250);
  return pick(['10.8.', '10.16.', '172.20.']) + iBetween(1, 40) + '.' + iBetween(2, 250);
};

/* --- Stations (mirrors backend/config.py STATIONS) ------------------------ */
export const DEMO_STATIONS = [
  { id: 'EV-CS-01', name: 'Station 01 — North Campus',   location: 'North Campus Grid A',    type: 'DC Fast Charger', max_power: 150, x: 22, y: 26 },
  { id: 'EV-CS-02', name: 'Station 02 — Fleet Depot',    location: 'Fleet Depot Substation', type: 'DC Fast Charger', max_power: 120, x: 55, y: 18 },
  { id: 'EV-CS-03', name: 'Station 03 — Commercial Hub', location: 'Commercial Hub Feeder',  type: 'AC Level 2',      max_power: 50,  x: 78, y: 38 },
  { id: 'EV-CS-04', name: 'Station 04 — Express Plaza',  location: 'Express Plaza Ring',     type: 'DC Fast Charger', max_power: 150, x: 34, y: 58 },
  { id: 'EV-CS-05', name: 'Station 05 — Tech Park',      location: 'Tech Park Microgrid',    type: 'AC Level 2',      max_power: 50,  x: 66, y: 72 },
  { id: 'EV-CS-06', name: 'Station 06 — Terminal Grid',  location: 'Terminal Grid Tie',      type: 'DC Fast Charger', max_power: 100, x: 15, y: 46 }
];

const CHARGING_STATES = ['Charging', 'Charging', 'Idle', 'Charging', 'Preparing', 'Faulted'];

export function demoStation(status) {
  return {
    id: 'EV-CS-01',
    current_power: +between(30, status === 'UNDER_ATTACK' ? 150 : 110).toFixed(1),
    current_voltage: status === 'UNDER_ATTACK' ? +between(390, 460).toFixed(1) : +between(226, 404).toFixed(1),
    current_current: +between(8, 62).toFixed(1),
    active_sessions: iBetween(1, 4),
    total_energy_kwh: +between(120, 3400).toFixed(1),
    charging_state: pick(CHARGING_STATES),
    last_attack_type: status === 'NORMAL' ? 'None' : pick(LIVE_CLASSES.slice(1)),
    network_packet_count: iBetween(120, 900)
  };
}

/* --- Live counters (in-memory) -------------------------------------------- */
export const demoCounters = {
  packets: 0, bytes: 0, threats: 0, critical: 0, blocked: 0,
  tcp: 0, udp: 0, icmp: 0, other: 0, inBytes: [], outBytes: [], pps: [],
  blockedIps: new Set(),
  anomalyFlags: []
};

/* --- Packet generator ------------------------------------------------------ */
const OCPP_MSGS = ['OCPP_MeterValues', 'OCPP_Heartbeat', 'OCPP_StatusNotification', 'OCPP_Authorize', 'OCPP_StartTransaction', 'OCPP_Healthcheck'];
const CLASSIF = ['MeterValues Stream', 'Heartbeat', 'Status Notification', 'TLS Session', 'OCPP Authorize', 'TCP Keepalive', 'DHCP Lease'];

export function genPacket() {
  const now = Date.now();
  const attackTone = rnd() < 0.06;
  const proto = (() => { const r = rnd(); return r < 0.66 ? 'TCP' : r < 0.94 ? 'UDP' : 'ICMP'; })();
  const size = attackTone ? iBetween(40, 128) : Math.round(between(between(52, 90), 1440));
  demoCounters.bytes += size;
  demoCounters.packets++;
  const predicted = genPredictionWeighted();
  return {
    ts: now,
    src: randIp(0.1),
    dst: randIp(0.02),
    proto,
    port: proto === 'UDP' ? pick([53, 67, 5000]) : pick([8080, 443, 5060]),
    size,
    classification: attackTone ? pick(OCPP_MSGS) : pick(CLASSIF),
    prediction: predicted,
    status: predicted !== 'NORMAL' ? (rnd() < 0.34 ? 'BLOCKED' : 'FLAGGED') : 'OK',
    flagged: predicted !== 'NORMAL',
    station: pick(DEMO_STATIONS).id
  };
}

function genPredictionWeighted() {
  const r = rnd();
  if (r < 0.9) return 'NORMAL';
  return pick(['DoS ATTACK', 'DATA TAMPERING', 'UNAUTHORIZED ACCESS', 'MALWARE ACTIVITY', 'FALSE CHARGING']);
}

/* --- Prediction event generator (mirrors backend simulate result) --------- */
const PROTOCOL_TYPES = ['OCPP_MeterValues', 'OCPP_StatusNotification', 'OCPP_Authorize', 'OCPP_StartTransaction', 'OCPP_Heartbeat', 'OCPP_FirmwareUpdate', 'OCPP_RemoteStartTransaction'];

export function genPredictionEvents(attackHint = null) {
  const prediction = attackHint === 'RANDOM' || !attackHint
    ? genPredictionWeighted()
    : attackHint;
  const station = pick(DEMO_STATIONS);
  const isAtk = prediction !== 'NORMAL';
  const confidence = isAtk ? +between(84, 99.6).toFixed(1) : +between(97.5, 99.9).toFixed(1);
  const classes = DEMO_CLASSES;
  const probabilities = {};
  const main = confidence;
  let rest = 100 - main;
  classes.forEach((c) => { probabilities[c] = 0; });
  probabilities[prediction] = main;
  const others = classes.filter((c) => c !== prediction);
  const weights = others.map(() => 0.2 + rnd());
  const wsum = weights.reduce((a, b) => a + b, 0);
  others.forEach((c, i) => { probabilities[c] = +(rest * weights[i] / wsum).toFixed(1); });

  const rawAtk = isAtk && (prediction === 'DoS ATTACK');
  const raw_telemetry = {
    timestamp: new Date().toISOString().slice(0, 19),
    ev_id: 'EV-' + iBetween(100, 999),
    session_id: 'SES-' + Math.random().toString(36).slice(2, 10).toUpperCase(),
    charging_station_id: station.id,
    protocol_message_type: isAtk ? pick(PROTOCOL_TYPES) : pick(OCPP_MSGS),
    voltage: +between(228, 408).toFixed(1),
    current: +between(10, 60).toFixed(1),
    power: +between(4, 88).toFixed(1),
    energy_consumed: +between(0.4, 22).toFixed(1),
    network_packet_count: rawAtk ? iBetween(20000, 34000) : iBetween(60, 900),
    request_frequency: rawAtk ? +between(180, 600).toFixed(1) : +between(0.4, 9).toFixed(1),
    response_time: rawAtk ? +between(310, 480).toFixed(0) : +between(18, 90).toFixed(0),
    authentication_status: prediction === 'UNAUTHORIZED ACCESS' ? 0 : 1,
    command_frequency: isAtk ? +between(45, 140).toFixed(1) : +between(2, 14).toFixed(1),
    data_integrity_score: +(prediction === 'DATA TAMPERING' ? between(0.31, 0.69) : between(0.93, 0.995)).toFixed(3)
  };
  const extracted_features = {
    norm_voltage: +between(0.55, 0.98).toFixed(3),
    norm_current: +between(0.2, 0.9).toFixed(3),
    norm_power: +between(0.1, 0.88).toFixed(3),
    norm_energy: +between(0.05, 0.8).toFixed(3),
    voltage_dev: +between(0, isAtk ? 0.18 : 0.03).toFixed(3),
    energy_rate_dev: +(prediction === 'DATA TAMPERING' ? between(0.15, 0.42) : between(0, 0.06)).toFixed(3),
    packet_rate: +(raw_telemetry.network_packet_count / 60).toFixed(3),
    request_freq: raw_telemetry.request_frequency,
    response_time_ms: raw_telemetry.response_time,
    auth_fail_rate: prediction === 'UNAUTHORIZED ACCESS' ? 1 : 0,
    command_freq: raw_telemetry.command_frequency,
    integrity_score: raw_telemetry.data_integrity_score,
    traffic_intensity: +(raw_telemetry.request_frequency / 25 + raw_telemetry.response_time / 250 + raw_telemetry.network_packet_count / 10000).toFixed(3),
    session_duration: +between(6, 52).toFixed(1),
    protocol_type_idx: iBetween(0, 7),
    station_load_factor: +between(0.15, 0.95).toFixed(3)
  };

  const attention_weights = {};
  FEATURES.forEach((f) => { attention_weights[f] = +(rnd() * 9 + 1).toFixed(1); });
  const totalAttn = Object.values(attention_weights).reduce((a, b) => a + b, 0);
  Object.keys(attention_weights).forEach((k) => attention_weights[k] = +((attention_weights[k] / totalAttn) * 100).toFixed(1));

  const severity = isAtk
    ? (confidence >= 93 && (prediction === 'DoS ATTACK' || prediction === 'MALWARE ACTIVITY') ? 'CRITICAL'
      : confidence >= 88 ? 'HIGH' : 'MEDIUM')
    : 'LOW';

  const triggered = isAtk
    ? [
        rawAtk ? `Request frequency ${raw_telemetry.request_frequency} req/s` : null,
        `Data integrity score ${raw_telemetry.data_integrity_score}`,
        prediction === 'UNAUTHORIZED ACCESS' ? 'authentication_status = Failed (0)' : null,
        `Packet count ${fmtNum(raw_telemetry.network_packet_count)}`
      ].filter(Boolean).slice(0, 3).join(' · ')
    : 'No malicious indicators above threshold';

  const recommended = isAtk
    ? ({
      'DoS ATTACK': 'Enable rate-limiting on CSMS edge; temporarily suspend controller session.',
      'DATA TAMPERING': 'Quarantine meter readings; snapshot local registers and invoke reconciliation audit.',
      'UNAUTHORIZED ACCESS': 'Revoke session tokens; rotate RFID credentials; blacklist source MAC/IP.',
      'FALSE CHARGING': 'Void remote start command; require operator re-authorization and log OCPP message trace.',
      'MALWARE ACTIVITY': 'Isolate station network segment; deny firmware update; preserve volatile memory image.'
    })[prediction]
    : 'No action required — telemetry nominal.';

  const alert = isAtk
    ? {
        id: 'AL-' + (demoCounters.alertsId = (demoCounters.alertsId ?? iBetween(4000, 9800)) + 1),
        station_id: station.id,
        detected_attack_type: prediction,
        confidence_score: confidence,
        severity,
        triggered_features: triggered,
        recommended_response: recommended,
        timestamp: new Date().toISOString().slice(0, 19),
        status: 'NEW'
      }
    : null;
  if (isAtk) { demoCounters.threats++; if (severity === 'CRITICAL') demoCounters.critical++; }

  return {
    prediction, confidence, severity, probabilities, attention_weights,
    alert,
    raw_telemetry, extracted_features,
    pipeline_trace: {
      stage_1_injection: { station_id: station.id, ev_id: raw_telemetry.ev_id, protocol: raw_telemetry.protocol_message_type, voltage: raw_telemetry.voltage, power: raw_telemetry.power },
      stage_2_analysis: { request_frequency: raw_telemetry.request_frequency, response_time_ms: raw_telemetry.response_time, network_packets: raw_telemetry.network_packet_count, auth_status: raw_telemetry.authentication_status, data_integrity: raw_telemetry.data_integrity_score },
      stage_3_features: extracted_features,
      stage_4_transformer: { prediction, confidence, probabilities, top_attention_features: Object.entries(attention_weights).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([feature, weight]) => ({ feature, weight })) },
      stage_5_alert: alert
    }
  };
}

/* --- Alerts pool for demo feeds ------------------------------------------- */
export function genDemoAlerts(n = 26) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = iBetween(1, 70);
    const sev = pick(['CRITICAL', 'HIGH', 'HIGH', 'MEDIUM', 'MEDIUM', 'LOW']);
    const atk = sev === 'LOW' ? 'FALSE CHARGING' : pick(TAXONOMY.filter((a) => a.severity !== 'LOW')).type;
    out.push({
      id: 'AL-' + (9820 - i * 3),
      station_id: pick(DEMO_STATIONS).id,
      detected_attack_type: atk,
      confidence_score: +between(sev === 'LOW' ? 74 : 88, 99.4).toFixed(1),
      severity: sev,
      triggered_features: pick([
        'RPS 212 req/s · latency 340ms · 21.4k pkt burst',
        'P–V·I mismatch 164% · integrity 0.58',
        'authorize failures ×14 · rogue MAC 8C:1F',
        'out-of-order FirmwareUpdate · relay cycle ×7',
        'meter divergence 22% · off-window remote start'
      ]),
      recommended_response: 'Auto-generated mitigation playbook attached to incident.',
      timestamp: new Date(Date.now() - t * 60000).toISOString().slice(0, 19),
      status: pick(['NEW', 'NEW', 'INVESTIGATING', 'RESOLVED'])
    });
  }
  return out.sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1));
}

/* --- Overview snapshot (demo mode) ---------------------------------------- */
export function genDemoOverview(packetRows = [], predictionEvents = [], alertPool = []) {
  /* Sticky station states: recent alerts hold a station in a hot state so the UI
     doesn't flicker between refreshes. */
  const stationStates = DEMO_STATIONS.map((s) => {
    const last = alertPool.find((a) => a.station_id === s.id);
    const ageMin = last ? (Date.now() - (new Date(String(last.timestamp).replace(' ', 'T')).getTime() || Date.now())) / 60000 : Infinity;
    const status = ageMin < 4 ? 'UNDER_ATTACK' : ageMin < 9 ? 'SUSPICIOUS' : 'NORMAL';
    const base = demoStation(status);
    return { ...s, ...base, status, last_attack_type: last?.detected_attack_type || base.last_attack_type };
  });
  const distribution = { NORMAL: 0 };
  LIVE_CLASSES.slice(1).forEach((c) => { distribution[c] = 0; });
  distribution['FALSE CHARGING'] = 0;
  for (const ev of predictionEvents) distribution[ev.prediction] = (distribution[ev.prediction] || 0) + 1;
  distribution.NORMAL = Math.max(12, Math.round(demoCounters.packets * 0.94));

  return {
    kpis: {
      total_stations: DEMO_STATIONS.length,
      active_sessions: stationStates.reduce((a, s) => a + s.active_sessions, 0),
      network_events: demoCounters.packets,
      threats_detected: demoCounters.threats,
      blocked_connections: demoCounters.blocked,
      critical_alerts: demoCounters.critical,
      stations_status_summary: {
        normal: stationStates.filter((s) => s.status === 'NORMAL').length,
        suspicious: stationStates.filter((s) => s.status === 'SUSPICIOUS').length,
        under_attack: stationStates.filter((s) => s.status === 'UNDER_ATTACK').length
      }
    },
    attack_distribution: distribution,
    stations: stationStates
  };
}

/* --- Simulated model comparison (DEMO ONLY — labelled in UI) -------------- */
export const DEMO_MODEL_COMPARISON = {
  disclosure: 'SIMULATED benchmark — shown only in DEMO mode.',
  models: [
    { name: 'SVM (RBF)',       accuracy: 93.8, precision: 92.9, recall: 93.4, f1: 93.1,  params: '48.2k',  inferMs: 1.4,  confusion: null },
    { name: 'LSTM',            accuracy: 96.4, precision: 96.1, recall: 95.8, f1: 95.9,  params: '96.4k',  inferMs: 4.8,  confusion: null },
    { name: 'CNN (1D)',        accuracy: 97.2, precision: 97.0, recall: 96.7, f1: 96.8,  params: '112.1k', inferMs: 2.3,  confusion: null },
    { name: 'Transformer',     accuracy: 99.1, precision: 99.0, recall: 98.9, f1: 98.9,  params: '214.6k', inferMs: 11.2, best: true }
  ]
};
