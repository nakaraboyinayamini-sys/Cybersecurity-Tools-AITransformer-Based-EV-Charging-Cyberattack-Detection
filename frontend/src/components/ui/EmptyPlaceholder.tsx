/**
 * NEXUS GUARD v2.0 — Empty State Placeholder
 * Text-led empty state with an optional next action.
 */

import React from "react";
import { Activity } from "lucide-react";
import { PremiumButton } from "./PremiumButton";

interface EmptyPlaceholderProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: { label: string; onClick: () => void; variant?: "primary" | "ghost" | "outline" };
}

export function EmptyPlaceholder({
  title,
  subtitle,
  icon = <Activity className="w-6 h-6" strokeWidth={1.8} />,
  action,
}: EmptyPlaceholderProps) {
  return (
    <div className="empty-placeholder">
      <div className="empty-icon" aria-hidden="true">
        {icon}
      </div>
      <h3 className="font-display">{title}</h3>
      {subtitle && <p>{subtitle}</p>}
      {action && (
        <PremiumButton
          variant={action.variant ?? "outline"}
          size="sm"
          onClick={action.onClick}
        >
          {action.label}
        </PremiumButton>
      )}
    </div>
  );
}
