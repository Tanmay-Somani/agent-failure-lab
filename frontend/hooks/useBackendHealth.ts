"use client";

import { useCallback, useEffect, useState } from "react";
import { api, BackendUnavailableError } from "@/lib/api";
import type { HealthResponse } from "@/types";

export interface BackendHealth {
  online: boolean;
  database: string;
  version: string;
  checkedAt: string | null;
  message: string | null;
  loading: boolean;
}

export function useBackendHealth(intervalMs = 8000): BackendHealth & { refresh: () => void } {
  const [state, setState] = useState<BackendHealth>({
    online: false,
    database: "unknown",
    version: "—",
    checkedAt: null,
    message: null,
    loading: true,
  });

  const refresh = useCallback(async () => {
    try {
      const data: HealthResponse = await api.health();
      setState({
        online: data.status === "ok",
        database: data.database,
        version: data.version,
        checkedAt: new Date().toISOString(),
        message: data.status === "ok" ? null : `Database ${data.database}`,
        loading: false,
      });
    } catch (error) {
      setState((prev) => ({
        ...prev,
        online: false,
        database: "unavailable",
        message: error instanceof BackendUnavailableError ? error.message : "Backend health check failed.",
        loading: false,
      }));
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, intervalMs);
    const onOnline = () => refresh();
    window.addEventListener("online", onOnline);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", onOnline);
    };
  }, [refresh, intervalMs]);

  return { ...state, refresh };
}
