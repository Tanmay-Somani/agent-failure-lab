"use client";

import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { SimulationEvent, TimelineFilter } from "@/types";

const FILTERS: Array<{ key: TimelineFilter; label: string }> = [
  { key: "all", label: "All" },
  { key: "info", label: "Information" },
  { key: "warning", label: "Warning" },
  { key: "error", label: "Error" },
  { key: "recovery", label: "Recovery" },
  { key: "policy", label: "Policy" },
];

function matchesFilter(event: SimulationEvent, filter: TimelineFilter): boolean {
  if (filter === "all") return true;
  if (filter === "error") return event.status === "failed";
  if (filter === "warning") return event.status === "suspicious" || event.status === "blocked";
  if (filter === "recovery") return /recover|retry|fallback|escalation/i.test(event.event_type);
  if (filter === "policy") return /policy|permission|conflict|validation|verification/i.test(event.event_type);
  return !["failed", "suspicious", "blocked"].includes(event.status);
}

export function EventTimeline({
  events,
  onSelectNode,
  highlightedEventId,
}: {
  events: SimulationEvent[];
  onSelectNode: (nodeId: string) => void;
  highlightedEventId?: string | null;
}) {
  const [filter, setFilter] = useState<TimelineFilter>("all");
  const filtered = useMemo(() => events.filter((e) => matchesFilter(e, filter)), [events, filter]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-hairline px-4 py-2">
        <span className="mono mr-3 text-label text-muted">
          Event ledger <span className="text-on-card">{String(events.length).padStart(4, "0")}</span>
        </span>
        <div className="flex flex-wrap items-center gap-1">
          {FILTERS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-sm border px-2.5 py-1 text-label transition-[background-color,border-color,color] duration-150 ${
                filter === key
                  ? "border-hairline bg-raised text-on-card"
                  : "border-transparent text-muted hover:bg-card hover:text-on-card"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
        {filtered.length === 0 ? (
          <div className="flex h-full items-center justify-center text-body-sm text-muted">
            {events.length === 0 ? "No events yet — run a simulation to stream backend events" : "No events match this filter"}
          </div>
        ) : (
          <div className="divide-y divide-hairline rounded-md border border-hairline">
            {filtered.map((event) => (
              <button
                key={event.event_id}
                onClick={() => onSelectNode(event.node_id)}
                className={`flex w-full items-center gap-3 px-3 py-2 text-left transition-colors duration-150 ${
                  highlightedEventId === event.event_id ? "bg-raised" : "bg-background hover:bg-card"
                }`}
              >
                <span className="mono w-8 shrink-0 text-label text-muted">
                  {String(event.sequence_number).padStart(4, "0")}
                </span>
                <span className="mono w-[74px] shrink-0 text-label text-muted">
                  {new Date(event.timestamp).toLocaleTimeString(undefined, { hour12: false })}
                </span>
                <span className="mono w-[150px] shrink-0 truncate text-label text-on-card">{event.event_type}</span>
                <span className="mono w-[130px] shrink-0 truncate text-label text-secondary">
                  {event.node_label || event.node_id}
                </span>
                <span className="min-w-0 flex-1 truncate text-body-sm text-secondary">{event.decision}</span>
                <StatusBadge status={event.status} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
