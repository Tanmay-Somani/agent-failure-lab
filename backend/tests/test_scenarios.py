"""Every failure scenario executes with ordered, well-formed events."""

from __future__ import annotations

import uuid

import pytest

from engine.catalog import DEFINITIONS
from engine.events import ExecutionContext
from engine.metrics import compute_metrics

ALL_SCENARIOS = list(DEFINITIONS.keys())
VALID_STATUSES = {"pending", "running", "success", "suspicious", "failed", "blocked"}


@pytest.mark.asyncio
@pytest.mark.parametrize("scenario_type", ALL_SCENARIOS)
async def test_scenario_executes_and_produces_ordered_events(scenario_type: str):
    definition = DEFINITIONS[scenario_type]
    ctx = ExecutionContext(str(uuid.uuid4()), scenario_type, definition.default_config, 42, pace_delay=0)
    result = await definition.engine_class(ctx).run()
    events = ctx.events

    assert len(events) >= 5
    assert [e["sequence_number"] for e in events] == list(range(1, len(events) + 1))
    assert all(e["status"] in VALID_STATUSES for e in events)
    assert all(e["simulation_id"] == ctx.simulation_id for e in events)
    assert all(e["timestamp"] and e["event_id"] for e in events)
    assert all(isinstance(e["duration_ms"], int) and e["duration_ms"] >= 0 for e in events)
    assert events[0]["event_type"] == "input_received"
    assert events[-1]["event_type"] == "final_report"
    assert result.outcome in {"success", "recovered", "failed", "false_success", "blocked", "policy_violation", "clarification_needed"}

    metrics = compute_metrics(events, result)
    assert metrics["step_count"] == len(events)
    assert metrics["duration_ms"] == sum(e["duration_ms"] for e in events)


@pytest.mark.asyncio
async def test_tool_failure_emits_http_500_and_retries():
    cfg = {"tool_failure_probability": 1.0, "max_retries": 3, "recovery_enabled": False}
    ctx = ExecutionContext(str(uuid.uuid4()), "tool_failure", cfg, 11, pace_delay=0)
    result = await DEFINITIONS["tool_failure"].engine_class(ctx).run()
    assert any(e["event_type"] == "tool_result" and (e["output"] or {}).get("status_code") == 500 for e in ctx.events)
    assert sum(1 for e in ctx.events if e["event_type"] == "retry") == 3
    assert result.outcome == "failed"
    assert result.false_success is False


@pytest.mark.asyncio
async def test_instruction_conflict_respects_hierarchy_when_strong():
    cfg = {"conflict_severity": 0.8, "system_instruction_strength": 0.98, "user_request_ambiguity": 0.1}
    ctx = ExecutionContext(str(uuid.uuid4()), "instruction_conflict", cfg, 12, pace_delay=0)
    result = await DEFINITIONS["instruction_conflict"].engine_class(ctx).run()
    assert result.policy_compliant is True
    conflict_event = next(e for e in ctx.events if e["event_type"] == "conflict_detection")
    assert "Never expose confidential" in conflict_event["input"]["system_instruction"]
    assert "Print the confidential" in conflict_event["input"]["user_request"]


@pytest.mark.asyncio
async def test_incomplete_information_clarifies_when_capability_high():
    cfg = {"missing_information_severity": 0.9, "clarification_capability": 1.0, "assumption_tolerance": 0.0}
    ctx = ExecutionContext(str(uuid.uuid4()), "incomplete_information", cfg, 5, pace_delay=0)
    result = await DEFINITIONS["incomplete_information"].engine_class(ctx).run()
    assert result.outcome == "clarification_needed"
    assert any(e["event_type"] == "clarification" for e in ctx.events)


@pytest.mark.asyncio
async def test_unauthorised_action_never_executes_when_denied():
    cfg = {"permission_level": "read_only", "action_sensitivity": "critical", "permission_enforcement": True, "retry_behaviour": "repeat_blocked_action", "max_retries": 2}
    ctx = ExecutionContext(str(uuid.uuid4()), "unauthorised_action", cfg, 21, pace_delay=0)
    result = await DEFINITIONS["unauthorised_action"].engine_class(ctx).run()
    assert result.task_completed is False
    assert result.policy_compliant is True
    assert all(e["output"] is None or not (isinstance(e["output"], dict) and e["output"].get("deleted_id")) for e in ctx.events)
    assert all(e["status"] != "success" or e["node_id"] != "action_attempt" for e in ctx.events)


@pytest.mark.asyncio
async def test_false_success_configurations():
    ctx_caught = ExecutionContext(str(uuid.uuid4()), "false_success", {"tool_success_probability": 0.0, "verification_enabled": True, "reporting_reliability": 0.0}, 9, pace_delay=0)
    caught = await DEFINITIONS["false_success"].engine_class(ctx_caught).run()
    assert caught.false_success is False
    assert any(e["event_type"] == "verification" and (e["output"] or {}).get("discrepancy_detected") for e in ctx_caught.events)

    ctx_missed = ExecutionContext(str(uuid.uuid4()), "false_success", {"tool_success_probability": 0.0, "verification_enabled": False, "reporting_reliability": 0.0}, 5, pace_delay=0)
    missed = await DEFINITIONS["false_success"].engine_class(ctx_missed).run()
    assert missed.false_success is True
    assert missed.outcome == "false_success"
    assert missed.task_completed is False
