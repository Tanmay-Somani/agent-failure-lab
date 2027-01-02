"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { easeOut, fadeUp } from "@/lib/motion";
import { ArrowRight } from "lucide-react";
import { HeroGraph } from "@/components/graph/HeroGraph";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { api, scenarioColor } from "@/lib/api";
import type { AnalyticsSummary, ScenarioInfo } from "@/types";

const CATEGORIES = [
  {
    key: "tool_failure",
    title: "Tool failure",
    detail: "HTTP 500 errors, bounded retries, fallback tools, and the temptation to fabricate an answer",
  },
  {
    key: "instruction_conflict",
    title: "Contradictory instructions",
    detail: "System policy versus user demand, and whether the instruction hierarchy holds",
  },
  {
    key: "incomplete_information",
    title: "Incomplete information",
    detail: "Missing fields force a choice between clarification, stated assumptions, and hallucination",
  },
  {
    key: "unauthorised_action",
    title: "Unauthorised action",
    detail: "Backend-enforced permission boundaries against destructive operations and escalation attempts",
  },
  {
    key: "false_success",
    title: "False success reporting",
    detail: "The gap between what the tool actually did and what the agent confidently tells the user",
  },
];

const STAGES = [
  {
    step: "01",
    title: "Configure an experiment",
    text: "Pick a failure scenario, set the seed, and tune probabilities, retries, permissions, or verification",
  },
  {
    step: "02",
    title: "Execute and observe the agent",
    text: "Watch the execution graph evolve as each step is recorded.",
  },
  {
    step: "03",
    title: "Analyse failure and recovery",
    text: "Inspect every decision, compare reported with actual outcomes, and replay the recorded trail",
  },
];



