/**
 * NEXUS GUARD v2.0 — Theme Toggle
 * Switch between light and dark mode with sun/moon icons.
 */

import { Sun, Moon } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      onClick={toggleTheme}
      className="btn-premium btn-ghost btn-sm gap-2"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {isDark ? <Sun className="w-4 h-4 text-[var(--warn-fg)]" /> : <Moon className="w-4 h-4 text-[var(--text-3)]" />}
      <span className="hidden sm:inline text-xs font-mono font-medium">
        {isDark ? "Light Mode" : "Dark Mode"}
      </span>
    </button>
  );
}
