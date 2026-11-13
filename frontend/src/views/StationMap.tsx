/**
 * NEXUS GUARD v2.0 — Station Map View
 * Light professional theme with live station cards.
 */

import { Skeleton, ErrorState, EmptyPlaceholder } from "../components";
import { useStations } from "../api";
import { Station } from "../types";
import { STATUS_STYLES } from "../types";

interface StationMapProps {
  onStationClick: (stationId: string) => void;
}

export function StationMap({ onStationClick }: StationMapProps) {
  const { data: stations, isPending, isError, isFetching, refetch } = useStations();

  if (isError && !stations) {
    return (
      <ErrorState
        title="Station grid is unreachable"
        message="The stations endpoint didn't respond. Check the backend, then retry."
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
              EV CHARGING STATION INFRASTRUCTURE MAP
            </h2>
            <p className="text-sm text-[var(--text-2)] mt-1">
              Geospatial & telemetry status grid for smart connected charging terminals.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--ok-fg)]"></span>
              Normal
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--warn-fg)] pulse-dot live"></span>
              Suspicious
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--crit-fg)] pulse-dot live"></span>
              Under Attack
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 stagger">
        {isPending ? (
          Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} variant="card" />)
        ) : (stations || []).length === 0 ? (
          <div className="col-span-full">
            <EmptyPlaceholder
              title="No stations registered"
              subtitle="Inject telemetry from the Simulation Lab to register charging stations."
            />
          </div>
        ) : (stations || []).map((st: Station) => {
          const isAttack = st.status === "UNDER_ATTACK";
          const isSuspicious = st.status === "SUSPICIOUS";
          const loadPct = Math.min(100, Math.round((st.current_power / st.max_power) * 100));
          const stStyle = STATUS_STYLES[st.status as keyof typeof STATUS_STYLES] || STATUS_STYLES.NORMAL;

          return (
            <button
              key={st.id}
              type="button"
              onClick={() => onStationClick(st.id)}
              aria-label={`Open details for station ${st.id}, status ${st.status}`}
              className={`premium-card p-5 rounded-xl cursor-pointer group text-left w-full ${
                isAttack ? "border-[var(--crit-bd)]" : isSuspicious ? "border-[var(--warn-bd)]" : ""
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                <div>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[var(--surface-2)] text-[var(--ac-blue)] border border-[var(--border-strong)]">
                    {st.id}
                  </span>
                  <h3 className="font-display font-bold text-[var(--text-1)] text-sm mt-1.5">{st.name}</h3>
                </div>
                <span className={stStyle.badge}>{st.status.replace("_", " ")}</span>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-xs font-mono mb-1.5">
                  <span className="text-[var(--text-2)]">Power Output:</span>
                  <span className="font-bold text-[var(--ac-blue)]">
                    {st.current_power} / {st.max_power} kW ({loadPct}%)
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${loadPct}%`,
                      background: isAttack
                        ? "var(--ac-red)"
                        : loadPct > 80
                        ? "var(--ac-amber)"
                        : "var(--ac-cyan)",
                    }}
                  ></div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-4 text-xs font-mono">
                <div className="p-2.5 rounded-lg bg-[var(--surface-3)] border border-[var(--border)]">
                  <div className="text-[var(--text-3)]">Voltage</div>
                  <div className="text-[var(--text-1)] font-bold mt-0.5">{st.current_voltage} V</div>
                </div>
                <div className="p-2.5 rounded-lg bg-[var(--surface-3)] border border-[var(--border)]">
                  <div className="text-[var(--text-3)]">Current</div>
                  <div className="text-[var(--text-1)] font-bold mt-0.5">{st.current_current} A</div>
                </div>
                <div className="p-2.5 rounded-lg bg-[var(--surface-3)] border border-[var(--border)]">
                  <div className="text-[var(--text-3)]">Sessions</div>
                  <div className="text-[var(--ac-blue)] font-bold mt-0.5">{st.active_sessions} EVs</div>
                </div>
                <div className="p-2.5 rounded-lg bg-[var(--surface-3)] border border-[var(--border)]">
                  <div className="text-[var(--text-3)]">Energy</div>
                  <div className="text-[var(--text-2)] font-bold mt-0.5">{st.total_energy_kwh} kWh</div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs font-mono">
                <span className="text-[var(--text-2)]">Last Pattern:</span>
                <span className={isAttack ? "text-[var(--crit-fg)] font-bold" : "text-[var(--text-2)]"}>
                  {st.last_attack_type}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
