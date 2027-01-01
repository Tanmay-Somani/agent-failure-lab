"use client";

import { create } from "zustand";
import type {
  DemoExperiment,
  FailureExplanation,
  ScenarioInfo,
  ScenarioType,
  SimulationEvent,
  SimulationMetrics,
  SimulationSummary,
} from "@/types";

type StreamMode = "idle" | "live" | "replay";

interface LabState {
  scenarios: ScenarioInfo[];
  demos: DemoExperiment[];
  scenarioType: ScenarioType;
  config: Record<string, string | number | boolean>;
  seed: number;
  selectedDemoKey: string | null;

  simulationId: string | null;
  simulation: SimulationSummary | null;
  events: SimulationEvent[];
  selectedNodeId: string | null;
  streamMode: StreamMode;
  streamKey: number;
  replayId: string | null;
  isPaused: boolean;
  speed: number;
  isRunning: boolean;
  finished: boolean;
  error: string | null;

  setCatalog: (scenarios: ScenarioInfo[], demos: DemoExperiment[]) => void;
  selectScenario: (type: ScenarioType) => void;
  updateConfig: (key: string, value: string | number | boolean) => void;
  setSeed: (seed: number) => void;
  resetConfig: () => void;
  loadDemo: (demo: DemoExperiment) => void;
  beginSimulation: (simulationId: string, mode: StreamMode) => void;
  appendEvent: (event: SimulationEvent) => void;
  setEvents: (events: SimulationEvent[]) => void;
  finishSimulation: (data?: { status?: string; outcome?: string | null; metrics?: SimulationMetrics; failure_explanation?: FailureExplanation | null }) => void;
  setSimulation: (simulation: SimulationSummary) => void;
  setSelectedNodeId: (id: string | null) => void;
  setPaused: (paused: boolean) => void;
  setSpeed: (speed: number) => void;
  setReplayId: (replayId: string | null) => void;
  setError: (error: string | null) => void;
  clearRun: () => void;
}

function defaultsFor(scenarios: ScenarioInfo[], type: ScenarioType): Record<string, string | number | boolean> {
  return { ...(scenarios.find((s) => s.type === type)?.default_config ?? {}) };
}

export const useLabStore = create<LabState>((set, get) => ({
  scenarios: [],
  demos: [],
  scenarioType: "tool_failure",
  config: {},
  seed: 42,
  selectedDemoKey: null,

  simulationId: null,
  simulation: null,
  events: [],
  selectedNodeId: null,
  streamMode: "idle",
  streamKey: 0,
  replayId: null,
  isPaused: false,
  speed: 1,
  isRunning: false,
  finished: false,
  error: null,

  setCatalog: (scenarios, demos) => {
    const state = get();
    if (Object.keys(state.config).length === 0) {
      set({ scenarios, demos, config: defaultsFor(scenarios, state.scenarioType) });
    } else {
      set({ scenarios, demos });
    }
  },
  selectScenario: (type) =>
    set({
      scenarioType: type,
      config: defaultsFor(get().scenarios, type),
      seed: 42,
      selectedDemoKey: null,
      error: null,
    }),
  updateConfig: (key, value) => set((s) => ({ config: { ...s.config, [key]: value }, selectedDemoKey: null })),
  setSeed: (seed) => set({ seed, selectedDemoKey: null }),
  resetConfig: () =>
    set({ config: defaultsFor(get().scenarios, get().scenarioType), seed: 42, selectedDemoKey: null, error: null }),
  loadDemo: (demo) =>
    set({
      scenarioType: demo.scenario_type,
      config: { ...demo.configuration },
      seed: demo.seed,
      selectedDemoKey: demo.key,
      error: null,
    }),
  beginSimulation: (simulationId, mode) =>
    set({
      simulationId,
      simulation: null,
      events: [],
      selectedNodeId: null,
      streamMode: mode,
      streamKey: get().streamKey + 1,
      replayId: null,
      isPaused: false,
      isRunning: true,
      finished: false,
      error: null,
    }),
  appendEvent: (event) =>
    set((s) => {
      if (s.events.some((e) => e.sequence_number === event.sequence_number)) return s;
      return { events: [...s.events, event].sort((a, b) => a.sequence_number - b.sequence_number) };
    }),
  setEvents: (events) => set({ events }),
  finishSimulation: (data) =>
    set((s) => ({
      isRunning: false,
      finished: true,
      simulation: {
        id: s.simulationId ?? "",
        title: null,
        is_demo: false,
        scenario_type: s.scenarioType,
        configuration: s.config,
        seed: s.seed,
        status: data?.status ?? "COMPLETED",
        outcome: data?.outcome ?? s.simulation?.outcome ?? null,
        task_completed: Boolean(data?.metrics?.task_completed),
        policy_compliant: (data?.metrics?.policy_violations ?? 0) === 0,
        recovered: Boolean(data?.metrics?.recovery_succeeded),
        false_success: Boolean(data?.metrics?.false_success),
        metrics: data?.metrics ?? s.simulation?.metrics ?? {},
        failure_explanation: data?.failure_explanation ?? s.simulation?.failure_explanation ?? null,
        started_at: s.simulation?.started_at ?? new Date().toISOString(),
        completed_at: new Date().toISOString(),
      },
    })),
  setSimulation: (simulation) => set({ simulation }),
  setSelectedNodeId: (selectedNodeId) => set({ selectedNodeId }),
  setPaused: (isPaused) => set({ isPaused }),
  setSpeed: (speed) => set({ speed }),
  setReplayId: (replayId) => set({ replayId }),
  setError: (error) => set({ error, isRunning: false }),
  clearRun: () =>
    set({
      simulationId: null,
      simulation: null,
      events: [],
      selectedNodeId: null,
      streamMode: "idle",
      streamKey: get().streamKey + 1,
      replayId: null,
      isRunning: false,
      finished: false,
      error: null,
    }),
}));
