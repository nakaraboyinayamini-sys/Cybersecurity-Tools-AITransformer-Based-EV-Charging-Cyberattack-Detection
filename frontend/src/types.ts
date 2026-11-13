/**
 * NEXUS GUARD v2.0 — TypeScript Type Definitions
 * Strictly typed interfaces for all API responses and internal state.
 */

export type AttackClass =
  | "NORMAL"
  | "DoS ATTACK"
  | "DATA TAMPERING"
  | "UNAUTHORIZED ACCESS"
  | "MALWARE ACTIVITY";

export type SeverityLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type StationStatus = "NORMAL" | "SUSPICIOUS" | "UNDER_ATTACK";
export type AlertStatus = "ACTIVE" | "ACKNOWLEDGED" | "RESOLVED";
export type LogStatus = "LOGGED" | "FLAGGED" | "PASSED";

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  plan: string;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
}

export interface User {
  id: string;
  tenant_id: string;
  email: string;
  username: string;
  hashed_password: string;
  roles: string;
  is_active: boolean;
  is_superuser: boolean;
  email_verified: boolean;
  created_at: string;
  last_login: string | null;
  role_list: string[];
}

export interface Station {
  id: string;
  tenant_id: string;
  name: string;
  station_type: string;
  max_power: number;
  current_power: number;
  current_voltage: number;
  current_current: number;
  status: StationStatus;
  active_sessions: number;
  total_energy_kwh: number;
  network_packets_total: number;
  last_attack_type: string;
  location_lat: number | null;
  location_lon: number | null;
  updated_at: string;
  active_alerts_count?: number;
  recent_alert?: Alert;
}

export interface TelemetryRecord {
  id: number;
  tenant_id: string;
  station_id: string;
  timestamp: string;
  ev_id: string;
  session_id: string;
  voltage: number;
  current: number;
  power: number;
  energy_consumed: number;
  charging_duration: number;
  network_packet_count: number;
  request_frequency: number;
  response_time: number;
  authentication_status: number;
  command_frequency: number;
  data_integrity_score: number;
  ip_device_identifier: string;
  protocol_message_type: string;
  session_status: string;
  attack_label: AttackClass;
  label_idx: number;
  predicted_attack: AttackClass | null;
  confidence: number | null;
  features_json: Record<string, number> | null;
  created_at: string;
}

