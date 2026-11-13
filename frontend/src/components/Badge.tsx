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
      "NORMAL": "bg-[var(--atk-normal-bg)] text-[var(--atk-normal-fg)] border-[var(--atk-normal-bd)]",
      "DoS ATTACK": "bg-[var(--atk-dos-bg)] text-[var(--atk-dos-fg)] border-[var(--atk-dos-bd)]",
      "DATA TAMPERING": "bg-[var(--atk-tamper-bg)] text-[var(--atk-tamper-fg)] border-[var(--atk-tamper-bd)]",
      "UNAUTHORIZED ACCESS": "bg-[var(--atk-unauth-bg)] text-[var(--atk-unauth-fg)] border-[var(--atk-unauth-bd)]",
      "MALWARE ACTIVITY": "bg-[var(--atk-malware-bg)] text-[var(--atk-malware-fg)] border-[var(--atk-malware-bd)]",
    };
    badgeClass += ` ${colorMap[attackType]}`;
  }

  return (
    <span className={`${badgeClass} ${className || ""}`}>
      {children}
    </span>
  );
}
