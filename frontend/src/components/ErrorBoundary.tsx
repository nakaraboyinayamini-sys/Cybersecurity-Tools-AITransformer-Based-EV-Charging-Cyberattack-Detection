/**
 * NEXUS GUARD v2.0 — Error Boundary
 * Catches render crashes so one broken view never whitescreens the app.
 */

import { Component, ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error("View crashed:", error);
  }

  private handleRetry = () => this.setState({ error: null });

  render() {
    if (this.state.error) {
      return (
        <div className="error-state" role="alert">
          <div className="empty-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M12 3l9 16H3l9-16z" />
              <path d="M12 10v4M12 17h.01" />
            </svg>
          </div>
          <h3>{this.props.fallbackTitle || "This view hit an unexpected error"}</h3>
          <p>
            The rest of the dashboard is still running. Reload this section, or refresh the page if it
            keeps happening.
          </p>
          <button className="btn-premium btn-outline btn-sm" onClick={this.handleRetry}>
            Reload section
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
