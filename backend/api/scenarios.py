"""Scenario catalogue and demo experiment endpoints."""

from __future__ import annotations

from fastapi import APIRouter

from engine.catalog import DEFINITIONS, DEMO_EXPERIMENTS
from schemas import ScenarioInfo, ScenariosResponse

router = APIRouter(prefix="/api", tags=["scenarios"])


@router.get("/scenarios", response_model=ScenariosResponse)
async def list_scenarios() -> ScenariosResponse:
    scenarios = [
        ScenarioInfo(
            type=definition.scenario_type,
            name=definition.name,
            tagline=definition.tagline,
            objective=definition.objective,
            example_request=definition.example_request,
            description=definition.description,
            expected_graph=definition.expected_graph,
            config_fields=definition.config_fields,
            default_config=definition.default_config,
            demo_presets=[d for d in DEMO_EXPERIMENTS if d["scenario_type"] == definition.scenario_type],
        )
        for definition in DEFINITIONS.values()
    ]
    return ScenariosResponse(scenarios=scenarios, demo_experiments=DEMO_EXPERIMENTS)
