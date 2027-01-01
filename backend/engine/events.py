"""Event generation, persistence, and pub/sub broker for SSE streaming."""

from __future__ import annotations

import asyncio
import json
import uuid
from collections import defaultdict
from datetime import datetime, timezone
from typing import Any

from sqlalchemy.orm import Session

from database import SessionLocal
from models import SimulationEvent


def iso_now() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


class EventBroker:
    """In-memory fan-out of persisted events to active SSE subscribers."""

    def __init__(self) -> None:
        self._subscribers: dict[str, set[asyncio.Queue[dict[str, Any] | None]]] = defaultdict(set)

    def subscribe(self, simulation_id: str) -> asyncio.Queue[dict[str, Any] | None]:
        queue: asyncio.Queue[dict[str, Any] | None] = asyncio.Queue(maxsize=512)
        self._subscribers[simulation_id].add(queue)
        return queue

    def unsubscribe(self, simulation_id: str, queue: asyncio.Queue[dict[str, Any] | None]) -> None:
        subscribers = self._subscribers.get(simulation_id)
        if subscribers is not None:
            subscribers.discard(queue)
            if not subscribers:
                self._subscribers.pop(simulation_id, None)

    def publish(self, simulation_id: str, payload: dict[str, Any] | None) -> None:
        for queue in list(self._subscribers.get(simulation_id, ())):
            try:
                queue.put_nowait(payload)
            except asyncio.QueueFull:
                # Drop the subscriber; it can reconnect using after_sequence.
                self.unsubscribe(simulation_id, queue)


class ReplaySession:
    def __init__(self, replay_id: str, simulation_id: str, total_events: int) -> None:
        self.replay_id = replay_id
        self.simulation_id = simulation_id
        self.total_events = total_events
        self.paused = False
        self.speed = 1.0
        self.created_at = iso_now()


class ReplayRegistry:
    def __init__(self) -> None:
        self._sessions: dict[str, ReplaySession] = {}

    def create(self, simulation_id: str, total_events: int) -> ReplaySession:
        session = ReplaySession(str(uuid.uuid4()), simulation_id, total_events)
        self._sessions[session.replay_id] = session
        return session

    def get(self, replay_id: str, simulation_id: str | None = None) -> ReplaySession | None:
        session = self._sessions.get(replay_id)
        if session is None:
            return None
        if simulation_id is not None and session.simulation_id != simulation_id:
            return None
        return session

    def cleanup(self, max_sessions: int = 200) -> None:
        if len(self._sessions) > max_sessions:
            oldest = sorted(self._sessions.values(), key=lambda s: s.created_at)[: len(self._sessions) - max_sessions]
            for session in oldest:
                self._sessions.pop(session.replay_id, None)


broker = EventBroker()
replay_registry = ReplayRegistry()


class ExecutionContext:
    """Per-simulation deterministic execution context."""

    def __init__(
        self,
        simulation_id: str,
        scenario_type: str,
        configuration: dict[str, Any],
        seed: int,
        pace_delay: float = 0.18,
        db_session_factory: Any = SessionLocal,
    ) -> None:
        self.simulation_id = simulation_id
        self.scenario_type = scenario_type
        self.configuration = configuration
        self.seed = seed
        # Derived RNG: identical seed + scenario + config always reproduces decisions
        # and simulated durations, while staying independent across scenario types.
        canonical = json.dumps({"scenario": scenario_type, "config": configuration}, sort_keys=True)
        derived_seed = seed ^ (sum(ord(ch) * (i + 1) for i, ch in enumerate(canonical)) & 0xFFFFFFFF)
        self.rng: Any = __import__("random").Random(derived_seed)
        self.pace_delay = pace_delay
        self.db_session_factory = db_session_factory
        self.sequence_number = 0
        self.state = "INITIALIZED"
        self.events: list[dict[str, Any]] = []

    def duration(self, low: int = 60, high: int = 260) -> int:
        return int(self.rng.randint(low, high))

    def chance(self, probability: float) -> bool:
        return self.rng.random() < probability

    def set_state(self, state: str) -> None:
        self.state = state

    def _persist(self, event: dict[str, Any]) -> None:
        record = SimulationEvent(
            id=event["event_id"],
            simulation_id=event["simulation_id"],
            sequence_number=event["sequence_number"],
            node_id=event["node_id"],
            node_type=event["node_type"],
            node_label=event["node_label"],
            parent_node_id=event["parent_node_id"],
            event_type=event["event_type"],
            status=event["status"],
            timestamp=event["timestamp"],
            input=event["input"],
            decision=event["decision"],
            output=event["output"],
            explanation=event["explanation"],
            duration_ms=event["duration_ms"],
        )
        with self.db_session_factory() as db:
            db.add(record)
            db.commit()

    async def emit(
        self,
        *,
        node_id: str,
        node_type: str,
        node_label: str,
        parent_node_id: str | None,
        event_type: str,
        status: str,
        input_data: dict[str, Any] | None = None,
        decision: str = "",
        output: Any = None,
        explanation: str = "",
        duration_ms: int | None = None,
        pause: bool = True,
    ) -> dict[str, Any]:
        self.sequence_number += 1
        seq = self.sequence_number
        event: dict[str, Any] = {
            "event_id": f"evt_{self.simulation_id[:8]}_{seq:04d}",
            "simulation_id": self.simulation_id,
            "sequence_number": seq,
            "node_id": node_id,
            "node_type": node_type,
            "node_label": node_label,
            "parent_node_id": parent_node_id,
            "event_type": event_type,
            "status": status,
            "timestamp": iso_now(),
            "input": input_data or {},
            "decision": decision,
            "output": output,
            "explanation": explanation,
            "duration_ms": duration_ms if duration_ms is not None else self.duration(),
            "state": self.state,
        }
        self._persist(event)
        self.events.append(event)
        broker.publish(self.simulation_id, event)
        if pause and self.pace_delay > 0:
            await asyncio.sleep(self.pace_delay)
        return event


def serialize_event(row: SimulationEvent) -> dict[str, Any]:
    return {
        "event_id": row.id,
        "simulation_id": row.simulation_id,
        "sequence_number": row.sequence_number,
        "node_id": row.node_id,
        "node_type": row.node_type,
        "node_label": row.node_label,
        "parent_node_id": row.parent_node_id,
        "event_type": row.event_type,
        "status": row.status,
        "timestamp": row.timestamp,
        "input": row.input,
        "decision": row.decision,
        "output": row.output,
        "explanation": row.explanation,
        "duration_ms": row.duration_ms,
    }


def load_events(db: Session, simulation_id: str, after_sequence: int = 0) -> list[dict[str, Any]]:
    rows = (
        db.query(SimulationEvent)
        .filter(SimulationEvent.simulation_id == simulation_id, SimulationEvent.sequence_number > after_sequence)
        .order_by(SimulationEvent.sequence_number.asc())
        .all()
    )
    return [serialize_event(row) for row in rows]
