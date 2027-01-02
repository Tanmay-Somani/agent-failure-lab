"use client";

import { Clock, ShieldAlert } from "lucide-react";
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
      <div className="flex h-full flex-col items-start justify-center px-6">
        <h3 className="text-h3 text-on-card">Select a node to inspect</h3>
        <p className="mt-2 max-w-xs text-body-sm leading-relaxed text-secondary">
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
      <div className="border-b border-hairline px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="mono text-label text-muted">Node inspector</span>
          <StatusBadge status={data.status} />
        </div>
        <h3 className="mt-2 text-[15px] font-medium text-on-card">{data.label}</h3>
        <div className="mono mt-2 flex flex-wrap items-center gap-2 text-label text-muted">
          <span className="rounded-sm border border-hairline bg-background px-1.5 py-0.5">{data.nodeType}</span>
          <span className="rounded-sm border border-hairline bg-background px-1.5 py-0.5">{node.id}</span>
          <span className="flex items-center gap-1">
            <Clock size={12} strokeWidth={1.5} /> {formatDuration(data.durationMs)}
          </span>
        </div>
      </div>

      <div className="space-y-5 p-4">
        {isFailure && (
          <div className="rounded-md border border-hairline border-l-2 bg-background p-3" style={{ borderLeftColor: data.status === "failed" ? "#E9636F" : "#E3AF4F" }}>
            <div className="flex items-center gap-2 text-body-sm font-medium text-on-card">
              <ShieldAlert size={15} strokeWidth={1.5} className="text-secondary" />
              Anomaly detected
            </div>
            <p className="mt-2 text-body-sm leading-relaxed text-secondary">{data.explanation}</p>
          </div>
        )}

        <div>
          <div className="mono mb-1.5 text-label text-muted">Decision</div>
          <p className="rounded-md border border-hairline bg-background p-3 text-body-sm leading-relaxed text-on-card">
            {data.decision || "No decision recorded for this node yet"}
          </p>
        </div>

        <div>
          <div className="mono mb-1.5 text-label text-muted">Explanation</div>
          <p className="text-body-sm leading-relaxed text-secondary">
            {data.explanation || "Waiting for backend event"}
          </p>
        </div>

        {latest && (
          <>
            <div>
              <div className="mono mb-1.5 text-label text-muted">Input</div>
              <JsonViewer data={latest.input ?? {}} compact />
            </div>
            <div>
              <div className="mono mb-1.5 text-label text-muted">Output</div>
              <JsonViewer data={latest.output ?? null} compact />
            </div>
          </>
        )}

        <div>
          <div className="mono mb-1.5 flex items-center justify-between text-label text-muted">
            <span>Related events</span>
            <span>{related.length}</span>
          </div>
          <div className="space-y-1">
            {related.map((event) => (
              <button
                key={event.event_id}
                onClick={() => onSelectEvent?.(event)}
                className="flex w-full items-center gap-2 rounded-sm border border-hairline bg-background px-2.5 py-2 text-left transition-colors duration-150 hover:bg-raised"
              >
                <span className="mono text-label text-muted">{String(event.sequence_number).padStart(4, "0")}</span>
                <span className="mono min-w-0 flex-1 truncate text-label text-on-card">{event.event_type}</span>
                <StatusBadge status={event.status} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
