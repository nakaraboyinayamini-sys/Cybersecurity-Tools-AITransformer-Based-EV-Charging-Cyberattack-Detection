/**
 * NEXUS GUARD v2.0 — Futuristic EV Charging Cyber Defense SPA
 * Fully dynamic data-driven React 18 application
 * No hardcoded duplicate data — all stations, KPIs, and filters fetched from API
 */

const { useState, useEffect, useRef, useMemo } = React;

// --- Configurable API Base ---
const API_BASE = (typeof window !== "undefined" && window.__API_BASE__ && window.__API_BASE__.trim() !== "")
    ? window.__API_BASE__.trim().replace(/\/+$/, "")
    : "";

// --- Attack / Severity Design Tokens ---
const ATTACK_COLORS = {
    "NORMAL":            { bg: "bg-emerald-500/15", border: "border-emerald-500/50", text: "text-emerald-400", hex: "#10e6a1", btn: "btn-emerald" },
    "DoS ATTACK":        { bg: "bg-red-500/15", border: "border-red-500/50", text: "text-red-400", hex: "#ff3b5c", btn: "btn-danger" },
    "DATA TAMPERING":    { bg: "bg-amber-500/15", border: "border-amber-500/50", text: "text-amber-400", hex: "#ffb020", btn: "btn-warning" },
    "UNAUTHORIZED ACCESS": { bg: "bg-orange-500/15", border: "border-orange-500/50", text: "text-orange-400", hex: "#ff7a45", btn: "btn-warning" },
    "MALWARE ACTIVITY":  { bg: "bg-purple-500/15", border: "border-purple-500/50", text: "text-purple-400", hex: "#b06bff", btn: "btn-purple" }
};

const SEVERITY_BADGES = {
    "CRITICAL": "badge badge-critical",
    "HIGH": "badge badge-high",
    "MEDIUM": "badge badge-medium",
    "LOW": "badge badge-low"
};

const STATUS_STYLES = {
    "UNDER_ATTACK": { dot: "bg-red-500 pulse-glow-red", text: "text-red-400", badge: "badge badge-critical" },
    "SUSPICIOUS":   { dot: "bg-amber-400 pulse-glow-amber", text: "text-amber-400", badge: "badge badge-medium" },
    "NORMAL":       { dot: "bg-emerald-400", text: "text-emerald-400", badge: "badge badge-low" }
};

// Attack taxonomy (static descriptive config, not duplicate data)
const ATTACK_TAXONOMY = [
    { type: "DoS ATTACK", title: "Denial of Service (DoS)", desc: "High-frequency request flooding, packet bursts, and response latency surges on station controllers.", indicators: ["RPS spike: 180-600 req/s", "Latency surge: >300ms", "Packet surge: >20,000 pkts", "Session suspended"], severity: "CRITICAL", color: "red" },
    { type: "DATA TAMPERING", title: "Data Tampering / Telemetry Spoofing", desc: "Physical-electrical inconsistencies where recorded voltage, current, and energy violate conservation laws.", indicators: ["P != V * I mismatch", "Energy skew: 15%-380%", "Integrity score < 0.70", "Checksum failure"], severity: "HIGH", color: "amber" },
    { type: "UNAUTHORIZED ACCESS", title: "Unauthorized Access / Credential Stuffing", desc: "Repeated authentication failures, rogue IP / MAC addresses, and invalid RFID authorization tokens.", indicators: ["Auth status: Failed (0)", "Rogue IP identifier", "OCPP_Authorize loop", "Brute-force stuffing"], severity: "HIGH", color: "orange" },
    { type: "MALWARE ACTIVITY", title: "Malware Activity / Malicious Command Sequences", desc: "Safe out-of-order OCPP command sequences, rogue firmware triggers, and unexpected contactor commands.", indicators: ["Command freq: 45-140 cmds/min", "Out-of-order firmware call", "Abnormal relay cycle", "Integrity drops"], severity: "CRITICAL", color: "purple" }
];

const PIPELINE_STAGES = [
    { num: 1, title: "DATA INJECTION", desc: "Telemetry & OCPP Ingest", sub: "Packet Generator" },
    { num: 2, title: "TRAFFIC ANALYSIS", desc: "Volume, Latency, RPS", sub: "Anomaly Profiler" },
    { num: 3, title: "FEATURE EXTRACTION", desc: "Deviations & Integrity", sub: "16 Engineered Features" },
    { num: 4, title: "TRANSFORMER CLASSIFIER", desc: "Multi-Head Attention", sub: "5-Class Softmax" },
    { num: 5, title: "INTRUSION ALERT", desc: "Tactical SOC Mitigation", sub: "Threat Interception" }
];

const ARCHITECTURE_STEPS = [
    { title: "EV Charging Stations", sub: "Physical Terminals & Fast DC / AC Level 2 Inverters", desc: "Charging stations EV-CS-01 through 06 delivering up to 150 kW while recording voltage, current, and energy.", icon: "⚡" },
    { title: "Network / Telemetry Data", sub: "OCPP 1.6J / 2.0.1 WebSocket Protocol", desc: "Transmits MeterValues, StatusNotification, Heartbeat, and Authorize frames over encrypted channels.", icon: "📡" },
    { title: "Data Injection", sub: "Telemetry Ingestion & Simulated Attack Generator", desc: "Continuous ingestion engine capable of simulating safe DoS, tampering, unauthorized access, and malware patterns.", icon: "📥" },
    { title: "Traffic Analysis", sub: "Protocol & Request Profiling", desc: "Calculates real-time packet counts, requests per second (RPS), response latency (ms), and authentication outcomes.", icon: "🔍" },
    { title: "Feature Extraction", sub: "Cyber-Physical Feature Engineering", desc: "Extracts 16 physical and cyber features (voltage deviation, power-energy consistency, traffic intensity index).", icon: "⚙️" },
    { title: "Transformer Classifier", sub: "Tabular Multi-Head Self-Attention", desc: "PyTorch Transformer Encoder projecting continuous features into tokens and extracting self-attention weights.", icon: "🧠" },
    { title: "Attack Classification", sub: "5-Class Softmax Posterior Distribution", desc: "Outputs probability distribution over NORMAL, DoS, DATA TAMPERING, UNAUTHORIZED ACCESS, MALWARE.", icon: "🎯" },
    { title: "Intrusion Alert", sub: "Dynamic Severity & Actionable Response Engine", desc: "Assigns CRITICAL / HIGH / MEDIUM / LOW severity, explains top attention features, and prescribes mitigation.", icon: "🚨" },
    { title: "Security Dashboard", sub: "Executive SOC Operational Interface", desc: "Real-time interactive React dashboard with station drilldown, live graphs, and downloadable audit logs.", icon: "🖥️" }
];

// --- Utility: format timestamp ---
const fmtTime = (ts) => (ts ? ts.replace('T', ' ').slice(0, 19) : '-');

// ==========================================
// REUSABLE UI COMPONENTS
// ==========================================
function Skeleton({ variant = "text", className = "" }) {
    const variantClass = {
        text: "skeleton-text",
        title: "skeleton-title",
        card: "skeleton-card",
        chart: "skeleton-chart",
        row: "skeleton-row"
    }[variant];
    return <div className={`skeleton ${variantClass} ${className}`}></div>;
}

function SkeletonGrid({ count = 5, variant = "card" }) {
    return (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {Array.from({ length: count }).map((_, i) => <Skeleton key={i} variant={variant} />)}
        </div>
    );
}

function LoadingSpinner({ label }) {
    return (
        <div className="flex flex-col items-center justify-center py-16 gap-4">
            <div className="spinner" style={{ width: 36, height: 36, borderWidth: 3 }}></div>
            {label && <div className="font-mono text-xs text-cyan-400 animate-pulse tracking-widest uppercase">{label}</div>}
        </div>
    );
}

