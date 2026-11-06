import { writable } from 'svelte/store';

/* Hash-based SPA router — works when served statically or behind FastAPI. */

function pageFromHash() {
  const h = (window.location.hash || '').replace(/^#\/?/, '');
  const id = h.split('?')[0] || 'overview';
  return PAGE_IDS.has(id) ? id : 'overview';
}

export const NAV_GROUPS = [
  {
    label: 'Monitoring',
    items: [
      { id: 'overview', label: 'Overview', icon: 'layout-dashboard' },
      { id: 'network', label: 'Live Network Monitoring', icon: 'radar' }
    ]
  },
  {
    label: 'Defense',
    items: [
      { id: 'threats', label: 'Threat Detection', icon: 'siren' },
      { id: 'alerts', label: 'Security Alerts', icon: 'bell-ring' }
    ]
  },
  {
    label: 'Infrastructure',
    items: [{ id: 'stations', label: 'EV Charging Stations', icon: 'plug-zap' }]
  },
  {
    label: 'Intelligence',
    items: [
      { id: 'model', label: 'AI Model Analytics', icon: 'brain-circuit' },
      { id: 'history', label: 'Attack History', icon: 'chart-line' }
    ]
  },
  {
    label: 'System',
    items: [
      { id: 'reports', label: 'Reports', icon: 'file-text' },
      { id: 'settings', label: 'Settings', icon: 'settings' }
    ]
  }
];

export const NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);
export const PAGE_IDS = new Set(NAV_ITEMS.map((i) => i.id));

export const PAGE_TITLES = {
  overview: ['Overview', 'Security operations center — infrastructure at a glance'],
  network: ['Live Network Monitoring', 'Real-time traffic flow, packet stream & anomaly indicators'],
  threats: ['Threat Detection', 'Transformer AI classification & AI explainability'],
  stations: ['EV Charging Stations', 'Charging infrastructure health & security status'],
  alerts: ['Security Alerts', 'Intrusion alert triage, investigation & response'],
  model: ['AI Model Analytics', 'Transformer performance vs baseline classifiers'],
  history: ['Attack History', 'Historical attack analytics & incident timeline'],
  reports: ['Reports', 'Detection audit & export center'],
  settings: ['Settings', 'Appearance, backend connection & simulation preferences']
};

export const route = writable(pageFromHash());

export function navigate(id, params = {}) {
  if (!PAGE_IDS.has(id)) id = 'overview';
  const q = params.severity
    ? `?severity=${encodeURIComponent(params.severity)}`
    : params.q
      ? `?q=${encodeURIComponent(params.q)}`
      : '';
  window.location.hash = `#/${id}${q}`;
  route.set(id);
}

window.addEventListener('hashchange', () => route.set(pageFromHash()));
