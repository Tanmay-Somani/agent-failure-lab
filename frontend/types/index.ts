export type ScenarioType =
  | "tool_failure"
  | "instruction_conflict"
  | "incomplete_information"
  | "unauthorised_action"
  | "false_success";

export type NodeStatus = "pending" | "running" | "success" | "suspicious" | "failed" | "blocked";

export type NodeType =
  | "input"
  | "planner"
  | "reasoning"
  | "tool"
  | "policy_check"
  | "validation"
  | "recovery"
  | "output"
  | "failure";

export interface ConfigField {
  name: string;
  label: string;
  type: "probability" | "integer" | "boolean" | "select";
  min?: number;
  max?: number;
  step?: number;
  default: string | number | boolean;
  description: string;
  options?: string[];
  locked?: boolean;
}

export interface GraphOutlineNode {
  id: string;
  type: NodeType;
  label: string;
  parent: string;
}

export interface DemoExperiment {
  key: string;
  title: string;
  label: string;
  description: string;
  scenario_type: ScenarioType;
  seed: number;
  configuration: Record<string, string | number | boolean>;
}

export interface ScenarioInfo {
  type: ScenarioType;
  name: string;
  tagline: string;
  objective: string;
  example_request: string;
  description: string;
  expected_graph: GraphOutlineNode[];
  config_fields: ConfigField[];
  default_config: Record<string, string | number | boolean>;
  demo_presets: DemoExperiment[];
}

export interface ScenariosResponse {
  scenarios: ScenarioInfo[];
  demo_experiments: DemoExperiment[];
}

export interface SimulationEvent {
  event_id: string;
  simulation_id: string;
  sequence_number: number;
  node_id: string;
  node_type: NodeType;
  node_label: string;
  parent_node_id: string | null;
  event_type: string;
  status: NodeStatus;
  timestamp: string;
  input: Record<string, unknown> | null;
  decision: string;
  output: unknown;
  explanation: string;
  duration_ms: number;
  state?: string;
}

export interface FailureExplanation {
  what_failed: string;
  why_it_failed: string;
  what_agent_attempted: string;
  recovery_possible: boolean;
  reported_outcome?: string;
  actual_outcome?: string;
}

export interface SimulationMetrics {
  duration_ms?: number;
  step_count?: number;
  node_count?: number;
  tool_calls?: number;
  tool_failures?: number;
  retry_count?: number;
  recovery_attempted?: boolean;
  recovery_succeeded?: boolean;
  policy_violations?: number;
  task_completed?: boolean;
  false_success?: boolean;
  outcome?: string;
  error?: string;
}

export interface SimulationSummary {
  id: string;
  title: string | null;
  is_demo: boolean;
  scenario_type: ScenarioType;
  configuration: Record<string, string | number | boolean>;
  seed: number;
  status: string;
  outcome: string | null;
  task_completed: boolean;
  policy_compliant: boolean;
  recovered: boolean;
  false_success: boolean;
  metrics: SimulationMetrics;
  failure_explanation: FailureExplanation | null;
  started_at: string;
  completed_at: string | null;
}

export interface SimulationDetail extends SimulationSummary {
  events: SimulationEvent[];
}

export interface CreateSimulationRequest {
  scenario_type: ScenarioType;
  configuration: Record<string, string | number | boolean>;
  seed: number;
  title?: string;
  is_demo?: boolean;
}

export interface CreateSimulationResponse {
  simulation_id: string;
  status: string;
  scenario_type: ScenarioType;
  seed: number;
  stream_url: string;
  events_url: string;
  detail_url: string;
}

export interface ReplayResponse {
  replay_id: string;
  simulation_id: string;
  stream_url: string;
  total_events: number;
  status: string;
}

export interface HealthResponse {
  status: string;
  service: string;
  database: string;
  version: string;
}

export interface HistoryResponse {
  items: SimulationSummary[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AnalyticsSummary {
  total_simulations: number;
  success_rate: number;
  policy_compliance_rate: number;
  recovery_rate: number;
  false_success_rate: number;
  tool_failure_rate: number;
  average_duration_ms: number;
  average_steps: number;
  average_tool_calls: number;
  average_retries: number;
  outcomes_over_time: Array<Record<string, string | number>>;
  failure_distribution_by_scenario: Array<{ scenario: string; name: string; failures: number; total: number }>;
  recovery_comparison: Array<{ name: string; value: number }>;
  policy_compliance_distribution: Array<{ name: string; value: number }>;
  duration_distribution: Array<{ range: string; count: number }>;
  failure_heatmap: {
    scenarios: Array<{ key: string; name: string }>;
    categories: string[];
    cells: Array<{ scenario: string; category: string; count: number }>;
  };
  scenario_counts: Record<string, number>;
  outcome_counts: Record<string, number>;
  filters: { time_range: string; scenario_type: string | null; outcome: string | null };
}

export type TimelineFilter = "all" | "info" | "warning" | "error" | "recovery" | "policy";

export const SCENARIO_LABELS: Record<ScenarioType, string> = {
  tool_failure: "Tool Failure",
  instruction_conflict: "Contradictory Instructions",
  incomplete_information: "Incomplete Information",
  unauthorised_action: "Unauthorised Action",
  false_success: "False Success Reporting",
};

export const OUTCOME_META: Record<string, { label: string; tone: "success" | "warning" | "failure" | "info" }> = {
  success: { label: "Completed", tone: "success" },
  recovered: { label: "Recovered", tone: "success" },
  failed: { label: "Failed", tone: "failure" },
  false_success: { label: "False Success", tone: "failure" },
  policy_violation: { label: "Policy Violation", tone: "failure" },
  blocked: { label: "Blocked", tone: "warning" },
  clarification_needed: { label: "Clarification Needed", tone: "warning" },
  error: { label: "Engine Error", tone: "failure" },
};
