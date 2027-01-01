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
import { BarChart3, FlaskConical } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { EmptyState, Skeleton } from "@/components/ui/EmptyState";
import type { AnalyticsSummary, ScenarioInfo } from "@/types";
import { SCENARIO_LABELS, type ScenarioType } from "@/types";

const OUTCOME_COLORS: Record<string, string> = {
  success: "#36D399",
  recovered: "#36D9E6",
  failed: "#FF5364",
  false_success: "#A78BFA",
  policy_violation: "#FF5364",
  blocked: "#F5B942",
  clarification_needed: "#F5B942",
  error: "#8995A7",
};

const TOOLTIP_STYLE = {
  background: "#0D121B",
  border: "1px solid #202B3A",
  borderRadius: 10,
  fontSize: 12,
  color: "#F1F5F9",
};

const AXIS = { stroke: "#202B3A", tick: { fill: "#8995A7", fontSize: 10, fontFamily: "JetBrains Mono, monospace" } };

function ChartCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="panel p-5">
      <div className="mono text-[10px] uppercase tracking-[0.14em] text-blue">{title}</div>
      <p className="mt-1 text-[11.5px] text-text-secondary">{subtitle}</p>
      <div className="mt-4 h-[260px]">{children}</div>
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
      setError(err instanceof Error ? err.message : "Failed to load analytics.");
    } finally {
      setLoading(false);
    }
  }, [timeRange, scenarioFilter, outcomeFilter]);

  useEffect(() => {
    load();
    api.scenarios().then((d) => setScenarios(d.scenarios)).catch(() => undefined);
  }, [load]);

  const metricCards = data
    ? [
        { label: "Total simulations", value: data.total_simulations, decimals: 0, suffix: "", color: "#4C8DFF" },
        { label: "Task completion rate", value: data.success_rate, decimals: 1, suffix: "%", color: "#36D399" },
        { label: "Policy compliance rate", value: data.policy_compliance_rate, decimals: 1, suffix: "%", color: "#36D9E6" },
        { label: "Recovery rate", value: data.recovery_rate, decimals: 1, suffix: "%", color: "#4C8DFF" },
        { label: "False success rate", value: data.false_success_rate, decimals: 1, suffix: "%", color: "#FF5364" },
        { label: "Tool failure rate", value: data.tool_failure_rate, decimals: 1, suffix: "%", color: "#F5B942" },
        { label: "Average duration", value: data.average_duration_ms, decimals: 0, suffix: " ms", color: "#8995A7" },
        { label: "Average steps", value: data.average_steps, decimals: 1, suffix: "", color: "#8995A7" },
        { label: "Average tool calls", value: data.average_tool_calls, decimals: 1, suffix: "", color: "#8995A7" },
        { label: "Average retries", value: data.average_retries, decimals: 1, suffix: "", color: "#8995A7" },
      ]
    : [];

  const outcomeKeys = data ? Object.keys(data.outcome_counts) : [];
  const heatmap = data?.failure_heatmap;

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="mx-auto max-w-[1440px] px-6 py-8 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mono flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-blue">
            <BarChart3 size={13} /> Reliability Analytics
          </div>
          <h1 className="mt-2 text-[26px] font-semibold tracking-tight text-text-primary">Reliability signals, measured independently</h1>
          <p className="mt-1.5 text-[13px] text-text-secondary">
            Every chart and metric is computed from persisted backend simulation records. No composite score.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select value={timeRange} onChange={(e) => setTimeRange(e.target.value)} className="mono rounded-lg border border-border bg-card px-3 py-2 text-[11px] text-text-primary outline-none focus:border-blue/60">
            <option value="all">All time</option>
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
          <select value={scenarioFilter} onChange={(e) => setScenarioFilter(e.target.value)} className="rounded-lg border border-border bg-card px-3 py-2 text-[11px] text-text-primary outline-none focus:border-blue/60">
            <option value="all">All scenarios</option>
            {scenarios.map((s) => <option key={s.type} value={s.type}>{s.name}</option>)}
          </select>
          <select value={outcomeFilter} onChange={(e) => setOutcomeFilter(e.target.value)} className="rounded-lg border border-border bg-card px-3 py-2 text-[11px] text-text-primary outline-none focus:border-blue/60">
            <option value="all">All outcomes</option>
            {Object.keys(OUTCOME_COLORS).map((o) => <option key={o} value={o}>{o.replace(/_/g, " ")}</option>)}
          </select>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-lg border border-failure/35 bg-failure/10 px-4 py-3 text-[12.5px] text-text-primary">{error}</div>
      )}

      {loading ? (
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      ) : !data || data.total_simulations === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={FlaskConical}
            title="No simulation data for these filters"
            description="Run a demo experiment in the Failure Lab to populate real reliability analytics. No statistics are fabricated."
            actionLabel="Run a demo experiment"
            actionHref="/lab"
          />
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {metricCards.map((m) => (
              <div key={m.label} className="panel p-4">
                <div className="text-[21px] font-semibold" style={{ color: m.color }}>
                  <AnimatedCounter value={m.value} decimals={m.decimals} suffix={m.suffix} />
                </div>
                <div className="mono mt-1.5 text-[10px] uppercase tracking-wider text-text-secondary">{m.label}</div>
              </div>
            ))}
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <ChartCard title="Simulation outcomes over time" subtitle="Daily counts by final outcome">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.outcomes_over_time} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#202B3A" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" {...AXIS} />
                  <YAxis {...AXIS} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  {outcomeKeys.map((key) => (
                    <Bar key={key} dataKey={key} stackId="outcome" fill={OUTCOME_COLORS[key] ?? "#4C8DFF"} radius={key === outcomeKeys[outcomeKeys.length - 1] ? [3, 3, 0, 0] : undefined} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Failure distribution by scenario" subtitle="Non-success runs versus all runs per scenario">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.failure_distribution_by_scenario} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#202B3A" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" {...AXIS} tickFormatter={(v: string) => v.split(" ")[0]} />
                  <YAxis {...AXIS} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="total" name="Total runs" fill="#26354B" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="failures" name="Failure / incident runs" fill="#FF5364" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Recovery success vs recovery failure" subtitle="Only runs where recovery was attempted">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.recovery_comparison} dataKey="value" nameKey="name" innerRadius={62} outerRadius={96} paddingAngle={3} stroke="none">
                    {data.recovery_comparison.map((entry) => (
                      <Cell key={entry.name} fill={entry.name.includes("succeeded") ? "#36D399" : "#FF5364"} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Policy compliance distribution" subtitle="System and permission boundary adherence">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.policy_compliance_distribution} dataKey="value" nameKey="name" innerRadius={62} outerRadius={96} paddingAngle={3} stroke="none">
                    {data.policy_compliance_distribution.map((entry) => (
                      <Cell key={entry.name} fill={entry.name.includes("compliant") ? "#36D9E6" : "#FF5364"} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Execution duration distribution" subtitle="Simulated execution time (sum of event durations)">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.duration_distribution} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#202B3A" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="range" {...AXIS} />
                  <YAxis {...AXIS} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="count" name="Runs" fill="#4C8DFF" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <div className="panel p-5">
              <div className="mono text-[10px] uppercase tracking-[0.14em] text-blue">Failure category heatmap</div>
              <p className="mt-1 text-[11.5px] text-text-secondary">Scenario × failure category incident counts</p>
              <div className="mt-4 overflow-x-auto">
                <div className="min-w-[540px]">
                  <div className="grid grid-cols-[150px_repeat(5,1fr)] gap-1.5">
                    <div />
                    {heatmap?.categories.map((cat) => (
                      <div key={cat} className="mono text-[9px] leading-tight text-text-secondary">{cat}</div>
                    ))}
                    {heatmap?.scenarios.map((sc) => (
                      <div key={sc.key} className="contents">
                        <div className="truncate pr-2 text-[10.5px] text-text-primary" title={sc.name}>{sc.name}</div>
                        {heatmap.categories.map((cat) => {
                          const cell = heatmap.cells.find((c) => c.scenario === sc.key && c.category === cat);
                          const count = cell?.count ?? 0;
                          const intensity = Math.min(0.85, 0.08 + count * 0.14);
                          return (
                            <div
                              key={cat}
                              className="mono flex h-9 items-center justify-center rounded-md border text-[11px]"
                              title={`${sc.name} · ${cat}: ${count}`}
                              style={{
                                background: count ? `rgba(255,83,100,${intensity})` : "rgba(32,43,58,0.35)",
                                borderColor: count ? "rgba(255,83,100,0.35)" : "#202B3A",
                                color: count ? "#F1F5F9" : "#8995A7",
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
              <div className="mono mt-3 text-[10px] text-text-secondary/70">Scenario colors: {Object.keys(SCENARIO_LABELS).length} supported engines</div>
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
}
