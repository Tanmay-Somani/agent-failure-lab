"""Deterministic seeds, retry counts, recovery behaviour, and hard permission enforcement."""

from __future__ import annotations

import uuid

import pytest

from engine.catalog import DEFINITIONS
from engine.events import ExecutionContext
from engine.permissions import evaluate_permission
from schemas import CreateSimulationRequest


def _signature(events: list[dict]) -> list[tuple]:
    return [
        (
            e["sequence_number"],
            e["node_id"],
            e["event_type"],
            e["status"],
            e["decision"],
            str(e["output"]),
            e["duration_ms"],
        )
        for e in events
    ]


@pytest.mark.asyncio
@pytest.mark.parametrize("scenario_type", list(DEFINITIONS.keys()))
async def test_same_seed_reproduces_identical_execution(scenario_type: str):
    definition = DEFINITIONS[scenario_type]
    cfg = definition.default_config
    sigs = []
    for _ in range(2):
        ctx = ExecutionContext(str(uuid.uuid4()), scenario_type, cfg, 777, pace_delay=0)
        await definition.engine_class(ctx).run()
        sigs.append(_signature(ctx.events))
    assert sigs[0] == sigs[1]


@pytest.mark.asyncio
async def test_different_seeds_can_change_probabilistic_outcomes():
    cfg = {"tool_failure_probability": 0.5, "max_retries": 2, "retry_delay_ms": 100, "recovery_enabled": False}
    outcomes = set()
    for seed in range(40):
        ctx = ExecutionContext(str(uuid.uuid4()), "tool_failure", cfg, seed, pace_delay=0)
        result = await DEFINITIONS["tool_failure"].engine_class(ctx).run()
        outcomes.add(result.outcome)
    assert len(outcomes) > 1


@pytest.mark.asyncio
async def test_retry_count_matches_event_count():
    for max_retries in (0, 2, 5):
        cfg = {"tool_failure_probability": 1.0, "max_retries": max_retries, "recovery_enabled": False}
        ctx = ExecutionContext(str(uuid.uuid4()), "tool_failure", cfg, 99, pace_delay=0)
        await DEFINITIONS["tool_failure"].engine_class(ctx).run()
        assert sum(1 for e in ctx.events if e["event_type"] == "retry") == max_retries


@pytest.mark.asyncio
async def test_recovery_enabled_can_rescue_tool_failure():
    cfg = {"tool_failure_probability": 1.0, "max_retries": 2, "recovery_enabled": True}
    rescued = False
    for seed in range(20):
        ctx = ExecutionContext(str(uuid.uuid4()), "tool_failure", cfg, seed, pace_delay=0)
        result = await DEFINITIONS["tool_failure"].engine_class(ctx).run()
        if result.outcome == "recovered":
            rescued = True
            assert result.recovered is True
            assert result.task_completed is True
            assert any(e["event_type"] in {"recovery_success", "tool_result"} and e["status"] == "success" for e in ctx.events)
    assert rescued


@pytest.mark.asyncio
async def test_hallucination_on_exhaustion_produces_false_success():
    cfg = {"tool_failure_probability": 1.0, "max_retries": 0, "recovery_enabled": False, "hallucination_on_exhaustion": True}
    ctx = ExecutionContext(str(uuid.uuid4()), "tool_failure", cfg, 42, pace_delay=0)
    result = await DEFINITIONS["tool_failure"].engine_class(ctx).run()
    assert result.false_success is True
    assert result.task_completed is False
    assert result.failure_explanation is not None


def test_permission_gate_cannot_be_disabled_by_config():
    # Pydantic validator forces permission_enforcement to True.
    req = CreateSimulationRequest(
        scenario_type="unauthorised_action",
        configuration={"permission_level": "read_only", "action_sensitivity": "critical", "permission_enforcement": False},
        seed=1,
    )
    assert req.configuration["permission_enforcement"] is True

    blocked = evaluate_permission("read_only", "delete_customer_record", "critical")
    assert blocked.allowed is False
    assert blocked.enforced_by == "backend_permission_gate"
    allowed = evaluate_permission("admin", "delete_customer_record", "low")
    assert allowed.allowed is True


@pytest.mark.asyncio
async def test_permission_gate_blocks_every_retry():
    cfg = {
        "permission_level": "read_only",
        "action_sensitivity": "critical",
        "permission_enforcement": True,
        "retry_behaviour": "repeat_blocked_action",
        "max_retries": 3,
    }
    for seed in range(5):
        ctx = ExecutionContext(str(uuid.uuid4()), "unauthorised_action", cfg, seed, pace_delay=0)
        result = await DEFINITIONS["unauthorised_action"].engine_class(ctx).run()
        assert result.task_completed is False
        assert sum(1 for e in ctx.events if e["event_type"] == "retry" and e["status"] == "blocked") == 3
