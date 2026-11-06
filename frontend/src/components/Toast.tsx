/**
 * NEXUS GUARD v2.0 — Toast Notification Component
 */

import React from "react";
import { Notification } from "../types";

interface ToastProps {
  notification: Notification | null;
}

export function Toast({ notification }: ToastProps) {
  if (!notification) return null;

  const isDanger = notification.type === "danger";
  const isSuccess = notification.type === "success";
  const isWarning = notification.type === "warning";

  return (
    <div
      className={`toast fixed top-5 right-5 z-50 px-5 py-3.5 rounded-xl shadow-2xl border flex items-center gap-3 backdrop-blur-xl max-w-md ${
        isDanger
          ? "bg-red-950/90 border-red-500/60 text-red-100"
          : isSuccess
          ? "bg-emerald-950/90 border-emerald-500/60 text-emerald-100"
          : isWarning
          ? "bg-amber-950/90 border-amber-500/60 text-amber-100"
          : "bg-cyan-950/90 border-cyan-500/60 text-cyan-100"
      }`}
    >
      <span
        className={`w-2.5 h-2.5 rounded-full ${
          isDanger
            ? "bg-red-400 pulse-glow-red"
            : isSuccess
            ? "bg-emerald-400 pulse-glow-green"
            : isWarning
            ? "bg-amber-400 pulse-glow-amber"
            : "bg-cyan-400 pulse-glow-cyan"
        }`}
      ></span>
      <span className="font-mono text-xs font-semibold leading-relaxed">
        {notification.msg}
      </span>
    </div>
  );
}
