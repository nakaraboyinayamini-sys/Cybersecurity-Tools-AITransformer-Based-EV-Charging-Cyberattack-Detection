/**
 * NEXUS GUARD v2.0 — Premium Card
 * Light-themed glass card with animated top accent border and hover lift.
 */

import React from "react";

interface PremiumCardProps {
  children?: React.ReactNode;
  className?: string;
  accent?: "cyan" | "blue" | "indigo" | "emerald" | "red" | "purple" | "amber";
}

export function PremiumCard({ children, className = "", accent = "cyan" }: PremiumCardProps) {
  return (
    <div className={`premium-card ${className}`} data-accent={accent}>
      {children}
    </div>
  );
}
