/**
 * NEXUS GUARD v2.0 — Feature Pipeline View
 */

import React from "react";
import { SectionHeader, Skeleton } from "../components";

interface FeaturePipelineProps {
  lastEvent: any;
}

const formulas = [
  {
    title: "1. Voltage Deviation",
    formula: "ΔV = |V - V_nominal| / V_nominal",
    desc: "Detects voltage spoofing and grid-tie over/under-voltage tampering.",
    accent: "#00e5ff",
  },
  {
    title: "2. Energy Consistency Dev",
    formula: "ΔE = |(P * t/60) - E_meter| / E",
    desc: "Verifies electrical conservation laws: prevents billing fraud and meter tampering.",
    accent: "#ffb020",
  },
  {
    title: "3. Traffic Intensity Index",
    formula: "T = (RPS/25) + (Latency/250) + (Pkts/15)",
    desc: "Composite stress indicator sensitive to DoS flooding and packet bursts.",
    accent: "#ff3b5c",
  },
];

export function FeaturePipeline({ lastEvent }: FeaturePipelineProps) {
  if (!lastEvent) {
    return (
      <div className="space-y-6">
        <div className="cyber-card p-5 rounded-xl fade-in-up">
          <h2 className="font-display text-lg font-bold text-white">
            FEATURE EXTRACTION & CYBER-PHYSICAL PREPROCESSING PIPELINE
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Converts raw electrical and network protocol telemetry into normalized tensors for the Transformer.
          </p>
        </div>
        <div className="cyber-card p-10 rounded-xl text-center fade-in-up">
          <div className="text-4xl mb-3">⚙️</div>
          <div className="font-mono text-sm text-slate-400">No telemetry ingested yet.</div>
          <div className="font-mono text-xs text-slate-500 mt-1">
            Run a simulation from the Simulation Lab to populate the feature pipeline.
          </div>
        </div>
      </div>
    );
  }

  const raw = lastEvent.raw_telemetry || {};
  const features = lastEvent.extracted_features || {};

  return (
    <div className="space-y-6">
      <div className="cyber-card p-5 rounded-xl fade-in-up">
        <h2 className="font-display text-lg font-bold text-white">
          FEATURE EXTRACTION & CYBER-PHYSICAL PREPROCESSING PIPELINE
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Converts raw electrical and network protocol telemetry into normalized tensors for the Transformer.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 stagger">
        {formulas.map((f) => (
          <div key={f.title} className="cyber-card p-4 rounded-xl" style={{ borderLeft: `3px solid ${f.accent}` }}>
            <div className="text-xs font-mono font-bold uppercase" style={{ color: f.accent }}>
              {f.title}
            </div>
            <div className="font-mono text-sm text-white mt-2 bg-[#0a1020] p-2.5 rounded-lg">
              {f.formula}
            </div>
            <p className="text-[11px] text-slate-400 mt-2">{f.desc}</p>
          </div>
        ))}
      </div>

      <div className="cyber-card p-5 rounded-xl fade-in-up">
        <SectionHeader title="16 Engineered Features (Current Ingested Sample)" accent="cyan" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono stagger">
          {Object.entries(features).map(([fKey, fVal]) => (
            <div key={fKey} className="p-3 rounded-lg bg-[#0a1020] border border-[#0e1830] flex justify-between items-center">
              <span className="text-slate-400 truncate mr-2">{fKey}</span>
              <span className="font-bold text-cyan-300">
                {typeof fVal === "number" ? fVal.toFixed(3) : fVal}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
