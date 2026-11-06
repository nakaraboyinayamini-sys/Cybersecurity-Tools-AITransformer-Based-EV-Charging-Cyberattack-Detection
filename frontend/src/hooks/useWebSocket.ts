/**
 * NEXUS GUARD v2.0 — WebSocket Hook
 * Real-time connection to the backend alert feed.
 */

import { useState, useEffect, useCallback } from "react";

const API_BASE = (typeof window !== "undefined" && (window as any).__API_BASE__)
  ? (window as any).__API_BASE__.replace(/\/+$/, "")
  : "";

interface UseWebSocketReturn {
  isConnected: boolean;
  lastMessage: any;
  sendMessage: (data: any) => void;
}

export function useWebSocket(tenantId: string): UseWebSocketReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<any>(null);

  const sendMessage = useCallback((data: any) => {
    // WebSocket is managed internally; this is a placeholder for future outgoing messages
    console.log("[WebSocket] sendMessage called (not yet implemented for outgoing)", data);
  }, []);

  useEffect(() => {
    const wsUrl = `${API_BASE.replace(/^http/, "ws")}/api/ws/alerts/${tenantId}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      setIsConnected(true);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setLastMessage(data);
      } catch (e) {
        console.error("[WebSocket] Failed to parse message:", e);
      }
    };

    ws.onerror = (error) => {
      console.error("[WebSocket] Error:", error);
      setIsConnected(false);
    };

    ws.onclose = () => {
      setIsConnected(false);
    };

    return () => {
      ws.close();
    };
  }, [tenantId]);

  return { isConnected, lastMessage, sendMessage };
}
