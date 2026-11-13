/**
 * NEXUS GUARD v2.0 — API Client with React Query
 * Typed API calls and React Query hooks for server state management.
 */

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  SystemStatus,
  AnalyticsOverview,
  Station,
  Alert,
  SecurityLog,
  ModelInfoResponse,
  SimulateResponse,
  HealthCheck,
} from "./types";

const API_BASE = (typeof window !== "undefined" && (window as any).__API_BASE__)
  ? (window as any).__API_BASE__.replace(/\/+$/, "")
  : "";

// ---------------------------------------------------------------------------
// Raw fetch helpers
// ---------------------------------------------------------------------------

async function fetchJSON<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  const res = await fetch(input, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`API Error ${res.status}: ${text || res.statusText}`);
  }
  return res.json();
}

// ---------------------------------------------------------------------------
// React Query Keys
// ---------------------------------------------------------------------------

export const QUERY_KEYS = {
  status: ["status"],
  health: ["health"],
  analytics: ["analytics"],
  stations: ["stations"],
  stationDetail: (id: string) => ["stations", id],
  alerts: ["alerts"],
  logs: ["logs"],
  modelInfo: ["modelInfo"],
};

// ---------------------------------------------------------------------------
// React Query Hooks
// ---------------------------------------------------------------------------

export function useSystemStatus() {
  return useQuery<SystemStatus>({
    queryKey: QUERY_KEYS.status,
    queryFn: () => fetchJSON<SystemStatus>(`${API_BASE}/api/status`),
    refetchInterval: 30000,
    staleTime: 25000,
  });
}

export function useHealth() {
  return useQuery<HealthCheck>({
    queryKey: QUERY_KEYS.health,
    queryFn: () => fetchJSON<HealthCheck>(`${API_BASE}/api/health`),
    refetchInterval: 15000,
    staleTime: 10000,
  });
}

export function useAnalytics() {
  return useQuery<AnalyticsOverview>({
    queryKey: QUERY_KEYS.analytics,
    queryFn: () => fetchJSON<AnalyticsOverview>(`${API_BASE}/api/analytics/overview`),
    refetchInterval: 5000,
    staleTime: 3000,
  });
}

export function useStations() {
  return useQuery<Station[]>({
    queryKey: QUERY_KEYS.stations,
    queryFn: () =>
      fetchJSON<{ status: string; data: Station[]; tenant_id: string }>(
        `${API_BASE}/api/stations`
      ).then((r) => r.data),
  });
}

export function useStationDetail(stationId: string) {
  return useQuery({
    queryKey: QUERY_KEYS.stationDetail(stationId),
    queryFn: () =>
      fetchJSON<{
        status: string;
        data: { station: Station; alerts: Alert[]; recent_logs: SecurityLog[] };
        tenant_id: string;
      }>(`${API_BASE}/api/stations/${stationId}`).then((r) => r.data),
    enabled: !!stationId,
  });
}

export function useAlerts(limit = 50, severity?: string, stationId?: string) {
  return useQuery<Alert[]>({
    queryKey: [...QUERY_KEYS.alerts, limit, severity, stationId],
    queryFn: () => {
      const params = new URLSearchParams({ limit: limit.toString() });
      if (severity && severity !== "ALL") params.append("severity", severity);
      if (stationId && stationId !== "ALL") params.append("station_id", stationId);
      return fetchJSON<{
        status: string;
        total: number;
        data: Alert[];
        tenant_id: string;
      }>(`${API_BASE}/api/alerts?${params}`).then((r) => r.data);
    },
    refetchInterval: 10000,
    staleTime: 5000,
  });
}

export function useLogs(
  limit = 100,
  search?: string,
  severity?: string,
  stationId?: string
) {
  return useQuery<SecurityLog[]>({
    queryKey: [...QUERY_KEYS.logs, limit, search, severity, stationId],
    queryFn: () => {
      const params = new URLSearchParams({ limit: limit.toString() });
      if (search) params.append("search", search);
      if (severity && severity !== "ALL") params.append("severity", severity);
      if (stationId && stationId !== "ALL") params.append("station_id", stationId);
      return fetchJSON<{
        status: string;
        total: number;
        data: SecurityLog[];
        tenant_id: string;
      }>(`${API_BASE}/api/logs?${params}`).then((r) => r.data);
    },
  });
}

export function useModelInfo() {
  return useQuery<ModelInfoResponse>({
    queryKey: QUERY_KEYS.modelInfo,
    queryFn: () => fetchJSON<ModelInfoResponse>(`${API_BASE}/api/model/info`),
    refetchInterval: 60000,
    staleTime: 30000,
  });
}

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

export function useSimulateEvent() {
  const queryClient = useQueryClient();
  return useMutation<SimulateResponse, Error, { attackType?: string; stationId?: string }>({
    mutationFn: async ({ attackType, stationId }) => {
      const params = new URLSearchParams();
      if (attackType) params.append("attack_type", attackType);
      if (stationId) params.append("station_id", stationId);
      return fetchJSON<SimulateResponse>(
        `${API_BASE}/api/telemetry/simulate?${params}`,
        { method: "POST", body: "" }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.analytics });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stations });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.alerts });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.logs });
    },
  });
}

export function useClearAlerts() {
  const queryClient = useQueryClient();
  return useMutation<{ status: string; message: string; tenant_id: string }, Error>({
    mutationFn: () =>
      fetchJSON(`${API_BASE}/api/alerts/clear`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.alerts });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stations });
    },
  });
}

export function useClearLogs() {
  const queryClient = useQueryClient();
  return useMutation<{ status: string; message: string; tenant_id: string }, Error>({
    mutationFn: () =>
      fetchJSON(`${API_BASE}/api/logs/clear`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.logs });
    },
  });
}

export function useUploadCSV() {
  const queryClient = useQueryClient();
  return useMutation<
    { status: string; processed_records: number; threats_detected: number; breakdown: Record<string, number> },
    Error,
    File
  >({
    mutationFn: async (file) => {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API_BASE}/api/telemetry/upload-csv`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Upload failed: ${res.status} ${text}`);
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.analytics });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stations });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.alerts });
    },
  });
}

// ---------------------------------------------------------------------------
// AI (Groq) assistance
// ---------------------------------------------------------------------------

export interface AiExplainResponse {
  status: string;
  model?: string;
  explanation: string;
  usage?: Record<string, unknown>;
}

export function useExplainDetection() {
  return useMutation<AiExplainResponse, Error, Record<string, unknown>>({
    mutationFn: (context) =>
      fetchJSON<AiExplainResponse>(`${API_BASE}/api/ai/explain`, {
        method: "POST",
        body: JSON.stringify(context),
      }),
  });
}

// ---------------------------------------------------------------------------
// WebSocket Helper
// ---------------------------------------------------------------------------

export function createWebSocket(tenantId: string, onMessage: (data: any) => void) {
  const wsUrl = `${API_BASE.replace(/^http/, "ws")}/api/ws/alerts/${tenantId}`;
  const ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    console.log(`[WebSocket] Connected to tenant ${tenantId}`);
  };

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch (e) {
      console.error("[WebSocket] Failed to parse message:", e);
    }
  };

  ws.onerror = (error) => {
    console.error("[WebSocket] Error:", error);
  };

  ws.onclose = () => {
    console.log(`[WebSocket] Disconnected from tenant ${tenantId}`);
  };

  return ws;
}
