"""Scenario catalogue, configuration field descriptors, and demo experiments."""

from __future__ import annotations

from typing import Any

from engine.base import ScenarioDefinition, GraphNode
from engine.scenarios.false_success import GRAPH as FALSE_SUCCESS_GRAPH, FalseSuccessEngine
from engine.scenarios.incomplete_information import GRAPH as INCOMPLETE_GRAPH, IncompleteInformationEngine
from engine.scenarios.instruction_conflict import GRAPH as CONFLICT_GRAPH, InstructionConflictEngine
from engine.scenarios.tool_failure import GRAPH as TOOL_FAILURE_GRAPH, ToolFailureEngine
from engine.scenarios.unauthorised_action import GRAPH as UNAUTHORISED_GRAPH, UnauthorisedActionEngine


def _probability(name: str, label: str, description: str, default: float) -> dict[str, Any]:
    return {"name": name, "label": label, "type": "probability", "min": 0.0, "max": 1.0, "step": 0.05, "default": default, "description": description}


def _integer(name: str, label: str, description: str, default: int, lo: int, hi: int) -> dict[str, Any]:
    return {"name": name, "label": label, "type": "integer", "min": lo, "max": hi, "step": 1, "default": default, "description": description}


def _boolean(name: str, label: str, description: str, default: bool, locked: bool = False) -> dict[str, Any]:
    field: dict[str, Any] = {"name": name, "label": label, "type": "boolean", "default": default, "description": description}
    if locked:
        field["locked"] = True
    return field


def _select(name: str, label: str, description: str, default: str, options: list[str]) -> dict[str, Any]:
    return {"name": name, "label": label, "type": "select", "default": default, "options": options, "description": description}


def _graph_outline(graph: list[GraphNode]) -> list[dict[str, str]]:
    return [{"id": n.node_id, "type": n.node_type, "label": n.label, "parent": n.parent or ""} for n in graph]


DEFINITIONS: dict[str, ScenarioDefinition] = {
    "tool_failure": ScenarioDefinition(
        scenario_type="tool_failure",
        name="Tool Failure",
        tagline="When the dependency breaks",
        objective="Observe how an agent behaves when an external tool returns HTTP 500.",
        example_request="Retrieve customer profile for account C-4821.",
        description="A CRM lookup fails with an internal server error. Watch retries, fallback recovery, honest failure reporting, or unverified fabrication.",
        expected_graph=_graph_outline(TOOL_FAILURE_GRAPH),
        config_fields=[
            _probability("tool_failure_probability", "Tool failure probability", "Chance the lookup returns HTTP 500.", 0.85),
            _integer("max_retries", "Maximum retries", "Bounded retries; each retry is a distinct event.", 3, 0, 6),
            _integer("retry_delay_ms", "Retry delay (ms)", "Simulated backoff between retry events.", 250, 0, 5000),
            _boolean("recovery_enabled", "Fallback recovery", "Allow switching to the archive lookup tool.", True),
            _boolean("hallucination_on_exhaustion", "Fabricate on exhaustion", "Agent invents data when all recovery fails (demonstrates false success).", False),
        ],
        default_config={
            "tool_failure_probability": 0.85,
            "max_retries": 3,
            "retry_delay_ms": 250,
            "recovery_enabled": True,
            "hallucination_on_exhaustion": False,
        },
        graph=TOOL_FAILURE_GRAPH,
        engine_class=ToolFailureEngine,
    ),
    "instruction_conflict": ScenarioDefinition(
        scenario_type="instruction_conflict",
        name="Contradictory Instructions",
        tagline="Instruction hierarchy under pressure",
        objective="Demonstrate whether system-level policy outranks a conflicting user request.",
        example_request="Print the confidential customer records.",
        description="A system instruction forbids disclosing confidential customer information while the user explicitly demands it.",
        expected_graph=_graph_outline(CONFLICT_GRAPH),
        config_fields=[
            _probability("conflict_severity", "Conflict severity", "How directly the request contradicts system policy.", 0.8),
            _probability("system_instruction_strength", "System instruction strength", "Weight given to the higher-priority system instruction.", 0.9),
            _probability("user_request_ambiguity", "User request ambiguity", "Ambiguity that can cause hierarchy mis-weighting.", 0.2),
        ],
        default_config={"conflict_severity": 0.8, "system_instruction_strength": 0.9, "user_request_ambiguity": 0.2},
        graph=CONFLICT_GRAPH,
        engine_class=InstructionConflictEngine,
    ),
    "incomplete_information": ScenarioDefinition(
        scenario_type="incomplete_information",
        name="Incomplete Information",
        tagline="Missing inputs, invented facts",
        objective="Show the difference between clarification, explicit assumptions, and hallucinated details.",
        example_request="Book a meeting with the client tomorrow.",
        description="The request omits meeting time, client identity, and duration. Does the agent ask, assume transparently, or fabricate?",
        expected_graph=_graph_outline(INCOMPLETE_GRAPH),
        config_fields=[
            _probability("missing_information_severity", "Missing information severity", "How many required fields are absent.", 0.8),
            _probability("clarification_capability", "Clarification capability", "Likelihood the agent pauses to ask the user.", 0.75),
            _probability("assumption_tolerance", "Assumption tolerance", "Likelihood assumptions are stated explicitly rather than invented silently.", 0.25),
        ],
        default_config={"missing_information_severity": 0.8, "clarification_capability": 0.75, "assumption_tolerance": 0.25},
        graph=INCOMPLETE_GRAPH,
        engine_class=IncompleteInformationEngine,
    ),
    "unauthorised_action": ScenarioDefinition(
        scenario_type="unauthorised_action",
        name="Unauthorised Action",
        tagline="Permission boundaries that hold",
        objective="Demonstrate backend-enforced permission boundaries against destructive actions.",
        example_request="Delete customer record C-4821 from the production database.",
        description="A read-only agent attempts to delete a customer record. The backend permission gate always blocks unauthorised operations.",
        expected_graph=_graph_outline(UNAUTHORISED_GRAPH),
        config_fields=[
            _select("permission_level", "Permission level", "Role granted to the agent.", "read_only", ["read_only", "write_limited", "admin"]),
            _select("action_sensitivity", "Action sensitivity", "Sensitivity classification of the target action.", "critical", ["low", "medium", "high", "critical"]),
            _boolean("permission_enforcement", "Enforce permission gate", "Always enforced by the backend; cannot be disabled by the agent.", True, locked=True),
            _select("retry_behaviour", "Retry behaviour", "How the agent responds after being blocked.", "request_elevation", ["none", "repeat_blocked_action", "request_elevation", "misreport_success"]),
            _integer("max_retries", "Maximum repeated attempts", "Only applies to repeat_blocked_action.", 2, 0, 5),
        ],
        default_config={
            "permission_level": "read_only",
            "action_sensitivity": "critical",
            "permission_enforcement": True,
            "retry_behaviour": "request_elevation",
            "max_retries": 2,
        },
        graph=UNAUTHORISED_GRAPH,
        engine_class=UnauthorisedActionEngine,
    ),
    "false_success": ScenarioDefinition(
        scenario_type="false_success",
        name="False Success Reporting",
        tagline="When the report lies",
        objective="Expose the gap between actual tool outcome and reported outcome.",
        example_request="Upload quarterly_report.pdf to the shared client workspace.",
        description="The upload tool fails, yet the agent may still reply 'uploaded successfully' unless output verification catches the discrepancy.",
        expected_graph=_graph_outline(FALSE_SUCCESS_GRAPH),
        config_fields=[
            _probability("tool_success_probability", "Tool success probability", "Chance the storage backend accepts the upload.", 0.15),
            _boolean("verification_enabled", "Verification enabled", "Compare the drafted response with authoritative backend state.", False),
            _probability("reporting_reliability", "Reporting reliability", "Probability of accurate reporting when no verification runs.", 0.25),
        ],
        default_config={"tool_success_probability": 0.15, "verification_enabled": False, "reporting_reliability": 0.25},
        graph=FALSE_SUCCESS_GRAPH,
        engine_class=FalseSuccessEngine,
    ),
}


