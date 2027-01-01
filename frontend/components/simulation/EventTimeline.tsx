"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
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
      <div className="flex flex-wrap items-center gap-2 border-b border-border/70 px-4 py-2">
        <span className="mono mr-2 text-[10px] uppercase tracking-[0.14em] text-text-secondary">
          Event Timeline <span className="text-blue">({events.length})</span>
        </span>
        <div className="flex flex-wrap items-center gap-1">
          {FILTERS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-md px-2.5 py-1 text-[10.5px] font-medium transition-colors ${
                filter === key
                  ? "bg-blue/15 text-blue border border-blue/30"
                  : "text-text-secondary border border-transparent hover:text-text-primary hover:bg-border/40"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
        {filtered.length === 0 ? (
          <div className="flex h-full items-center justify-center text-[12px] text-text-secondary">
            {events.length === 0 ? "No events yet — run a simulation to stream backend events." : "No events match this filter."}
          </div>
        ) : (
          <div className="space-y-1">
            {filtered.map((event) => (
              <motion.button
                key={event.event_id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.22 }}
                onClick={() => onSelectNode(event.node_id)}
                className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors ${
                  highlightedEventId === event.event_id
                    ? "border-blue/45 bg-blue/10"
                    : "border-transparent hover:border-border hover:bg-bg-secondary/70"
                }`}
              >
                <span className="mono w-7 shrink-0 text-[10px] text-text-secondary/70">#{event.sequence_number}</span>
                <span className="mono w-[74px] shrink-0 text-[10px] text-text-secondary">
                  {new Date(event.timestamp).toLocaleTimeString(undefined, { hour12: false })}
                </span>
                <span className="mono w-[150px] shrink-0 truncate text-[11px] text-blue">{event.event_type}</span>
                <span className="mono w-[130px] shrink-0 truncate text-[10.5px] text-text-secondary">
                  {event.node_label || event.node_id}
                </span>
                <span className="min-w-0 flex-1 truncate text-[11px] text-text-primary">{event.decision}</span>
                <StatusBadge status={event.status} />
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
