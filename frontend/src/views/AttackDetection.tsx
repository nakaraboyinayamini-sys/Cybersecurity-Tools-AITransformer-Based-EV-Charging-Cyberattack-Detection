/**
 * NEXUS GUARD v2.0 — Attack Detection View
 */

import React from "react";
import { SectionHeader, Badge, Skeleton } from "../components";
import { useAnalytics } from "../api";
import { ATTACK_TAXONOMY, SEVERITY_BADGES, ATTACK_COLORS } from "../types";

interface AttackDetectionProps {
  triggerSimulation: (attackType: string, stationId?: string) => void;
}

export function AttackDetection({ triggerSimulation }: AttackDetectionProps) {
  const { data: analytics, isPending } = useAnalytics();
  const distribution = analytics?.data.attack_distribution || {};

  return (
    <div className="space-y-6">
      <div className="cyber-card p-5 rounded-xl fade-in-up">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              ATTACK DETECTION & THREAT INTELLIGENCE
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Real-time monitoring across the 4 simulated cyber-attack categories on EV charging systems.
            </p>
          </div>
          <span className="text-[11px] font-mono px-3 py-1.5 bg-red-950/50 text-red-400 border border-red-800 rounded-lg">
            4 Attack Vectors Armed
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 stagger">
        {ATTACK_TAXONOMY.map((atk) => {
          const count = distribution[atk.type] || 0;
          const accentHex = ATTACK_COLORS[atk.type]?.hex || "#ff3b5c";
          return (
            <div
              key={atk.type}
              className="cyber-card p-5 rounded-xl flex flex-col justify-between"
              style={{ borderLeft: `3px solid ${accentHex}` }}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-white text-base">
                    {atk.title}
                  </h3>
                  <span className={SEVERITY_BADGES[atk.severity]}>{atk.severity}</span>
                </div>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">{atk.desc}</p>

                <div className="mt-4 p-3.5 rounded-xl bg-[#0a1020] border border-[#0e1830]">
                  <div className="text-[11px] font-mono text-slate-400 font-semibold mb-2.5 uppercase tracking-wider">
                    Key Attack Indicators:
                  </div>
                  <ul className="grid grid-cols-2 gap-2 text-xs font-mono text-slate-300">
                    {atk.indicators.map((ind, i) => (
                      <li key={i} className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: accentHex }}></span>
                        <span>{ind}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#0e1830] flex items-center justify-between">
                <div className="text-xs font-mono">
                  <span className="text-slate-400">Total Intercepted: </span>
                  <span className="font-bold text-sm" style={{ color: accentHex }}>
                    {count} incidents
                  </span>
                </div>
                <button
                  onClick={() => triggerSimulation(atk.type)}
                  className={`btn ${attackTypeBtnClass(atk.color)} text-[11px]`}
                >
                  + Simulate {atk.type.split(" ")[0]}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function attackTypeBtnClass(color: string): string {
  const map: Record<string, string> = {
    red: "btn-danger",
    amber: "btn-warning",
    orange: "btn-warning",
    purple: "btn-purple",
  };
  return map[color] || "btn-danger";
}
