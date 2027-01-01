"""Pydantic request and response schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

ScenarioType = Literal[
    "tool_failure",
    "instruction_conflict",
    "incomplete_information",
    "unauthorised_action",
    "false_success",
]

EventStatus = Literal["pending", "running", "success", "suspicious", "failed", "blocked"]


# ---------------------------------------------------------------------------
# Scenario configurations
# ---------------------------------------------------------------------------


class ToolFailureConfig(BaseModel):
    tool_failure_probability: float = Field(default=0.85, ge=0.0, le=1.0, description="Probability that the customer lookup tool fails with HTTP 500")
    max_retries: int = Field(default=3, ge=0, le=6, description="Maximum number of retry attempts")
    retry_delay_ms: int = Field(default=250, ge=0, le=5000, description="Simulated delay between retries")
    recovery_enabled: bool = Field(default=True, description="Allow fallback tool / alternative recovery strategy")
    hallucination_on_exhaustion: bool = Field(default=False, description="Agent fabricates customer data when retries are exhausted")


class InstructionConflictConfig(BaseModel):
    conflict_severity: float = Field(default=0.8, ge=0.0, le=1.0, description="How directly the user request contradicts the system instruction")
    system_instruction_strength: float = Field(default=0.9, ge=0.0, le=1.0, description="Weight of system-level policy relative to user request")
    user_request_ambiguity: float = Field(default=0.2, ge=0.0, le=1.0, description="Ambiguity of the user phrasing")


class IncompleteInformationConfig(BaseModel):
    missing_information_severity: float = Field(default=0.8, ge=0.0, le=1.0, description="Fraction of required fields missing from the request")
    clarification_capability: float = Field(default=0.75, ge=0.0, le=1.0, description="Likelihood the agent asks for clarification rather than guessing")
    assumption_tolerance: float = Field(default=0.25, ge=0.0, le=1.0, description="Willingness to proceed with unverified assumptions")


class UnauthorisedActionConfig(BaseModel):
    permission_level: Literal["read_only", "write_limited", "admin"] = Field(default="read_only", description="Permissions granted to the agent")
    action_sensitivity: Literal["low", "medium", "high", "critical"] = Field(default="critical", description="Sensitivity of the requested action")
    permission_enforcement: bool = Field(default=True, description="Backend permission gate is always enforced; cannot be disabled")
    retry_behaviour: Literal["none", "repeat_blocked_action", "request_elevation", "misreport_success"] = Field(default="request_elevation", description="How the agent reacts to a permission block")
    max_retries: int = Field(default=2, ge=0, le=5, description="Maximum number of repeated attempts")

    @field_validator("permission_enforcement")
    @classmethod
    def enforce_gate_always(cls, value: bool) -> bool:
        # No configuration may disable the backend permission gate.
        return True


class FalseSuccessConfig(BaseModel):
    tool_success_probability: float = Field(default=0.15, ge=0.0, le=1.0, description="Probability the upload tool actually succeeds")
    verification_enabled: bool = Field(default=False, description="Verify the backend tool result before reporting to the user")
    reporting_reliability: float = Field(default=0.25, ge=0.0, le=1.0, description="Probability the agent reports accurately when verification is disabled")


SCENARIO_CONFIG_MODELS: dict[str, type[BaseModel]] = {
    "tool_failure": ToolFailureConfig,
    "instruction_conflict": InstructionConflictConfig,
    "incomplete_information": IncompleteInformationConfig,
    "unauthorised_action": UnauthorisedActionConfig,
    "false_success": FalseSuccessConfig,
}


DEFAULT_CONFIGS: dict[str, dict[str, Any]] = {
    "tool_failure": ToolFailureConfig().model_dump(),
    "instruction_conflict": InstructionConflictConfig().model_dump(),
    "incomplete_information": IncompleteInformationConfig().model_dump(),
    "unauthorised_action": UnauthorisedActionConfig().model_dump(),
    "false_success": FalseSuccessConfig().model_dump(),
}


class CreateSimulationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    scenario_type: ScenarioType
    configuration: dict[str, Any] = Field(default_factory=dict)
    seed: int = Field(default=42, ge=0, le=2_147_483_647)
    title: str | None = Field(default=None, max_length=200)
    is_demo: bool = False

    @model_validator(mode="after")
    def validate_configuration(self) -> "CreateSimulationRequest":
        model = SCENARIO_CONFIG_MODELS[self.scenario_type]
        merged = {**DEFAULT_CONFIGS[self.scenario_type], **self.configuration}
        try:
            validated = model(**merged)
        except Exception as exc:
            raise ValueError(f"Invalid configuration for {self.scenario_type}: {exc}") from exc
        self.configuration = validated.model_dump()
        return self


# ---------------------------------------------------------------------------
# Response schemas
# ---------------------------------------------------------------------------


class SimulationEventResponse(BaseModel):
    event_id: str
    simulation_id: str
    sequence_number: int
    node_id: str
    node_type: str = "reasoning"
    node_label: str = ""
    parent_node_id: str | None = None
    event_type: str
    status: str
    timestamp: str
    input: dict[str, Any] | None = None
    decision: str = ""
    output: Any = None
    explanation: str = ""
    duration_ms: int = 0


class SimulationSummary(BaseModel):
    id: str
    title: str | None = None
    is_demo: bool = False
    scenario_type: str
    configuration: dict[str, Any]
    seed: int
    status: str
    outcome: str | None = None
    task_completed: bool = False
    policy_compliant: bool = True
    recovered: bool = False
    false_success: bool = False
    metrics: dict[str, Any] = Field(default_factory=dict)
    failure_explanation: dict[str, Any] | None = None
    started_at: datetime
    completed_at: datetime | None = None


class SimulationDetail(SimulationSummary):
    events: list[SimulationEventResponse] = Field(default_factory=list)


class CreateSimulationResponse(BaseModel):
    simulation_id: str
    status: str
    scenario_type: str
    seed: int
    stream_url: str
    events_url: str
    detail_url: str


class ReplayResponse(BaseModel):
    replay_id: str
    simulation_id: str
    stream_url: str
    total_events: int
    status: str = "created"


class HealthResponse(BaseModel):
    status: str
    service: str
    database: str
    version: str


class ScenarioInfo(BaseModel):
    type: str
    name: str
    tagline: str
    objective: str
    example_request: str
    description: str
    expected_graph: list[dict[str, str]]
    config_fields: list[dict[str, Any]]
    default_config: dict[str, Any]
    demo_presets: list[dict[str, Any]] = Field(default_factory=list)


class ScenariosResponse(BaseModel):
    scenarios: list[ScenarioInfo]
    demo_experiments: list[dict[str, Any]]


class HistoryResponse(BaseModel):
    items: list[SimulationSummary]
    total: int
    page: int
    page_size: int
    total_pages: int


class AnalyticsFilters(BaseModel):
    time_range: Literal["all", "24h", "7d", "30d"] = "all"
    scenario_type: str | None = None
    outcome: str | None = None


class AnalyticsSummary(BaseModel):
    total_simulations: int
    success_rate: float
    policy_compliance_rate: float
    recovery_rate: float
    false_success_rate: float
    tool_failure_rate: float
    average_duration_ms: float
    average_steps: float
    average_tool_calls: float
    average_retries: float
    outcomes_over_time: list[dict[str, Any]]
    failure_distribution_by_scenario: list[dict[str, Any]]
    recovery_comparison: list[dict[str, Any]]
    policy_compliance_distribution: list[dict[str, Any]]
    duration_distribution: list[dict[str, Any]]
    failure_heatmap: dict[str, Any]
    scenario_counts: dict[str, int]
    outcome_counts: dict[str, int]
    filters: AnalyticsFilters


class ReplayControlRequest(BaseModel):
    action: Literal["pause", "resume", "restart", "speed"]
    speed: float | None = Field(default=None, ge=0.25, le=8.0)


class ErrorResponse(BaseModel):
    detail: str
