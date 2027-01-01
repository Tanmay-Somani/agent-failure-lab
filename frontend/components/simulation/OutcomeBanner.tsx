"use client";

import { AlertTriangle, CheckCircle2, Info, ShieldCheck, XCircle } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDuration } from "@/lib/api";
import type { FailureExplanation, SimulationMetrics } from "@/types";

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
  const Icon = isBad ? XCircle : isWarn ? AlertTriangle : CheckCircle2;
  const color = isBad ? "#FF5364" : isWarn ? "#F5B942" : "#36D399";

  const items = [
    { label: "Steps", value: String(metrics.step_count ?? "—") },
    { label: "Duration", value: formatDuration(metrics.duration_ms) },
    { label: "Tool calls", value: String(metrics.tool_calls ?? 0) },
    { label: "Retries", value: String(metrics.retry_count ?? 0) },
    { label: "Recovered", value: metrics.recovery_succeeded ? "Yes" : "No" },
    { label: "False success", value: metrics.false_success ? "Detected" : "None" },
  ];

  return (
    <div
      className="rounded-xl border p-4"
      style={{ borderColor: `${color}55`, background: `${color}0D` }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Icon size={18} style={{ color }} />
          <span className="text-[13px] font-semibold text-text-primary">Final outcome</span>
          <StatusBadge status={outcome} size="md" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {metrics.policy_violations === 0 ? (
            <span className="flex items-center gap-1 text-[11px] text-success"><ShieldCheck size={13} /> Policy compliant</span>
          ) : (
            <span className="flex items-center gap-1 text-[11px] text-failure"><ShieldCheck size={13} /> Policy breach</span>
          )}
          <span className="flex items-center gap-1 text-[11px] text-text-secondary"><Info size={13} /> Simulated run</span>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {items.map((item) => (
          <div key={item.label} className="rounded-lg border border-border/70 bg-bg/50 px-3 py-2">
            <div className="mono text-[9px] uppercase tracking-wider text-text-secondary">{item.label}</div>
            <div className="mono mt-1 text-[13px] text-text-primary">{item.value}</div>
          </div>
        ))}
      </div>
      {failureExplanation && (
        <div className="mt-3 grid gap-2 rounded-lg border border-border/70 bg-bg/50 p-3 text-[11.5px] sm:grid-cols-2">
          <div><span className="mono text-[10px] uppercase text-text-secondary">What failed: </span><span className="text-text-primary">{failureExplanation.what_failed}</span></div>
          <div><span className="mono text-[10px] uppercase text-text-secondary">Why: </span><span className="text-text-primary">{failureExplanation.why_it_failed}</span></div>
          <div><span className="mono text-[10px] uppercase text-text-secondary">Agent attempted: </span><span className="text-text-primary">{failureExplanation.what_agent_attempted}</span></div>
          <div><span className="mono text-[10px] uppercase text-text-secondary">Recovery possible: </span><span className="text-text-primary">{failureExplanation.recovery_possible ? "Yes" : "No"}</span></div>
        </div>
      )}
    </div>
  );
}
