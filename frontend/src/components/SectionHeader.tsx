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
  cyan: "bg-cyan-400",
  red: "bg-red-500",
  emerald: "bg-emerald-400",
  purple: "bg-purple-400",
  blue: "bg-blue-400",
  amber: "bg-amber-400",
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
        <h3 className="font-display text-sm font-bold text-white flex items-center gap-2 uppercase tracking-wide">
          <span className={`w-2 h-2 rounded-full ${accentDot[accent]} animate-pulse`}></span>
          {title}
        </h3>
        {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}
