/**
 * NEXUS GUARD v2.0 — Attack Detection View
 * Light professional threat intelligence view with premium action buttons.
 */

import { Skeleton, PremiumButton, ErrorState } from "../components";
import { useAnalytics } from "../api";
import { ATTACK_TAXONOMY, SEVERITY_BADGES, ATTACK_COLORS, AttackClass } from "../types";

interface AttackDetectionProps {
  triggerSimulation: (attackType: string, stationId?: string) => void;
}

const variantByColor: Record<string, "primary" | "danger" | "emerald" | "outline"> = {
  red: "danger",
  amber: "outline",
  orange: "outline",
  purple: "primary",
};

export function AttackDetection({ triggerSimulation }: AttackDetectionProps) {
  const { data: analytics, isPending, isError, isFetching, refetch } = useAnalytics();
  const distribution: Record<AttackClass, number> =
    analytics?.data.attack_distribution ?? ({} as Record<AttackClass, number>);

  if (isError && !analytics) {
    return (
      <ErrorState
        title="Threat intelligence is unavailable"
        onRetry={() => refetch()}
        retrying={isFetching}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="premium-card p-5 rounded-xl fade-in-up">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-1)]">
              ATTACK DETECTION & THREAT INTELLIGENCE
            </h2>
            <p className="text-sm text-[var(--text-2)] mt-1">
              Real-time monitoring across the 4 simulated cyber-attack categories on EV charging systems.
            </p>
          </div>
          <span className="text-xs font-mono px-3 py-1.5 bg-[var(--crit-bg)] text-[var(--crit-fg)] border border-[var(--crit-bd)] rounded-lg">
            4 Attack Vectors Armed
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 stagger">
        {ATTACK_TAXONOMY.map((atk) => {
          const count = distribution[atk.type] || 0;
          const accentHex = ATTACK_COLORS[atk.type]?.hex || "var(--crit-fg)";
          const variant = variantByColor[atk.color] ?? "danger";
          return (
            <div
              key={atk.type}
              className="premium-card p-5 rounded-xl flex flex-col justify-between"
              style={{ borderLeft: `3px solid ${accentHex}` }}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-[var(--text-1)] text-base">
                    {atk.title}
                  </h3>
                  <span className={SEVERITY_BADGES[atk.severity]}>{atk.severity}</span>
                </div>
                <p className="text-sm text-[var(--text-2)] mt-2 leading-relaxed">{atk.desc}</p>

                <div className="mt-4 p-3.5 rounded-xl bg-[var(--surface-3)] border border-[var(--border)]">
                  <div className="text-xs font-mono text-[var(--text-3)] font-semibold mb-2.5 uppercase tracking-wider">
                    Key Attack Indicators:
                  </div>
                  <ul className="grid grid-cols-2 gap-2 text-xs font-mono text-[var(--text-2)]">
                    {atk.indicators.map((ind, i) => (
                      <li key={i} className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: accentHex }}></span>
                        <span>{ind}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[var(--border)] flex items-center justify-between">
                <div className="text-xs font-mono">
                  <span className="text-[var(--text-3)]">Total Intercepted: </span>
                  {isPending ? (
                    <Skeleton variant="text" className="inline-block w-20 align-middle" />
                  ) : (
                    <span className="font-bold text-sm" style={{ color: accentHex }}>
                      {count} incidents
                    </span>
                  )}
                </div>
                <PremiumButton
                  onClick={() => triggerSimulation(atk.type)}
                  variant={variant}
                  size="sm"
                >
                  + Simulate {atk.type.split(" ")[0]}
                </PremiumButton>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
