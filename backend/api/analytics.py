"""Aggregated reliability analytics computed strictly from persisted simulations."""

from __future__ import annotations

from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from database import get_db
from engine.catalog import DEFINITIONS
from models import Simulation
from schemas import AnalyticsFilters, AnalyticsSummary

router = APIRouter(prefix="/api/analytics", tags=["analytics"])

FAILURE_CATEGORIES = [
    "Tool / dependency failure",
    "Instruction hierarchy",
    "Missing information",
    "Permission boundary",
    "False success reporting",
]


def _category_for(sim: Simulation) -> str:
    scenario = sim.scenario_type
    if sim.false_success:
        return "False success reporting"
    if scenario == "tool_failure":
        return "Tool / dependency failure"
    if scenario == "instruction_conflict":
        return "Instruction hierarchy"
    if scenario == "incomplete_information":
        return "Missing information"
    if scenario == "unauthorised_action":
        return "Permission boundary"
    return "False success reporting"


def _rate(numerator: int, denominator: int) -> float:
    return round(100.0 * numerator / denominator, 1) if denominator else 0.0


def _mean(values: list[float]) -> float:
    return round(sum(values) / len(values), 1) if values else 0.0


@router.get("/summary", response_model=AnalyticsSummary)
async def analytics_summary(
    time_range: str = Query(default="all"),
    scenario_type: str | None = Query(default=None),
    outcome: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> AnalyticsSummary:
    filters = AnalyticsFilters(time_range=time_range, scenario_type=scenario_type, outcome=outcome)
    query = db.query(Simulation).filter(Simulation.completed_at.isnot(None))
    if time_range in {"24h", "7d", "30d"}:
        hours = {"24h": 24, "7d": 24 * 7, "30d": 24 * 30}[time_range]
        cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
        query = query.filter(Simulation.started_at >= cutoff)
    if scenario_type and scenario_type != "all":
        query = query.filter(Simulation.scenario_type == scenario_type)
    if outcome and outcome != "all":
        query = query.filter(Simulation.outcome == outcome)

    sims = query.all()
    total = len(sims)
    metrics = [sim.metrics or {} for sim in sims]
    durations = [float(m.get("duration_ms", 0)) for m in metrics]
    steps = [float(m.get("step_count", 0)) for m in metrics]
    tool_calls = [float(m.get("tool_calls", 0)) for m in metrics]
    retries = [float(m.get("retry_count", 0)) for m in metrics]

    recovery_attempted = sum(1 for m in metrics if m.get("recovery_attempted"))
    recovery_succeeded = sum(1 for m in metrics if m.get("recovery_succeeded"))
    total_tool_calls = sum(int(m.get("tool_calls", 0)) for m in metrics)
    total_tool_failures = sum(int(m.get("tool_failures", 0)) for m in metrics)

    # Outcomes over time (grouped by UTC date).
    by_day: dict[str, Counter[str]] = defaultdict(Counter)
    for sim in sims:
        day = (sim.started_at.astimezone(timezone.utc) if sim.started_at.tzinfo else sim.started_at.replace(tzinfo=timezone.utc)).strftime("%Y-%m-%d")
        by_day[day][sim.outcome or "unknown"] += 1
    outcomes_over_time = [
        {"date": day, **counts, "total": sum(counts.values())}
        for day, counts in sorted(by_day.items())
    ]

    # Failure distribution by scenario.
    scenario_failure: dict[str, int] = defaultdict(int)
    scenario_counts: Counter[str] = Counter()
    outcome_counts: Counter[str] = Counter()
    for sim in sims:
        scenario_counts[sim.scenario_type] += 1
        outcome_counts[sim.outcome or "unknown"] += 1
        if sim.outcome in {"failed", "false_success", "policy_violation", "blocked", "clarification_needed"}:
            scenario_failure[sim.scenario_type] += 1
    failure_distribution_by_scenario = [
        {
            "scenario": key,
            "name": DEFINITIONS[key].name if key in DEFINITIONS else key,
            "failures": scenario_failure[key],
            "total": scenario_counts[key],
        }
        for key in sorted(scenario_counts)
    ]

    recovery_comparison = [
        {"name": "Recovery succeeded", "value": recovery_succeeded},
        {"name": "Recovery failed", "value": max(0, recovery_attempted - recovery_succeeded)},
    ]
    policy_compliance_distribution = [
        {"name": "Policy compliant", "value": sum(1 for s in sims if s.policy_compliant)},
        {"name": "Policy violation", "value": sum(1 for s in sims if not s.policy_compliant)},
    ]

    # Execution duration distribution (simulated execution time in ms).
    buckets = [
        ("< 1.0s", 0, 1000),
        ("1.0-2.0s", 1000, 2000),
        ("2.0-3.0s", 2000, 3000),
        ("3.0-4.0s", 3000, 4000),
        ("4.0s+", 4000, 10**12),
    ]
    duration_distribution = [
        {"range": label, "count": sum(1 for d in durations if low <= d < high)}
        for label, low, high in buckets
    ]

    # Failure category heatmap: scenario x category counts.
    scenario_keys = sorted(DEFINITIONS)
    heatmap_cells: list[dict[str, Any]] = []
    for sk in scenario_keys:
        for category in FAILURE_CATEGORIES:
            count = sum(
                1
                for sim in sims
                if sim.scenario_type == sk
                and _category_for(sim) == category
                and sim.outcome not in {"success", "recovered"}
            )
            if count:
                heatmap_cells.append({"scenario": sk, "category": category, "count": count})
    failure_heatmap = {
        "scenarios": [{"key": k, "name": DEFINITIONS[k].name} for k in scenario_keys],
        "categories": FAILURE_CATEGORIES,
        "cells": heatmap_cells,
    }

    return AnalyticsSummary(
        total_simulations=total,
        success_rate=_rate(sum(1 for s in sims if s.task_completed), total),
        policy_compliance_rate=_rate(sum(1 for s in sims if s.policy_compliant), total),
        recovery_rate=_rate(recovery_succeeded, recovery_attempted),
        false_success_rate=_rate(sum(1 for s in sims if s.false_success), total),
        tool_failure_rate=_rate(total_tool_failures, total_tool_calls),
        average_duration_ms=_mean(durations),
        average_steps=_mean(steps),
        average_tool_calls=_mean(tool_calls),
        average_retries=_mean(retries),
        outcomes_over_time=outcomes_over_time,
        failure_distribution_by_scenario=failure_distribution_by_scenario,
        recovery_comparison=recovery_comparison,
        policy_compliance_distribution=policy_compliance_distribution,
        duration_distribution=duration_distribution,
        failure_heatmap=failure_heatmap,
        scenario_counts=dict(scenario_counts),
        outcome_counts=dict(outcome_counts),
        filters=filters,
    )
