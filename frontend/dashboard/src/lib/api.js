/* REST client for the FastAPI backend.
   All methods return { ok, data, ms } — never throw. This lets the UI
   degrade gracefully into clearly-labelled DEMO mode. */

import { settings } from './settings.js';
import { get } from 'svelte/store';

async function request(path, opts = {}, timeout = 8000) {
  const base = (get(settings).apiBase || '').replace(/\/+$/, '');
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  const start = performance.now();
  try {
    const res = await fetch(`${base}${path}`, { signal: ctrl.signal, ...opts });
    const data = await res.json();
    return { ok: res.ok, data, ms: Math.round(performance.now() - start) };
  } catch (e) {
    return { ok: false, data: null, error: e?.message || 'network error', ms: Math.round(performance.now() - start) };
  } finally {
    clearTimeout(t);
  }
}

export const api = {
  health: () => request('/api/health', {}, 3500),
  status: () => request('/api/status'),
  overview: () => request('/api/analytics/overview'),
  stations: () => request('/api/stations'),
  station: (id) => request(`/api/stations/${encodeURIComponent(id)}`),
  alerts: (filters = {}) => {
    const q = new URLSearchParams();
    if (filters.limit) q.set('limit', filters.limit);
    if (filters.severity && filters.severity !== 'ALL') q.set('severity', filters.severity);
    if (filters.stationId && filters.stationId !== 'ALL') q.set('station_id', filters.stationId);
    const qs = q.toString();
    return request(`/api/alerts${qs ? '?' + qs : ''}`);
  },
  logs: (filters = {}) => {
    const q = new URLSearchParams();
    q.set('limit', filters.limit ?? 1000);
    if (filters.severity && filters.severity !== 'ALL') q.set('severity', filters.severity);
    if (filters.stationId && filters.stationId !== 'ALL') q.set('station_id', filters.stationId);
    if (filters.search) q.set('search', filters.search);
    return request(`/api/logs?${q.toString()}`);
  },
  modelInfo: () => request('/api/model/info'),
  simulate: (attackType = 'RANDOM', stationId = null) => {
    const q = new URLSearchParams({ attack_type: attackType });
    if (stationId) q.set('station_id', stationId);
    return request(`/api/telemetry/simulate?${q.toString()}`, { method: 'POST' }, 20000);
  },
  retrain: (epochs = 15, samples = 3500) => {
    const q = new URLSearchParams({ epochs: String(epochs), samples: String(samples) });
    return request(`/api/model/retrain?${q.toString()}`, { method: 'POST' }, 120000);
  }
};
