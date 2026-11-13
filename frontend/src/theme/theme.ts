/**
 * NEXUS GUARD v2.0 — Theme Utilities
 * Light/dark theme preference persisted in localStorage.
 */

export type Theme = "light" | "dark";
export const THEME_KEY = "nexus-guard-theme";

export function getSavedTheme(): Theme {
  if (typeof window === "undefined") return "light";
  const saved = localStorage.getItem(THEME_KEY) as Theme | null;
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(theme: Theme): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
}
