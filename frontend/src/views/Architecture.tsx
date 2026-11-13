/**
 * NEXUS GUARD v2.0 — System Architecture View
 */

import { ARCHITECTURE_STEPS, ArchitectureStep } from "../types";

interface ArchitectureStepProps {
  step: ArchitectureStep;
  index: number;
  total: number;
}

function ArchitectureStepCard({ step, index, total }: ArchitectureStepProps) {
  const isLast = index === total - 1;
  return (
    <div
      key={index}
      className="cyber-card p-5 rounded-xl flex flex-col justify-between fade-in-up"
      style={{ borderLeft: "3px solid var(--ac-blue)", animationDelay: `${index * 0.05}s` }}
    >
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono text-xs font-bold text-[var(--text-3)] uppercase tracking-wider">{step.icon}</span>
          <span className="font-mono text-xs font-bold text-[var(--info-fg)] px-2 py-0.5 rounded bg-[var(--info-bg)] border border-[var(--info-bd)]">
            STAGE 0{index + 1}
          </span>
        </div>
        <h3 className="font-display text-sm font-bold text-[var(--text-1)] mt-1">{step.title}</h3>
        <div className="text-xs font-mono text-[var(--ac-blue)] font-semibold mt-1">
          {step.sub}
        </div>
        <p className="text-sm text-[var(--text-2)] mt-3 leading-relaxed">{step.desc}</p>
      </div>
      <div className="mt-4 pt-3 border-t border-[var(--border)] text-xs font-mono text-[var(--text-3)] flex justify-between">
        <span>Status: Verified</span>
        <span>Output: Stage 0{isLast ? 1 : index + 2}</span>
      </div>
    </div>
  );
}

export function ArchitectureView() {
  return (
    <div className="space-y-6">
      <div className="cyber-card p-5 rounded-xl fade-in-up">
        <h2 className="font-display text-lg font-bold text-[var(--text-1)]">
          END-TO-END SYSTEM PIPELINE ARCHITECTURE
        </h2>
        <p className="text-sm text-[var(--text-2)] mt-1">
          Visual representation of the cybersecurity data processing flow designed for faculty and project presentations.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 stagger">
        {ARCHITECTURE_STEPS.map((step, i) => (
          <ArchitectureStepCard key={i} step={step} index={i} total={ARCHITECTURE_STEPS.length} />
        ))}
      </div>
    </div>
  );
}
