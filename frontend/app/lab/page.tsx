"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Pause, Play, RotateCcw, Rewind } from "lucide-react";
import { api } from "@/lib/api";
import { buildGraphFromEvents } from "@/lib/graph";
import { useLabStore } from "@/stores/useLabStore";
import { useSimulationStream } from "@/hooks/useSimulationStream";
import { ConfigPanel } from "@/components/simulation/ConfigPanel";
import { NodeInspector } from "@/components/simulation/NodeInspector";
import { EventTimeline } from "@/components/simulation/EventTimeline";
import { OutcomeBanner } from "@/components/simulation/OutcomeBanner";
import { ExecutionGraph } from "@/components/graph/ExecutionGraph";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Skeleton } from "@/components/ui/EmptyState";
import type { DemoExperiment } from "@/types";

export default function LabPage() {
  const store = useLabStore();
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [replayStarting, setReplayStarting] = useState(false);

  useEffect(() => {
    if (store.scenarios.length > 0) return;
    api
      .scenarios()
      .then((data) => store.setCatalog(data.scenarios, data.demo_experiments))
      .catch((err) => setCatalogError(err instanceof Error ? err.message : "Could not load scenario catalogue"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useSimulationStream({
    simulationId: store.simulationId,
    mode: store.streamMode,
    streamKey: store.streamKey,
    replayId: store.replayId,
    speed: store.speed,
    isPaused: store.isPaused,
    finished: store.finished,
  });

  const scenario = store.scenarios.find((s) => s.type === store.scenarioType);
  const { nodes } = useMemo(() => buildGraphFromEvents(store.events, scenario?.expected_graph), [store.events, scenario]);
  const selectedNode = nodes.find((n) => n.id === store.selectedNodeId) ?? null;

  const handleRun = useCallback(async () => {
    setSubmitting(true);
    store.setError(null);
    try {
      const demo = store.demos.find((d) => d.key === store.selectedDemoKey);
      const response = await api.createSimulation({
        scenario_type: store.scenarioType,
        configuration: store.config,
        seed: store.seed,
        title: demo ? `${demo.title} · Example` : undefined,
        is_demo: Boolean(demo),
      });
      store.beginSimulation(response.simulation_id, "live");
    } catch (err) {
      store.setError(err instanceof Error ? err.message : "Failed to create simulation");
    } finally {
      setSubmitting(false);
    }
  }, [store]);

  const handleReplay = useCallback(async () => {
    if (!store.simulationId) return;
    setReplayStarting(true);
    try {
      const replay = await api.createReplay(store.simulationId);
      store.setEvents([]);
      store.setSelectedNodeId(null);
      store.beginSimulation(store.simulationId, "replay");
      store.setReplayId(replay.replay_id);
      // Slight delay lets the effect reset the EventSource cleanly before reconnecting.
      setTimeout(() => store.setSpeed(store.speed), 30);
    } catch (err) {
      store.setError(err instanceof Error ? err.message : "Replay could not be started");
    } finally {
      setReplayStarting(false);
    }
  }, [store]);

  const activeStream = store.streamMode !== "idle";

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.22 }} className="flex h-screen flex-col overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-surface px-5 py-3">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-[16px] font-medium text-on-card">Failure Lab</h1>
            <p className="text-label text-muted">Configure, execute, and inspect deterministic agent failures</p>
          </div>
          {store.simulationId && (
            <StatusBadge status={store.streamMode === "replay" ? "running" : store.finished ? "success" : "running"} />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {store.simulationId && (
            <span className="mono hidden rounded-sm border border-hairline bg-card px-2.5 py-1.5 text-label text-muted xl:inline-block">
              {store.streamMode === "replay" ? "Replay" : "Run"} {store.simulationId.slice(0, 8)}
            </span>
          )}
          {activeStream && (
            <>
              <button
                onClick={() => store.setPaused(!store.isPaused)}
                className="flex items-center gap-1.5 rounded-md border border-hairline bg-card px-3 py-2 text-label text-secondary transition-colors hover:text-on-card"
                title={store.isPaused ? "Resume stream" : "Pause stream"}
              >
                {store.isPaused ? <Play size={13} strokeWidth={1.5} /> : <Pause size={13} strokeWidth={1.5} />}
                {store.isPaused ? "Resume" : "Pause"}
              </button>
              <select
                value={store.speed}
                onChange={(e) => store.setSpeed(Number(e.target.value))}
                className="mono rounded-md border border-hairline bg-card px-2.5 py-2 text-label text-secondary outline-none focus:border-accent"
                title="Execution speed"
              >
                <option value={0.5}>0.5×</option>
                <option value={1}>1×</option>
                <option value={2}>2×</option>
                <option value={4}>4×</option>
              </select>
              <button
                onClick={handleReplay}
                disabled={replayStarting || !store.finished}
                className="flex items-center gap-1.5 rounded-md border border-hairline bg-card px-3 py-2 text-label text-on-card transition-colors hover:bg-raised disabled:opacity-40"
              >
                <Rewind size={13} strokeWidth={1.5} /> Replay
              </button>
              <button
                onClick={store.clearRun}
                className="flex items-center gap-1.5 rounded-md border border-hairline bg-card px-3 py-2 text-label text-secondary transition-colors hover:text-on-card"
              >
                <RotateCcw size={13} strokeWidth={1.5} /> Clear
              </button>
            </>
          )}
          <button
            onClick={handleRun}
            disabled={submitting || store.isRunning}
            className="flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-body-sm font-medium text-on-primary transition-colors hover:bg-on-card disabled:opacity-50"
          >
            {submitting ? "Starting" : "Run simulation"}
          </button>
        </div>
      </header>

      {(store.error || catalogError) && (
        <div className="flex items-center justify-between border-b border-hairline bg-card px-5 py-2 text-body-sm text-on-card">
          <span>{store.error || catalogError}</span>
          <button onClick={() => store.setError(null)} className="text-muted hover:text-on-card">Dismiss</button>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto xl:overflow-hidden">
        <div className="flex min-h-0 flex-col gap-3 p-3 xl:h-full xl:flex-row">
          <section className="panel h-[420px] shrink-0 overflow-hidden xl:h-full xl:w-[292px]">
            {store.scenarios.length ? (
              <ConfigPanel scenarios={store.scenarios} demos={store.demos} onRun={handleRun} isRunning={store.isRunning} />
            ) : (
              <div className="space-y-3 p-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-40 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            )}
          </section>

          <section className="panel flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <div className="min-h-[440px] flex-1">
              {activeStream ? (
                <ExecutionGraph
                  events={store.events}
                  outline={scenario?.expected_graph}
                  selectedNodeId={store.selectedNodeId}
                  onSelectNode={store.setSelectedNodeId}
                />
              ) : (
                <div className="flex h-full flex-col items-start justify-center px-10">
                  <div className="mono text-label text-muted">Execution graph</div>
                  <h2 className="mt-3 text-h2 text-on-card">Run an experiment to build the graph</h2>
                  <p className="mt-3 max-w-md text-body-sm leading-relaxed text-secondary">
                    Choose a failure scenario and seed on the left. Each backend SSE event adds a node and a numbered line
                    to the event ledger below.
                  </p>
                  <button
                    onClick={handleRun}
                    disabled={!store.scenarios.length || submitting}
                    className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-body-sm font-medium text-on-primary transition-colors hover:bg-on-card disabled:opacity-50"
                  >
                    <Play size={14} strokeWidth={1.5} /> Run default experiment
                  </button>
                </div>
              )}
            </div>
            {store.finished && (
              <div className="border-t border-hairline p-3">
                <OutcomeBanner
                  outcome={store.simulation?.outcome ?? null}
                  metrics={store.simulation?.metrics ?? {}}
                  failureExplanation={store.simulation?.failure_explanation ?? null}
                />
              </div>
            )}
          </section>

          <section className="panel h-[420px] shrink-0 overflow-hidden xl:h-full xl:w-[312px]">
            <NodeInspector node={selectedNode} events={store.events} />
          </section>
        </div>

        <div className="px-3 pb-3 xl:h-[250px]">
          <div className="panel h-[260px] overflow-hidden xl:h-full">
            <EventTimeline events={store.events} onSelectNode={store.setSelectedNodeId} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
