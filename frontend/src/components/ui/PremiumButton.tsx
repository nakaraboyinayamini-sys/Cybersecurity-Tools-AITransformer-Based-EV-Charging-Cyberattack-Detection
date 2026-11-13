/**
 * NEXUS GUARD v2.0 — Premium Button
 * Gradient primary, ripple click effect, loading state, icon support.
 */

import React from "react";

type Variant = "primary" | "secondary" | "ghost" | "outline" | "danger" | "emerald" | "cyan";
type Size = "sm" | "md" | "lg";

interface PremiumButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
}

const variantClasses: Record<Variant, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  ghost: "btn-ghost",
  outline: "btn-outline",
  danger: "btn-danger",
  emerald: "btn-emerald",
  cyan: "btn-cyan",
};

const sizeClasses: Record<Size, string> = {
  sm: "btn-sm",
  md: "",
  lg: "btn-lg",
};

export function PremiumButton({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  iconLeft,
  iconRight,
  children,
  className = "",
  ...props
}: PremiumButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`btn-premium ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
    >
      {loading && <span className="btn-spinner mr-1"></span>}
      {iconLeft && <span className="mr-1">{iconLeft}</span>}
      {children}
      {iconRight && <span className="ml-1">{iconRight}</span>}
    </button>
  );
}
