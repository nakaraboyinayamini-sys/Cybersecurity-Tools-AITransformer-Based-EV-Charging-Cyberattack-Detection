/**
 * NEXUS GUARD v2.0 — Overview Dashboard View
 * Light professional theme with premium components and live data.
 */

import {
  SectionHeader,
  KpiCard,
  Badge,
  Skeleton,
  SkeletonGrid,
  PremiumButton,
  ErrorState,
  EmptyPlaceholder,
} from "../components";
import { TrafficLineChart, ThreatDistributionChart } from "../components";
import { useAnalytics } from "../api";
import { Station, AttackClass } from "../types";
import { SEVERITY_BADGES } from "../types";

interface OverviewProps {
  triggerSimulation: (attackType: string, stationId?: string) => void;
  onNavigate: (tab: string) => void;
}

export function Overview({ triggerSimulation, onNavigate }: OverviewProps) {
  const {
    data: analytics,
    isPending: analyticsLoading,
    isError: analyticsError,
    isFetching,
    refetch,
  } = useAnalytics();

  const stations = analytics?.data.stations || [];
  const kpis = analytics?.data.kpis;
  const recentAlerts = analytics?.data.recent_alerts || [];
  const distribution: Record<AttackClass, number> =
    analytics?.data.attack_distribution ?? ({} as Record<AttackClass, number>);
  const recentTraffic = analytics?.data.recent_traffic_series || [];

  if (analyticsError && !analytics) {
    return (
      <ErrorState
        title="Dashboard data is unavailable"
        onRetry={() => refetch()}
        retrying={isFetching}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <div
        className="premium-card p-5 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4 fade-in-up"
        style={{ borderLeft: "3px solid var(--ac-cyan)" }}
      >
        <div className="flex items-center gap-3">
          <span className="relative flex h-3 w-3" aria-hidden="true">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--ac-cyan)] opacity-60"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-[var(--ac-cyan)]"></span>
          </span>
          <div>
            <div className="font-mono text-sm font-bold text-[var(--text-1)] flex items-center gap-2">
              <span>SYSTEM MONITORING ACTIVE</span>
              <span className="text-xs px-2 py-0.5 rounded bg-[var(--info-bg)] text-[var(--info-fg)] border border-[var(--info-bd)]">
                {stations?.length || 0} STATIONS ONLINE
              </span>
            </div>
            <p className="text-sm text-[var(--text-2)] mt-1">
              Ingesting OCPP telemetry from connected EV charging stations.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <PremiumButton
            onClick={() => triggerSimulation("RANDOM")}
            variant="primary"
            size="sm"
          >
            + Inject Random Telemetry
          </PremiumButton>
          <PremiumButton
            onClick={() => onNavigate("live-demo")}
            variant="outline"
            size="sm"
          >
            Open Simulation Lab
            <span className="w-3 h-3">→</span>
          </PremiumButton>
        </div>
      </div>

      {/* KPI Cards */}
      {analyticsLoading ? (
        <SkeletonGrid count={5} />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 stagger">
          <KpiCard label="Charging Stations" value={kpis?.total_stations || 0} status="All Online" accent="var(--ac-cyan)" sub="DC Fast + Level 2 Grid" />
          <KpiCard label="Active Sessions" value={kpis?.active_sessions || 0} status="EVs Connected" accent="var(--ac-blue)" sub="Nominal Power Flowing" />
          <KpiCard label="Network Events" value={kpis?.network_events || 0} status="Processed" accent="var(--ac-indigo)" sub="Telemetry & OCPP Packets" />
          <KpiCard label="Threats Detected" value={kpis?.threats_detected || 0} status="Flagged" accent="var(--crit-fg)" sub="Intrusions Intercepted" />
          <KpiCard label="Model Accuracy" value={kpis?.detection_accuracy || 0} suffix="%" status="Prototype" accent="var(--ok-fg)" sub="Transformer Test Split" />
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="premium-card p-5 rounded-xl lg:col-span-2 fade-in-up">
          <SectionHeader
            title="Real-Time Network Traffic & Latency"
            subtitle="Request Frequency (req/s) vs Response Latency (ms)"
            accent="cyan"
            right={
              <span className="text-xs font-mono font-semibold text-[var(--info-fg)] bg-[var(--info-bg)] px-2.5 py-1 rounded border border-[var(--info-bd)]">
                ● Live Stream
              </span>
            }
          />
          <div className="h-64">
            {recentTraffic.length > 0 ? (
              <TrafficLineChart series={recentTraffic} />
            ) : (
              <Skeleton variant="chart" />
            )}
          </div>
        </div>

        <div className="premium-card p-5 rounded-xl fade-in-up">
          <SectionHeader title="Attack Distribution" subtitle="All Classified Events" accent="red" />
          <div className="h-48 flex items-center justify-center">
            {Object.values(distribution).some((v) => v > 0) ? (
              <ThreatDistributionChart distribution={distribution} />
            ) : (
              <Skeleton variant="chart" />
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4 text-xs font-mono stagger">
            {Object.entries(distribution).map(([name, count]) => (
              <div key={name} className="flex items-center justify-between p-2 rounded-lg bg-[var(--surface-3)] border border-[var(--border)]">
                <span className="text-[var(--text-2)] truncate mr-1">{name}</span>
                <span className="font-bold text-[var(--ac-blue)]">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Station Infrastructure Cards */}
      <div>
        <SectionHeader
          title="Charging Station Infrastructure Status"
          subtitle="Click any station for real-time telemetry drilldown"
          accent="emerald"
        />
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 stagger">
          {analyticsLoading ? (
            Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} variant="card" />)
          ) : stations.length === 0 ? (
            <div className="col-span-full">
              <EmptyPlaceholder
                title="No charging stations yet"
                subtitle="Start a simulation to register EV charging stations on the grid."
                action={{ label: "Open Simulation Lab", onClick: () => onNavigate("live-demo") }}
              />
            </div>
          ) : (stations || []).map((st: Station) => {
            const stStyle = {
              UNDER_ATTACK: { dot: "bg-[var(--crit-fg)] pulse-dot live", text: "text-[var(--crit-fg)]" },
              SUSPICIOUS: { dot: "bg-[var(--warn-fg)] pulse-dot live", text: "text-[var(--warn-fg)]" },
              NORMAL: { dot: "bg-[var(--ok-fg)]", text: "text-[var(--ok-fg)]" },
            }[st.status];
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onNavigate("map")}
                aria-label={`View station ${st.id} on the infrastructure map`}
                className={`premium-card p-4 rounded-xl cursor-pointer group text-left w-full ${
                  st.status === "UNDER_ATTACK" ? "border-[var(--crit-bd)]" :
                  st.status === "SUSPICIOUS" ? "border-[var(--warn-bd)]" : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[var(--text-1)]">{st.id}</span>
                  <span className={`w-2.5 h-2.5 rounded-full ${stStyle.dot}`}></span>
                </div>
                <div className="text-xs text-[var(--text-2)] truncate mt-1">{st.name.split("(")[0]}</div>
                <div className="mt-3 space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-3)]">Power:</span>
                    <span className="text-[var(--ac-blue)] font-bold">{st.current_power} kW</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-3)]">Voltage:</span>
                    <span className="text-[var(--text-2)]">{st.current_voltage} V</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-3)]">Status:</span>
                    <span className={`${stStyle.text} font-bold`}>{st.status}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Alerts Feed */}
      <div className="premium-card p-5 rounded-xl fade-in-up">
        <SectionHeader
          title="Recent Intrusion Alerts (SOC Feed)"
          accent="red"
          right={
            <PremiumButton
              onClick={() => onNavigate("logs")}
              variant="outline"
              size="sm"
            >
              View Full Security Log
              <span className="w-3 h-3">→</span>
            </PremiumButton>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left data-table">
            <thead>
              <tr>
                <th>Alert ID</th>
                <th>Station</th>
                <th>Detected Attack</th>
                <th>Confidence</th>
                <th>Severity</th>
                <th>Triggered Telemetry</th>
                <th>Recommended Response</th>
              </tr>
            </thead>
            <tbody>
              {analyticsLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i}><td colSpan={7}><Skeleton variant="row" /></td></tr>
                ))
              ) : recentAlerts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-0">
                    <EmptyPlaceholder
                      title="No active intrusion alerts"
                      subtitle="The system is running nominally. Inject a simulated attack to see the SOC feed populate."
                      action={{ label: "Run a simulation", onClick: () => onNavigate("live-demo"), variant: "outline" }}
                    />
                  </td>
                </tr>
              ) : (
                recentAlerts.map((alt: Alert) => {
                  return (
                    <tr key={alt.id}>
                      <td className="text-[var(--ac-blue)] font-bold">{alt.id}</td>
                      <td className="text-[var(--text-1)]">{alt.station_id}</td>
                      <td>
                        <Badge attackType={alt.detected_attack_type as AttackClass}>
                          {alt.detected_attack_type}
                        </Badge>
                      </td>
                      <td className="font-bold text-[var(--ok-fg)]">{alt.confidence_score}%</td>
                      <td><span className={SEVERITY_BADGES[alt.severity]}>{alt.severity}</span></td>
                      <td className="max-w-xs truncate" title={alt.triggered_features}>{alt.triggered_features}</td>
                      <td className="max-w-xs truncate" title={alt.recommended_response}>{alt.recommended_response}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface Alert {
  id: string;
  station_id: string;
  detected_attack_type: AttackClass;
  confidence_score: number;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  triggered_features: string;
  recommended_response: string;
}
