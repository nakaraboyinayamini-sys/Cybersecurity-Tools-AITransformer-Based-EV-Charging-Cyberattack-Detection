/**
 * NEXUS GUARD v2.0 — Live Simulation Lab View
 */

import React, { useRef, useState } from "react";
import { SectionHeader, Badge, Skeleton, SEVERITY_BADGES, PIPELINE_STAGES, ATTACK_COLORS } from "../components";
import { useSimulateEvent, useUploadCSV, useStations } from "../api";
import { useWebSocket } from "../hooks/useWebSocket";
import { InferenceResult } from "../types";

interface LiveDemoProps {
  onRefreshAnalytics: () => void;
}

export function LiveDemo({ onRefreshAnalytics }: LiveDemoProps) {
  const [selectedTargetStation, setSelectedTargetStation] = useState("");
  const [isSimulating, setIsSimulating] = useState(false);
  const [simSpeed, setSimSpeed] = useState(2000);
  const [lastEvent, setLastEvent] = useState<InferenceResult | null>(null);
  const [activeStage, setActiveStage] = useState(1);
  const [simInterval, setSimInterval] = useState<ReturnType<typeof setInterval> | null>(null);
  const { stations, isPending: stationsLoading } = useStations();
  const simulateMutation = useSimulateEvent();
  const uploadMutation = useUploadCSV();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { isConnected, sendMessage, lastMessage } = useWebSocket("tenant-default");

  // Handle WebSocket messages
  if (lastMessage?.type === "intrusion_alert" && lastMessage.data) {
    setLastEvent((prev) => {
      if (prev?.alert?.id === lastMessage.data.id) return prev;
      return { ...prev, alert: lastMessage.data } as InferenceResult;
    });
    onRefreshAnalytics();
  }

  const triggerSimulation = async (attackType: string, targetStation?: string) => {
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

      if (result.data.prediction !== "NORMAL") {
        // Notification handled by parent or toast
        console.log(`ALERT: ${result.data.prediction} detected`);
      }
    } catch (err) {
      console.error("Simulation error:", err);
    }
  };

  // Auto-simulation loop
  if (isSimulating && simInterval === null) {
    const id = setInterval(async () => {
      await triggerSimulation("RANDOM");
    }, simSpeed);
    setSimInterval(id);
  } else if (!isSimulating && simInterval !== null) {
    clearInterval(simInterval);
    setSimInterval(null);
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      uploadMutation.mutate(file);
    } catch (err) {
      console.error("Upload error:", err);
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-6">
      {/* Controller Bar */}
      <div className="cyber-card p-5 rounded-xl fade-in-up">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              CYBER ATTACK SIMULATION & INTRUSION LAB
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Safely simulate cyber-attack vectors on EV charging stations and observe pipeline reactions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-slate-400">Target Station:</span>
              <select
                value={selectedTargetStation}
                onChange={(e) => setSelectedTargetStation(e.target.value)}
                className="field w-auto"
              >
                <option value="">Random Station</option>
                {stationsLoading ? (
                  <option value="">Loading...</option>
                ) : (
                  (stations || []).map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.id} ({st.name.split("(")[0]})
                    </option>
                  ))
                )}
              </select>
            </div>
            <button
              onClick={() => setIsSimulating(!isSimulating)}
              className={`btn ${isSimulating ? "btn-danger animate-pulse" : "btn-primary"}`}
            >
              {isSimulating ? "■ STOP AUTO-SIMULATION" : "▶ START CONTINUOUS SIMULATION"}
            </button>
          </div>
        </div>

        {/* Attack Buttons */}
        <div className="mt-5 pt-4 border-t border-[#0e1830] grid grid-cols-2 md:grid-cols-5 gap-3 stagger">
          <button
            onClick={() => triggerSimulation("NORMAL", selectedTargetStation)}
            className="btn btn-emerald text-[11px] justify-center"
          >
            🟢 Normal Traffic
          </button>
          <button
            onClick={() => triggerSimulation("DoS ATTACK", selectedTargetStation)}
            className="btn btn-danger text-[11px] justify-center"
          >
            🔴 DoS Simulation
          </button>
          <button
            onClick={() => triggerSimulation("DATA TAMPERING", selectedTargetStation)}
            className="btn btn-warning text-[11px] justify-center"
          >
            🟡 Data Tampering
          </button>
          <button
            onClick={() => triggerSimulation("UNAUTHORIZED ACCESS", selectedTargetStation)}
            className="btn btn-warning text-[11px] justify-center"
            style={{ background: "linear-gradient(135deg,#ff7a45,#ff5722)" }}
          >
            🟠 Unauthorized
          </button>
          <button
            onClick={() => triggerSimulation("MALWARE ACTIVITY", selectedTargetStation)}
            className="btn btn-purple text-[11px] justify-center"
          >
            🟣 Malware
          </button>
        </div>
      </div>

      {/* 5-Stage Pipeline */}
      <div className="cyber-card p-5 rounded-xl fade-in-up">
        <SectionHeader title="Main System Pipeline: Real-Time Data Flow" subtitle={`Stage ${activeStage} Active`} accent="cyan" />
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 stagger">
          {PIPELINE_STAGES.map((st) => {
            const isActive = activeStage === st.num;
            return (
              <div
                key={st.num}
                className={`p-4 rounded-xl border transition-all text-center flex flex-col justify-between ${
                  isActive
                    ? "pipeline-step-active border-cyan-400 bg-cyan-950/40"
                    : "border-[#0e1830] bg-[#0a1020]"
                }`}
              >
                <div>
                  <div className="w-7 h-7 rounded-full bg-[#0e1830] text-cyan-400 font-mono text-xs font-bold mx-auto flex items-center justify-center mb-2 border border-[#1e3a66]">
                    0{st.num}
                  </div>
                  <div className="font-mono text-[11px] font-bold text-white">{st.title}</div>
                  <div className="text-[10px] text-slate-400 mt-1">{st.desc}</div>
                </div>
                <div className="text-[10px] font-mono text-cyan-400/80 mt-3 pt-2 border-t border-[#0e1830]">
                  {st.sub}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Classification Result Card */}
      {lastEvent && (
        <div className={`cyber-card p-5 rounded-xl border-2 scale-in ${lastEvent.prediction === "NORMAL" ? "border-emerald-500/60" : "border-red-500/70"}`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#0e1830]">
            <div className="flex items-center gap-3">
              <span className={`w-3.5 h-3.5 rounded-full ${lastEvent.prediction === "NORMAL" ? "bg-emerald-400 pulse-glow-green" : "bg-red-500 pulse-glow-red"}`}></span>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-base font-bold text-white">
                    PREDICTED: {lastEvent.prediction}
                  </h3>
                  <span className={SEVERITY_BADGES[lastEvent.severity]}>{lastEvent.severity}</span>
                </div>
                <p className="text-xs text-slate-300 mt-1 font-mono">
                  Station: <span className="font-bold text-white">{lastEvent.raw_telemetry?.charging_station_id}</span> |
                  EV: <span className="text-cyan-300">{lastEvent.raw_telemetry?.ev_id}</span> |
                  OCPP: <span className="text-slate-300">{lastEvent.raw_telemetry?.protocol_message_type}</span>
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-400 font-mono">AI Confidence</div>
              <div className="text-3xl font-bold font-mono text-emerald-400" style={{ textShadow: "0 0 20px rgba(16,230,161,0.5)" }}>
                {lastEvent.confidence}%
              </div>
            </div>
          </div>

          {/* Probability Bars */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-5 gap-3 stagger">
            {Object.entries(lastEvent.probabilities || {}).map(([cName, prob]) => (
              <div key={cName} className="p-2.5 rounded-lg bg-[#0a1020] border border-[#0e1830]">
                <div className="flex justify-between text-[11px] font-mono mb-1.5">
                  <span className="text-slate-400 truncate mr-1">{cName.replace(" ATTACK", "")}</span>
                  <span className="font-bold text-white">{prob}%</span>
                </div>
                <div className="progress-track" style={{ height: 5 }}>
                  <div
                    className="progress-fill"
                    style={{
                      width: `${prob}%`,
                      background: cName === lastEvent.prediction
                        ? cName === "NORMAL"
                          ? "linear-gradient(90deg,#10e6a1,#00e5ff)"
                          : "linear-gradient(90deg,#ff3b5c,#ff7a45)"
                        : "rgba(93,112,150,0.4)",
                    }}
                  ></div>
                </div>
              </div>
            ))}
          </div>

          {/* Alert Narrative */}
          {lastEvent.alert && (
            <div className="mt-4 p-4 rounded-xl bg-red-950/30 border border-red-500/40 space-y-2 text-xs font-mono">
              <div className="text-red-300 font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-400 animate-ping"></span>
                INTRUSION ALERT GENERATED: {lastEvent.alert.id}
              </div>
              <div className="text-slate-200">
                <span className="text-slate-400">Triggered Features: </span>{lastEvent.alert.triggered_features}
              </div>
              <div className="text-amber-300">
                <span className="text-slate-400">Recommended Response: </span>{lastEvent.alert.recommended_response}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Dataset Management */}
      <div className="cyber-card p-5 rounded-xl fade-in-up">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-sm font-bold text-white uppercase tracking-wide">
              Dataset Management & CSV Ingestion
            </h3>
            <p className="text-xs text-slate-400 mt-1">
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
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadMutation.isPending}
              className="btn btn-ghost text-[11px]"
            >
              {uploadMutation.isPending ? "Processing..." : "Upload CSV"}
            </button>
            <a
              href={`${window.__API_BASE__ || ""}/api/telemetry/download-sample`}
              download
              className="btn btn-ghost text-[11px]"
            >
              Download Sample (100 rows)
            </a>
            <a
              href={`${window.__API_BASE__ || ""}/api/telemetry/download-dataset`}
              download
              className="btn btn-primary text-[11px]"
            >
              Download Full Dataset
            </a>
          </div>
        </div>
        {uploadMutation.isSuccess && (
          <div className="mt-3 p-3 rounded-lg bg-[#0a1020] border border-cyan-800 text-xs font-mono text-cyan-300">
            Processed {uploadMutation.data?.processed_records} records! Threats: {uploadMutation.data?.threats_detected}
          </div>
        )}
      </div>
    </div>
  );
}
