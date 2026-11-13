/**
 * NEXUS GUARD v2.0 — Error State
 * Friendly inline error with a retry action for async views.
 */

import { PremiumButton } from "./PremiumButton";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retrying?: boolean;
}

export function ErrorState({
  title = "Couldn't load this section",
  message = "The security API didn't respond. Check that the backend is running, then try again.",
  onRetry,
  retrying = false,
}: ErrorStateProps) {
  return (
    <div className="error-state" role="alert">
      <div className="empty-icon" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v4.5M12 16h.01" />
        </svg>
      </div>
      <h3>{title}</h3>
      <p>{message}</p>
      {onRetry && (
        <PremiumButton variant="outline" size="sm" onClick={onRetry} loading={retrying}>
          {retrying ? "Retrying…" : "Try again"}
        </PremiumButton>
      )}
    </div>
  );
}
