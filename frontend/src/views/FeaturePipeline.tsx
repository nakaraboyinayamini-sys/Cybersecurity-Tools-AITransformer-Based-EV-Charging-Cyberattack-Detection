/**
 * NEXUS GUARD v2.0 — Feature Pipeline View
 * Light professional cyber-physical feature extraction pipeline.
 */

import { SectionHeader, EmptyPlaceholder } from "../components";
import { PremiumButton } from "../components/ui/PremiumButton";
import { Play } from "lucide-react";

interface FeaturePipelineProps {
  lastEvent: any;
  onNavigate?: (tab: string) => void;
}

const formulas = [
  {
    title: "1. Voltage Deviation",
    formula: "ΔV = |V - V_nominal| / V_nominal",
    desc: "Detects voltage spoofing and grid-tie over/under-voltage tampering.",
    accent: "var(--ac-blue)",
  },
  {
    title: "2. Energy Consistency Dev",
    formula: "ΔE = |(P * t/60) - E_meter| / E",
    desc: "Verifies electrical conservation laws: prevents billing fraud and meter tampering.",
    accent: "var(--atk-tamper-fg)",
  },
  {
    title: "3. Traffic Intensity Index",
    formula: "T = (RPS/25) + (Latency/250) + (Pkts/15)",
    desc: "Composite stress indicator sensitive to DoS flooding and packet bursts.",
    accent: "var(--atk-dos-fg)",
  },
];

export function FeaturePipeline({ lastEvent, onNavigate }: FeaturePipelineProps) {
  if (!lastEvent) {
    return (
      <div className="space-y-6">
        <div className="premium-card p-5 rounded-xl fade-in-up">
          <h2 className="font-display text-lg font-bold text-[var(--text-1)]">
            FEATURE EXTRACTION & CYBER-PHYSICAL PREPROCESSING PIPELINE
          </h2>
          <p className="text-sm text-[var(--text-2)] mt-1">
            Converts raw electrical and network protocol telemetry into normalized tensors for the Transformer.
          </p>
        </div>
        <div className="premium-card rounded-xl fade-in-up">
          <EmptyPlaceholder
            title="No telemetry ingested yet"
            subtitle="Run a simulation from the Simulation Lab to populate the feature pipeline."
            action={
              onNavigate
                ? { label: "Open Simulation Lab", onClick: () => onNavigate("live-demo") }
                : undefined
            }
          />
        </div>
      </div>
    );
  }

  const features = lastEvent.extracted_features || {};

  return (
    <div className="space-y-6">
      <div className="premium-card p-5 rounded-xl fade-in-up">
        <h2 className="font-display text-lg font-bold text-[var(--text-1)]">
          FEATURE EXTRACTION & CYBER-PHYSICAL PREPROCESSING PIPELINE
        </h2>
        <p className="text-sm text-[var(--text-2)] mt-1">
          Converts raw electrical and network protocol telemetry into normalized tensors for the Transformer.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 stagger">
        {formulas.map((f) => (
          <div key={f.title} className="premium-card p-5 rounded-xl" style={{ borderLeft: `3px solid ${f.accent}` }}>
            <div className="text-xs font-mono font-bold uppercase" style={{ color: f.accent }}>
              {f.title}
            </div>
            <div className="font-mono text-sm text-[var(--text-1)] mt-2 bg-[var(--surface-3)] p-3 rounded-lg">
              {f.formula}
            </div>
            <p className="text-sm text-[var(--text-2)] mt-2">{f.desc}</p>
          </div>
        ))}
      </div>

      <div className="premium-card p-5 rounded-xl fade-in-up">
        <SectionHeader title="16 Engineered Features (Current Ingested Sample)" accent="cyan" />
        {Object.keys(features).length === 0 ? (
          <EmptyPlaceholder title="No extracted features" subtitle="Inject telemetry to extract the 16-feature vector." />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono stagger">
            {Object.entries(features).map(([fKey, fVal]) => (
              <div key={fKey} className="p-3 rounded-lg bg-[var(--surface-3)] border border-[var(--border)] flex justify-between items-center">
                <span className="text-[var(--text-2)] truncate mr-2">{fKey}</span>
                <span className="font-bold text-[var(--ac-blue)]">
                  {typeof fVal === "number" ? fVal.toFixed(3) : String(fVal)}
                </span>
              </div>
            ))}
          </div>
        )}
        <div className="mt-4 flex justify-end">
          <PremiumButton variant="outline" size="sm" iconLeft={<Play className="w-3 h-3" />}>
            Re-run Feature Extraction
          </PremiumButton>
        </div>
      </div>
    </div>
  );
}
