/**
 * NEXUS GUARD v2.0 — Main Application
 * React Query, Framer Motion (reduced-motion aware), live clock, premium UI.
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { motion, AnimatePresence, MotionConfig, Variants } from "framer-motion";
import { ThemeProvider } from "./components/ui/ThemeProvider";
import { LiveClock } from "./components/LiveClock";
import { ThemeToggle } from "./components/ui/ThemeToggle";
import { PremiumButton } from "./components/ui/PremiumButton";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Skeleton } from "./components";
import { Toast } from "./components/Toast";
import {
  useSystemStatus,
  useAnalytics,
  useStations,
  useStationDetail,
} from "./api";
import { Overview } from "./views/Overview";
import { StationMap } from "./views/StationMap";
import { AttackDetection } from "./views/AttackDetection";
import { AIModel } from "./views/AIModel";
import { LiveDemo } from "./views/LiveDemo";
import { FeaturePipeline } from "./views/FeaturePipeline";
import { SecurityLogs } from "./views/SecurityLogs";
import { ArchitectureView } from "./views/Architecture";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const TABS = [
  { id: "overview", label: "Dashboard" },
  { id: "map", label: "Station Map" },
  { id: "attacks", label: "Attack Detection" },
  { id: "ai-model", label: "AI Model" },
  { id: "live-demo", label: "Simulation Lab" },
  { id: "features", label: "Feature Pipeline" },
  { id: "logs", label: "Security Log" },
  { id: "architecture", label: "Architecture" },
];

const pageVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.25, ease: "easeOut" } },
  exit: { opacity: 0, y: -6, transition: { duration: 0.15, ease: "easeIn" } },
};

export function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <MotionConfig reducedMotion="user">
          <AppShell />
        </MotionConfig>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

function AppShell() {
  const [activeTab, setActiveTab] = useState("overview");
  const [isSimulating, setIsSimulating] = useState(false);
  const [simSpeed] = useState(2000);
  const [selectedStation, setSelectedStation] = useState<string | null>(null);
  const [lastInjectedEvent, setLastInjectedEvent] = useState<any>(null);
  const [, setActivePipelineStage] = useState(1);
  const [notification, setNotification] = useState<any>(null);

  const statusQuery = useSystemStatus();
  const analyticsQuery = useAnalytics();
  const { data: stations } = useStations();
  const stationDetail = useStationDetail(selectedStation ?? "");

  const analytics = analyticsQuery.data;
  const initialLoading = analyticsQuery.isPending && !analyticsQuery.isError;
  const stationList = analytics?.data.stations || stations || [];

  const showNotification = useCallback((msg: string, type = "info") => {
    setNotification({ id: Date.now().toString(), msg, type, timestamp: Date.now() });
    setTimeout(() => setNotification(null), 5000);
  }, []);

  const simIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (isSimulating) {
      simIntervalRef.current = setInterval(async () => {
        await triggerSimulation("RANDOM");
      }, simSpeed);
    }
    return () => {
      if (simIntervalRef.current) clearInterval(simIntervalRef.current);
    };
  }, [isSimulating, simSpeed]);

  const triggerSimulation = async (attackType: string, targetStation?: string) => {
    setActivePipelineStage(1);
    setTimeout(() => setActivePipelineStage(2), 250);
    setTimeout(() => setActivePipelineStage(3), 500);
    setTimeout(() => setActivePipelineStage(4), 750);
    setTimeout(() => setActivePipelineStage(5), 1000);

    try {
      const params = new URLSearchParams();
      if (attackType) params.append("attack_type", attackType);
      if (targetStation) params.append("station_id", targetStation);

      const res = await fetch(`${window.__API_BASE__ || ""}/api/telemetry/simulate?${params}`, {
        method: "POST",
        body: "",
      });
      const data = await res.json();
      if (data.status === "success") {
        setLastInjectedEvent(data.data);
        window.dispatchEvent(new CustomEvent("analytics-update"));

        if (data.data.prediction !== "NORMAL") {
          showNotification(
            `⚠ ALERT: ${data.data.prediction} detected on ${data.data.raw_telemetry.charging_station_id}! (${data.data.confidence}% confidence)`,
            "danger"
          );
        }
      } else {
        showNotification("Simulation request was rejected by the API.", "warning");
      }
    } catch (err) {
      console.error("Simulation error:", err);
      showNotification("Simulation failed — backend unreachable.", "danger");
    }
  };

  const handleStationClick = (stationId: string) => {
    setSelectedStation(stationId);
  };

  /* --- Tab keyboard navigation ------------------------------------------ */
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let next: number | null = null;
    if (e.key === "ArrowRight") next = (idx + 1) % TABS.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    if (next === null) return;
    e.preventDefault();
    setActiveTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  /* --- Modal: escape, focus management ----------------------------------- */
  const closeStationModal = () => {
    setSelectedStation(null);
  };
  const modalCloseRef = useRef<HTMLButtonElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!selectedStation) return;
    lastFocusedRef.current = document.activeElement as HTMLElement;
    modalCloseRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeStationModal();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      lastFocusedRef.current?.focus?.();
    };
  }, [selectedStation]);

  /* --- Engine status chip ------------------------------------------------- */
  const engineOnline = statusQuery.isSuccess && !!statusQuery.data?.model_loaded;
  const engineChip = statusQuery.isPending
    ? { text: "AI ENGINE: STARTING", cls: "text-[var(--text-2)]" }
    : engineOnline
    ? { text: "AI ENGINE: ONLINE", cls: "text-[var(--ok-fg)]" }
    : { text: "AI ENGINE: OFFLINE", cls: "text-[var(--crit-fg)]" };

  return (
    <>
      <div className="flex flex-col min-h-screen text-[var(--text-1)] relative z-10">
        {/* Initial load skeleton — real gate, dismissed as soon as first data lands */}
        {initialLoading && (
          <div
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-[var(--bg-0)]"
            role="status"
            aria-live="polite"
            aria-label="Loading dashboard"
          >
            <div className="w-14 h-14 rounded-xl bg-[var(--ac-blue)] flex items-center justify-center shadow-[var(--shadow-raised)]">
              <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div className="font-mono text-xs font-semibold text-[var(--text-3)] tracking-widest uppercase">
              Initializing Nexus Guard
            </div>
          </div>
        )}

        {/* Toast */}
        <Toast notification={notification} />

        {/* Header */}
        <header className="border-b border-[var(--border)] bg-[var(--bg-1)] sticky top-0 z-40 px-5 md:px-8 py-4 shadow-[0_1px_0_rgba(15,23,42,0.03)]">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 flex-none rounded-lg bg-[var(--ac-blue)] flex items-center justify-center" aria-hidden="true">
                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <div>
                <h1 className="font-display text-lg md:text-xl font-bold tracking-tight text-[var(--text-1)] flex items-center gap-2">
                  NEXUS GUARD
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[var(--info-bg)] text-[var(--info-fg)] border border-[var(--info-bd)]">
                    v2.0
                  </span>
                </h1>
                <p className="text-xs text-[var(--text-3)] font-medium tracking-wide font-mono">
                  Transformer-Based EV Charging Cyber Attack Detection
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="px-2.5 py-1 text-xs font-mono font-medium bg-[var(--surface-2)] text-[var(--text-2)] border border-[var(--border)] rounded-md">
                Simulated / Prototype Data
              </span>

              <div
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--ok-bg)] border border-[var(--ok-bd)]"
                role="status"
              >
                <span
                  className={`w-2 h-2 rounded-full ${engineOnline ? "bg-[var(--ok-fg)] pulse-dot live" : "bg-[var(--text-4)]"}`}
                  aria-hidden="true"
                ></span>
                <span className={`text-xs font-mono font-bold tracking-wider ${engineChip.cls}`}>
                  {engineChip.text}
                </span>
              </div>

              <LiveClock />

              <ThemeToggle />

              <PremiumButton
                onClick={() => setIsSimulating(!isSimulating)}
                variant={isSimulating ? "danger" : "primary"}
                size="sm"
                aria-pressed={isSimulating}
              >
                {isSimulating ? "■ PAUSE SIM" : "▶ LIVE SIM"}
              </PremiumButton>
            </div>
          </div>

          {/* Nav Tabs */}
          <div
            className="max-w-7xl mx-auto mt-4 flex items-center gap-1 overflow-x-auto pb-1 border-t border-[var(--border)] pt-2"
            role="tablist"
            aria-label="Dashboard sections"
            onKeyDown={(e) => handleTabKeyDown(e, Math.max(0, TABS.findIndex((t) => t.id === activeTab)))}
          >
            {TABS.map((tab, idx) => (
              <button
                key={tab.id}
                ref={(el) => { tabRefs.current[idx] = el; }}
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={activeTab === tab.id}
                aria-controls={`panel-${tab.id}`}
                tabIndex={activeTab === tab.id ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                className={`nav-tab px-4 py-2 whitespace-nowrap font-mono text-xs font-semibold tracking-wider uppercase ${
                  activeTab === tab.id
                    ? "active bg-[var(--info-bg)] text-[var(--info-fg)]"
                    : "text-[var(--text-3)] hover:text-[var(--text-1)] hover:bg-[var(--surface-2)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </header>

        {/* Main Content */}
        <main id="main-content" className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial="hidden"
              animate="show"
              exit="exit"
              variants={pageVariants}
              className="min-h-0"
              role="tabpanel"
              id={`panel-${activeTab}`}
              aria-labelledby={`tab-${activeTab}`}
            >
              <ErrorBoundary>
                {activeTab === "overview" && (
                  <Overview
                    triggerSimulation={triggerSimulation}
                    onNavigate={setActiveTab}
                  />
                )}
                {activeTab === "map" && (
                  <StationMap onStationClick={handleStationClick} />
                )}
                {activeTab === "attacks" && (
                  <AttackDetection triggerSimulation={triggerSimulation} />
                )}
                {activeTab === "ai-model" && (
                  <AIModel onRetrainComplete={() => {}} />
                )}
                {activeTab === "live-demo" && (
                  <LiveDemo onRefreshAnalytics={() => queryClient.invalidateQueries({ queryKey: ["analytics"] })} />
                )}
                {activeTab === "features" && (
                  <FeaturePipeline lastEvent={lastInjectedEvent} onNavigate={setActiveTab} />
                )}
                {activeTab === "logs" && (
                  <SecurityLogs stations={stationList} />
                )}
                {activeTab === "architecture" && (
                  <ArchitectureView />
                )}
              </ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Station Detail Modal */}
        {selectedStation && (
          <div
            className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={closeStationModal}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="station-dialog-title"
              className="premium-card max-w-2xl w-full rounded-2xl p-6 shadow-[var(--shadow-overlay)] relative max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                ref={modalCloseRef}
                onClick={closeStationModal}
                className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-lg text-[var(--text-3)] hover:text-[var(--text-1)] hover:bg-[var(--surface-2)] font-mono transition"
                aria-label="Close station details"
              >
                ✕
              </button>

              <div className="flex items-center gap-3 pb-4 border-b border-[var(--border)]">
                <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-[var(--surface-2)] text-[var(--info-fg)] border border-[var(--border)]">
                  {stationDetail.data?.station?.id || selectedStation}
                </span>
                <div>
                  <h2 id="station-dialog-title" className="font-display text-lg font-bold text-[var(--text-1)]">
                    {stationDetail.data?.station?.name || "Station details"}
                  </h2>
                  <p className="text-xs text-[var(--text-3)] font-mono">
                    {stationDetail.data?.station
                      ? `${stationDetail.data.station.station_type} • Max Output: ${stationDetail.data.station.max_power} kW`
                      : "Loading telemetry…"}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                {stationDetail.isPending && stationDetail.isLoading && (
                  <div className="space-y-2">
                    <Skeleton variant="text" />
                    <Skeleton variant="text" />
                    <Skeleton variant="row" />
                  </div>
                )}
                {stationDetail.isError && (
                  <p className="text-sm text-[var(--crit-fg)]">
                    Station details couldn't be loaded.{" "}
                    <button
                      className="underline font-semibold"
                      onClick={() => stationDetail.refetch()}
                    >
                      Try again
                    </button>
                  </p>
                )}
                {stationDetail.data && (
                  <p className="text-sm text-[var(--text-3)]">
                    Station detail view — alerts and logs available in the Security Log tab.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="border-t border-[var(--border)] bg-[var(--bg-1)] py-5 text-center font-mono text-xs text-[var(--text-3)] tracking-wide">
          NEXUS GUARD • Transformer-Based EV Charging Cyber Attack Detection • Powered by PyTorch & FastAPI • Academic Prototype
        </footer>
      </div>
    </>
  );
}
