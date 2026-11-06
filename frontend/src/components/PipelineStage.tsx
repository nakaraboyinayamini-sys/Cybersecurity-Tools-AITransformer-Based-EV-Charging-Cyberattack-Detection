/**
 * NEXUS GUARD v2.0 — Pipeline Stage Component
 */

import React from "react";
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
          ? "pipeline-step-active border-cyan-400 bg-cyan-950/40"
          : "border-[#0e1830] bg-[#0a1020]"
      }`}
    >
      <div>
        <div className="w-7 h-7 rounded-full bg-[#0e1830] text-cyan-400 font-mono text-xs font-bold mx-auto flex items-center justify-center mb-2 border border-[#1e3a66]">
          0{stage.num}
        </div>
        <div className="font-mono text-[11px] font-bold text-white">{stage.title}</div>
        <div className="text-[10px] text-slate-400 mt-1">{stage.desc}</div>
      </div>
      <div className="text-[10px] font-mono text-cyan-400/80 mt-3 pt-2 border-t border-[#0e1830]">
        {stage.sub}
      </div>
    </div>
  );
}
