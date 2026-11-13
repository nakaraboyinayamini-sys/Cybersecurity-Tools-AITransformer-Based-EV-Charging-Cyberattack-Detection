/**
 * NEXUS GUARD v2.0 — Toast Notification Component
 * Semantic token colors, AA contrast in light and dark, announced to AT.
 */

import { Notification } from "../types";

interface ToastProps {
  notification: Notification | null;
}

const toneClass: Record<string, string> = {
  danger: "bg-[var(--crit-bg)] border-[var(--crit-bd)] text-[var(--crit-fg)]",
  success: "bg-[var(--ok-bg)] border-[var(--ok-bd)] text-[var(--ok-fg)]",
  warning: "bg-[var(--warn-bg)] border-[var(--warn-bd)] text-[var(--warn-fg)]",
  info: "bg-[var(--info-bg)] border-[var(--info-bd)] text-[var(--info-fg)]",
};

const toneDot: Record<string, string> = {
  danger: "bg-[var(--crit-fg)]",
  success: "bg-[var(--ok-fg)]",
  warning: "bg-[var(--warn-fg)]",
  info: "bg-[var(--info-fg)]",
};

export function Toast({ notification }: ToastProps) {
  if (!notification) return null;

  const type = notification.type || "info";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`toast fixed top-5 right-5 z-50 px-4 py-3 rounded-xl shadow-[var(--shadow-overlay)] border flex items-center gap-3 backdrop-blur-xl max-w-md ${toneClass[type]}`}
    >
      <span className={`w-2.5 h-2.5 rounded-full flex-none ${toneDot[type]}`} aria-hidden="true"></span>
      <span className="text-sm font-semibold leading-snug">{notification.msg}</span>
    </div>
  );
}
