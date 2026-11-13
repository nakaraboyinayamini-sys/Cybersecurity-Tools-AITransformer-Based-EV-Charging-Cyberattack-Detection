/**
 * NEXUS GUARD v2.0 — Pipeline Stage Component
 */

import { PipelineStage } from "../types";

interface PipelineStageProps {
  stage: PipelineStage;
  isActive: boolean;
}

export function PipelineStage({ stage, isActive }: PipelineStageProps) {
  return (
    <div
      className={`p-4 rounded-xl border transition-all text-center flex flex-col justify-between ${
        isActive
          ? "border-[var(--ac-cyan)] bg-[var(--info-bg)] shadow-[var(--shadow-card)]"
          : "border-[var(--border)] bg-[var(--surface-3)]"
      }`}
    >
      <div>
        <div className="w-7 h-7 rounded-full bg-[var(--surface-2)] text-[var(--ac-cyan)] font-mono text-xs font-bold mx-auto flex items-center justify-center mb-2 border border-[var(--border-strong)]">
          0{stage.num}
        </div>
        <div className="font-mono text-xs font-bold text-[var(--text-1)]">{stage.title}</div>
        <div className="text-xs text-[var(--text-2)] mt-1">{stage.desc}</div>
      </div>
      <div className="text-xs font-mono text-[var(--ac-blue)] mt-3 pt-2 border-t border-[var(--border)]">
        {stage.sub}
      </div>
    </div>
  );
}
