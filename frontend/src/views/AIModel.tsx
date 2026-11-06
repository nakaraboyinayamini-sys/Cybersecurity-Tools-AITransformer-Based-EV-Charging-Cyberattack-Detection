/**
 * NEXUS GUARD v2.0 — AI Model View
 */

import React, { useState } from "react";
import { SectionHeader, KpiCard, Badge, Skeleton, AttentionBarChart } from "../components";
import { useModelInfo } from "../api";

interface AIModelProps {
  onRetrainComplete: () => void;
}

export function AIModel({ onRetrainComplete }: AIModelProps) {
  const [isRetraining, setIsRetraining] = useState(false);
  const [selectedAttentionClass, setSelectedAttentionClass] = useState("DoS ATTACK");
  const { data: modelInfo, isPending } = useModelInfo();

  if (isPending || !modelInfo) {
    return <Skeleton variant="card" className="h-96" />;
  }

  const overall = modelInfo.data.overall_metrics;
  const perClass = modelInfo.data.per_class_metrics;
  const cm = modelInfo.data.confusion_matrix;
  const cmLabels = modelInfo.data.confusion_matrix_labels;
  const classAttn = modelInfo.data.feature_attention_weights;

  const handleRetrain = async () => {
    setIsRetraining(true);
    try {
      const res = await fetch(`${window.__API_BASE__ || ""}/api/model/retrain?epochs=15&samples=3500`, {
        method: "POST",
      });
      const json = await res.json();
      if (json.status === "success") {
        onRetrainComplete();
      }
    } catch (err) {
      console.error("Retrain error:", err);
    } finally {
      setIsRetraining(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="cyber-card p-5 rounded-xl fade-in-up">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold text-white">
                TRANSFORMER-BASED CYBER ATTACK CLASSIFIER
              </h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                PyTorch Tabular
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Multi-Head Self-Attention model analyzing continuous and categorical EV telemetry tokens.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono px-3 py-1.5 bg-amber-950/60 text-amber-300 border border-amber-600 rounded-lg">
              {modelInfo.data.evaluation_mode}
            </span>
            <button
              onClick={handleRetrain}
              disabled={isRetraining}
              className="btn btn-primary text-[11px]"
            >
              {isRetraining ? (
                <>
                  <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }}></span>
                  Retraining...
                </>
              ) : (
                "Retrain Model"
              )}
            </button>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 stagger">
        <KpiCard label="Test Accuracy" value={overall.accuracy} suffix="%" accent="#10e6a1" sub="Prototype Synthetic Validation" />
        <KpiCard label="Macro Precision" value={overall.precision} suffix="%" accent="#00e5ff" sub="False-Positive Prevention" />
        <KpiCard label="Macro Recall" value={overall.recall} suffix="%" accent="#3d7bff" sub="Threat Interception Rate" />
        <KpiCard label="Macro F1-Score" value={overall.f1_score} suffix="%" accent="#b06bff" sub="Harmonic Balance Metric" />
      </div>

      {/* Confusion Matrix + Per-Class */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="cyber-card p-5 rounded-xl fade-in-up">
          <SectionHeader
            title="5x5 Confusion Matrix (Validation Set)"
            subtitle="Horizontal: Predicted • Vertical: Ground Truth"
            accent="cyan"
          />
          <div className="overflow-x-auto">
            <table className="w-full text-center data-table border-collapse">
              <thead>
                <tr>
                  <th className="text-left">True \ Pred</th>
                  {cmLabels.map((l: string, i: number) => (
                    <th key={i} className="text-cyan-300 truncate max-w-[70px]" title={l}>
                      {l.replace(" ATTACK", "").slice(0, 7)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cm.map((row: number[], rIdx: number) => (
                  <tr key={rIdx}>
                    <td className="text-left font-bold text-slate-300 truncate max-w-[80px]" title={cmLabels[rIdx]}>
                      {cmLabels[rIdx].replace(" ATTACK", "").slice(0, 7)}
                    </td>
                    {row.map((val: number, cIdx: number) => {
                      const isDiag = rIdx === cIdx;
                      return (
                        <td
                          key={cIdx}
                          className={`font-bold rounded ${
                            isDiag && val > 0
                              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                              : val > 0
                              ? "bg-red-500/20 text-red-300"
                              : "text-slate-600"
                          }`}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="cyber-card p-5 rounded-xl fade-in-up">
          <SectionHeader title="Per-Class Classification Breakdown" accent="blue" />
          <div className="overflow-x-auto">
            <table className="w-full text-left data-table">
              <thead>
                <tr>
                  <th>Class Name</th>
                  <th>Precision</th>
                  <th>Recall</th>
                  <th>F1-Score</th>
                  <th>Support</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(perClass).map(([cName, metrics]: [string, any]) => (
                  <tr key={cName}>
                    <td className="font-bold text-white flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${cName === "NORMAL" ? "bg-emerald-400" : "bg-red-400"}`}></span>
                      {cName}
                    </td>
                    <td className="text-cyan-300">{metrics.precision}%</td>
                    <td className="text-blue-300">{metrics.recall}%</td>
                    <td className="text-purple-300 font-bold">{metrics.f1_score}%</td>
                    <td className="text-slate-400">{metrics.support}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Attention Weights */}
      <div className="cyber-card p-5 rounded-xl fade-in-up">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display text-sm font-bold text-white flex items-center gap-2 uppercase tracking-wide">
              <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse"></span>
              Transformer Self-Attention Weights (Explainability)
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              How the Multi-Head Attention layer directs attention from the [CLS] token to individual features.
            </p>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto text-[11px] font-mono">
            {cmLabels.map((c: string) => (
              <button
                key={c}
                onClick={() => setSelectedAttentionClass(c)}
                className={`px-2.5 py-1.5 rounded-lg transition whitespace-nowrap ${
                  selectedAttentionClass === c
                    ? "bg-purple-500/20 text-purple-300 border border-purple-500"
                    : "bg-[#0e1830] text-slate-400 hover:text-white"
                }`}
              >
                {c.replace(" ATTACK", "")}
              </button>
            ))}
          </div>
        </div>
        <div className="h-64">
          <AttentionBarChart weights={classAttn[selectedAttentionClass] || {}} />
        </div>
      </div>
    </div>
  );
}
