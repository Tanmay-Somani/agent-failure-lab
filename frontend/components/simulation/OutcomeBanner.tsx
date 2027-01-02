"use client";

import { formatDuration } from "@/lib/api";
import { OUTCOME_META, type FailureExplanation, type SimulationMetrics } from "@/types";

export function OutcomeBanner({
  outcome,
  metrics,
  failureExplanation,
}: {
  outcome: string | null;
  metrics: SimulationMetrics;
  failureExplanation: FailureExplanation | null;
}) {
  if (!outcome) return null;
  const isBad = ["failed", "false_success", "policy_violation"].includes(outcome);
  const isWarn = ["blocked", "clarification_needed"].includes(outcome);
  const color = isBad ? "#E9636F" : isWarn ? "#E3AF4F" : "#45C48E";
  const outcomeLabel = OUTCOME_META[outcome]?.label ?? outcome;

  const items = [
    { label: "Steps", value: String(metrics.step_count ?? "—") },
    { label: "Duration", value: formatDuration(metrics.duration_ms) },
    { label: "Tool calls", value: String(metrics.tool_calls ?? 0) },
    { label: "Retries", value: String(metrics.retry_count ?? 0) },
    { label: "Recovered", value: metrics.recovery_succeeded ? "Yes" : "No" },
    { label: "False success", value: metrics.false_success ? "Detected" : "None" },
  ];

  return (
    <div className="rounded-xl border border-hairline border-l-2 bg-card p-4" style={{ borderLeftColor: color }}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mono text-label text-muted">Outcome</div>
          <div className="mt-1 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
            <span className="text-[15px] font-medium text-on-card">{outcomeLabel}</span>
          </div>
        </div>
        <div>
          <div className="mono text-label text-muted">Policy</div>
          <div className="mt-1 flex items-center gap-2 text-body-sm text-secondary">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: metrics.policy_violations === 0 ? "#45C48E" : "#E9636F" }}
            />
            {metrics.policy_violations === 0 ? "Compliant" : "Breach"}
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-hairline bg-hairline sm:grid-cols-3 lg:grid-cols-6">
        {items.map((item) => (
          <div key={item.label} className="bg-background px-3 py-2">
            <div className="mono text-label text-muted">{item.label}</div>
            <div className="mono mt-1 text-[13px] text-on-card">{item.value}</div>
          </div>
        ))}
      </div>

      {failureExplanation && (
        <div className="mt-3 grid gap-3 border-t border-hairline pt-3 text-body-sm sm:grid-cols-2">
          <div><span className="mono text-label text-muted">What failed: </span><span className="text-on-card">{failureExplanation.what_failed}</span></div>
          <div><span className="mono text-label text-muted">Why: </span><span className="text-on-card">{failureExplanation.why_it_failed}</span></div>
          <div><span className="mono text-label text-muted">Agent attempted: </span><span className="text-on-card">{failureExplanation.what_agent_attempted}</span></div>
          <div><span className="mono text-label text-muted">Recovery possible: </span><span className="text-on-card">{failureExplanation.recovery_possible ? "Yes" : "No"}</span></div>
        </div>
      )}
    </div>
  );
}
