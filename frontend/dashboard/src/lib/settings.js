import { writable } from 'svelte/store';

/* Persisted user settings */

export const DEFAULTS = {
  toastCritical: true,
  toastHigh: true,
  toastMedium: false,
  demoSpeed: 1200,          // ms per demo stream tick
  demoAttackRate: 18,       // % of demo events that are attacks
  ambient: true,
  apiBase: '',              // '' = same origin / Vite proxy
  wsUrl: '',                // '' = same origin /ws
  mitigationUrl: '',        // authorized mitigation backend for IP blocking
  mitigationKey: ''
};

function load() {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem('evshield.settings') || '{}')) };
  } catch (e) {
    return { ...DEFAULTS };
  }
}

export const settings = writable(load());

settings.subscribe((s) => {
  try { document.documentElement.classList.toggle('no-ambient', s.ambient === false); } catch (e) { /* ignore */ }
  try { localStorage.setItem('evshield.settings', JSON.stringify(s)); } catch (e) { /* ignore */ }
});
