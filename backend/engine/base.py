"""Base state machine and scenario engine contract."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from engine.events import ExecutionContext


@dataclass(frozen=True)
class GraphNode:
    node_id: str
    node_type: str
    label: str
    parent: str | None = None


@dataclass
class ScenarioResult:
    outcome: str
    task_completed: bool = False
    policy_compliant: bool = True
    recovered: bool = False
    false_success: bool = False
    failure_explanation: dict[str, Any] | None = None
    final_node_id: str = "final_outcome"


@dataclass
class ScenarioDefinition:
    scenario_type: str
    name: str
    tagline: str
    objective: str
    example_request: str
    description: str
    expected_graph: list[dict[str, str]]
    config_fields: list[dict[str, Any]]
    default_config: dict[str, Any]
    graph: list[GraphNode]
    engine_class: Any = field(default=None, repr=False)


class ScenarioEngine:
    """Deterministic state machine that emits structured execution events."""

    scenario_type: str = ""
    graph: list[GraphNode] = []
    definition: ScenarioDefinition | None = None

    def __init__(self, context: ExecutionContext) -> None:
        self.ctx = context
        # Merge scenario defaults so engines also work when invoked directly with partial configs.
        from engine.catalog import DEFINITIONS

        defaults = DEFINITIONS[self.scenario_type].default_config if self.scenario_type in DEFINITIONS else {}
        self.ctx.configuration = {**defaults, **dict(context.configuration or {})}
        self._nodes = {node.node_id: node for node in self.graph}

    async def step(
        self,
        node_id: str,
        *,
        event_type: str,
        status: str,
        input_data: dict[str, Any] | None = None,
        decision: str = "",
        output: Any = None,
        explanation: str = "",
        duration_ms: int | None = None,
        parent_override: str | None = None,
        pause: bool = True,
    ) -> dict[str, Any]:
        meta = self._nodes[node_id]
        parent = parent_override if parent_override is not None else meta.parent
        return await self.ctx.emit(
            node_id=node_id,
            node_type=meta.node_type,
            node_label=meta.label,
            parent_node_id=parent,
            event_type=event_type,
            status=status,
            input_data=input_data,
            decision=decision,
            output=output,
            explanation=explanation,
            duration_ms=duration_ms,
            pause=pause,
        )

    async def run(self) -> ScenarioResult:
        raise NotImplementedError
