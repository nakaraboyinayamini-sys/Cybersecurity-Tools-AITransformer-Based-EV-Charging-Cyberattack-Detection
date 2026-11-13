/**
 * NEXUS GUARD v2.0 — AI Model View
 * Light professional model metrics and explainability dashboard.
 */

import { useState } from "react";
import { SectionHeader, KpiCard, Skeleton, AttentionBarChart, PremiumButton, ErrorState } from "../components";
import { useModelInfo } from "../api";

interface AIModelProps {
  onRetrainComplete: () => void;
}

export function AIModel({ onRetrainComplete }: AIModelProps) {
  const [isRetraining, setIsRetraining] = useState(false);
  const [retrainError, setRetrainError] = useState<string | null>(null);
  const [selectedAttentionClass, setSelectedAttentionClass] = useState("DoS ATTACK");
  const { data: modelInfo, isPending, isError, isFetching, refetch } = useModelInfo();

  if (isError && !modelInfo) {
    return (
      <ErrorState
        title="Model metrics couldn't be loaded"
        message="The /api/model/info endpoint didn't respond. Check the backend, then retry."
        onRetry={() => refetch()}
        retrying={isFetching}
      />
    );
  }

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
    setRetrainError(null);
    try {
      const res = await fetch(`${window.__API_BASE__ || ""}/api/model/retrain?epochs=15&samples=3500`, {
        method: "POST",
      });
      const json = await res.json();
      if (json.status === "success") {
        onRetrainComplete();
      } else {
        throw new Error("unexpected response");
      }
    } catch (err) {
      console.error("Retrain error:", err);
      setRetrainError("Retraining failed — the model endpoint didn't respond. Try again shortly.");
    } finally {
      setIsRetraining(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="premium-card p-5 rounded-xl fade-in-up">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[var(--text-1)]">
                TRANSFORMER-BASED CYBER ATTACK CLASSIFIER
              </h2>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--info-bg)] text-[var(--info-fg)] border border-[var(--info-bd)]">
                PyTorch Tabular
              </span>
            </div>
            <p className="text-sm text-[var(--text-2)] mt-1">
              Multi-Head Self-Attention model analyzing continuous and categorical EV telemetry tokens.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono px-3 py-1.5 bg-[var(--warn-bg)] text-[var(--warn-fg)] border border-[var(--warn-bd)] rounded-lg">
              {modelInfo.data.evaluation_mode}
            </span>
            <PremiumButton
              onClick={handleRetrain}
              variant="primary"
              size="sm"
              loading={isRetraining}
            >
              {isRetraining ? "Retraining..." : "Retrain Model"}
            </PremiumButton>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 stagger">
        <KpiCard label="Test Accuracy" value={overall.accuracy} suffix="%" accent="var(--ok-fg)" sub="Prototype Synthetic Validation" />
        <KpiCard label="Macro Precision" value={overall.precision} suffix="%" accent="var(--ac-blue)" sub="False-Positive Prevention" />
        <KpiCard label="Macro Recall" value={overall.recall} suffix="%" accent="var(--ac-indigo)" sub="Threat Interception Rate" />
        <KpiCard label="Macro F1-Score" value={overall.f1_score} suffix="%" accent="var(--ac-cyan)" sub="Harmonic Balance Metric" />
      </div>

      {retrainError && (
        <div
          className="p-3 rounded-lg bg-[var(--crit-bg)] border border-[var(--crit-bd)] text-sm font-medium text-[var(--crit-fg)] flex items-center justify-between gap-3"
          role="alert"
        >
          <span>{retrainError}</span>
          <PremiumButton variant="outline" size="sm" onClick={handleRetrain}>
            Retry
          </PremiumButton>
        </div>
      )}

      {/* Confusion Matrix + Per-Class */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="premium-card p-5 rounded-xl fade-in-up">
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
                    <th key={i} className="text-[var(--ac-blue)] truncate max-w-[70px]" title={l}>
                      {l.replace(" ATTACK", "").slice(0, 7)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cm.map((row: number[], rIdx: number) => (
                  <tr key={rIdx}>
                    <td className="text-left font-bold text-[var(--text-2)] truncate max-w-[80px]" title={cmLabels[rIdx]}>
                      {cmLabels[rIdx].replace(" ATTACK", "").slice(0, 7)}
                    </td>
                    {row.map((val: number, cIdx: number) => {
                      const isDiag = rIdx === cIdx;
                      return (
                        <td
                          key={cIdx}
                          className={`font-bold rounded ${
                            isDiag && val > 0
                              ? "bg-[var(--ok-bg)] text-[var(--ok-fg)] border border-[var(--ok-bd)]"
                              : val > 0
                              ? "bg-[var(--crit-bg)] text-[var(--crit-fg)]"
                              : "text-[var(--text-2)]"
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

        <div className="premium-card p-5 rounded-xl fade-in-up">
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
                    <td className="font-bold text-[var(--text-1)] flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${cName === "NORMAL" ? "bg-[var(--ok-fg)]" : "bg-[var(--crit-fg)]"}`}></span>
                      {cName}
                    </td>
                    <td className="text-[var(--ac-blue)]">{metrics.precision}%</td>
                    <td className="text-[var(--ac-blue)]">{metrics.recall}%</td>
                    <td className="text-[var(--ac-indigo)] font-bold">{metrics.f1_score}%</td>
                    <td className="text-[var(--text-2)]">{metrics.support}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Attention Weights */}
      <div className="premium-card p-5 rounded-xl fade-in-up">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display text-sm font-bold text-[var(--text-1)] flex items-center gap-2 uppercase tracking-wide">
              <span className={`w-2 h-2 rounded-full bg-[var(--ac-purple)] animate-pulse`}></span>
              Transformer Self-Attention Weights (Explainability)
            </h3>
            <p className="text-sm text-[var(--text-2)] mt-1">
              How the Multi-Head Attention layer directs attention from the [CLS] token to individual features.
            </p>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-mono">
            {cmLabels.map((c: string) => (
              <button
                key={c}
                onClick={() => setSelectedAttentionClass(c)}
                className={`px-2.5 py-1.5 rounded-lg transition whitespace-nowrap ${
                  selectedAttentionClass === c
                    ? "bg-[var(--info-bg)] text-[var(--ac-indigo)] border border-[var(--info-bd)]"
                    : "bg-[var(--surface-2)] text-[var(--text-3)] hover:text-[var(--text-1)]"
                }`}
              >
                {c.replace(" ATTACK", "")}
              </button>
            ))}
          </div>
        </div>
        <div className="h-64">
          <AttentionBarChart weights={(classAttn as Record<string, Record<string, number>>)[selectedAttentionClass] || {}} />
        </div>
      </div>
    </div>
  );
}
