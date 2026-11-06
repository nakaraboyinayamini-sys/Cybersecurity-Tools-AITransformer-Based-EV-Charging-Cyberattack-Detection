/**
 * NEXUS GUARD v2.0 — Overview Dashboard View
 */

import React from "react";
import {
  SectionHeader,
  KpiCard,
  Badge,
  Skeleton,
  SkeletonGrid,
} from "../components";
import { TrafficLineChart, ThreatDistributionChart } from "../components";
import { useAnalytics, useStations } from "../api";
import { Station, AttackClass } from "../types";
import { ATTACK_COLORS, SEVERITY_BADGES } from "../types";

interface OverviewProps {
  triggerSimulation: (attackType: string, stationId?: string) => void;
  onNavigate: (tab: string) => void;
}

export function Overview({ triggerSimulation, onNavigate }: OverviewProps) {
  const { data: analytics, isPending: analyticsLoading } = useAnalytics();
  const { data: stations, isPending: stationsLoading } = useStations();

  const kpis = analytics?.data.kpis;
  const recentAlerts = analytics?.data.recent_alerts || [];
  const distribution = analytics?.data.attack_distribution || {};
  const recentTraffic = analytics?.data.recent_traffic_series || [];

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <div
        className="cyber-card p-4 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4 fade-in-up"
        style={{ borderLeft: "3px solid #00e5ff" }}
      >
        <div className="flex items-center gap-3">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
          </span>
          <div>
            <div className="font-mono text-sm font-bold text-white flex items-center gap-2">
              <span>SYSTEM MONITORING ACTIVE</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                {stations?.length || 0} STATIONS ONLINE
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Ingesting OCPP telemetry, physical charging metrics, and real-time self-attention anomaly vectors.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => triggerSimulation("RANDOM")}
            className="btn btn-primary text-[11px]"
          >
            + Inject Random Telemetry
          </button>
          <button
            onClick={() => onNavigate("live-demo")}
            className="btn btn-ghost text-[11px]"
          >
            Open Simulation Lab →
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {analyticsLoading || stationsLoading ? (
        <SkeletonGrid count={5} />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 stagger">
          <KpiCard label="Charging Stations" value={kpis?.total_stations || 0} status="All Online" accent="#00e5ff" sub="DC Fast + Level 2 Grid" />
          <KpiCard label="Active Sessions" value={kpis?.active_sessions || 0} status="EVs Connected" accent="#3d7bff" sub="Nominal Power Flowing" />
          <KpiCard label="Network Events" value={kpis?.network_events || 0} status="Processed" accent="#6366f1" sub="Telemetry & OCPP Packets" />
          <KpiCard label="Threats Detected" value={kpis?.threats_detected || 0} status="Flagged" accent="#ff3b5c" sub="Intrusions Intercepted" />
          <KpiCard label="Model Accuracy" value={kpis?.detection_accuracy || 0} suffix="%" status="Prototype" accent="#10e6a1" sub="Transformer Test Split" />
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="cyber-card p-5 rounded-xl lg:col-span-2 fade-in-up">
          <SectionHeader
            title="Real-Time Network Traffic & Latency"
            subtitle="Request Frequency (req/s) vs Response Latency (ms)"
            accent="cyan"
            right={
              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/60 px-2.5 py-1 rounded border border-cyan-800">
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

        <div className="cyber-card p-5 rounded-xl fade-in-up">
          <SectionHeader title="Attack Distribution" subtitle="All Classified Events" accent="red" />
          <div className="h-48 flex items-center justify-center">
            {Object.values(distribution).some((v) => v > 0) ? (
              <ThreatDistributionChart distribution={distribution} />
            ) : (
              <Skeleton variant="chart" />
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4 text-[11px] font-mono stagger">
            {Object.entries(distribution).map(([name, count]) => (
              <div key={name} className="flex items-center justify-between p-2 rounded-lg bg-[#0a1020] border border-[#0e1830]">
                <span className="text-slate-400 truncate mr-1">{name}</span>
                <span className="font-bold text-cyan-400">{count}</span>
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
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 stagger">
          {stationsLoading ? (
            Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} variant="card" />)
          ) : (stations || []).map((st: Station) => {
            const stStyle = {
              UNDER_ATTACK: { dot: "bg-red-500 pulse-glow-red", text: "text-red-400" },
              SUSPICIOUS: { dot: "bg-amber-400 pulse-glow-amber", text: "text-amber-400" },
              NORMAL: { dot: "bg-emerald-400", text: "text-emerald-400" },
            }[st.status];
            return (
              <div
                key={st.id}
                onClick={() => onNavigate("map")}
                className={`cyber-card p-4 rounded-xl cursor-pointer group ${
                  st.status === "UNDER_ATTACK" ? "border-red-500/70" :
                  st.status === "SUSPICIOUS" ? "border-amber-500/70" : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-white">{st.id}</span>
                  <span className={`w-2.5 h-2.5 rounded-full ${stStyle.dot}`}></span>
                </div>
                <div className="text-[11px] text-slate-400 truncate mt-1">{st.name.split("(")[0]}</div>
                <div className="mt-3 space-y-1.5 text-[11px] font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Power:</span>
                    <span className="text-cyan-300 font-bold">{st.current_power} kW</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Voltage:</span>
                    <span className="text-slate-300">{st.current_voltage} V</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Status:</span>
                    <span className={`${stStyle.text} font-bold`}>{st.status}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Alerts Feed */}
      <div className="cyber-card p-5 rounded-xl fade-in-up">
        <SectionHeader
          title="Recent Intrusion Alerts (SOC Feed)"
          accent="red"
          right={
            <button
              onClick={() => onNavigate("logs")}
              className="text-[11px] font-mono text-cyan-400 hover:underline"
            >
              View Full Security Log →
            </button>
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
                  <tr key={i}><td colSpan="7"><Skeleton variant="row" /></td></tr>
                ))
              ) : recentAlerts.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-5 text-center text-slate-500 font-mono">
                    No active intrusion alerts. System running nominally.
                  </td>
                </tr>
              ) : (
                recentAlerts.map((alt: Alert) => {
                  const attackStyle = ATTACK_COLORS[alt.detected_attack_type as AttackClass];
                  return (
                    <tr key={alt.id}>
                      <td className="text-cyan-300 font-bold">{alt.id}</td>
                      <td className="text-white">{alt.station_id}</td>
                      <td>
                        <Badge attackType={alt.detected_attack_type as AttackClass}>
                          {alt.detected_attack_type}
                        </Badge>
                      </td>
                      <td className="font-bold text-emerald-400">{alt.confidence_score}%</td>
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
