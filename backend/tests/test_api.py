"""API, persistence, analytics, replay, and SSE stream integration tests."""

from __future__ import annotations

import json
import time

import pytest

from database import SessionLocal
from engine.catalog import DEFINITIONS, DEMO_EXPERIMENTS
from engine.events import ExecutionContext
from engine.metrics import compute_metrics
from models import Simulation, SimulationEvent


def _wait_complete(client, simulation_id: str, timeout: float = 5.0) -> dict:
    deadline = time.time() + timeout
    while time.time() < deadline:
        resp = client.get(f"/api/simulations/{simulation_id}")
        assert resp.status_code == 200
        data = resp.json()
        if data["completed_at"] is not None:
            return data
        time.sleep(0.02)
    raise AssertionError(f"Simulation {simulation_id} did not finish in time")


def test_health_and_scenarios(client):
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json() == {"status": "ok", "service": "agent-failure-lab-api", "database": "connected", "version": "1.0.0"}

    scenarios = client.get("/api/scenarios")
    assert scenarios.status_code == 200
    body = scenarios.json()
    assert len(body["scenarios"]) == 5
    assert len(body["demo_experiments"]) >= 7
    assert all(s["config_fields"] and s["expected_graph"] for s in body["scenarios"])


@pytest.mark.parametrize("demo", DEMO_EXPERIMENTS, ids=[d["key"] for d in DEMO_EXPERIMENTS])
def test_demo_experiments_run_through_api(client, demo):
    resp = client.post(
        "/api/simulations",
        json={"scenario_type": demo["scenario_type"], "configuration": demo["configuration"], "seed": demo["seed"], "title": demo["title"], "is_demo": True},
    )
    assert resp.status_code == 201
    sid = resp.json()["simulation_id"]
    detail = _wait_complete(client, sid)
    assert detail["outcome"] is not None
    assert len(detail["events"]) >= 5
    assert [e["sequence_number"] for e in detail["events"]] == list(range(1, len(detail["events"]) + 1))
    assert detail["metrics"]["step_count"] == len(detail["events"])


def test_validation_and_missing_simulation(client):
    bad_scenario = client.post("/api/simulations", json={"scenario_type": "unknown", "seed": 1})
    assert bad_scenario.status_code == 422

    bad_config = client.post("/api/simulations", json={"scenario_type": "tool_failure", "configuration": {"max_retries": 999}, "seed": 1})
    assert bad_config.status_code == 422

    for path in [
        "/api/simulations/does-not-exist",
        "/api/simulations/does-not-exist/events",
        "/api/simulations/does-not-exist/stream",
    ]:
        assert client.get(path).status_code == 404
    assert client.post("/api/simulations/does-not-exist/replay").status_code == 404


def test_history_analytics_persistence_and_replay(client):
    # Seed two simulations via API.
    ids = []
    for demo in DEMO_EXPERIMENTS[:3]:
        resp = client.post(
            "/api/simulations",
            json={"scenario_type": demo["scenario_type"], "configuration": demo["configuration"], "seed": demo["seed"], "title": demo["title"], "is_demo": True},
        )
        assert resp.status_code == 201
        sid = resp.json()["simulation_id"]
        _wait_complete(client, sid)
        ids.append(sid)

    # Database rows exist with structured JSON.
    with SessionLocal() as db:
        row = db.query(Simulation).filter(Simulation.id == ids[0]).first()
        assert row is not None and row.completed_at is not None and isinstance(row.metrics, dict)
        event_rows = db.query(SimulationEvent).filter(SimulationEvent.simulation_id == ids[0]).order_by(SimulationEvent.sequence_number).all()
        assert len(event_rows) >= 5
        assert isinstance(event_rows[0].input, dict)

    history = client.get("/api/history")
    assert history.status_code == 200
    assert history.json()["total"] == 3
    filtered = client.get("/api/history", params={"scenario_type": "tool_failure", "search": "Recovery", "sort_by": "started_at", "sort_order": "desc"})
    assert filtered.status_code == 200
    assert 1 <= filtered.json()["total"] <= 2

    summary = client.get("/api/analytics/summary")
    assert summary.status_code == 200
    body = summary.json()
    assert body["total_simulations"] == 3
    assert body["success_rate"] >= 0
    assert len(body["duration_distribution"]) == 5
    assert len(body["recovery_comparison"]) == 2
    assert len(body["policy_compliance_distribution"]) == 2
    assert len(body["failure_heatmap"]["categories"]) == 5

    # SSE live stream returns ordered events and a completion event.
    stream_resp = client.get(f"/api/simulations/{ids[0]}/stream")
    assert stream_resp.status_code == 200
    assert "text/event-stream" in stream_resp.headers["content-type"]
    raw_blocks = [b for b in stream_resp.text.split("\n\n") if b.strip()]
    events = [json.loads(b.split("data: ", 1)[1]) for b in raw_blocks if "data: " in b]
    sequence = [e["sequence_number"] for e in events if "sequence_number" in e]
    assert sequence == list(range(1, len(sequence) + 1))
    assert any(b.startswith("event: done") for b in raw_blocks)

    # Replay reconstructs persisted events without creating a new simulation.
    replay = client.post(f"/api/simulations/{ids[0]}/replay")
    assert replay.status_code == 201
    replay_body = replay.json()
    assert replay_body["total_events"] == len(sequence)
    replay_stream = client.get(replay_body["stream_url"].replace("http://testserver", ""))
    assert replay_stream.status_code == 200
    replay_blocks = [b for b in replay_stream.text.split("\n\n") if b.strip()]
    replay_events = [json.loads(b.split("data: ", 1)[1]) for b in replay_blocks if "data: " in b]
    assert [e["event_id"] for e in replay_events if "event_id" in e] == [e["event_id"] for e in events if "event_id" in e]
    assert client.get("/api/history").json()["total"] == 3

    control = client.patch(
        f"/api/simulations/{ids[0]}/replay/{replay_body['replay_id']}",
        json={"action": "speed", "speed": 2.0},
    )
    assert control.status_code == 200
    assert control.json()["speed"] == 2.0


def test_metrics_derivation():
    events = [
        {"event_type": "tool_call", "status": "running", "duration_ms": 100},
        {"event_type": "tool_result", "status": "failed", "duration_ms": 120, "output": {"success": False}},
        {"event_type": "retry", "status": "running", "duration_ms": 80},
        {"event_type": "recovery_attempt", "status": "running", "duration_ms": 90},
    ]
    from engine.base import ScenarioResult

    result = ScenarioResult(outcome="recovered", task_completed=True, recovered=True)
    metrics = compute_metrics(events, result)
    assert metrics["step_count"] == 4
    assert metrics["duration_ms"] == 390
    assert metrics["retry_count"] == 1
    assert metrics["tool_failures"] == 1
    assert metrics["recovery_attempted"] is True
    assert metrics["recovery_succeeded"] is True
