/**
 * NEXUS GUARD v2.0 — Live Simulation Lab View
 * Real-time cyber attack simulation with premium controls and live pipeline.
 */

import React, { useRef, useState, useEffect } from "react";
import { SectionHeader, PremiumButton } from "../components";
import { useSimulateEvent, useUploadCSV, useStations } from "../api";
import { useWebSocket } from "../hooks/useWebSocket";
import { InferenceResult, SEVERITY_BADGES, PIPELINE_STAGES } from "../types";

interface LiveDemoProps {
  onRefreshAnalytics: () => void;
}

const SIM_INTERVAL_MS = 2000;

const variantByAttack: Record<string, "primary" | "danger" | "emerald" | "outline"> = {
  "NORMAL": "emerald",
  "DoS ATTACK": "danger",
  "DATA TAMPERING": "outline",
  "UNAUTHORIZED ACCESS": "outline",
  "MALWARE ACTIVITY": "primary",
};

export function LiveDemo({ onRefreshAnalytics }: LiveDemoProps) {
  const [selectedTargetStation, setSelectedTargetStation] = useState("");
  const [isSimulating, setIsSimulating] = useState(false);
  const [lastEvent, setLastEvent] = useState<InferenceResult | null>(null);
  const [activeStage, setActiveStage] = useState(1);
  const [simError, setSimError] = useState<string | null>(null);
  const { data: stations, isPending: stationsLoading } = useStations();
  const simulateMutation = useSimulateEvent();
  const uploadMutation = useUploadCSV();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { isConnected, lastMessage } = useWebSocket("tenant-default");

  const triggerSimulation = async (attackType: string, targetStation?: string) => {
    setSimError(null);
    setActiveStage(1);
    setTimeout(() => setActiveStage(2), 250);
    setTimeout(() => setActiveStage(3), 500);
    setTimeout(() => setActiveStage(4), 750);
    setTimeout(() => setActiveStage(5), 1000);

    try {
      const result = await simulateMutation.mutateAsync({
        attackType,
        stationId: targetStation,
      });
      setLastEvent(result.data);
      onRefreshAnalytics();
    } catch (err) {
      console.error("Simulation error:", err);
      setSimError("The simulation request failed. Check that the backend is running, then try again.");
    }
  };

  // WebSocket messages (real-time intrusion alerts)
  useEffect(() => {
    if (lastMessage?.type === "intrusion_alert" && lastMessage.data) {
      setLastEvent((prev) => {
        if (prev?.alert?.id === lastMessage.data.id) return prev;
        return { ...prev, alert: lastMessage.data } as InferenceResult;
      });
      onRefreshAnalytics();
    }
  }, [lastMessage]);

  // Auto-simulation loop
  useEffect(() => {
    if (!isSimulating) return;
    const id = setInterval(() => {
      triggerSimulation("RANDOM");
    }, SIM_INTERVAL_MS);
    return () => clearInterval(id);
  }, [isSimulating, selectedTargetStation]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    uploadMutation.mutate(file);
  };

  return (
    <div className="space-y-6">
      {/* Controller Bar */}
      <div className="premium-card p-5 rounded-xl fade-in-up">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-1)]">
              CYBER ATTACK SIMULATION & INTRUSION LAB
            </h2>
            <p className="text-sm text-[var(--text-2)] mt-1">
              Safely simulate cyber-attack vectors on EV charging stations and observe pipeline reactions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-mono">
              <label className="text-[var(--text-2)]" htmlFor="target-station">
                Target Station:
              </label>
              <select
                id="target-station"
                value={selectedTargetStation}
                onChange={(e) => setSelectedTargetStation(e.target.value)}
                className="field w-auto"
                disabled={stationsLoading}
              >
                <option value="">{stationsLoading ? "Loading stations…" : "Random Station"}</option>
                {(stations || []).map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.id} ({st.name.split("(")[0]})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${isConnected ? "bg-[var(--ok-fg)] pulse-dot live" : "bg-[var(--text-4)]"}`}
                aria-hidden="true"
              ></span>
              <span className="text-xs font-mono font-medium text-[var(--text-2)]">
                Live Feed: {isConnected ? "CONNECTED" : "STANDBY"}
              </span>
            </div>
            <PremiumButton
              onClick={() => setIsSimulating(!isSimulating)}
              variant={isSimulating ? "danger" : "primary"}
              size="sm"
              aria-pressed={isSimulating}
            >
              {isSimulating ? "■ STOP AUTO-SIMULATION" : "▶ START CONTINUOUS SIMULATION"}
            </PremiumButton>
          </div>
        </div>

        {/* Attack Buttons */}
        <div className="mt-5 pt-4 border-t border-[var(--border)] grid grid-cols-2 md:grid-cols-5 gap-3 stagger">
          {[
            { label: "Normal Traffic", type: "NORMAL" },
            { label: "DoS Simulation", type: "DoS ATTACK" },
            { label: "Data Tampering", type: "DATA TAMPERING" },
            { label: "Unauthorized Access", type: "UNAUTHORIZED ACCESS" },
            { label: "Malware Activity", type: "MALWARE ACTIVITY" },
          ].map((btn) => (
            <PremiumButton
              key={btn.type}
              onClick={() => triggerSimulation(btn.type, selectedTargetStation)}
              variant={variantByAttack[btn.type]}
              size="sm"
              loading={simulateMutation.isPending}
            >
              {btn.label}
            </PremiumButton>
          ))}
        </div>

        {simError && (
          <div
            className="mt-4 p-3 rounded-lg bg-[var(--crit-bg)] border border-[var(--crit-bd)] text-sm font-medium text-[var(--crit-fg)] flex items-center justify-between gap-3"
            role="alert"
          >
            <span>{simError}</span>
            <PremiumButton variant="outline" size="sm" onClick={() => triggerSimulation("RANDOM", selectedTargetStation)}>
              Retry
            </PremiumButton>
          </div>
        )}
      </div>

      {/* 5-Stage Pipeline */}
      <div className="premium-card p-5 rounded-xl fade-in-up">
        <SectionHeader title="Main System Pipeline: Real-Time Data Flow" subtitle={`Stage ${activeStage} Active`} accent="cyan" />
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 stagger">
          {PIPELINE_STAGES.map((st) => {
            const isActive = activeStage === st.num;
            return (
              <div
                key={st.num}
                className={`p-4 rounded-xl border transition-all text-center flex flex-col justify-between ${
                  isActive
                    ? "border-[var(--ac-cyan)] bg-[var(--info-bg)] shadow-[var(--shadow-card)]"
                    : "border-[var(--border)] bg-[var(--surface-3)]"
                }`}
              >
                <div>
                  <div className={`w-7 h-7 rounded-full bg-[var(--surface-2)] text-[var(--ac-cyan)] font-mono text-xs font-bold mx-auto flex items-center justify-center mb-2 border border-[var(--border-strong)]`}>
                    0{st.num}
                  </div>
                  <div className="font-mono text-xs font-bold text-[var(--text-1)]">{st.title}</div>
                  <div className="text-sm text-[var(--text-2)] mt-1">{st.desc}</div>
                </div>
                <div className="text-xs font-mono text-[var(--ac-blue)] mt-3 pt-2 border-t border-[var(--border)]">
                  {st.sub}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Classification Result Card */}
      {lastEvent && (
        <div className={`premium-card p-5 rounded-xl border-2 scale-in ${lastEvent.prediction === "NORMAL" ? "border-[var(--ok-bd)]" : "border-[var(--crit-bd)]"}`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
            <div className="flex items-center gap-3">
              <span className={`w-3.5 h-3.5 rounded-full ${lastEvent.prediction === "NORMAL" ? "bg-[var(--ok-fg)] pulse-dot live" : "bg-[var(--crit-fg)] pulse-dot live"}`} aria-hidden="true"></span>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-base font-bold text-[var(--text-1)]">
                    PREDICTED: {lastEvent.prediction}
                  </h3>
                  <span className={SEVERITY_BADGES[lastEvent.severity]}>{lastEvent.severity}</span>
                </div>
                <p className="text-sm text-[var(--text-2)] mt-1 font-mono">
                  Station: <span className="font-bold text-[var(--text-1)]">{lastEvent.raw_telemetry?.charging_station_id}</span> |
                  EV: <span className="text-[var(--ac-blue)]">{lastEvent.raw_telemetry?.ev_id}</span> |
                  OCPP: <span className="text-[var(--text-2)]">{lastEvent.raw_telemetry?.protocol_message_type}</span>
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-[var(--text-3)] font-mono">AI Confidence</div>
              <div className="text-3xl font-bold font-mono text-[var(--ok-fg)]">
                {lastEvent.confidence}%
              </div>
            </div>
          </div>

          {/* Probability Bars */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-5 gap-3 stagger">
            {Object.entries(lastEvent.probabilities || {}).map(([cName, prob]) => (
              <div key={cName} className="p-2.5 rounded-lg bg-[var(--surface-3)] border border-[var(--border)]">
                <div className="flex justify-between text-xs font-mono mb-1.5">
                  <span className="text-[var(--text-3)] truncate mr-1">{cName.replace(" ATTACK", "")}</span>
                  <span className="font-bold text-[var(--text-1)]">{prob}%</span>
                </div>
                <div className="progress-track" style={{ height: 6 }}>
                  <div
                    className="progress-fill"
                    style={{
                      width: `${prob}%`,
                      background: cName === lastEvent.prediction
                        ? cName === "NORMAL"
                          ? "var(--ok-fg)"
                          : "var(--crit-fg)"
                        : "var(--border-strong)",
                    }}
                  ></div>
                </div>
              </div>
            ))}
          </div>

          {/* Alert Narrative */}
          {lastEvent.alert && (
            <div className="mt-4 p-4 rounded-xl bg-[var(--crit-bg)] border border-[var(--crit-bd)] space-y-2 text-xs font-mono">
              <div className="text-[var(--crit-fg)] font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[var(--crit-fg)] animate-ping" aria-hidden="true"></span>
                INTRUSION ALERT GENERATED: {lastEvent.alert.id}
              </div>
              <div className="text-[var(--text-2)]">
                <span className="text-[var(--text-3)]">Triggered Features: </span>{lastEvent.alert.triggered_features}
              </div>
              <div className="text-[var(--warn-fg)]">
                <span className="text-[var(--text-3)]">Recommended Response: </span>{lastEvent.alert.recommended_response}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Dataset Management */}
      <div className="premium-card p-5 rounded-xl fade-in-up">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-sm font-bold text-[var(--text-1)] uppercase tracking-wide">
              Dataset Management & CSV Ingestion
            </h3>
            <p className="text-sm text-[var(--text-2)] mt-1">
              Upload a custom CSV file or download the built-in synthetic dataset.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept=".csv"
              ref={fileInputRef}
              onChange={handleFileUpload}
              className="hidden"
              aria-hidden="true"
              tabIndex={-1}
            />
            <PremiumButton
              onClick={() => fileInputRef.current?.click()}
              variant="outline"
              size="sm"
              loading={uploadMutation.isPending}
            >
              {uploadMutation.isPending ? "Processing…" : "Upload CSV"}
            </PremiumButton>
            <a
              href={`${window.__API_BASE__ || ""}/api/telemetry/download-sample`}
              download
              className="btn-premium btn-ghost btn-sm"
            >
              Download Sample (100 rows)
            </a>
            <a
              href={`${window.__API_BASE__ || ""}/api/telemetry/download-dataset`}
              download
              className="btn-premium btn-primary btn-sm"
            >
              Download Full Dataset
            </a>
          </div>
        </div>
        {uploadMutation.isSuccess && (
          <div className="mt-3 p-3 rounded-lg bg-[var(--ok-bg)] border border-[var(--ok-bd)] text-sm font-medium text-[var(--ok-fg)]" role="status">
            Processed {uploadMutation.data?.processed_records} records! Threats: {uploadMutation.data?.threats_detected}
          </div>
        )}
        {uploadMutation.isError && (
          <div className="mt-3 p-3 rounded-lg bg-[var(--crit-bg)] border border-[var(--crit-bd)] text-sm font-medium text-[var(--crit-fg)] flex items-center justify-between gap-3" role="alert">
            <span>Upload failed — only CSV files up to the backend limit are accepted.</span>
            <button className="underline font-semibold" onClick={() => uploadMutation.reset()}>Dismiss</button>
          </div>
        )}
      </div>
    </div>
  );
}
