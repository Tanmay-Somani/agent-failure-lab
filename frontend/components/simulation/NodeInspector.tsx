"use client";

import { AlertTriangle, Clock, MousePointerClick, ShieldAlert } from "lucide-react";
import { JsonViewer } from "@/components/ui/JsonViewer";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { LabNode } from "@/lib/graph";
import { formatDuration } from "@/lib/api";
import type { SimulationEvent } from "@/types";

export function NodeInspector({
  node,
  events,
  onSelectEvent,
}: {
  node: LabNode | null;
  events: SimulationEvent[];
  onSelectEvent?: (event: SimulationEvent) => void;
}) {
  if (!node) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-bg-secondary text-text-secondary">
          <MousePointerClick size={20} />
        </div>
        <h3 className="mt-4 text-[13px] font-medium text-text-primary">Select a node to inspect</h3>
        <p className="mt-1.5 max-w-[220px] text-[11.5px] leading-relaxed text-text-secondary">
          Click any node in the execution graph to examine its decision, inputs, outputs, and related backend events.
        </p>
      </div>
    );
  }

  const { data } = node;
  const latest = data.events[data.events.length - 1];
  const isFailure = data.status === "failed" || data.status === "blocked" || data.status === "suspicious";
  const related = events.filter((e) => e.node_id === node.id);

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="border-b border-border/70 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="mono text-[10px] uppercase tracking-[0.14em] text-text-secondary">Node Inspector</span>
          <StatusBadge status={data.status} />
        </div>
        <h3 className="mt-2 text-[14px] font-semibold text-text-primary">{data.label}</h3>
        <div className="mt-1 flex flex-wrap items-center gap-2 mono text-[10px] text-text-secondary">
          <span className="rounded border border-border bg-bg-secondary px-1.5 py-0.5">{data.nodeType}</span>
          <span className="rounded border border-border bg-bg-secondary px-1.5 py-0.5">{node.id}</span>
          <span className="flex items-center gap-1">
            <Clock size={11} /> {formatDuration(data.durationMs)}
          </span>
        </div>
      </div>

      <div className="space-y-4 p-4">
        {isFailure && (
          <div
            className="rounded-lg border p-3"
            style={{
              borderColor: data.status === "failed" ? "rgba(255,83,100,0.35)" : "rgba(245,185,66,0.35)",
              background: data.status === "failed" ? "rgba(255,83,100,0.07)" : "rgba(245,185,66,0.07)",
            }}
          >
            <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-text-primary">
              <ShieldAlert size={14} className={data.status === "failed" ? "text-failure" : "text-warning"} />
              Anomaly detected
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-text-secondary">{data.explanation}</p>
          </div>
        )}

        <div>
          <div className="mono mb-1.5 text-[10px] uppercase tracking-[0.12em] text-text-secondary">Decision</div>
          <p className="rounded-lg border border-border/70 bg-bg-secondary/60 p-3 text-[12px] leading-relaxed text-text-primary">
            {data.decision || "No decision recorded for this node yet."}
          </p>
        </div>

        <div>
          <div className="mono mb-1.5 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-text-secondary">
            <AlertTriangle size={11} /> Explanation
          </div>
          <p className="text-[11.5px] leading-relaxed text-text-secondary">
            {data.explanation || "Waiting for backend event."}
          </p>
        </div>

        {latest && (
          <>
            <div>
              <div className="mono mb-1.5 text-[10px] uppercase tracking-[0.12em] text-text-secondary">Input</div>
              <JsonViewer data={latest.input ?? {}} compact />
            </div>
            <div>
              <div className="mono mb-1.5 text-[10px] uppercase tracking-[0.12em] text-text-secondary">Output</div>
              <JsonViewer data={latest.output ?? null} compact />
            </div>
          </>
        )}

        <div>
          <div className="mono mb-1.5 flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-text-secondary">
            <span>Related events</span>
            <span>{related.length}</span>
          </div>
          <div className="space-y-1.5">
            {related.map((event) => (
              <button
                key={event.event_id}
                onClick={() => onSelectEvent?.(event)}
                className="flex w-full items-center gap-2 rounded-lg border border-border/70 bg-bg-secondary/50 px-2.5 py-2 text-left hover:border-blue/40 transition-colors"
              >
                <span className="mono text-[10px] text-text-secondary">#{event.sequence_number}</span>
                <span className="mono flex-1 truncate text-[10.5px] text-text-primary">{event.event_type}</span>
                <StatusBadge status={event.status} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