function SectionHeader({ title, subtitle, accent = "cyan", right }) {
    const accentDot = {
        cyan: "bg-cyan-400",
        red: "bg-red-500",
        emerald: "bg-emerald-400",
        purple: "bg-purple-400",
        blue: "bg-blue-400",
        amber: "bg-amber-400"
    }[accent];
    return (
        <div className="flex items-center justify-between mb-5">
            <div>
                <h3 className="font-display text-sm font-bold text-white flex items-center gap-2 uppercase tracking-wide">
                    <span className={`w-2 h-2 rounded-full ${accentDot} animate-pulse`}></span>
                    <span>{title}</span>
                </h3>
                {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
            </div>
            {right}
        </div>
    );
}

function KpiCard({ label, value, suffix, sub, accent, status }) {
    return (
        <div className="kpi-card fade-in-up" style={{ "--kpi-accent": accent }}>
            <div className="kpi-label">{label}</div>
            <div className="flex items-baseline justify-between">
                <div className="kpi-value">
                    {value}<span className="text-base font-medium opacity-70">{suffix}</span>
                </div>
                {status && <span className="text-[11px] font-mono font-medium" style={{ color: accent }}>{status}</span>}
            </div>
            {sub && <div className="text-[11px] text-slate-500 mt-2 font-mono">{sub}</div>}
        </div>
    );
}

function Toast({ notification }) {
    if (!notification) return null;
    const isDanger = notification.type === 'danger';
    return (
        <div className={`toast fixed top-5 right-5 z-50 px-5 py-3.5 rounded-xl shadow-2xl border flex items-center gap-3 backdrop-blur-xl max-w-md ${
            isDanger
                ? 'bg-red-950/90 border-red-500/60 text-red-100'
                : 'bg-cyan-950/90 border-cyan-500/60 text-cyan-100'
        }`}>
            <span className={`w-2.5 h-2.5 rounded-full ${isDanger ? 'bg-red-400 pulse-glow-red' : 'bg-cyan-400 pulse-glow-cyan'}`}></span>
            <span className="font-mono text-xs font-semibold leading-relaxed">{notification.msg}</span>
        </div>
    );
}

// ==========================================
// MAIN APP SHELL
// ==========================================
function App() {
    const [activeTab, setActiveTab] = useState("overview");
    const [systemStatus, setSystemStatus] = useState({ online: true, mode: "Simulated Data" });
    const [analytics, setAnalytics] = useState(null);
    const [modelInfo, setModelInfo] = useState(null);
    const [isSimulating, setIsSimulating] = useState(false);
    const [simSpeed, setSimSpeed] = useState(2000);
    const [selectedStation, setSelectedStation] = useState(null);
    const [stationModalData, setStationModalData] = useState(null);
    const [lastInjectedEvent, setLastInjectedEvent] = useState(null);
    const [activePipelineStage, setActivePipelineStage] = useState(1);
    const [notification, setNotification] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    // DYNAMIC: derive stations list from API (no hardcoded duplicates)
    const stations = useMemo(() => analytics?.stations || [], [analytics]);

    const fetchAnalytics = async () => {
        try {
            const res = await fetch(`${API_BASE}/api/analytics/overview`);
            const json = await res.json();
            if (json.status === "success") {
                setAnalytics(json.data);
                setIsLoading(false);
            }
        } catch (err) {
            console.error("Error loading analytics:", err);
            setIsLoading(false);
        }
    };

    const fetchModelInfo = async () => {
        try {
            const res = await fetch(`${API_BASE}/api/model/info`);
            const json = await res.json();
            if (json.status === "success") setModelInfo(json.data);
        } catch (err) {
            console.error("Error loading model info:", err);
        }
    };

    // Initial load + polling
    useEffect(() => {
        fetchAnalytics();
        fetchModelInfo();
        const interval = setInterval(fetchAnalytics, 3500);
        return () => clearInterval(interval);
    }, []);

    // Simulation auto-tick loop
    useEffect(() => {
        let timer = null;
        if (isSimulating) {
            timer = setInterval(async () => {
                await triggerSimulation("RANDOM");
            }, simSpeed);
        }
        return () => clearInterval(timer);
    }, [isSimulating, simSpeed]);

    // Trigger simulation helper
    const triggerSimulation = async (attackType = "RANDOM", targetStation = null) => {
        try {
            setActivePipelineStage(1);
            setTimeout(() => setActivePipelineStage(2), 250);
            setTimeout(() => setActivePipelineStage(3), 500);
            setTimeout(() => setActivePipelineStage(4), 750);
            setTimeout(() => setActivePipelineStage(5), 1000);

            const url = `${API_BASE}/api/telemetry/simulate?attack_type=${encodeURIComponent(attackType)}${targetStation ? `&station_id=${targetStation}` : ""}`;
            const res = await fetch(url, { method: "POST" });
            const data = await res.json();
            if (data.status === "success") {
                setLastInjectedEvent(data.data);
                fetchAnalytics();

                if (data.data.prediction !== "NORMAL") {
                    showNotification(`⚠ ALERT: ${data.data.prediction} detected on ${data.data.raw_telemetry.charging_station_id}! (${data.data.confidence}% confidence)`, "danger");
                }
            }
        } catch (err) {
            console.error("Simulation error:", err);
        }
    };

    const showNotification = (msg, type = "info") => {
        setNotification({ msg, type });
        setTimeout(() => setNotification(null), 4500);
    };

    const handleStationClick = async (stationId) => {
        try {
            const res = await fetch(`${API_BASE}/api/stations/${stationId}`);
            const json = await res.json();
            if (json.status === "success") {
                setStationModalData(json.data);
                setSelectedStation(stationId);
            }
        } catch (err) {
            console.error("Error opening station:", err);
        }
    };

    const TABS = [
        { id: "overview", label: "Dashboard" },
        { id: "map", label: "Station Map" },
        { id: "attacks", label: "Attack Detection" },
        { id: "ai-model", label: "AI Model" },
        { id: "live-demo", label: "Simulation Lab" },
        { id: "features", label: "Feature Pipeline" },
        { id: "logs", label: "Security Log" },
        { id: "architecture", label: "Architecture" }
    ];

    return (
        <div className="flex flex-col min-h-screen text-slate-100 relative z-10">
            <Toast notification={notification} />

            {/* ===== HEADER ===== */}
            <header className="border-b border-[#0e1830] bg-[#04060f]/85 backdrop-blur-xl sticky top-0 z-40 px-5 md:px-8 py-4">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-plasma-cyan via-plasma-blue to-plasma-indigo flex items-center justify-center shadow-lg border border-cyan-400/30" style={{ boxShadow: '0 0 24px rgba(0,229,255,0.3)' }}>
                            <svg className="w-6 h-6 text-[#04060f]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                        </div>
                        <div>
                            <h1 className="font-display text-lg md:text-xl font-bold tracking-tight text-white flex items-center gap-2">
                                NEXUS GUARD
                                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-800 ml-1">v2.0</span>
                            </h1>
                            <p className="text-[11px] text-slate-400 font-medium tracking-wide font-mono">
                                Transformer-Based EV Charging Cyber Attack Detection
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <span className="px-2.5 py-1 text-[10px] font-mono font-semibold bg-[#0e1830] text-slate-300 border border-[#1e3a66] rounded-md">
                            Simulated / Prototype Data
                        </span>

                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-950/50 border border-emerald-500/40">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 pulse-glow-green"></span>
                            <span className="text-[10px] font-mono font-bold tracking-wider text-emerald-400">AI ENGINE: ONLINE</span>
                        </div>

                        <button
                            onClick={() => setIsSimulating(!isSimulating)}
                            className={`btn ${isSimulating ? 'btn-danger animate-pulse' : 'btn-ghost'} text-[11px]`}
                        >
                            <span>{isSimulating ? "■ PAUSE SIM" : "▶ LIVE SIM"}</span>
                        </button>
                    </div>
                </div>

                {/* Nav Tabs */}
                <div className="max-w-7xl mx-auto mt-4 flex items-center gap-1 overflow-x-auto pb-1 border-t border-[#0e1830] pt-2">
                    {TABS.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`nav-tab px-4 py-2 rounded-lg whitespace-nowrap font-mono text-[11px] font-semibold tracking-wider uppercase transition ${
                                activeTab === tab.id
                                    ? "active bg-cyan-500/15 text-cyan-300 border border-cyan-500/50"
                                    : "text-slate-400 hover:text-slate-200 hover:bg-[#0e1830]/60"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </header>

            {/* ===== MAIN CONTENT ===== */}
            <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">
                {activeTab === "overview" && (
                    <OverviewView
                        analytics={analytics}
                        isLoading={isLoading}
                        stations={stations}
                        onStationClick={handleStationClick}
                        onNavigate={setActiveTab}
                        triggerSimulation={triggerSimulation}
                    />
                )}
                {activeTab === "map" && (
                    <StationMapView stations={stations} isLoading={isLoading} onStationClick={handleStationClick} />
                )}
                {activeTab === "attacks" && (
                    <AttackDetectionView analytics={analytics} triggerSimulation={triggerSimulation} />
                )}
                {activeTab === "ai-model" && (
                    <AIModelView modelInfo={modelInfo} onRetrainComplete={fetchModelInfo} />
                )}
                {activeTab === "live-demo" && (
                    <LiveDemoView
                        stations={stations}
                        isSimulating={isSimulating}
                        setIsSimulating={setIsSimulating}
                        simSpeed={simSpeed}
                        setSimSpeed={setSimSpeed}
                        triggerSimulation={triggerSimulation}
                        lastEvent={lastInjectedEvent}
                        activeStage={activePipelineStage}
                        onRefreshAnalytics={fetchAnalytics}
                    />
                )}
                {activeTab === "features" && <FeaturePipelineView lastEvent={lastInjectedEvent} />}
                {activeTab === "logs" && <SecurityLogsView stations={stations} />}
                {activeTab === "architecture" && <ArchitectureView />}
            </main>

            {/* ===== STATION DETAIL MODAL ===== */}
            {selectedStation && stationModalData && (
                <StationDetailModal
                    data={stationModalData}
                    onClose={() => { setSelectedStation(null); setStationModalData(null); }}
                    triggerSimulation={triggerSimulation}
                />
            )}

            {/* ===== FOOTER ===== */}
            <footer className="border-t border-[#0e1830] bg-[#04060f] py-5 text-center font-mono text-[11px] text-slate-500 tracking-wide">
                NEXUS GUARD • Transformer-Based EV Charging Cyber Attack Detection • Powered by PyTorch & FastAPI • Academic Prototype
            </footer>
        </div>
    );
}

// ==========================================
// VIEW 1: OVERVIEW DASHBOARD
// ==========================================
function OverviewView({ analytics, isLoading, stations, onStationClick, onNavigate, triggerSimulation }) {
    const kpis = analytics?.kpis;

    return (
        <div className="space-y-6">
            {/* Status Banner */}
            <div className="cyber-card p-4 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4 fade-in-up" style={{ borderLeft: '3px solid #00e5ff' }}>
                <div className="flex items-center gap-3">
                    <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
                    </span>
                    <div>
                        <div className="font-mono text-sm font-bold text-white flex items-center gap-2">
                            <span>SYSTEM MONITORING ACTIVE</span>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                                {stations.length || 0} STATIONS ONLINE
                            </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">Ingesting OCPP telemetry, physical charging metrics, and real-time self-attention anomaly vectors.</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={() => triggerSimulation("RANDOM")} className="btn btn-primary text-[11px]">+ Inject Random Telemetry</button>
                    <button onClick={() => onNavigate("live-demo")} className="btn btn-ghost text-[11px]">Open Simulation Lab →</button>
                </div>
            </div>

            {/* KPI Cards (dynamic with skeleton) */}
            {isLoading || !kpis ? (
                <SkeletonGrid count={5} />
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 stagger">
                    <KpiCard label="Charging Stations" value={kpis.total_stations} status="All Online" accent="#00e5ff" sub="DC Fast + Level 2 Grid" />
                    <KpiCard label="Active Sessions" value={kpis.active_sessions} status="EVs Connected" accent="#3d7bff" sub="Nominal Power Flowing" />
                    <KpiCard label="Network Events" value={kpis.network_events} status="Processed" accent="#6366f1" sub="Telemetry & OCPP Packets" />
                    <KpiCard label="Threats Detected" value={kpis.threats_detected} status="Flagged" accent="#ff3b5c" sub="Intrusions Intercepted" />
                    <KpiCard label="Model Accuracy" value={kpis.detection_accuracy} suffix="%" status="Prototype" accent="#10e6a1" sub="Transformer Test Split" />
                </div>
            )}

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="cyber-card p-5 rounded-xl lg:col-span-2 fade-in-up">
                    <SectionHeader
                        title="Real-Time Network Traffic & Latency"
                        subtitle="Request Frequency (req/s) vs Response Latency (ms)"
                        accent="cyan"
                        right={<span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/60 px-2.5 py-1 rounded border border-cyan-800">● Live Stream</span>}
                    />
                    <div className="h-64">
                        {analytics?.recent_traffic_series ? <TrafficLineChart series={analytics.recent_traffic_series} /> : <Skeleton variant="chart" />}
                    </div>
                </div>

                <div className="cyber-card p-5 rounded-xl fade-in-up">
                    <SectionHeader title="Attack Distribution" subtitle="All Classified Events" accent="red" />
                    <div className="h-48 flex items-center justify-center">
                        {analytics?.attack_distribution ? <ThreatDistributionChart distribution={analytics.attack_distribution} /> : <Skeleton variant="chart" />}
                    </div>
                    <div className="grid grid-cols-2 gap-2 mt-4 text-[11px] font-mono stagger">
                        {Object.entries(analytics?.attack_distribution || {}).map(([name, count]) => (
                            <div key={name} className="flex items-center justify-between p-2 rounded-lg bg-[#0a1020] border border-[#0e1830]">
                                <span className="text-slate-400 truncate mr-1">{name}</span>
                                <span className="font-bold text-cyan-400">{count}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Station Infrastructure Cards (dynamic) */}
            <div>
                <SectionHeader
                    title="Charging Station Infrastructure Status"
                    subtitle="Click any station for real-time telemetry drilldown"
                    accent="emerald"
                />
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 stagger">
                    {isLoading ? (
                        Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} variant="card" />)
                    ) : stations.map(st => {
                        const stStyle = STATUS_STYLES[st.status] || STATUS_STYLES.NORMAL;
                        return (
                            <div
                                key={st.id}
                                onClick={() => onStationClick(st.id)}
                                className={`cyber-card p-4 rounded-xl cursor-pointer group ${
                                    st.status === 'UNDER_ATTACK' ? 'border-red-500/70' :
                                    st.status === 'SUSPICIOUS' ? 'border-amber-500/70' : ''
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="font-mono text-xs font-bold text-white">{st.id}</span>
                                    <span className={`w-2.5 h-2.5 rounded-full ${stStyle.dot}`}></span>
                                </div>
                                <div className="text-[11px] text-slate-400 truncate mt-1">{st.name.split('(')[0]}</div>
                                <div className="mt-3 space-y-1.5 text-[11px] font-mono">
                                    <div className="flex justify-between"><span className="text-slate-500">Power:</span><span className="text-cyan-300 font-bold">{st.current_power} kW</span></div>
                                    <div className="flex justify-between"><span className="text-slate-500">Voltage:</span><span className="text-slate-300">{st.current_voltage} V</span></div>
                                    <div className="flex justify-between"><span className="text-slate-500">Status:</span><span className={`${stStyle.text} font-bold`}>{st.status}</span></div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Recent Alerts Feed */}
            <div className="cyber-card p-5 rounded-xl fade-in-up">
                <SectionHeader
                    title="Recent Intrusion Alerts (SOC Feed)"
                    accent="red"
                    right={<button onClick={() => onNavigate("logs")} className="text-[11px] font-mono text-cyan-400 hover:underline">View Full Security Log →</button>}
                />
                <div className="overflow-x-auto">
                    <table className="w-full text-left data-table">
                        <thead>
                            <tr>
                                <th>Alert ID</th><th>Station</th><th>Detected Attack</th><th>Confidence</th><th>Severity</th><th>Triggered Telemetry</th><th>Recommended Response</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                Array.from({ length: 3 }).map((_, i) => <tr key={i}><td colSpan="7"><Skeleton variant="row" /></td></tr>)
                            ) : (analytics?.recent_alerts || []).length === 0 ? (
                                <tr><td colSpan="7" className="p-5 text-center text-slate-500 font-mono">No active intrusion alerts. System running nominally.</td></tr>
                            ) : (
                                (analytics?.recent_alerts || []).map(alt => (
                                    <tr key={alt.id}>
                                        <td className="text-cyan-300 font-bold">{alt.id}</td>
                                        <td className="text-white">{alt.station_id}</td>
                                        <td>
                                            <span className={`badge ${ATTACK_COLORS[alt.detected_attack_type]?.bg || ''} ${ATTACK_COLORS[alt.detected_attack_type]?.text || 'text-red-400'} ${ATTACK_COLORS[alt.detected_attack_type]?.border || 'border-red-500/50'}`}>
                                                {alt.detected_attack_type}
                                            </span>
                                        </td>
                                        <td className="font-bold text-emerald-400">{alt.confidence_score}%</td>
                                        <td><span className={SEVERITY_BADGES[alt.severity]}>{alt.severity}</span></td>
                                        <td className="max-w-xs truncate" title={alt.triggered_features}>{alt.triggered_features}</td>
                                        <td className="max-w-xs truncate" title={alt.recommended_response}>{alt.recommended_response}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

// ==========================================
// VIEW 2: STATION MAP & DRILLDOWN
// ==========================================
function StationMapView({ stations, isLoading, onStationClick }) {
    return (
        <div className="space-y-6">
            <div className="cyber-card p-5 rounded-xl fade-in-up">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                        <h2 className="font-display text-lg font-bold text-white">EV CHARGING STATION INFRASTRUCTURE MAP</h2>
                        <p className="text-xs text-slate-400 mt-1">Geospatial & telemetry status grid for smart connected charging terminals.</p>
                    </div>
                    <div className="flex items-center gap-4 text-[11px] font-mono">
                        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>Normal</span>
                        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400 pulse-glow-amber"></span>Suspicious</span>
                        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500 pulse-glow-red"></span>Under Attack</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 stagger">
                {isLoading ? (
                    Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} variant="card" />)
                ) : stations.map(st => {
                    const isAttack = st.status === "UNDER_ATTACK";
                    const isSuspicious = st.status === "SUSPICIOUS";
                    const loadPct = Math.min(100, Math.round((st.current_power / st.max_power) * 100));
                    const stStyle = STATUS_STYLES[st.status] || STATUS_STYLES.NORMAL;

                    return (
                        <div
                            key={st.id}
                            onClick={() => onStationClick(st.id)}
                            className={`cyber-card p-5 rounded-xl cursor-pointer group ${
                                isAttack ? 'border-red-500/70' : isSuspicious ? 'border-amber-500/70' : ''
                            }`}
                        >
                            <div className="flex items-center justify-between pb-3 border-b border-[#0e1830]">
                                <div>
                                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[#0e1830] text-cyan-300 border border-[#1e3a66]">{st.id}</span>
                                    <h3 className="font-display font-bold text-white text-sm mt-1.5">{st.name}</h3>
                                </div>
                                <span className={stStyle.badge}>{st.status.replace('_', ' ')}</span>
                            </div>

                            <div className="mt-4">
                                <div className="flex justify-between text-[11px] font-mono mb-1.5">
                                    <span className="text-slate-400">Power Output:</span>
                                    <span className="font-bold text-cyan-300">{st.current_power} / {st.max_power} kW ({loadPct}%)</span>
                                </div>
                                <div className="progress-track">
                                    <div
                                        className="progress-fill"
                                        style={{
                                            width: `${loadPct}%`,
                                            background: isAttack ? 'linear-gradient(90deg,#ff3b5c,#ff7a45)' : loadPct > 80 ? 'linear-gradient(90deg,#ffb020,#ff7a45)' : 'linear-gradient(90deg,#00e5ff,#3d7bff)'
                                        }}
                                    ></div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 mt-4 text-[11px] font-mono">
                                <div className="p-2.5 rounded-lg bg-[#0a1020] border border-[#0e1830]"><div className="text-slate-500">Voltage</div><div className="text-white font-bold mt-0.5">{st.current_voltage} V</div></div>
                                <div className="p-2.5 rounded-lg bg-[#0a1020] border border-[#0e1830]"><div className="text-slate-500">Current</div><div className="text-white font-bold mt-0.5">{st.current_current} A</div></div>
                                <div className="p-2.5 rounded-lg bg-[#0a1020] border border-[#0e1830]"><div className="text-slate-500">Sessions</div><div className="text-cyan-300 font-bold mt-0.5">{st.active_sessions} EVs</div></div>
                                <div className="p-2.5 rounded-lg bg-[#0a1020] border border-[#0e1830]"><div className="text-slate-500">Energy</div><div className="text-slate-200 font-bold mt-0.5">{st.total_energy_kwh} kWh</div></div>
                            </div>

                            <div className="mt-4 pt-3 border-t border-[#0e1830] flex items-center justify-between text-[11px] font-mono">
                                <span className="text-slate-400">Last Pattern:</span>
                                <span className={isAttack ? 'text-red-400 font-bold' : 'text-slate-300'}>{st.last_attack_type}</span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ==========================================
// VIEW 3: ATTACK DETECTION & THREAT INTELLIGENCE
// ==========================================
function AttackDetectionView({ analytics, triggerSimulation }) {
    const distribution = analytics?.attack_distribution || {};

    return (
        <div className="space-y-6">
            <div className="cyber-card p-5 rounded-xl fade-in-up">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                        <h2 className="font-display text-lg font-bold text-white">ATTACK DETECTION & THREAT INTELLIGENCE</h2>
                        <p className="text-xs text-slate-400 mt-1">Real-time monitoring across the 4 simulated cyber-attack categories on EV charging systems.</p>
                    </div>
                    <span className="text-[11px] font-mono px-3 py-1.5 bg-red-950/50 text-red-400 border border-red-800 rounded-lg">4 Attack Vectors Armed</span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 stagger">
                {ATTACK_TAXONOMY.map(atk => {
                    const count = distribution[atk.type] || 0;
                    const accentHex = ATTACK_COLORS[atk.type]?.hex || '#ff3b5c';
                    return (
                        <div key={atk.type} className="cyber-card p-5 rounded-xl flex flex-col justify-between" style={{ borderLeft: `3px solid ${accentHex}` }}>
                            <div>
                                <div className="flex items-center justify-between">
                                    <h3 className="font-display font-bold text-white text-base">{atk.title}</h3>
                                    <span className={SEVERITY_BADGES[atk.severity]}>{atk.severity}</span>
                                </div>
                                <p className="text-xs text-slate-300 mt-2 leading-relaxed">{atk.desc}</p>

                                <div className="mt-4 p-3.5 rounded-xl bg-[#0a1020] border border-[#0e1830]">
                                    <div className="text-[11px] font-mono text-slate-400 font-semibold mb-2.5 uppercase tracking-wider">Key Attack Indicators:</div>
                                    <ul className="grid grid-cols-2 gap-2 text-xs font-mono text-slate-300">
                                        {atk.indicators.map((ind, i) => (
                                            <li key={i} className="flex items-center gap-1.5">
                                                <span className="w-1.5 h-1.5 rounded-full" style={{ background: accentHex }}></span>
                                                <span>{ind}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>

                            <div className="mt-5 pt-4 border-t border-[#0e1830] flex items-center justify-between">
                                <div className="text-xs font-mono">
                                    <span className="text-slate-400">Total Intercepted: </span>
                                    <span className="font-bold text-sm" style={{ color: accentHex }}>{count} incidents</span>
                                </div>
                                <button onClick={() => triggerSimulation(atk.type)} className={`btn ${ATTACK_COLORS[atk.type]?.btn || 'btn-danger'} text-[11px]`}>
                                    + Simulate {atk.type.split(' ')[0]}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ==========================================
// VIEW 4: AI MODEL & TRANSFORMER ATTENTION
// ==========================================
function AIModelView({ modelInfo, onRetrainComplete }) {
    const [isRetraining, setIsRetraining] = useState(false);
    const [selectedAttentionClass, setSelectedAttentionClass] = useState("DoS ATTACK");

    if (!modelInfo) return <LoadingSpinner label="Loading Model Intelligence..." />;

    const overall = modelInfo.overall_metrics;
    const perClass = modelInfo.per_class_metrics || {};
    const cm = modelInfo.confusion_matrix || [];
    const cmLabels = modelInfo.confusion_matrix_labels || [];
    const classAttn = modelInfo.feature_attention_weights || {};

    const handleRetrain = async () => {
        setIsRetraining(true);
        try {
            const res = await fetch(`${API_BASE}/api/model/retrain?epochs=15&samples=3500`, { method: "POST" });
            const json = await res.json();
            if (json.status === "success") onRetrainComplete();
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
                            <h2 className="font-display text-lg font-bold text-white">TRANSFORMER-BASED CYBER ATTACK CLASSIFIER</h2>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">PyTorch Tabular</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">Multi-Head Self-Attention model analyzing continuous and categorical EV telemetry tokens.</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-[11px] font-mono px-3 py-1.5 bg-amber-950/60 text-amber-300 border border-amber-600 rounded-lg">{modelInfo.evaluation_mode}</span>
                        <button onClick={handleRetrain} disabled={isRetraining} className="btn btn-primary text-[11px]">
                            {isRetraining ? <><span className="spinner" style={{ width: 14, height: 14 }}></span> Retraining...</> : "Retrain Model"}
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
                    <SectionHeader title="5x5 Confusion Matrix (Validation Set)" subtitle="Horizontal: Predicted • Vertical: Ground Truth" accent="cyan" />
                    <div className="overflow-x-auto">
                        <table className="w-full text-center data-table border-collapse">
                            <thead>
                                <tr>
                                    <th className="text-left">True \ Pred</th>
                                    {cmLabels.map((l, i) => <th key={i} className="text-cyan-300 truncate max-w-[70px]" title={l}>{l.replace(' ATTACK', '').slice(0, 7)}</th>)}
                                </tr>
                            </thead>
                            <tbody>
                                {cm.map((row, rIdx) => (
                                    <tr key={rIdx}>
                                        <td className="text-left font-bold text-slate-300 truncate max-w-[80px]" title={cmLabels[rIdx]}>{cmLabels[rIdx].replace(' ATTACK', '').slice(0, 7)}</td>
                                        {row.map((val, cIdx) => {
                                            const isDiag = rIdx === cIdx;
                                            return (
                                                <td key={cIdx} className={`font-bold rounded ${
                                                    isDiag && val > 0 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : val > 0 ? 'bg-red-500/20 text-red-300' : 'text-slate-600'
                                                }`}>{val}</td>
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
                            <thead><tr><th>Class Name</th><th>Precision</th><th>Recall</th><th>F1-Score</th><th>Support</th></tr></thead>
                            <tbody>
                                {Object.entries(perClass).map(([cName, metrics]) => (
                                    <tr key={cName}>
                                        <td className="font-bold text-white flex items-center gap-2">
                                            <span className={`w-2 h-2 rounded-full ${cName === 'NORMAL' ? 'bg-emerald-400' : 'bg-red-400'}`}></span>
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
                        <p className="text-xs text-slate-400 mt-1">How the Multi-Head Attention layer directs attention from the [CLS] token to individual features.</p>
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto text-[11px] font-mono">
                        {cmLabels.map(c => (
                            <button
                                key={c}
                                onClick={() => setSelectedAttentionClass(c)}
                                className={`px-2.5 py-1.5 rounded-lg transition whitespace-nowrap ${
                                    selectedAttentionClass === c ? "bg-purple-500/20 text-purple-300 border border-purple-500" : "bg-[#0e1830] text-slate-400 hover:text-white"
                                }`}
                            >{c.replace(' ATTACK', '')}</button>
                        ))}
                    </div>
                </div>
                <div className="h-64"><AttentionBarChart weights={classAttn[selectedAttentionClass] || {}} /></div>
            </div>
        </div>
    );
}

// ==========================================
// VIEW 5: LIVE SIMULATION LAB
// ==========================================
function LiveDemoView({ stations, isSimulating, setIsSimulating, simSpeed, setSimSpeed, triggerSimulation, lastEvent, activeStage, onRefreshAnalytics }) {
    const [selectedTargetStation, setSelectedTargetStation] = useState("");
    const [isUploading, setIsUploading] = useState(false);
    const [uploadStatus, setUploadStatus] = useState(null);
    const fileInputRef = useRef(null);

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setIsUploading(true);
        setUploadStatus("Processing CSV through Transformer pipeline...");
        const formData = new FormData();
        formData.append("file", file);
        try {
            const res = await fetch(`${API_BASE}/api/telemetry/upload-csv`, { method: "POST", body: formData });
            const data = await res.json();
            if (data.status === "success") {
                setUploadStatus(`Processed ${data.processed_records} records! Threats intercepted: ${data.threats_detected}`);
                onRefreshAnalytics();
            } else {
                setUploadStatus(`Upload error: ${data.detail || "Invalid format"}`);
            }
        } catch (err) {
            setUploadStatus(`Upload failed: ${err.message}`);
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Controller Bar */}
            <div className="cyber-card p-5 rounded-xl fade-in-up">
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                    <div>
                        <h2 className="font-display text-lg font-bold text-white">CYBER ATTACK SIMULATION & INTRUSION LAB</h2>
                        <p className="text-xs text-slate-400 mt-1">Safely simulate cyber-attack vectors on EV charging stations and observe pipeline reactions.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2 text-xs font-mono">
                            <span className="text-slate-400">Target Station:</span>
                            <select value={selectedTargetStation} onChange={(e) => setSelectedTargetStation(e.target.value)} className="field w-auto">
                                <option value="">Random Station</option>
                                {stations.map(st => <option key={st.id} value={st.id}>{st.id} ({st.name.split('(')[0]})</option>)}
                            </select>
                        </div>
                        <button onClick={() => setIsSimulating(!isSimulating)} className={`btn ${isSimulating ? 'btn-danger animate-pulse' : 'btn-primary'}`}>
                            {isSimulating ? "■ STOP AUTO-SIMULATION" : "▶ START CONTINUOUS SIMULATION"}
                        </button>
                    </div>
                </div>

                {/* Attack Buttons (dynamic from taxonomy) */}
                <div className="mt-5 pt-4 border-t border-[#0e1830] grid grid-cols-2 md:grid-cols-5 gap-3 stagger">
                    <button onClick={() => triggerSimulation("NORMAL", selectedTargetStation)} className="btn btn-emerald text-[11px] justify-center">🟢 Normal Traffic</button>
                    <button onClick={() => triggerSimulation("DoS ATTACK", selectedTargetStation)} className="btn btn-danger text-[11px] justify-center">🔴 DoS Simulation</button>
                    <button onClick={() => triggerSimulation("DATA TAMPERING", selectedTargetStation)} className="btn btn-warning text-[11px] justify-center">🟡 Data Tampering</button>
                    <button onClick={() => triggerSimulation("UNAUTHORIZED ACCESS", selectedTargetStation)} className="btn btn-warning text-[11px] justify-center" style={{ background: 'linear-gradient(135deg,#ff7a45,#ff5722)' }}>🟠 Unauthorized</button>
                    <button onClick={() => triggerSimulation("MALWARE ACTIVITY", selectedTargetStation)} className="btn btn-purple text-[11px] justify-center">🟣 Malware</button>
                </div>
            </div>

            {/* 5-Stage Pipeline */}
            <div className="cyber-card p-5 rounded-xl fade-in-up">
                <SectionHeader title="Main System Pipeline: Real-Time Data Flow" subtitle={`Stage ${activeStage} Active`} accent="cyan" />
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3 stagger">
                    {PIPELINE_STAGES.map(st => {
                        const isActive = activeStage === st.num;
                        return (
                            <div key={st.num} className={`p-4 rounded-xl border transition-all text-center flex flex-col justify-between ${isActive ? "pipeline-step-active" : "border-[#0e1830] bg-[#0a1020]"}`}>
                                <div>
                                    <div className="w-7 h-7 rounded-full bg-[#0e1830] text-cyan-400 font-mono text-xs font-bold mx-auto flex items-center justify-center mb-2 border border-[#1e3a66]">0{st.num}</div>
                                    <div className="font-mono text-[11px] font-bold text-white">{st.title}</div>
                                    <div className="text-[10px] text-slate-400 mt-1">{st.desc}</div>
                                </div>
                                <div className="text-[10px] font-mono text-cyan-400/80 mt-3 pt-2 border-t border-[#0e1830]">{st.sub}</div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Classification Result Card */}
            {lastEvent && (
                <div className={`cyber-card p-5 rounded-xl border-2 scale-in ${lastEvent.prediction === 'NORMAL' ? 'border-emerald-500/60' : 'border-red-500/70'}`}>
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#0e1830]">
                        <div className="flex items-center gap-3">
                            <span className={`w-3.5 h-3.5 rounded-full ${lastEvent.prediction === 'NORMAL' ? 'bg-emerald-400 pulse-glow-green' : 'bg-red-500 pulse-glow-red'}`}></span>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="font-display text-base font-bold text-white">PREDICTED: {lastEvent.prediction}</h3>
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
                            <div className="text-3xl font-bold font-mono text-emerald-400" style={{ textShadow: '0 0 20px rgba(16,230,161,0.5)' }}>{lastEvent.confidence}%</div>
                        </div>
                    </div>

                    {/* Probability Bars */}
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-5 gap-3 stagger">
                        {Object.entries(lastEvent.probabilities || {}).map(([cName, prob]) => (
                            <div key={cName} className="p-2.5 rounded-lg bg-[#0a1020] border border-[#0e1830]">
                                <div className="flex justify-between text-[11px] font-mono mb-1.5">
                                    <span className="text-slate-400 truncate mr-1">{cName.replace(' ATTACK', '')}</span>
                                    <span className="font-bold text-white">{prob}%</span>
                                </div>
                                <div className="progress-track" style={{ height: 5 }}>
                                    <div className="progress-fill" style={{
                                        width: `${prob}%`,
                                        background: cName === lastEvent.prediction ? (cName === 'NORMAL' ? 'linear-gradient(90deg,#10e6a1,#00e5ff)' : 'linear-gradient(90deg,#ff3b5c,#ff7a45)') : 'rgba(93,112,150,0.4)'
                                    }}></div>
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
                            <div className="text-slate-200"><span className="text-slate-400">Triggered Features: </span>{lastEvent.alert.triggered_features}</div>
                            <div className="text-amber-300"><span className="text-slate-400">Recommended Response: </span>{lastEvent.alert.recommended_response}</div>
                        </div>
                    )}
                </div>
            )}

            {/* Dataset Management */}
            <div className="cyber-card p-5 rounded-xl fade-in-up">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h3 className="font-display text-sm font-bold text-white uppercase tracking-wide">Dataset Management & CSV Ingestion</h3>
                        <p className="text-xs text-slate-400 mt-1">Upload a custom CSV file or download the built-in synthetic dataset.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <input type="file" accept=".csv" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
                        <button onClick={() => fileInputRef.current && fileInputRef.current.click()} disabled={isUploading} className="btn btn-ghost text-[11px]">
                            {isUploading ? "Processing..." : "Upload CSV"}
                        </button>
                        <a href={`${API_BASE}/api/telemetry/download-sample`} download className="btn btn-ghost text-[11px]">Download Sample (100 rows)</a>
                        <a href={`${API_BASE}/api/telemetry/download-dataset`} download className="btn btn-primary text-[11px]">Download Full Dataset</a>
                    </div>
                </div>
                {uploadStatus && <div className="mt-3 p-3 rounded-lg bg-[#0a1020] border border-cyan-800 text-xs font-mono text-cyan-300">{uploadStatus}</div>}
            </div>
        </div>
    );
}

// ==========================================
// VIEW 6: FEATURE PIPELINE
// ==========================================
function FeaturePipelineView({ lastEvent }) {
    if (!lastEvent) {
        return (
            <div className="space-y-6">
                <div className="cyber-card p-5 rounded-xl fade-in-up">
                    <h2 className="font-display text-lg font-bold text-white">FEATURE EXTRACTION & CYBER-PHYSICAL PREPROCESSING PIPELINE</h2>
                    <p className="text-xs text-slate-400 mt-1">Converts raw electrical and network protocol telemetry into normalized tensors for the Transformer.</p>
                </div>
                <div className="cyber-card p-10 rounded-xl text-center fade-in-up">
                    <div className="text-4xl mb-3">⚙️</div>
                    <div className="font-mono text-sm text-slate-400">No telemetry ingested yet.</div>
                    <div className="font-mono text-xs text-slate-500 mt-1">Run a simulation from the Simulation Lab to populate the feature pipeline.</div>
                </div>
            </div>
        );
    }

    const raw = lastEvent.raw_telemetry || {};
    const features = lastEvent.extracted_features || {};

    const formulas = [
        { title: "1. Voltage Deviation", formula: "ΔV = |V - V_nominal| / V_nominal", desc: "Detects voltage spoofing and grid-tie over/under-voltage tampering.", accent: "#00e5ff" },
        { title: "2. Energy Consistency Dev", formula: "ΔE = |(P * t/60) - E_meter| / E", desc: "Verifies electrical conservation laws: prevents billing fraud and meter tampering.", accent: "#ffb020" },
        { title: "3. Traffic Intensity Index", formula: "T = (RPS/25) + (Latency/250) + (Pkts/15)", desc: "Composite stress indicator sensitive to DoS flooding and packet bursts.", accent: "#ff3b5c" }
    ];

    return (
        <div className="space-y-6">
            <div className="cyber-card p-5 rounded-xl fade-in-up">
                <h2 className="font-display text-lg font-bold text-white">FEATURE EXTRACTION & CYBER-PHYSICAL PREPROCESSING PIPELINE</h2>
                <p className="text-xs text-slate-400 mt-1">Converts raw electrical and network protocol telemetry into normalized tensors for the Transformer.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 stagger">
                {formulas.map(f => (
                    <div key={f.title} className="cyber-card p-4 rounded-xl" style={{ borderLeft: `3px solid ${f.accent}` }}>
                        <div className="text-xs font-mono font-bold uppercase" style={{ color: f.accent }}>{f.title}</div>
                        <div className="font-mono text-sm text-white mt-2 bg-[#0a1020] p-2.5 rounded-lg">{f.formula}</div>
                        <p className="text-[11px] text-slate-400 mt-2">{f.desc}</p>
                    </div>
                ))}
            </div>

            <div className="cyber-card p-5 rounded-xl fade-in-up">
                <SectionHeader title="16 Engineered Features (Current Ingested Sample)" accent="cyan" />
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono stagger">
                    {Object.entries(features).map(([fKey, fVal]) => (
                        <div key={fKey} className="p-3 rounded-lg bg-[#0a1020] border border-[#0e1830] flex justify-between items-center">
                            <span className="text-slate-400 truncate mr-2">{fKey}</span>
                            <span className="font-bold text-cyan-300">{typeof fVal === 'number' ? fVal.toFixed(3) : fVal}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

// ==========================================
// VIEW 7: SECURITY EVENT LOG
// ==========================================
function SecurityLogsView({ stations }) {
    const [logs, setLogs] = useState([]);
    const [search, setSearch] = useState("");
    const [severityFilter, setSeverityFilter] = useState("ALL");
    const [stationFilter, setStationFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (search) params.append("search", search);
            if (severityFilter !== "ALL") params.append("severity", severityFilter);
            if (stationFilter !== "ALL") params.append("station_id", stationFilter);
            const res = await fetch(`${API_BASE}/api/logs?${params.toString()}`);
            const json = await res.json();
            if (json.status === "success") setLogs(json.data);
        } catch (err) {
            console.error("Error fetching logs:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const t = setTimeout(fetchLogs, 250);
        return () => clearTimeout(t);
    }, [search, severityFilter, stationFilter]);

    const handleClearLogs = async () => {
        if (!confirm("Are you sure you want to clear all security logs?")) return;
        try {
            await fetch(`${API_BASE}/api/logs/clear`, { method: "DELETE" });
            fetchLogs();
        } catch (err) { console.error(err); }
    };

    return (
        <div className="space-y-6">
            <div className="cyber-card p-5 rounded-xl fade-in-up">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h2 className="font-display text-lg font-bold text-white">SECURITY EVENT LOG & AUDIT TRAIL</h2>
                        <p className="text-xs text-slate-400 mt-1">Immutable audit trail of all classified EV charging telemetry packets.</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <a href={`${API_BASE}/api/logs/export-csv`} download className="btn btn-primary text-[11px]">Download CSV Audit Log</a>
                        <button onClick={handleClearLogs} className="btn btn-danger text-[11px]" style={{ background: 'linear-gradient(135deg,#1e293b,#334155)', boxShadow: 'none', color: '#cbd5e1' }}>Clear Logs</button>
                    </div>
                </div>

                {/* Filters — dynamic stations, no hardcoded duplicates */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4 pt-4 border-t border-[#0e1830]">
                    <input type="text" placeholder="Search logs by keyword..." value={search} onChange={(e) => setSearch(e.target.value)} className="field" />
                    <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className="field">
                        <option value="ALL">All Severities</option>
                        <option value="CRITICAL">Critical</option>
                        <option value="HIGH">High</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="LOW">Low</option>
                    </select>
                    <select value={stationFilter} onChange={(e) => setStationFilter(e.target.value)} className="field">
                        <option value="ALL">All Stations</option>
                        {stations.map(st => <option key={st.id} value={st.id}>{st.id}</option>)}
                    </select>
                </div>
            </div>

            <div className="cyber-card rounded-xl overflow-hidden fade-in-up">
                <div className="overflow-x-auto">
                    <table className="w-full text-left data-table">
                        <thead><tr><th>Time (UTC)</th><th>Station</th><th>Event Type</th><th>Prediction</th><th>Confidence</th><th>Severity</th><th>Details</th></tr></thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => <tr key={i}><td colSpan="7"><Skeleton variant="row" /></td></tr>)
                            ) : logs.length === 0 ? (
                                <tr><td colSpan="7" className="p-6 text-center text-slate-500 font-mono">No log events found matching the selected criteria.</td></tr>
                            ) : (
                                logs.map(row => (
                                    <tr key={row.id}>
                                        <td className="text-slate-400 whitespace-nowrap">{fmtTime(row.timestamp)}</td>
                                        <td className="text-white font-bold">{row.station_id}</td>
                                        <td className="truncate max-w-[150px]">{row.event_type}</td>
                                        <td>
                                            <span className={`badge ${ATTACK_COLORS[row.prediction]?.bg || 'bg-slate-800'} ${ATTACK_COLORS[row.prediction]?.text || 'text-slate-300'} ${ATTACK_COLORS[row.prediction]?.border || 'border-slate-700'}`}>
                                                {row.prediction}
                                            </span>
                                        </td>
                                        <td className="text-emerald-400 font-bold">{row.confidence}%</td>
                                        <td><span className={SEVERITY_BADGES[row.severity] || 'badge'}>{row.severity}</span></td>
                                        <td className="max-w-xs truncate" title={row.details}>{row.details}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

// ==========================================
// VIEW 8: SYSTEM ARCHITECTURE
// ==========================================
function ArchitectureView() {
    return (
        <div className="space-y-6">
            <div className="cyber-card p-5 rounded-xl fade-in-up">
                <h2 className="font-display text-lg font-bold text-white">END-TO-END SYSTEM PIPELINE ARCHITECTURE</h2>
                <p className="text-xs text-slate-400 mt-1">Visual representation of the cybersecurity data processing flow designed for faculty and project presentations.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 stagger">
                {ARCHITECTURE_STEPS.map((st, i) => (
                    <div key={i} className="cyber-card p-5 rounded-xl flex flex-col justify-between" style={{ borderLeft: '3px solid #00e5ff' }}>
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-2xl">{st.icon}</span>
                                <span className="font-mono text-[11px] font-bold text-cyan-400 px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800">STAGE 0{i + 1}</span>
                            </div>
                            <h3 className="font-display text-sm font-bold text-white mt-1">{st.title}</h3>
                            <div className="text-[11px] font-mono text-cyan-300 font-semibold mt-1">{st.sub}</div>
                            <p className="text-xs text-slate-300 mt-3 leading-relaxed">{st.desc}</p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-[#0e1830] text-[10px] font-mono text-slate-500 flex justify-between">
                            <span>Status: Verified</span>
                            <span>Output: Stage 0{i < 8 ? i + 2 : 1}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

// ==========================================
// DRILLDOWN: STATION DETAIL MODAL
// ==========================================
function StationDetailModal({ data, onClose, triggerSimulation }) {
    const st = data.station;
    const alerts = data.alerts || [];
    const stStyle = STATUS_STYLES[st.status] || STATUS_STYLES.NORMAL;

    return (
        <div className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="modal-panel cyber-card max-w-2xl w-full rounded-2xl p-6 border-cyan-500/50 shadow-2xl relative max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-white font-mono text-lg transition hover:rotate-90 duration-300">✕</button>

                <div className="flex items-center gap-3 pb-4 border-b border-[#0e1830]">
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-[#0e1830] text-cyan-300 border border-[#1e3a66]">{st.id}</span>
                    <div>
                        <h2 className="font-display text-lg font-bold text-white">{st.name}</h2>
                        <p className="text-xs text-slate-400 font-mono">{st.station_type} • Max Output: {st.max_power} kW</p>
                    </div>
                    <span className={`${stStyle.badge} ml-auto`}>{st.status}</span>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 text-xs font-mono stagger">
                    <div className="p-3 rounded-lg bg-[#0a1020] border border-[#0e1830]"><div className="text-slate-500">Power</div><div className="text-lg font-bold text-cyan-400 mt-1">{st.current_power} kW</div></div>
                    <div className="p-3 rounded-lg bg-[#0a1020] border border-[#0e1830]"><div className="text-slate-500">Voltage</div><div className="text-lg font-bold text-white mt-1">{st.current_voltage} V</div></div>
                    <div className="p-3 rounded-lg bg-[#0a1020] border border-[#0e1830]"><div className="text-slate-500">Current</div><div className="text-lg font-bold text-white mt-1">{st.current_current} A</div></div>
                    <div className="p-3 rounded-lg bg-[#0a1020] border border-[#0e1830]"><div className="text-slate-500">Threat</div><div className={`text-sm font-bold mt-1 ${stStyle.text}`}>{st.status}</div></div>
                </div>

                <div className="mt-5 p-4 rounded-xl bg-[#0a1020] border border-[#0e1830]">
                    <div className="text-xs font-mono text-slate-300 font-bold mb-2.5 uppercase">Inject Safe Simulated Attack on {st.id}:</div>
                    <div className="flex flex-wrap gap-2 text-xs font-mono">
                        <button onClick={() => { triggerSimulation("DoS ATTACK", st.id); onClose(); }} className="btn btn-danger text-[10px] py-1.5">DoS Flood</button>
                        <button onClick={() => { triggerSimulation("DATA TAMPERING", st.id); onClose(); }} className="btn btn-warning text-[10px] py-1.5">Data Tampering</button>
                        <button onClick={() => { triggerSimulation("UNAUTHORIZED ACCESS", st.id); onClose(); }} className="btn btn-warning text-[10px] py-1.5" style={{ background: 'linear-gradient(135deg,#ff7a45,#ff5722)' }}>Unauthorized</button>
                        <button onClick={() => { triggerSimulation("MALWARE ACTIVITY", st.id); onClose(); }} className="btn btn-purple text-[10px] py-1.5">Malware</button>
                    </div>
                </div>

                <div className="mt-5">
                    <h4 className="text-xs font-mono font-bold text-white mb-2.5 uppercase">Recent Alerts on {st.id}</h4>
                    {alerts.length === 0 ? (
                        <div className="text-xs font-mono text-slate-500 p-4 rounded-lg bg-[#0a1020] text-center">No active security alerts recorded for this station.</div>
                    ) : (
                        <div className="space-y-2">
                            {alerts.map(a => (
                                <div key={a.id} className="p-3 rounded-lg bg-red-950/30 border border-red-500/40 text-xs font-mono">
                                    <div className="flex justify-between items-center text-red-300 font-bold">
                                        <span>{a.id} • {a.detected_attack_type}</span>
                                        <span className="text-emerald-400">{a.confidence_score}%</span>
                                    </div>
                                    <div className="text-slate-300 mt-1">{a.triggered_features}</div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// ==========================================
// CHART HELPERS (Chart.js)
// ==========================================
function TrafficLineChart({ series }) {
    const canvasRef = useRef(null);
    const chartInstanceRef = useRef(null);

    useEffect(() => {
        if (!canvasRef.current || !window.Chart) return;
        const ctx = canvasRef.current.getContext('2d');
        const labels = series.map((s, idx) => `T-${series.length - idx}`);
        const rpsData = series.map(s => s.request_frequency);
        const latencyData = series.map(s => s.response_time);

        if (chartInstanceRef.current) chartInstanceRef.current.destroy();

        const gradCyan = ctx.createLinearGradient(0, 0, 0, 260);
        gradCyan.addColorStop(0, 'rgba(0,229,255,0.35)');
        gradCyan.addColorStop(1, 'rgba(0,229,255,0.0)');
        const gradRed = ctx.createLinearGradient(0, 0, 0, 260);
        gradRed.addColorStop(0, 'rgba(255,59,92,0.3)');
        gradRed.addColorStop(1, 'rgba(255,59,92,0.0)');

        chartInstanceRef.current = new Chart(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: [
                    { label: 'Requests / sec (RPS)', data: rpsData, borderColor: '#00e5ff', backgroundColor: gradCyan, borderWidth: 2, tension: 0.35, fill: true, pointRadius: 0, pointHoverRadius: 5, yAxisID: 'y' },
                    { label: 'Latency (ms)', data: latencyData, borderColor: '#ff3b5c', backgroundColor: gradRed, borderWidth: 2, tension: 0.35, fill: true, pointRadius: 0, pointHoverRadius: 5, yAxisID: 'y1' }
                ]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                animation: { duration: 600, easing: 'easeOutQuart' },
                scales: {
                    x: { grid: { color: 'rgba(148,168,200,0.05)' }, ticks: { color: '#5d7096', font: { family: 'JetBrains Mono', size: 10 }, maxTicksLimit: 8 } },
                    y: { position: 'left', grid: { color: 'rgba(148,168,200,0.05)' }, ticks: { color: '#00e5ff', font: { family: 'JetBrains Mono', size: 10 } }, title: { display: true, text: 'RPS', color: '#00e5ff', font: { size: 10 } } },
                    y1: { position: 'right', grid: { drawOnChartArea: false }, ticks: { color: '#ff3b5c', font: { family: 'JetBrains Mono', size: 10 } }, title: { display: true, text: 'Latency (ms)', color: '#ff3b5c', font: { size: 10 } } }
                },
                plugins: { legend: { labels: { color: '#94a8c8', font: { family: 'JetBrains Mono', size: 11 }, usePointStyle: true } } }
            }
        });

        return () => { if (chartInstanceRef.current) chartInstanceRef.current.destroy(); };
    }, [series]);

    return <canvas ref={canvasRef} />;
}

function ThreatDistributionChart({ distribution }) {
    const canvasRef = useRef(null);
    const chartInstanceRef = useRef(null);

    useEffect(() => {
        if (!canvasRef.current || !window.Chart) return;
        const ctx = canvasRef.current.getContext('2d');
        const labels = Object.keys(distribution);
        const values = Object.values(distribution);
        if (chartInstanceRef.current) chartInstanceRef.current.destroy();

        chartInstanceRef.current = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels,
                datasets: [{
                    data: values.length > 0 ? values : [1],
                    backgroundColor: ['#10e6a1', '#ff3b5c', '#ffb020', '#ff7a45', '#b06bff'],
                    borderWidth: 2,
                    borderColor: '#04060f',
                    hoverOffset: 8
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                animation: { animateRotate: true, duration: 900 },
                plugins: { legend: { display: false } },
                cutout: '70%'
            }
        });

        return () => { if (chartInstanceRef.current) chartInstanceRef.current.destroy(); };
    }, [distribution]);

    return <canvas ref={canvasRef} />;
}

function AttentionBarChart({ weights }) {
    const canvasRef = useRef(null);
    const chartInstanceRef = useRef(null);

    useEffect(() => {
        if (!canvasRef.current || !window.Chart) return;
        const ctx = canvasRef.current.getContext('2d');
        const labels = Object.keys(weights);
        const values = Object.values(weights);
        if (chartInstanceRef.current) chartInstanceRef.current.destroy();

        const gradPurple = ctx.createLinearGradient(0, 0, 0, 240);
        gradPurple.addColorStop(0, '#b06bff');
        gradPurple.addColorStop(1, '#6366f1');

        chartInstanceRef.current = new Chart(ctx, {
            type: 'bar',
            data: {
                labels,
                datasets: [{ label: 'Self-Attention Weight (%)', data: values, backgroundColor: gradPurple, borderRadius: 4, hoverBackgroundColor: '#00e5ff' }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                animation: { duration: 700, easing: 'easeOutQuart' },
                scales: {
                    x: { ticks: { color: '#94a8c8', font: { family: 'JetBrains Mono', size: 9 }, maxRotation: 45, minRotation: 45 }, grid: { display: false } },
                    y: { ticks: { color: '#94a8c8', font: { family: 'JetBrains Mono', size: 10 } }, grid: { color: 'rgba(148,168,200,0.05)' } }
                },
                plugins: { legend: { display: false } }
            }
        });

        return () => { if (chartInstanceRef.current) chartInstanceRef.current.destroy(); };
    }, [weights]);

    return <canvas ref={canvasRef} />;
}

// Render React App
const rootElement = document.getElementById("root");
if (rootElement) {
    ReactDOM.createRoot(rootElement).render(<App />);
}
