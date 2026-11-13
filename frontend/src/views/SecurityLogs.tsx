/**
 * NEXUS GUARD v2.0 — Security Event Log View
 * Light professional audit trail with filters and premium actions.
 */

import { useState } from "react";
import { Badge, Skeleton, PremiumButton, EmptyPlaceholder, ErrorState } from "../components";
import { useLogs, useClearLogs, useExplainDetection } from "../api";
import { SEVERITY_BADGES, SecurityLog } from "../types";
import { fmtTime } from "../utils";
import { Sparkles, X } from "lucide-react";

interface SecurityLogsProps {
  stations: any[];
}

export function SecurityLogs({ stations }: SecurityLogsProps) {
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [stationFilter, setStationFilter] = useState("ALL");
  const [clearError, setClearError] = useState<string | null>(null);

  const {
    data: logs,
    isPending: logsLoading,
    isError: logsError,
    isFetching,
    refetch,
  } = useLogs(
    100,
    search || undefined,
    severityFilter !== "ALL" ? severityFilter : undefined,
    stationFilter !== "ALL" ? stationFilter : undefined
  );
  const clearMutation = useClearLogs();
  const explainMutation = useExplainDetection();
  const [aiTarget, setAiTarget] = useState<SecurityLog | null>(null);
  const [aiText, setAiText] = useState<string>("");
  const [aiModel, setAiModel] = useState<string>("");
  const [aiError, setAiError] = useState<string | null>(null);

  const handleClearLogs = async () => {
    if (!confirm("Are you sure you want to clear all security logs?")) return;
    setClearError(null);
    try {
      await clearMutation.mutateAsync();
    } catch (err) {
      console.error("Clear logs error:", err);
      setClearError("Couldn't clear the logs — the API rejected the request.");
    }
  };

  const handleExplain = async (row: SecurityLog) => {
    setAiTarget(row);
    setAiText("");
    setAiModel("");
    setAiError(null);
    try {
      const res = await explainMutation.mutateAsync({
        station_id: row.station_id,
        prediction: row.prediction,
        severity: row.severity,
        confidence: row.confidence,
        status: row.status,
        details: row.details,
        event_type: row.event_type,
        timestamp: row.timestamp,
      });
      setAiText(res.explanation || "No explanation returned.");
      setAiModel(res.model || "");
    } catch (e: any) {
      setAiError(e?.message || "Failed to generate AI explanation.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="premium-card p-5 rounded-xl fade-in-up">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-1)]">
              SECURITY EVENT LOG & AUDIT TRAIL
            </h2>
            <p className="text-sm text-[var(--text-2)] mt-1">
              Immutable audit trail of all classified EV charging telemetry packets.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={`${window.__API_BASE__ || ""}/api/logs/export-csv`}
              download
              className="btn-premium btn-primary btn-sm"
            >
              Download CSV Audit Log
            </a>
            <PremiumButton
              onClick={handleClearLogs}
              variant="danger"
              size="sm"
            >
              Clear Logs
            </PremiumButton>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 pt-4 border-t border-[var(--border)]">
          <div>
            <label htmlFor="log-search" className="sr-only">Search security logs</label>
            <input
              id="log-search"
              type="search"
              placeholder='e.g. "EV-CS-04 tampering"'
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="field placeholder-premium"
            />
          </div>
          <div>
            <label htmlFor="log-severity" className="sr-only">Filter by severity</label>
            <select
              id="log-severity"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="field"
            >
              <option value="ALL">All Severities</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>
          <div>
            <label htmlFor="log-station" className="sr-only">Filter by station</label>
            <select
              id="log-station"
              value={stationFilter}
              onChange={(e) => setStationFilter(e.target.value)}
              className="field"
            >
              <option value="ALL">All Stations</option>
              {stations.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.id}
                </option>
              ))}
            </select>
          </div>
        </div>
        {clearError && (
          <div className="mt-3 p-3 rounded-lg bg-[var(--crit-bg)] border border-[var(--crit-bd)] text-sm font-medium text-[var(--crit-fg)]" role="alert">
            {clearError}
          </div>
        )}
      </div>

      <div className="premium-card rounded-xl overflow-hidden fade-in-up">
        {logsError && !logs ? (
          <div className="p-5">
            <ErrorState
              title="Security log couldn't be loaded"
              onRetry={() => refetch()}
              retrying={isFetching}
            />
          </div>
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left data-table">
            <thead>
              <tr>
                <th>Time (UTC)</th>
                <th>Station</th>
                <th>Event Type</th>
                <th>Prediction</th>
                <th>Confidence</th>
                <th>Severity</th>
                <th>Details</th>
                <th>AI</th>
              </tr>
            </thead>
            <tbody>
              {logsLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}><td colSpan={8}><Skeleton variant="row" /></td></tr>
                ))
              ) : logs?.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyPlaceholder
                      title="No log events found"
                      subtitle="Try adjusting the search or filter criteria, or run a simulation to generate events."
                    />
                  </td>
                </tr>
              ) : (
                logs.map((row) => (
                  <tr key={row.id}>
                    <td className="text-[var(--text-2)] whitespace-nowrap font-mono">{fmtTime(row.timestamp)}</td>
                    <td className="text-[var(--text-1)] font-bold">{row.station_id}</td>
                    <td className="truncate max-w-[150px] text-[var(--text-2)]">{row.event_type}</td>
                    <td>
                      <Badge attackType={row.prediction}>
                        {row.prediction}
                      </Badge>
                    </td>
                    <td className="text-[var(--ok-fg)] font-bold">{row.confidence}%</td>
                    <td>
                      <span className={SEVERITY_BADGES[row.severity] || "badge"}>{row.severity}</span>
                    </td>
                    <td className="max-w-xs truncate text-[var(--text-2)]" title={row.details ?? undefined}>
                      {row.details}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-premium btn-ghost btn-sm"
                        onClick={() => handleExplain(row)}
                        disabled={explainMutation.isPending && aiTarget?.id === row.id}
                        aria-label={`Explain detection for log ${row.id} with AI`}
                        title="Explain with AI (Groq)"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {explainMutation.isPending && aiTarget?.id === row.id ? "..." : "Explain"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        )}
      </div>

      {aiTarget && (
        <div className="premium-card p-5 rounded-xl fade-in-up border-l-4" style={{ borderLeftColor: "var(--ac-indigo)" }}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-bold text-[var(--text-1)] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--ac-indigo)]" />
                AI Explanation {aiModel ? <span className="text-xs font-mono font-normal text-[var(--text-3)]">({aiModel})</span> : null}
              </h3>
              <p className="text-sm text-[var(--text-2)] mt-1">
                {aiTarget.station_id} · {aiTarget.prediction} · {aiTarget.severity} · {aiTarget.confidence}%
              </p>
            </div>
            <button
              type="button"
              className="btn-premium btn-ghost btn-sm"
              onClick={() => { setAiTarget(null); setAiText(""); setAiError(null); setAiModel(""); }}
              aria-label="Close AI explanation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-4">
            {explainMutation.isPending && !aiText ? (
              <Skeleton variant="text" className="h-24" />
            ) : aiError ? (
              <div className="p-3 rounded-lg bg-[var(--crit-bg)] border border-[var(--crit-bd)] text-sm text-[var(--crit-fg)]" role="alert">
                {aiError}
              </div>
            ) : (
              <div className="text-sm text-[var(--text-2)] whitespace-pre-wrap leading-relaxed bg-[var(--surface-3)] border border-[var(--border)] rounded-lg p-4">
                {aiText}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