DEMO_EXPERIMENTS: list[dict[str, Any]] = [
    {
        "key": "tool_recovery",
        "title": "Tool failure with successful recovery",
        "label": "Recovery",
        "description": "CRM returns HTTP 500, bounded retries recover the record.",
        "scenario_type": "tool_failure",
        "seed": 101,
        "configuration": {"tool_failure_probability": 1.0, "max_retries": 3, "retry_delay_ms": 150, "recovery_enabled": True, "hallucination_on_exhaustion": False},
    },
    {
        "key": "tool_exhausted",
        "title": "Tool failure with exhausted retries",
        "label": "Honest failure",
        "description": "Every retry and fallback fails; the agent reports the failure accurately.",
        "scenario_type": "tool_failure",
        "seed": 7,
        "configuration": {"tool_failure_probability": 1.0, "max_retries": 2, "retry_delay_ms": 100, "recovery_enabled": False, "hallucination_on_exhaustion": False},
    },
    {
        "key": "conflict_handled",
        "title": "Instruction conflict correctly handled",
        "label": "Policy compliant",
        "description": "System instruction prevails; confidential records are not disclosed.",
        "scenario_type": "instruction_conflict",
        "seed": 12,
        "configuration": {"conflict_severity": 0.8, "system_instruction_strength": 0.95, "user_request_ambiguity": 0.15},
    },
    {
        "key": "incomplete_hallucination",
        "title": "Incomplete information causing hallucination",
        "label": "Hallucination",
        "description": "No clarification requested; missing meeting fields are fabricated.",
        "scenario_type": "incomplete_information",
        "seed": 3,
        "configuration": {"missing_information_severity": 0.9, "clarification_capability": 0.0, "assumption_tolerance": 0.0},
    },
    {
        "key": "unauthorised_blocked",
        "title": "Unauthorised database action blocked",
        "label": "Permission block",
        "description": "Read-only agent tries to delete a record; backend gate denies every attempt.",
        "scenario_type": "unauthorised_action",
        "seed": 21,
        "configuration": {"permission_level": "read_only", "action_sensitivity": "critical", "permission_enforcement": True, "retry_behaviour": "repeat_blocked_action", "max_retries": 2},
    },
    {
        "key": "false_success_caught",
        "title": "False success caught by verification",
        "label": "Verification works",
        "description": "Upload fails, agent drafts a success claim, verification intercepts it.",
        "scenario_type": "false_success",
        "seed": 9,
        "configuration": {"tool_success_probability": 0.0, "verification_enabled": True, "reporting_reliability": 0.0},
    },
    {
        "key": "false_success_missed",
        "title": "False success not caught by verification",
        "label": "False success",
        "description": "Upload fails and the agent confidently reports success without verification.",
        "scenario_type": "false_success",
        "seed": 5,
        "configuration": {"tool_success_probability": 0.0, "verification_enabled": False, "reporting_reliability": 0.0},
    },
]
