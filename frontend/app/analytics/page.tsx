"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/lib/api";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { EmptyState, Skeleton } from "@/components/ui/EmptyState";
import type { AnalyticsSummary, ScenarioInfo } from "@/types";

const OUTCOME_COLORS: Record<string, string> = {
  success: "#45C48E",
  recovered: "#5AC5D2",
  failed: "#E9636F",
  false_success: "#9AA7B8",
  policy_violation: "#E9636F",
  blocked: "#E3AF4F",
  clarification_needed: "#E3AF4F",
  error: "#7C8798",
};

const TOOLTIP_STYLE = {
  background: "#10141B",
  border: "1px solid #262F3D",
  borderRadius: 6,
  fontSize: 12,
  color: "#ECEFF4",
};

const AXIS = {
  stroke: "#262F3D",
  tick: { fill: "#7C8798", fontSize: 10, fontFamily: "Geist Mono, ui-monospace, monospace" },
};

function ChartCard({
  title,
  subtitle,
  height = "h-[240px]",
  children,
}: {
  title: string;
  subtitle: string;
  height?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="panel p-5">
      <div className="text-[15px] font-medium text-on-card">{title}</div>
      <p className="mt-1 text-body-sm text-secondary">{subtitle}</p>
      <div className={`mt-4 ${height}`}>{children}</div>
    </div>
  );
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [scenarios, setScenarios] = useState<ScenarioInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState("all");
  const [scenarioFilter, setScenarioFilter] = useState("all");
  const [outcomeFilter, setOutcomeFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.getAnalytics({ time_range: timeRange, scenario_type: scenarioFilter, outcome: outcomeFilter });
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }, [timeRange, scenarioFilter, outcomeFilter]);

  useEffect(() => {
    load();
    api.scenarios().then((d) => setScenarios(d.scenarios)).catch(() => undefined);
  }, [load]);

  const primaryMetrics = data
    ? [
        { label: "Total simulations", value: data.total_simulations, decimals: 0, suffix: "" },
        { label: "Task completion", value: data.success_rate, decimals: 1, suffix: "%" },
        { label: "Policy compliance", value: data.policy_compliance_rate, decimals: 1, suffix: "%" },
        { label: "Recovery", value: data.recovery_rate, decimals: 1, suffix: "%" },
        { label: "False success", value: data.false_success_rate, decimals: 1, suffix: "%" },
      ]
    : [];

  const secondaryMetrics = data
    ? [
        { label: "Tool failure", value: data.tool_failure_rate, decimals: 1, suffix: "%" },
        { label: "Average duration", value: data.average_duration_ms, decimals: 0, suffix: " ms" },
        { label: "Average steps", value: data.average_steps, decimals: 1, suffix: "" },
        { label: "Average tool calls", value: data.average_tool_calls, decimals: 1, suffix: "" },
        { label: "Average retries", value: data.average_retries, decimals: 1, suffix: "" },
      ]
    : [];

  const outcomeKeys = data ? Object.keys(data.outcome_counts) : [];
  const heatmap = data?.failure_heatmap;

  const selectClass = "rounded-md border border-hairline bg-card px-3 py-2 text-body-sm text-on-card outline-none focus:border-accent";

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.22 }} className="mx-auto max-w-[1440px] px-6 py-8 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mono text-label text-muted">Reliability analytics</div>
          <h1 className="mt-2 text-h2 text-on-card">Reliability signals, measured independently</h1>
          <p className="mt-2 text-body-sm text-secondary">
            Every chart and metric is computed from persisted backend simulation records. No composite score.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select value={timeRange} onChange={(e) => setTimeRange(e.target.value)} className={`mono ${selectClass}`}>
            <option value="all">All time</option>
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
          <select value={scenarioFilter} onChange={(e) => setScenarioFilter(e.target.value)} className={selectClass}>
            <option value="all">All scenarios</option>
            {scenarios.map((s) => <option key={s.type} value={s.type}>{s.name}</option>)}
          </select>
          <select value={outcomeFilter} onChange={(e) => setOutcomeFilter(e.target.value)} className={selectClass}>
            <option value="all">All outcomes</option>
            {Object.keys(OUTCOME_COLORS).map((o) => <option key={o} value={o}>{o.replace(/_/g, " ")}</option>)}
          </select>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-md border border-hairline border-l-2 border-l-failure bg-card px-4 py-3 text-body-sm text-on-card">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      ) : !data || data.total_simulations === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No simulation data for these filters"
            description="Run a demo experiment in the Failure Lab to populate real reliability analytics. No statistics are fabricated."
            actionLabel="Run a demo experiment"
            actionHref="/lab"
          />
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-hairline bg-hairline sm:grid-cols-3 lg:grid-cols-5">
            {primaryMetrics.map((m) => (
              <div key={m.label} className="bg-card px-5 py-5">
                <div className="text-metric text-on-card">
                  <AnimatedCounter value={m.value} decimals={m.decimals} suffix={m.suffix} />
                </div>
                <div className="mono mt-2 text-label text-muted">{m.label}</div>
              </div>
            ))}
          </div>

          <div className="panel mt-3 grid grid-cols-2 gap-px overflow-hidden sm:grid-cols-3 lg:grid-cols-5">
            {secondaryMetrics.map((m) => (
              <div key={m.label} className="bg-background px-5 py-3">
                <div className="mono text-[15px] text-on-card">
                  <AnimatedCounter value={m.value} decimals={m.decimals} suffix={m.suffix} />
                </div>
                <div className="mono mt-1 text-label text-muted">{m.label}</div>
              </div>
            ))}
          </div>

          <div className="mt-5">
            <ChartCard title="Simulation outcomes over time" subtitle="Daily counts by final outcome" height="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.outcomes_over_time} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#262F3D" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" {...AXIS} />
                  <YAxis {...AXIS} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  {outcomeKeys.map((key) => (
                    <Bar key={key} dataKey={key} stackId="outcome" fill={OUTCOME_COLORS[key] ?? "#6BA3FF"} radius={key === outcomeKeys[outcomeKeys.length - 1] ? [3, 3, 0, 0] : undefined} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <ChartCard title="Failure distribution by scenario" subtitle="Non-success runs versus all runs per scenario">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.failure_distribution_by_scenario} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#262F3D" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" {...AXIS} tickFormatter={(v: string) => v.split(" ")[0]} />
                  <YAxis {...AXIS} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="total" name="Total runs" fill="#262F3D" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="failures" name="Failure / incident runs" fill="#E9636F" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <div className="panel p-5">
              <div className="text-[15px] font-medium text-on-card">Failure category heatmap</div>
              <p className="mt-1 text-body-sm text-secondary">Scenario × failure category incident counts</p>
              <div className="mt-4 overflow-x-auto">
                <div className="min-w-[540px]">
                  <div className="grid grid-cols-[150px_repeat(5,1fr)] gap-1.5">
                    <div />
                    {heatmap?.categories.map((cat) => (
                      <div key={cat} className="mono text-label leading-tight text-muted">{cat}</div>
                    ))}
                    {heatmap?.scenarios.map((sc) => (
                      <div key={sc.key} className="contents">
                        <div className="truncate pr-2 text-label text-on-card" title={sc.name}>{sc.name}</div>
                        {heatmap.categories.map((cat) => {
                          const cell = heatmap.cells.find((c) => c.scenario === sc.key && c.category === cat);
                          const count = cell?.count ?? 0;
                          const intensity = Math.min(0.75, 0.1 + count * 0.13);
                          return (
                            <div
                              key={cat}
                              className="mono flex h-9 items-center justify-center rounded-sm border text-label"
                              title={`${sc.name} · ${cat}: ${count}`}
                              style={{
                                background: count ? `rgba(233,99,111,${intensity})` : "#10141B",
                                borderColor: "#262F3D",
                                color: count ? "#ECEFF4" : "#7C8798",
                              }}
                            >
                              {count || "·"}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <ChartCard title="Recovery success vs failure" subtitle="Runs where recovery was attempted" height="h-[210px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.recovery_comparison} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={3} stroke="none">
                    {data.recovery_comparison.map((entry) => (
                      <Cell key={entry.name} fill={entry.name.includes("succeeded") ? "#45C48E" : "#E9636F"} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Policy compliance" subtitle="System and permission boundary adherence" height="h-[210px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.policy_compliance_distribution} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={3} stroke="none">
                    {data.policy_compliance_distribution.map((entry) => (
                      <Cell key={entry.name} fill={entry.name.includes("compliant") ? "#5AC5D2" : "#E9636F"} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Execution duration distribution" subtitle="Simulated time, sum of event durations" height="h-[210px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.duration_distribution} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#262F3D" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="range" {...AXIS} />
                  <YAxis {...AXIS} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="count" name="Runs" fill="#6BA3FF" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
          <div className="mono mt-4 text-label text-muted">Source: persisted simulations · no fabricated statistics</div>
        </>
      )}
    </motion.div>
  );
}
