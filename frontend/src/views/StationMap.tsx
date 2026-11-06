/**
 * NEXUS GUARD v2.0 — Station Map View
 */

import React from "react";
import { SectionHeader, Skeleton, Badge } from "../components";
import { useStations } from "../api";
import { Station } from "../types";
import { STATUS_STYLES } from "../types";

interface StationMapProps {
  onStationClick: (stationId: string) => void;
}

export function StationMap({ onStationClick }: StationMapProps) {
  const { data: stations, isPending } = useStations();

  return (
    <div className="space-y-6">
      <div className="cyber-card p-5 rounded-xl fade-in-up">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              EV CHARGING STATION INFRASTRUCTURE MAP
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Geospatial & telemetry status grid for smart connected charging terminals.
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-mono">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
              Normal
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 pulse-glow-amber"></span>
              Suspicious
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 pulse-glow-red"></span>
              Under Attack
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 stagger">
        {isPending ? (
          Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} variant="card" />)
        ) : (stations || []).map((st: Station) => {
          const isAttack = st.status === "UNDER_ATTACK";
          const isSuspicious = st.status === "SUSPICIOUS";
          const loadPct = Math.min(100, Math.round((st.current_power / st.max_power) * 100));
          const stStyle = STATUS_STYLES[st.status as keyof typeof STATUS_STYLES] || STATUS_STYLES.NORMAL;

          return (
            <div
              key={st.id}
              onClick={() => onStationClick(st.id)}
              className={`cyber-card p-5 rounded-xl cursor-pointer group ${
                isAttack ? "border-red-500/70" : isSuspicious ? "border-amber-500/70" : ""
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#0e1830]">
                <div>
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[#0e1830] text-cyan-300 border border-[#1e3a66]">
                    {st.id}
                  </span>
                  <h3 className="font-display font-bold text-white text-sm mt-1.5">{st.name}</h3>
                </div>
                <span className={stStyle.badge}>{st.status.replace("_", " ")}</span>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-[11px] font-mono mb-1.5">
                  <span className="text-slate-400">Power Output:</span>
                  <span className="font-bold text-cyan-300">
                    {st.current_power} / {st.max_power} kW ({loadPct}%)
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${loadPct}%`,
                      background: isAttack
                        ? "linear-gradient(90deg,#ff3b5c,#ff7a45)"
                        : loadPct > 80
                        ? "linear-gradient(90deg,#ffb020,#ff7a45)"
                        : "linear-gradient(90deg,#00e5ff,#3d7bff)",
                    }}
                  ></div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-4 text-[11px] font-mono">
                <div className="p-2.5 rounded-lg bg-[#0a1020] border border-[#0e1830]">
                  <div className="text-slate-500">Voltage</div>
                  <div className="text-white font-bold mt-0.5">{st.current_voltage} V</div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#0a1020] border border-[#0e1830]">
                  <div className="text-slate-500">Current</div>
                  <div className="text-white font-bold mt-0.5">{st.current_current} A</div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#0a1020] border border-[#0e1830]">
                  <div className="text-slate-500">Sessions</div>
                  <div className="text-cyan-300 font-bold mt-0.5">{st.active_sessions} EVs</div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#0a1020] border border-[#0e1830]">
                  <div className="text-slate-500">Energy</div>
                  <div className="text-slate-200 font-bold mt-0.5">{st.total_energy_kwh} kWh</div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#0e1830] flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-400">Last Pattern:</span>
                <span className={isAttack ? "text-red-400 font-bold" : "text-slate-300"}>
                  {st.last_attack_type}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
