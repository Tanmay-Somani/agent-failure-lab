import type {
  AnalyticsSummary,
  CreateSimulationRequest,
  CreateSimulationResponse,
  HealthResponse,
  HistoryResponse,
  ReplayResponse,
  ScenarioType,
  ScenariosResponse,
  SimulationDetail,
  SimulationEvent,
} from "@/types";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

export class BackendUnavailableError extends Error {
  constructor(message = "Cannot reach the Agent Failure Lab backend.") {
    super(message);
    this.name = "BackendUnavailableError";
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function apiUrl(path: string): string {
  return `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
      cache: "no-store",
    });
  } catch (error) {
    throw new BackendUnavailableError(error instanceof Error ? `Backend unreachable: ${error.message}` : undefined);
  }
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (typeof body?.detail === "string") message = body.detail;
      else if (Array.isArray(body?.detail)) {
        message = body.detail.map((d: { msg?: string; loc?: unknown[] }) => d.msg || "Invalid input").join("; ");
      }
    } catch {
      // Keep fallback message.
    }
    throw new ApiError(response.status, message);
  }
  return response.json() as Promise<T>;
}

export const api = {
  health: (signal?: AbortSignal) => request<HealthResponse>("/health", { signal }),
  scenarios: () => request<ScenariosResponse>("/api/scenarios"),
  createSimulation: (payload: CreateSimulationRequest) =>
    request<CreateSimulationResponse>("/api/simulations", { method: "POST", body: JSON.stringify(payload) }),
  getSimulation: (id: string) => request<SimulationDetail>(`/api/simulations/${encodeURIComponent(id)}`),
  getEvents: (id: string, afterSequence = 0) =>
    request<SimulationEvent[]>(`/api/simulations/${encodeURIComponent(id)}/events?after_sequence=${afterSequence}`),
  getHistory: (params: {
    search?: string;
    scenario_type?: string;
    outcome?: string;
    sort_by?: string;
    sort_order?: string;
    page?: number;
    page_size?: number;
  }) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "" && v !== "all") query.set(k, String(v));
    });
    return request<HistoryResponse>(`/api/history?${query.toString()}`);
  },
  getAnalytics: (params: { time_range?: string; scenario_type?: string; outcome?: string }) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "" && v !== "all") query.set(k, String(v));
    });
    return request<AnalyticsSummary>(`/api/analytics/summary?${query.toString()}`);
  },
  createReplay: (id: string) =>
    request<ReplayResponse>(`/api/simulations/${encodeURIComponent(id)}/replay`, { method: "POST" }),
  controlReplay: (id: string, replayId: string, action: "pause" | "resume" | "speed", speed?: number) =>
    request<{ status: string; paused: boolean; speed: number }>(
      `/api/simulations/${encodeURIComponent(id)}/replay/${encodeURIComponent(replayId)}`,
      { method: "PATCH", body: JSON.stringify({ action, speed }) },
    ),
  streamUrl: (id: string, params: { after_sequence?: number; speed?: number; replay_id?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.after_sequence) query.set("after_sequence", String(params.after_sequence));
    if (params.speed && params.speed !== 1) query.set("speed", String(params.speed));
    if (params.replay_id) query.set("replay_id", params.replay_id);
    const qs = query.toString();
    return apiUrl(`/api/simulations/${encodeURIComponent(id)}/stream${qs ? `?${qs}` : ""}`);
  },
};

export function scenarioColor(scenario: ScenarioType | string): string {
  const map: Record<string, string> = {
    tool_failure: "#4C8DFF",
    instruction_conflict: "#36D9E6",
    incomplete_information: "#F5B942",
    unauthorised_action: "#FF5364",
    false_success: "#A78BFA",
  };
  return map[scenario] ?? "#4C8DFF";
}

export function formatDuration(ms?: number): string {
  if (ms === undefined || ms === null) return "—";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function formatTimestamp(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
