"use client";

import { useEffect, useRef } from "react";
import { api } from "@/lib/api";
import { useLabStore } from "@/stores/useLabStore";
import type { SimulationEvent } from "@/types";

interface StreamOptions {
  simulationId: string | null;
  mode: "idle" | "live" | "replay";
  streamKey: number;
  replayId: string | null;
  speed: number;
  isPaused: boolean;
  finished: boolean;
}

/**
 * Subscribes to backend-generated SSE events. No frontend timers fabricate events.
 * Pause/resume and reconnection work by closing and reopening with after_sequence,
 * or by pausing the server-side replay session.
 */
export function useSimulationStream(options: StreamOptions) {
  const { simulationId, mode, streamKey, replayId, speed, isPaused, finished } = options;
  const appendEvent = useLabStore((s) => s.appendEvent);
  const finishSimulation = useLabStore((s) => s.finishSimulation);
  const setError = useLabStore((s) => s.setError);
  const setSimulation = useLabStore((s) => s.setSimulation);
  const eventsRef = useRef<SimulationEvent[]>([]);
  const reconnectRef = useRef(0);
  const sourceRef = useRef<EventSource | null>(null);
  const finishedRef = useRef(finished);
  finishedRef.current = finished;

  useEffect(() => {
    eventsRef.current = useLabStore.getState().events;
  }, [simulationId, streamKey]);

  useEffect(() => {
    if (!simulationId || mode === "idle" || finished) return;

    // Pausing a replay is performed server-side; the stream stays connected.
    if (mode === "replay" && replayId && !finished) {
      api
        .controlReplay(simulationId, replayId, isPaused ? "pause" : "resume")
        .catch(() => undefined);
      api
        .controlReplay(simulationId, replayId, "speed", speed)
        .catch(() => undefined);
      if (isPaused) return;
    }

    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    reconnectRef.current = 0;

    const open = () => {
      if (cancelled || finishedRef.current) return;
      const lastSeq = eventsRef.current.length ? eventsRef.current[eventsRef.current.length - 1].sequence_number : 0;
      const url = api.streamUrl(simulationId, {
        after_sequence: mode === "replay" ? lastSeq : lastSeq,
        speed,
        replay_id: replayId ?? undefined,
      });
      const source = new EventSource(url);
      sourceRef.current = source;

      source.addEventListener("simulation_event", (evt) => {
        try {
          const event = JSON.parse((evt as MessageEvent).data) as SimulationEvent;
          eventsRef.current = [...eventsRef.current, event].sort((a, b) => a.sequence_number - b.sequence_number);
          appendEvent(event);
          reconnectRef.current = 0;
        } catch {
          setError("Received a malformed event from the simulation stream.");
        }
      });

      source.addEventListener("done", (evt) => {
        try {
          const data = JSON.parse((evt as MessageEvent).data);
          finishSimulation(data);
        } catch {
          finishSimulation();
        }
        source.close();
        sourceRef.current = null;
        // Fetch authoritative final record (outcome, flags, metrics) from backend.
        api
          .getSimulation(simulationId)
          .then(setSimulation)
          .catch(() => undefined);
      });

      source.addEventListener("error", (evt) => {
        const messageEvent = evt as MessageEvent;
        if (messageEvent.data) {
          try {
            const data = JSON.parse(messageEvent.data);
            setError(data.detail || "Simulation stream reported an error.");
          } catch {
            setError("Simulation stream reported an error.");
          }
          source.close();
          return;
        }
        source.close();
        sourceRef.current = null;
        if (cancelled || finishedRef.current || isPaused) return;
        const attempt = reconnectRef.current++;
        if (attempt < 4) {
          const delay = Math.min(3000, 400 * Math.pow(2, attempt));
          retryTimer = setTimeout(open, delay);
        } else {
          setError("Lost connection to the simulation stream. Try replaying the persisted events.");
        }
      });
    };

    if (!isPaused || mode !== "live") open();

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      sourceRef.current?.close();
      sourceRef.current = null;
    };
    // Reopen only when identity or speed changes; pause is handled above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simulationId, streamKey, mode, replayId, speed, finished, isPaused]);
}
