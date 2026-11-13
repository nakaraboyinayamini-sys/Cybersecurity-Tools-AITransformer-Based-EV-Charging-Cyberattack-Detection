/**
 * NEXUS GUARD v2.0 — KPI Card Component
 */

import type { CSSProperties } from "react";

interface KpiCardProps {
  label: string;
  value: number | string;
  suffix?: string;
  sub?: string;
  accent?: string;
  status?: string;
}

export function KpiCard({
  label,
  value,
  suffix,
  sub,
  accent = "var(--ac-cyan)",
  status,
}: KpiCardProps) {
  return (
    <div
      className="kpi-card fade-in-up"
      style={{ "--kpi-accent": accent } as CSSProperties}
    >
      <div className="kpi-label">{label}</div>
      <div className="flex items-baseline justify-between">
        <div className="kpi-value">
          {value}
          {suffix && (
            <span className="text-base font-medium opacity-70">{suffix}</span>
          )}
        </div>
        {status && (
          <span className="text-xs font-mono font-medium" style={{ color: accent }}>
            {status}
          </span>
        )}
      </div>
      {sub && <div className="text-xs text-[var(--text-3)] mt-2 font-mono">{sub}</div>}
    </div>
  );
}
