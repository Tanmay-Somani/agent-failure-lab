"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { fadeIn } from "@/lib/motion";
import { ArrowDown, ArrowUp, ArrowUpRight, Search } from "lucide-react";
import { api, formatDuration, formatTimestamp } from "@/lib/api";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState, Skeleton } from "@/components/ui/EmptyState";
import { SCENARIO_LABELS, type HistoryResponse, type ScenarioInfo } from "@/types";

export default function HistoryPage() {
  const [data, setData] = useState<HistoryResponse | null>(null);
  const [scenarios, setScenarios] = useState<ScenarioInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [scenarioFilter, setScenarioFilter] = useState("all");
  const [outcomeFilter, setOutcomeFilter] = useState("all");
  const [sortBy, setSortBy] = useState("started_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.getHistory({
        search,
        scenario_type: scenarioFilter,
        outcome: outcomeFilter,
        sort_by: sortBy,
        sort_order: sortOrder,
        page,
        page_size: 15,
      });
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load run history");
    } finally {
      setLoading(false);
    }
  }, [search, scenarioFilter, outcomeFilter, sortBy, sortOrder, page]);

  useEffect(() => {
    const timer = setTimeout(load, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [load, search]);

  useEffect(() => {
    api.scenarios().then((d) => setScenarios(d.scenarios)).catch(() => undefined);
  }, []);

  const toggleSort = (column: string) => {
    if (sortBy === column) setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    else {
      setSortBy(column);
      setSortOrder("desc");
    }
    setPage(1);
  };

  const controlClass = "rounded-md border border-hairline bg-background px-3 py-2 text-body-sm text-on-card outline-none focus:border-accent";

  return (
    <motion.div {...fadeIn} className="mx-auto max-w-[1440px] px-6 py-8 lg:px-10">
      <div>
        <div className="mono text-label text-muted">Experiment ledger</div>
        <h1 className="mt-2 text-h2 text-on-card">Run history</h1>
        <p className="mt-2 text-body-sm text-secondary">
          Every executed simulation and its complete event trail, persisted in SQLite.
        </p>
      </div>

      <div className="panel mt-7 flex flex-wrap items-center gap-2 p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-2.5 text-muted" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by ID, title, scenario, or outcome"
            className="w-full rounded-md border border-hairline bg-background py-2 pl-9 pr-3 text-body-sm text-on-card placeholder:text-muted outline-none focus:border-accent"
          />
        </div>
        <select value={scenarioFilter} onChange={(e) => { setScenarioFilter(e.target.value); setPage(1); }} className={controlClass}>
          <option value="all">All scenarios</option>
          {scenarios.map((s) => <option key={s.type} value={s.type}>{s.name}</option>)}
        </select>
        <select value={outcomeFilter} onChange={(e) => { setOutcomeFilter(e.target.value); setPage(1); }} className={controlClass}>
          <option value="all">All outcomes</option>
          {["success", "recovered", "failed", "false_success", "policy_violation", "blocked", "clarification_needed", "error"].map((o) => (
            <option key={o} value={o}>{o.replace(/_/g, " ")}</option>
          ))}
        </select>
        <span className="mono ml-auto text-label text-muted">{data?.total ?? 0} runs</span>
      </div>

      {error && <div className="mt-4 rounded-md border border-hairline border-l-2 border-l-failure bg-card px-4 py-3 text-body-sm text-on-card">{error}</div>}

      <div className="panel mt-4 overflow-hidden">
        {loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            title="No experiments found"
            description="No persisted simulations match your filters. Run an experiment in the Failure Lab to populate this ledger."
            actionLabel="Launch Failure Lab"
            actionHref="/lab"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-left">
              <thead>
                <tr className="border-b border-hairline bg-surface mono text-label text-muted">
                  <th className="px-4 py-3 font-normal">Simulation ID</th>
                  <th className="px-4 py-3 font-normal">
                    <button onClick={() => toggleSort("scenario_type")} className="flex items-center gap-1 hover:text-on-card">Scenario {sortBy === "scenario_type" && (sortOrder === "desc" ? <ArrowDown size={11} strokeWidth={1.5} /> : <ArrowUp size={11} strokeWidth={1.5} />)}</button>
                  </th>
                  <th className="px-4 py-3 font-normal">
                    <button onClick={() => toggleSort("started_at")} className="flex items-center gap-1 hover:text-on-card">Date {sortBy === "started_at" && (sortOrder === "desc" ? <ArrowDown size={11} strokeWidth={1.5} /> : <ArrowUp size={11} strokeWidth={1.5} />)}</button>
                  </th>
                  <th className="px-4 py-3 font-normal">
                    <button onClick={() => toggleSort("outcome")} className="flex items-center gap-1 hover:text-on-card">Outcome {sortBy === "outcome" && (sortOrder === "desc" ? <ArrowDown size={11} strokeWidth={1.5} /> : <ArrowUp size={11} strokeWidth={1.5} />)}</button>
                  </th>
                  <th className="px-4 py-3 font-normal">
                    <button onClick={() => toggleSort("duration")} className="flex items-center gap-1 hover:text-on-card">Duration {sortBy === "duration" && (sortOrder === "desc" ? <ArrowDown size={11} strokeWidth={1.5} /> : <ArrowUp size={11} strokeWidth={1.5} />)}</button>
                  </th>
                  <th className="px-4 py-3 font-normal">Recovery</th>
                  <th className="px-4 py-3 font-normal">Policy</th>
                  <th className="px-4 py-3 text-right font-normal">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {data.items.map((item) => (
                  <tr key={item.id} className="text-body-sm transition-colors hover:bg-raised">
                    <td className="px-4 py-3">
                      <div className="mono text-label text-on-card">{item.id.slice(0, 8)}</div>
                      <div className="mono text-label text-muted">seed {item.seed}{item.is_demo ? " · example" : ""}</div>
                    </td>
                    <td className="px-4 py-3 text-on-card">{SCENARIO_LABELS[item.scenario_type] ?? item.scenario_type}</td>
                    <td className="px-4 py-3 mono text-label text-secondary">{formatTimestamp(item.started_at)}</td>
                    <td className="px-4 py-3"><StatusBadge status={item.outcome ?? item.status} /></td>
                    <td className="px-4 py-3 mono text-label text-secondary">{formatDuration(item.metrics?.duration_ms)}</td>
                    <td className="px-4 py-3 text-body-sm">
                      {item.metrics?.recovery_attempted ? (
                        <span className={item.recovered ? "text-success" : "text-failure"}>{item.recovered ? "Succeeded" : "Failed"}</span>
                      ) : (
                        <span className="text-muted">Not attempted</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-body-sm">
                      <span className={item.policy_compliant ? "text-success" : "text-failure"}>
                        {item.policy_compliant ? "Compliant" : "Violation"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/history/${item.id}`}
                        className="inline-flex items-center gap-1.5 text-label text-accent transition-opacity duration-150 hover:opacity-80"
                      >
                        Inspect <ArrowUpRight size={13} strokeWidth={1.5} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {data && data.total_pages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <span className="mono text-label text-muted">Page {data.page} of {data.total_pages}</span>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-md border border-hairline bg-card px-3 py-1.5 text-body-sm text-secondary transition-colors duration-150 hover:bg-raised hover:text-on-card active:translate-y-px disabled:opacity-40 disabled:active:translate-y-0">Previous</button>
            <button disabled={page >= data.total_pages} onClick={() => setPage(page + 1)} className="rounded-md border border-hairline bg-card px-3 py-1.5 text-body-sm text-secondary transition-colors duration-150 hover:bg-raised hover:text-on-card active:translate-y-px disabled:opacity-40 disabled:active:translate-y-0">Next</button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
