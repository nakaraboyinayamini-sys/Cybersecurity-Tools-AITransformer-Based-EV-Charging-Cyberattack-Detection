/**
 * NEXUS GUARD v2.0 — Severity & Attack Badges
 */

import React from "react";
import { SeverityLevel, AttackClass } from "../types";

interface BadgeProps {
  severity?: SeverityLevel;
  attackType?: AttackClass;
  className?: string;
  children?: React.ReactNode;
}

export function Badge({ severity, attackType, className, children }: BadgeProps) {
  let badgeClass = "badge";

  if (severity) {
    badgeClass += ` badge-${severity.toLowerCase()}`;
  }

  if (attackType) {
    const colorMap: Record<AttackClass, string> = {
      "NORMAL": "bg-emerald-500/15 text-emerald-400 border-emerald-500/50",
      "DoS ATTACK": "bg-red-500/15 text-red-400 border-red-500/50",
      "DATA TAMPERING": "bg-amber-500/15 text-amber-400 border-amber-500/50",
      "UNAUTHORIZED ACCESS": "bg-orange-500/15 text-orange-400 border-orange-500/50",
      "MALWARE ACTIVITY": "bg-purple-500/15 text-purple-400 border-purple-500/50",
    };
    badgeClass += ` ${colorMap[attackType]}`;
  }

  return (
    <span className={`${badgeClass} ${className || ""}`}>
      {children}
    </span>
  );
}
