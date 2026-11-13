/**
 * NEXUS GUARD v2.0 — Section Header Component
 */

import React from "react";

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  accent?: "cyan" | "red" | "emerald" | "purple" | "blue" | "amber";
  right?: React.ReactNode;
}

const accentDot: Record<string, string> = {
  cyan: "bg-[var(--ac-cyan)]",
  red: "bg-[var(--crit-fg)]",
  emerald: "bg-[var(--ok-fg)]",
  purple: "bg-[var(--ac-indigo)]",
  blue: "bg-[var(--ac-blue)]",
  amber: "bg-[var(--warn-fg)]",
};

export function SectionHeader({
  title,
  subtitle,
  accent = "cyan",
  right,
}: SectionHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-5">
      <div>
        <h3 className="font-display text-sm font-bold text-[var(--text-1)] flex items-center gap-2 uppercase tracking-wide">
          <span className={`w-2 h-2 rounded-full ${accentDot[accent]} animate-pulse`}></span>
          {title}
        </h3>
        {subtitle && <p className="text-sm text-[var(--text-3)] mt-1">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}