export interface Alert {
  id: string;
  tenant_id: string;
  station_id: string;
  telemetry_record_id: number | null;
  timestamp: string;
  detected_attack_type: AttackClass;
  confidence_score: number;
  severity: SeverityLevel;
  triggered_features: string;
  recommended_response: string;
  status: AlertStatus;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface SecurityLog {
  id: number;
  tenant_id: string;
  station_id: string;
  timestamp: string;
  event_type: string;
  prediction: AttackClass;
  confidence: number;
  severity: SeverityLevel;
  status: LogStatus;
  details: string | null;
}

export interface KPIs {
  total_stations: number;
  active_sessions: number;
  network_events: number;
  threats_detected: number;
  detection_accuracy: number;
  stations_status_summary: {
    normal: number;
    suspicious: number;
    under_attack: number;
  };
}

export interface AnalyticsOverview {
  status: string;
  data: {
    kpis: KPIs;
    attack_distribution: Record<AttackClass, number>;
    recent_traffic_series: TelemetryRecord[];
    recent_alerts: Alert[];
    stations: Station[];
    tenant_id: string;
  };
}

export interface ModelMetrics {
  model_name: string;
  architecture: {
    type: string;
    d_model: number;
    n_heads: number;
    n_layers: number;
    dim_feedforward: number;
    dropout: number;
    classes: AttackClass[];
    num_features: number;
    feature_columns: string[];
  };
  evaluation_mode: string;
  training_samples: number;
  validation_samples: number;
  training_duration_seconds: number;
  overall_metrics: {
    accuracy: number;
    precision: number;
    recall: number;
    f1_score: number;
  };
  per_class_metrics: Record<AttackClass, {
    precision: number;
    recall: number;
    f1_score: number;
    support: number;
  }>;
  confusion_matrix: number[][];
  confusion_matrix_labels: AttackClass[];
  training_history: {
    epochs: number[];
    train_loss: number[];
    val_loss: number[];
    train_acc: number[];
    val_acc: number[];
  };
  feature_attention_weights: Record<AttackClass, Record<string, number>>;
  trained_at: string;
}

export interface ModelInfoResponse {
  status: string;
  data: ModelMetrics;
  tenant_id: string;
}

export interface PipelineTrace {
  stage_1_injection: Record<string, any>;
  stage_2_analysis: Record<string, any>;
  stage_3_features: Record<string, number>;
  stage_4_transformer: {
    prediction: AttackClass;
    confidence: number;
    probabilities: Record<AttackClass, number>;
    top_attention_features: Array<{ feature: string; weight: number }>;
  };
  stage_5_alert: Alert | null;
}

export interface InferenceResult {
  prediction: AttackClass;
  confidence: number;
  severity: SeverityLevel;
  probabilities: Record<AttackClass, number>;
  attention_weights: Record<string, number>;
  alert: Alert | null;
  pipeline_trace: PipelineTrace;
  raw_telemetry: any;
  extracted_features: Record<string, number>;
  tenant_id: string;
}

export interface SimulateResponse {
  status: string;
  data: InferenceResult;
  tenant_id: string;
}

export interface SystemStatus {
  status: string;
  ai_engine: string;
  model_loaded: boolean;
  mode: string;
  evaluation_disclosure: string;
  supported_attacks: AttackClass[];
  version: string;
  environment: string;
}

export interface HealthCheck {
  status: string;
  model_loaded: boolean;
  database: string;
  timestamp: number;
}

export interface WebSocketMessage {
  type: "connected" | "intrusion_alert" | "pipeline_event" | "pong";
  tenant_id: string;
  data?: any;
  message?: string;
}

export interface AttackConfig {
  type: AttackClass;
  title: string;
  desc: string;
  indicators: string[];
  severity: SeverityLevel;
  color: "red" | "amber" | "orange" | "purple";
}

export interface PipelineStage {
  num: number;
  title: string;
  desc: string;
  sub: string;
}

export interface ArchitectureStep {
  title: string;
  sub: string;
  desc: string;
  icon: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export interface Notification {
  id: string;
  msg: string;
  type: "info" | "danger" | "success" | "warning";
  timestamp: number;
}

export const ATTACK_TAXONOMY: AttackConfig[] = [
  {
    type: "DoS ATTACK",
    title: "Denial of Service (DoS)",
    desc: "High-frequency request flooding, packet bursts, and response latency surges on station controllers.",
    indicators: ["RPS spike: 180-600 req/s", "Latency surge: >300ms", "Packet surge: >20,000 pkts", "Session suspended"],
    severity: "CRITICAL",
    color: "red",
  },
  {
    type: "DATA TAMPERING",
    title: "Data Tampering / Telemetry Spoofing",
    desc: "Physical-electrical inconsistencies where recorded voltage, current, and energy violate conservation laws.",
    indicators: ["P != V * I mismatch", "Energy skew: 15%-380%", "Integrity score < 0.70", "Checksum failure"],
    severity: "HIGH",
    color: "amber",
  },
  {
    type: "UNAUTHORIZED ACCESS",
    title: "Unauthorized Access / Credential Stuffing",
    desc: "Repeated authentication failures, rogue IP / MAC addresses, and invalid RFID authorization tokens.",
    indicators: ["Auth status: Failed (0)", "Rogue IP identifier", "OCPP_Authorize loop", "Brute-force stuffing"],
    severity: "HIGH",
    color: "orange",
  },
  {
    type: "MALWARE ACTIVITY",
    title: "Malware Activity / Malicious Command Sequences",
    desc: "Safe out-of-order OCPP command sequences, rogue firmware triggers, and unexpected contactor commands.",
    indicators: ["Command freq: 45-140 cmds/min", "Out-of-order firmware call", "Abnormal relay cycle", "Integrity drops"],
    severity: "CRITICAL",
    color: "purple",
  },
];

export const PIPELINE_STAGES: PipelineStage[] = [
  { num: 1, title: "DATA INJECTION", desc: "Telemetry & OCPP Ingest", sub: "Packet Generator" },
  { num: 2, title: "TRAFFIC ANALYSIS", desc: "Volume, Latency, RPS", sub: "Anomaly Profiler" },
  { num: 3, title: "FEATURE EXTRACTION", desc: "Deviations & Integrity", sub: "16 Engineered Features" },
  { num: 4, title: "TRANSFORMER CLASSIFIER", desc: "Multi-Head Attention", sub: "5-Class Softmax" },
  { num: 5, title: "INTRUSION ALERT", desc: "Tactical SOC Mitigation", sub: "Threat Interception" },
];

export const ARCHITECTURE_STEPS: ArchitectureStep[] = [
  {
    title: "EV Charging Stations",
    sub: "Physical Terminals & Fast DC / AC Level 2 Inverters",
    desc: "Charging stations EV-CS-01 through 06 delivering up to 150 kW while recording voltage, current, and energy.",
    icon: "EV Station",
  },
  {
    title: "Network / Telemetry Data",
    sub: "OCPP 1.6J / 2.0.1 WebSocket Protocol",
    desc: "Transmits MeterValues, StatusNotification, Heartbeat, and Authorize frames over encrypted channels.",
    icon: "OCPP Link",
  },
  {
    title: "Data Injection",
    sub: "Telemetry Ingestion & Simulated Attack Generator",
    desc: "Continuous ingestion engine capable of simulating safe DoS, tampering, unauthorized access, and malware patterns.",
    icon: "Data Ingest",
  },
  {
    title: "Traffic Analysis",
    sub: "Protocol & Request Profiling",
    desc: "Calculates real-time packet counts, requests per second (RPS), response latency (ms), and authentication outcomes.",
    icon: "Traffic Analysis",
  },
  {
    title: "Feature Extraction",
    sub: "Cyber-Physical Feature Engineering",
    desc: "Extracts 16 physical and cyber features (voltage deviation, power-energy consistency, traffic intensity index).",
    icon: "Feature Extract",
  },
  {
    title: "Transformer Classifier",
    sub: "Tabular Multi-Head Self-Attention",
    desc: "PyTorch Transformer Encoder projecting continuous features into tokens and extracting self-attention weights.",
    icon: "Transformer",
  },
  {
    title: "Attack Classification",
    sub: "5-Class Softmax Posterior Distribution",
    desc: "Outputs probability distribution over NORMAL, DoS, DATA TAMPERING, UNAUTHORIZED ACCESS, MALWARE.",
    icon: "Classification",
  },
  {
    title: "Intrusion Alert",
    sub: "Dynamic Severity & Actionable Response Engine",
    desc: "Assigns CRITICAL / HIGH / MEDIUM / LOW severity, explains top attention features, and prescribes mitigation.",
    icon: "Intrusion Alert",
  },
  {
    title: "Security Dashboard",
    sub: "Executive SOC Operational Interface",
    desc: "Real-time interactive React dashboard with station drilldown, live graphs, and downloadable audit logs.",
    icon: "Security Dashboard",
  },
];

export const ATTACK_COLORS: Record<AttackClass, { bg: string; border: string; text: string; hex: string }> = {
  "NORMAL": { bg: "bg-[var(--atk-normal-bg)]", border: "border-[var(--atk-normal-bd)]", text: "text-[var(--atk-normal-fg)]", hex: "var(--atk-normal-fg)" },
  "DoS ATTACK": { bg: "bg-[var(--atk-dos-bg)]", border: "border-[var(--atk-dos-bd)]", text: "text-[var(--atk-dos-fg)]", hex: "var(--atk-dos-fg)" },
  "DATA TAMPERING": { bg: "bg-[var(--atk-tamper-bg)]", border: "border-[var(--atk-tamper-bd)]", text: "text-[var(--atk-tamper-fg)]", hex: "var(--atk-tamper-fg)" },
  "UNAUTHORIZED ACCESS": { bg: "bg-[var(--atk-unauth-bg)]", border: "border-[var(--atk-unauth-bd)]", text: "text-[var(--atk-unauth-fg)]", hex: "var(--atk-unauth-fg)" },
  "MALWARE ACTIVITY": { bg: "bg-[var(--atk-malware-bg)]", border: "border-[var(--atk-malware-bd)]", text: "text-[var(--atk-malware-fg)]", hex: "var(--atk-malware-fg)" },
};

export const SEVERITY_BADGES: Record<SeverityLevel, string> = {
  CRITICAL: "badge badge-critical",
  HIGH: "badge badge-high",
  MEDIUM: "badge badge-medium",
  LOW: "badge badge-low",
};

export const STATUS_STYLES: Record<StationStatus, { dot: string; text: string; badge: string }> = {
  UNDER_ATTACK: { dot: "bg-[var(--crit-fg)] pulse-dot live", text: "text-[var(--crit-fg)]", badge: "badge badge-critical" },
  SUSPICIOUS: { dot: "bg-[var(--warn-fg)] pulse-dot live", text: "text-[var(--warn-fg)]", badge: "badge badge-medium" },
  NORMAL: { dot: "bg-[var(--ok-fg)]", text: "text-[var(--ok-fg)]", badge: "badge badge-low" },
};
