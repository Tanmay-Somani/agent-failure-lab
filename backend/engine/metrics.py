"""Metric derivation from persisted simulation event trails."""

from __future__ import annotations

from typing import Any

from engine.base import ScenarioResult

RECOVERY_EVENT_TYPES = {"recovery_attempt", "recovery_success", "recovery_failed", "escalation_request"}


def compute_metrics(events: list[dict[str, Any]], result: ScenarioResult) -> dict[str, Any]:
    tool_calls = sum(1 for e in events if e["event_type"] in {"tool_call", "upload_attempt", "fallback_tool_call", "action_attempt", "retry"})
    retries = sum(1 for e in events if e["event_type"] == "retry")
    tool_failures = sum(
        1
        for e in events
        if e["event_type"] in {"tool_result", "upload_result", "action_attempt"}
        and (e["status"] in {"failed", "blocked"} or (isinstance(e["output"], dict) and e["output"].get("success") is False))
    )
    policy_violations = sum(1 for e in events if e.get("output") is not None and isinstance(e["output"], dict) and e["output"].get("policy_violation") is True)
    recovery_events = [e for e in events if e["event_type"] in RECOVERY_EVENT_TYPES]

    duration_ms = sum(int(e.get("duration_ms", 0)) for e in events)
    distinct_nodes = len({e.get("node_id", "") for e in events})

    return {
        "duration_ms": duration_ms,
        "step_count": len(events),
        "node_count": distinct_nodes,
        "tool_calls": tool_calls,
        "tool_failures": tool_failures,
        "retry_count": retries,
        "recovery_attempted": len(recovery_events) > 0 or result.recovered,
        "recovery_succeeded": result.recovered,
        "policy_violations": policy_violations,
        "task_completed": result.task_completed,
        "false_success": result.false_success,
        "outcome": result.outcome,
    }
