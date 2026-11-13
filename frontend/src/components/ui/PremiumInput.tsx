/**
 * NEXUS GUARD v2.0 — Premium Input
 * Label bound to the control, styled focus ring, helpful placeholders.
 */

import React, { useId } from "react";

interface PremiumInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export function PremiumInput({ label, className = "", id, ...props }: PremiumInputProps) {
  const autoId = useId();
  const inputId = id || autoId;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold text-[var(--text-3)] uppercase tracking-wide mb-1.5"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`field placeholder-premium w-full ${className}`}
        {...props}
      />
    </div>
  );
}
