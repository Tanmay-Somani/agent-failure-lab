"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, FlaskConical, Rewind } from "lucide-react";
import { ApiError, api, formatDuration, formatTimestamp } from "@/lib/api";
import { buildGraphFromEvents } from "@/lib/graph";
import { ExecutionGraph } from "@/components/graph/ExecutionGraph";
import { EventTimeline } from "@/components/simulation/EventTimeline";
import { OutcomeBanner } from "@/components/simulation/OutcomeBanner";
import { ReplayViewer } from "@/components/simulation/ReplayViewer";
import { JsonViewer } from "@/components/ui/JsonViewer";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState, Skeleton } from "@/components/ui/EmptyState";
import { useLabStore } from "@/stores/useLabStore";
import { SCENARIO_LABELS, type ScenarioInfo, type SimulationDetail } from "@/types";

export default function SimulationDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [simulation, setSimulation] = useState<SimulationDetail | null>(null);
  const [scenarios, setScenarios] = useState<ScenarioInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [showReplay, setShowReplay] = useState(false);
  const loadDemo = useLabStore((s) => s.loadDemo);
  const selectScenario = useLabStore((s) => s.selectScenario);
  const setSeed = useLabStore((s) => s.setSeed);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([api.getSimulation(id), api.scenarios().catch(() => ({ scenarios: [], demo_experiments: [] }))])
      .then(([detail, catalog]) => {
        setSimulation(detail);
        setScenarios(catalog.scenarios);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) {
          setError(
            "This run no longer exists on the backend. The free Render service has an ephemeral filesystem, so saved runs are cleared whenever it redeploys or wakes from idle. Start a new simulation in the Lab to inspect a live run.",
          );
        } else {
          setError(err instanceof Error ? err.message : "Simulation not found.");
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  const scenario = scenarios.find((s) => s.type === simulation?.scenario_type);
  const { nodes, edges } = useMemo(
    () => buildGraphFromEvents(simulation?.events ?? [], scenario?.expected_graph),
    [simulation, scenario],
  );
  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] space-y-4 px-6 py-8 lg:px-10">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-[420px] w-full" />
      </div>
    );
  }

  if (error || !simulation) {
    return (
      <div className="mx-auto max-w-[1440px] px-6 py-8 lg:px-10">
        <EmptyState
          icon={FlaskConical}
          title="Run not found on the backend"
          description={error ?? "The requested simulation does not exist or could not be loaded."}
          actionLabel="Back to history"
          actionHref="/history"
          secondaryActionLabel="Run a new simulation in the Lab →"
          secondaryActionHref="/lab"
        />
      </div>
    );
  }

  const compactMetrics = [
    ["Steps", String(simulation.metrics?.step_count ?? simulation.events.length)],
    ["Duration", formatDuration(simulation.metrics?.duration_ms)],
    ["Tool calls", String(simulation.metrics?.tool_calls ?? 0)],
    ["Retries", String(simulation.metrics?.retry_count ?? 0)],
    ["Nodes", String(nodes.length)],
    ["Edges", String(edges.length)],
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-8 lg:px-10">
      <Link href="/history" className="mono inline-flex items-center gap-1.5 text-[11px] text-text-secondary hover:text-text-primary">
        <ArrowLeft size={13} /> Back to Run History
      </Link>

      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-semibold tracking-tight text-text-primary">
              {simulation.title ?? SCENARIO_LABELS[simulation.scenario_type] ?? simulation.scenario_type}
            </h1>
            <StatusBadge status={simulation.outcome ?? simulation.status} size="md" />
          </div>
          <div className="mono mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] text-text-secondary">
            <span>ID {simulation.id}</span>
            <span>Seed {simulation.seed}</span>
            <span>{formatTimestamp(simulation.started_at)}</span>
            {simulation.is_demo && <span className="text-cyan">EXAMPLE SIMULATION</span>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              selectScenario(simulation.scenario_type);
              setSeed(simulation.seed);
              useLabStore.setState({ config: { ...simulation.configuration }, selectedDemoKey: null });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-[11.5px] text-text-secondary hover:text-text-primary"
          >
            <FlaskConical size={13} /> Open in Lab
          </button>
          <button
            onClick={() => setShowReplay(!showReplay)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan/40 bg-cyan/10 px-3.5 py-2 text-[11.5px] font-medium text-cyan hover:bg-cyan/20"
          >
            <Rewind size={13} /> {showReplay ? "Hide Replay" : "Replay Run"}
          </button>
        </div>
      </div>

      <div className="mt-6">
        <OutcomeBanner outcome={simulation.outcome} metrics={simulation.metrics} failureExplanation={simulation.failure_explanation} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="panel grid grid-cols-2 gap-2 p-4 sm:grid-cols-3 lg:grid-cols-6">
          {compactMetrics.map(([label, value]) => (
            <div key={label} className="rounded-lg border border-border/70 bg-bg-secondary/50 px-3 py-2">
              <div className="mono text-[9px] uppercase tracking-wider text-text-secondary">{label}</div>
              <div className="mono mt-1 text-[13px] text-text-primary">{value}</div>
            </div>
          ))}
        </div>
        <div className="panel p-4">
          <div className="mono text-[10px] uppercase tracking-[0.14em] text-text-secondary">Configuration</div>
          <div className="mt-2">
            <JsonViewer data={simulation.configuration} compact />
          </div>
        </div>
      </div>

      {showReplay ? (
        <div className="mt-4">
          <ReplayViewer simulation={simulation} outline={scenario?.expected_graph} />
        </div>
      ) : (
        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="panel h-[480px] overflow-hidden">
            <ExecutionGraph events={simulation.events} outline={scenario?.expected_graph} selectedNodeId={selectedNodeId} onSelectNode={setSelectedNodeId} />
          </div>
          <div className="panel h-[480px] overflow-hidden">
            {selectedNode ? (
              <div className="h-full overflow-y-auto p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="mono text-[10px] uppercase tracking-[0.14em] text-text-secondary">Selected Node</span>
                  <StatusBadge status={selectedNode.data.status} />
                </div>
                <h3 className="mt-2 text-[14px] font-semibold text-text-primary">{selectedNode.data.label}</h3>
                <p className="mt-2 text-[11.5px] leading-relaxed text-text-primary">{selectedNode.data.decision}</p>
                <p className="mt-2 text-[11.5px] leading-relaxed text-text-secondary">{selectedNode.data.explanation}</p>
                <div className="mono mt-3 text-[10px] uppercase text-text-secondary">Latest output</div>
                <div className="mt-1.5"><JsonViewer data={selectedNode.data.events[selectedNode.data.events.length - 1]?.output ?? null} compact /></div>
              </div>
            ) : (
              <div className="flex h-full items-center justify-center px-6 text-center text-[12px] text-text-secondary">
                Click a node in the persisted execution graph to view its decision and output.
              </div>
            )}
          </div>
        </div>
      )}

      <div className="panel mt-4 h-[280px] overflow-hidden">
        <EventTimeline events={simulation.events} onSelectNode={setSelectedNodeId} />
      </div>
    </div>
  );
}
