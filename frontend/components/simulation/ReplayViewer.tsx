"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, Rewind } from "lucide-react";
import { api } from "@/lib/api";
import { buildGraphFromEvents } from "@/lib/graph";
import { ExecutionGraph } from "@/components/graph/ExecutionGraph";
import { EventTimeline } from "@/components/simulation/EventTimeline";
import type { GraphOutlineNode, ReplayResponse, SimulationDetail, SimulationEvent } from "@/types";

export function ReplayViewer({
  simulation,
  outline,
}: {
  simulation: SimulationDetail;
  outline?: GraphOutlineNode[];
}) {
  const [events, setEvents] = useState<SimulationEvent[]>([]);
  const [replay, setReplay] = useState<ReplayResponse | null>(null);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sourceRef = useRef<EventSource | null>(null);
  const eventsRef = useRef<SimulationEvent[]>([]);

  const startReplay = useCallback(async () => {
    sourceRef.current?.close();
    setEvents([]);
    eventsRef.current = [];
    setDone(false);
    setPaused(false);
    setError(null);
    try {
      const session = await api.createReplay(simulation.id);
      setReplay(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start replay");
    }
  }, [simulation.id]);

  useEffect(() => {
    if (!replay) return;
    if (paused) {
      api.controlReplay(simulation.id, replay.replay_id, "pause").catch(() => undefined);
      sourceRef.current?.close();
      sourceRef.current = null;
      return;
    }
    api.controlReplay(simulation.id, replay.replay_id, "resume").catch(() => undefined);
    const lastSeq = eventsRef.current.length ? eventsRef.current[eventsRef.current.length - 1].sequence_number : 0;
    const source = new EventSource(api.streamUrl(simulation.id, { replay_id: replay.replay_id, after_sequence: lastSeq, speed }));
    sourceRef.current = source;

    source.addEventListener("simulation_event", (evt) => {
      try {
        const event = JSON.parse((evt as MessageEvent).data) as SimulationEvent;
        if (eventsRef.current.some((e) => e.sequence_number === event.sequence_number)) return;
        eventsRef.current = [...eventsRef.current, event].sort((a, b) => a.sequence_number - b.sequence_number);
        setEvents(eventsRef.current);
      } catch {
        setError("Malformed replay event");
      }
    });
    source.addEventListener("done", () => {
      setDone(true);
      source.close();
      sourceRef.current = null;
    });
    source.addEventListener("error", (evt) => {
      if ((evt as MessageEvent).data) setError("Replay stream reported an error");
    });

    return () => {
      source.close();
      sourceRef.current = null;
    };
  }, [replay, paused, speed, simulation.id]);

  const { nodes } = buildGraphFromEvents(events, outline);
  return (
    <div className="space-y-3">
      <div className="panel flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="mono text-label text-muted">Persisted event replay</span>
          <span className="mono text-label text-secondary">
            {events.length} / {simulation.events.length} events
            {done ? " · complete" : ""}
          </span>
          {error && <span className="text-body-sm text-failure">{error}</span>}
        </div>
        <div className="flex items-center gap-2">
          {replay && !done && (
            <>
              <button
                onClick={() => setPaused(!paused)}
                className="flex items-center gap-1.5 rounded-md border border-hairline bg-background px-3 py-1.5 text-label text-secondary transition-colors duration-150 hover:bg-raised hover:text-on-card active:translate-y-px"
              >
                {paused ? <Play size={12} strokeWidth={1.5} /> : <Pause size={12} strokeWidth={1.5} />} {paused ? "Resume" : "Pause"}
              </button>
              <select
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="mono rounded-md border border-hairline bg-background px-2 py-1.5 text-label text-secondary"
              >
                <option value={0.5}>0.5×</option>
                <option value={1}>1×</option>
                <option value={2}>2×</option>
                <option value={4}>4×</option>
              </select>
            </>
          )}
          <button
            onClick={startReplay}
            className="flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-label font-medium text-on-primary transition-[background-color,transform] duration-150 hover:bg-on-card active:translate-y-px"
          >
            <Rewind size={12} strokeWidth={1.5} /> {replay ? "Restart replay" : "Start replay"}
          </button>
        </div>
      </div>
      <div className="panel h-[460px] overflow-hidden">
        <ExecutionGraph events={events} outline={outline} selectedNodeId={null} onSelectNode={() => undefined} />
      </div>
      <div className="panel h-[260px] overflow-hidden">
        <EventTimeline events={events} onSelectNode={() => undefined} />
      </div>
    </div>
  );
}