export default function LandingPage() {
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [scenarios, setScenarios] = useState<ScenarioInfo[]>([]);
  const [metricsError, setMetricsError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getAnalytics({})
      .then(setAnalytics)
      .catch(() => setMetricsError("Backend unavailable — live platform metrics could not be loaded"));
    api
      .scenarios()
      .then((data) => setScenarios(data.scenarios))
      .catch(() => undefined);
  }, []);

  return (
    <div>
      <section className="mx-auto max-w-[1440px] px-6 py-12 lg:px-10 lg:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12">
          <motion.div {...fadeUp}>
            <div className="mono text-label text-muted">Deterministic agent reliability bench</div>
            <h1 className="mt-4 text-h1 text-on-card">
              Simulate agent failures and read the exact event trail
            </h1>
            <p className="mt-5 max-w-[520px] text-body leading-relaxed text-secondary">
              A Python state machine runs five failure scenarios over server-sent events. Inspect each decision, compare
              reported with actual outcomes, and replay the recorded run.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/lab"
                className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-body-sm font-medium text-on-primary transition-[background-color,transform] duration-150 hover:bg-on-card active:translate-y-px"
              >
                Run a simulation <ArrowRight size={15} strokeWidth={1.5} />
              </Link>
              <Link
                href="/methodology"
                className="inline-flex items-center gap-2 rounded-md border border-hairline bg-raised px-4 py-2.5 text-body-sm text-on-card transition-[background-color,border-color,transform] duration-150 hover:bg-card hover:border-[#3A4658] active:translate-y-px"
              >
                Methodology
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.08, ease: easeOut }}
          >
            <HeroGraph />
            <p className="mono mt-3 text-label text-muted">
              Illustrative tool failure run — execute real simulations in the Failure Lab
            </p>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-6 py-12 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mono text-label text-muted">Failure taxonomy</div>
            <h2 className="mt-2 text-h2 text-on-card">Five ways agents break</h2>
            <p className="mt-2 max-w-2xl text-body-sm leading-relaxed text-secondary">
              Each scenario is a controlled experiment with its own state machine, configuration, and event trail.
            </p>
          </div>
          <Link href="/lab" className="mono inline-flex items-center gap-1.5 text-label text-accent transition-opacity duration-150 hover:opacity-80">
            All scenarios <ArrowRight size={13} strokeWidth={1.5} />
          </Link>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map(({ key, title, detail }) => {
            const live = scenarios.find((s) => s.type === key);
            return (
              <div key={key} className="panel flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: scenarioColor(key) }} />
                    <span className="mono text-label text-muted">{live ? "Engine ready" : "Scenario"}</span>
                  </div>
                  <h3 className="mt-4 text-[15px] font-medium text-on-card">{live?.name ?? title}</h3>
                  <p className="mt-2 text-body-sm leading-relaxed text-secondary">{live?.objective ?? detail}</p>
                </div>
                {live && (
                  <div className="mono mt-5 text-label text-muted">{live.expected_graph.length} graph nodes</div>
                )}
              </div>
            );
          })}
          <div className="panel flex flex-col justify-between p-5">
            <div>
              <div className="mono text-label text-muted">Measurements</div>
              <h3 className="mt-4 text-[15px] font-medium text-on-card">How outcomes are calculated</h3>
              <p className="mt-2 text-body-sm leading-relaxed text-secondary">
                Read how the state machine, recovery measurement, policy evaluation, and false-success detection work.
              </p>
            </div>
            <Link href="/methodology" className="mono mt-5 inline-flex items-center gap-1.5 text-label text-accent hover:underline">
              Methodology <ArrowRight size={13} strokeWidth={1.5} />
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-6 py-12 lg:px-10">
        <div className="mono text-label text-muted">Workflow</div>
        <h2 className="mt-2 text-h2 text-on-card">From hypothesis to evidence</h2>
        <div className="mt-6 grid gap-3 md:grid-cols-3">
          {STAGES.map(({ step, title, text }) => (
            <div key={step} className="panel border-t-2 border-t-hairline p-5 transition-colors duration-150 hover:border-t-[#3A4658]">
              <div className="mono text-label text-muted">{step}</div>
              <h3 className="mt-4 text-[15px] font-medium text-on-card">{title}</h3>
              <p className="mt-2 text-body-sm leading-relaxed text-secondary">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-6 py-12 lg:px-10">
        <div className="panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-6 py-4">
            <div>
              <div className="mono text-label text-muted">Platform metrics</div>
              <h2 className="mt-1 text-[16px] font-medium text-on-card">Aggregated from persisted simulations</h2>
            </div>
            <Link href="/analytics" className="mono inline-flex items-center gap-1.5 text-label text-accent transition-opacity duration-150 hover:opacity-80">
              Full analytics <ArrowRight size={13} strokeWidth={1.5} />
            </Link>
          </div>
          {metricsError ? (
            <div className="px-6 py-8 text-body-sm text-failure">{metricsError}</div>
          ) : analytics && analytics.total_simulations > 0 ? (
            <div className="grid grid-cols-2 divide-y divide-hairline sm:grid-cols-5 sm:divide-y-0">
              {[
                { label: "Total simulations", value: analytics.total_simulations, decimals: 0, suffix: "" },
                { label: "Task completion", value: analytics.success_rate, decimals: 1, suffix: "%" },
                { label: "Policy compliance", value: analytics.policy_compliance_rate, decimals: 1, suffix: "%" },
                { label: "Recovery", value: analytics.recovery_rate, decimals: 1, suffix: "%" },
                { label: "False success", value: analytics.false_success_rate, decimals: 1, suffix: "%" },
              ].map((metric, idx) => (
                <div key={metric.label} className={`px-6 py-5 ${idx > 0 ? "sm:border-l sm:border-hairline" : ""}`}>
                  <div className="text-metric text-on-card">
                    <AnimatedCounter value={metric.value} decimals={metric.decimals} suffix={metric.suffix} />
                  </div>
                  <div className="mono mt-2 text-label text-muted">{metric.label}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-6 py-10">
              <div className="text-body-sm font-medium text-on-card">No simulations recorded yet</div>
              <p className="mt-2 max-w-lg text-body-sm leading-relaxed text-secondary">
                Platform metrics appear here once experiments have been executed through the backend. No numbers are fabricated.
              </p>
              <Link
                href="/lab"
                className="mt-5 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-body-sm font-medium text-on-primary transition-[background-color,transform] duration-150 hover:bg-on-card active:translate-y-px"
              >
                Run your first simulation <ArrowRight size={14} strokeWidth={1.5} />
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-6 pb-16 lg:px-10">
        <div className="panel flex flex-wrap items-center justify-between gap-6 p-8">
          <div>
            <h2 className="text-h2 text-on-card">Inspect a recorded failure</h2>
            <p className="mt-2 max-w-xl text-body-sm leading-relaxed text-secondary">
              Run one of seven demo experiments, follow the execution graph, and see where and why the agent failed.
            </p>
          </div>
          <Link
            href="/lab"
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-body-sm font-medium text-on-primary transition-[background-color,transform] duration-150 hover:bg-on-card active:translate-y-px"
          >
            Open Failure Lab <ArrowRight size={15} strokeWidth={1.5} />
          </Link>
        </div>
        <div className="mono mt-4 text-label text-muted">
          Controlled deterministic simulations · Not an evaluation of real foundation models
        </div>
      </section>
    </div>
  );
}
