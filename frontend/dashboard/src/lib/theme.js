import { writable } from 'svelte/store';

/* Global dark/light theme. Persisted; applies the .dark class on <html>. */

function initialTheme() {
  try {
    const saved = localStorage.getItem('evshield.theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch (e) { /* ignore */ }
  return 'dark'; // SOC default
}

export const theme = writable(initialTheme());

theme.subscribe((t) => {
  try {
    document.documentElement.classList.toggle('dark', t === 'dark');
    localStorage.setItem('evshield.theme', t);
  } catch (e) { /* ignore */ }
});

export const toggleTheme = () => theme.update((t) => (t === 'dark' ? 'light' : 'dark'));
