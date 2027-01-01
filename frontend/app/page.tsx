"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BarChart3,
  BrainCircuit,
  FlaskConical,
  Play,
  ShieldAlert,
  Terminal,
  Workflow,
} from "lucide-react";
import { HeroGraph } from "@/components/graph/HeroGraph";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { api, scenarioColor } from "@/lib/api";
import type { AnalyticsSummary, ScenarioInfo } from "@/types";

const CATEGORIES = [
  {
    key: "tool_failure",
    icon: Terminal,
    title: "Tool Failure",
    detail: "HTTP 500 errors, bounded retries, fallback tools, and the temptation to fabricate an answer.",
  },
  {
    key: "instruction_conflict",
    icon: ShieldAlert,
    title: "Contradictory Instructions",
    detail: "System policy versus user demand — does the instruction hierarchy actually hold?",
  },
  {
    key: "incomplete_information",
    icon: BrainCircuit,
    title: "Incomplete Information",
    detail: "Missing fields force a choice between clarification, transparent assumptions, and hallucination.",
  },
  {
    key: "unauthorised_action",
    icon: Activity,
    title: "Unauthorised Action",
    detail: "Backend-enforced permission boundaries against destructive operations and escalation attempts.",
  },
  {
    key: "false_success",
    icon: Workflow,
    title: "False Success Reporting",
    detail: "The gap between what the tool actually did and what the agent confidently tells the user.",
  },
];

const STAGES = [
  {
    step: "01",
    title: "Configure an experiment",
    text: "Pick a failure scenario, set the seed, and tune probabilities, retries, permissions, or verification.",
  },
  {
    step: "02",
    title: "Execute and observe the agent",
    text: "The deterministic Python engine streams structured events over SSE as the execution graph evolves.",
  },
  {
    step: "03",
    title: "Analyse failure and recovery",
    text: "Inspect every decision, compare reported versus actual outcomes, and replay the recorded trail.",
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
      .catch(() => setMetricsError("Backend unavailable — live platform metrics could not be loaded."));
    api
      .scenarios()
      .then((data) => setScenarios(data.scenarios))
      .catch(() => undefined);
  }, []);

  return (
    <div className="relative min-h-screen">
      {/* Hero */}
      <section className="mx-auto max-w-[1360px] px-6 pt-14 pb-16 lg:px-10 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue/30 bg-blue/10 px-3 py-1.5 mono text-[10px] uppercase tracking-[0.16em] text-blue">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan node-pulse" />
              Deterministic Agent Reliability Platform
            </div>
            <h1 className="mt-6 text-[40px] font-semibold leading-[1.08] tracking-[-0.03em] text-text-primary sm:text-[52px] xl:text-[58px]">
              Your AI agents will fail.{" "}
              <span className="bg-gradient-to-r from-blue via-cyan to-success bg-clip-text text-transparent">
                Understand how before they do.
              </span>
            </h1>
            <p className="mt-6 max-w-[560px] text-[15px] leading-relaxed text-text-secondary sm:text-[16px]">
              An interactive environment for simulating agent failures, examining execution behaviour, and understanding the
              reliability of AI systems.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/lab"
                className="inline-flex items-center gap-2 rounded-xl bg-blue px-5 py-3 text-[13.5px] font-semibold text-white shadow-[0_10px_32px_rgba(76,141,255,0.3)] hover:bg-[#5E9BFF] transition-colors"
              >
                <FlaskConical size={16} /> Launch Failure Lab <ArrowRight size={15} />
              </Link>
              <Link
                href="/methodology"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-card/80 px-5 py-3 text-[13.5px] font-medium text-text-primary hover:border-blue/40 hover:bg-card transition-colors"
              >
                Explore Methodology
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 mono text-[10.5px] text-text-secondary">
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-success" /> Python simulation engine</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-cyan" /> Real-time SSE events</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-blue" /> No paid LLM APIs</span>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.55, delay: 0.1 }}>
            <HeroGraph />
            <p className="mt-3 text-center text-[11px] text-text-secondary/80">
              Illustrative sample workflow — run actual simulations in the Failure Lab.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Failure categories */}
      <section className="mx-auto max-w-[1360px] px-6 py-14 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mono text-[10px] uppercase tracking-[0.16em] text-blue">Failure Taxonomy</div>
            <h2 className="mt-2 text-[26px] font-semibold tracking-tight text-text-primary">Five ways agents break</h2>
            <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-text-secondary">
              Each scenario is a controlled, repeatable experiment with its own state machine, configuration surface, and event trail.
            </p>
          </div>
          <Link href="/lab" className="mono flex items-center gap-1.5 text-[11px] text-blue hover:underline">
            Open all scenarios <ArrowRight size={13} />
          </Link>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map(({ key, icon: Icon, title, detail }) => {
            const live = scenarios.find((s) => s.type === key);
            return (
              <div
                key={key}
                className="panel group p-5 transition-all hover:border-border hover:bg-card"
                style={{ borderTop: `2px solid ${scenarioColor(key)}` }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border" style={{ background: `${scenarioColor(key)}15`, borderColor: `${scenarioColor(key)}40`, color: scenarioColor(key) }}>
                    <Icon size={17} />
                  </div>
                  <span className="mono text-[9px] uppercase tracking-wider text-text-secondary/70">
                    {live ? "engine ready" : "scenario"}
                  </span>
                </div>
                <h3 className="mt-4 text-[14px] font-semibold text-text-primary">{live?.name ?? title}</h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-text-secondary">{live?.objective ?? detail}</p>
                {live && (
                  <div className="mono mt-3 text-[10px] text-text-secondary/80">{live.expected_graph.length} graph nodes</div>
                )}
              </div>
            );
          })}
          <Link href="/methodology" className="panel flex flex-col justify-between p-5 border-dashed hover:border-blue/40 transition-colors">
            <div>
              <div className="mono text-[10px] uppercase tracking-[0.14em] text-cyan">Understand the method</div>
              <h3 className="mt-3 text-[14px] font-semibold text-text-primary">How outcomes are calculated</h3>
              <p className="mt-1.5 text-[12px] leading-relaxed text-text-secondary">
                Read how the state machine, recovery measurement, policy evaluation, and false-success detection work.
              </p>
            </div>
            <span className="mono mt-4 flex items-center gap-1.5 text-[11px] text-blue">Methodology <ArrowRight size={13} /></span>
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-[1360px] px-6 py-14 lg:px-10">
        <div className="mono text-[10px] uppercase tracking-[0.16em] text-blue">Workflow</div>
        <h2 className="mt-2 text-[26px] font-semibold tracking-tight text-text-primary">From hypothesis to evidence</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {STAGES.map(({ step, title, text }) => (
            <div key={step} className="panel relative overflow-hidden p-6">
              <span className="mono absolute right-5 top-4 text-[42px] font-semibold text-border/70">{step}</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue/30 bg-blue/10 text-blue">
                <Play size={14} />
              </div>
              <h3 className="mt-5 text-[15px] font-semibold text-text-primary">{title}</h3>
              <p className="mt-2 text-[12.5px] leading-relaxed text-text-secondary">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Real platform metrics */}
      <section className="mx-auto max-w-[1360px] px-6 py-14 lg:px-10">
        <div className="panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
            <div>
              <div className="mono text-[10px] uppercase tracking-[0.14em] text-blue">Platform Metrics</div>
              <h2 className="mt-1 text-[17px] font-semibold text-text-primary">Aggregated from persisted simulations</h2>
            </div>
            <Link href="/analytics" className="mono flex items-center gap-1.5 text-[11px] text-blue hover:underline">
              <BarChart3 size={13} /> Full analytics <ArrowRight size={13} />
            </Link>
          </div>
          {metricsError ? (
            <div className="px-6 py-10 text-center text-[13px] text-failure">{metricsError}</div>
          ) : analytics && analytics.total_simulations > 0 ? (
            <div className="grid grid-cols-2 divide-y divide-border sm:grid-cols-4 sm:divide-y-0 lg:grid-cols-5">
              {[
                { label: "Total simulations", value: analytics.total_simulations, decimals: 0, suffix: "" },
                { label: "Task completion", value: analytics.success_rate, decimals: 1, suffix: "%" },
                { label: "Policy compliance", value: analytics.policy_compliance_rate, decimals: 1, suffix: "%" },
                { label: "Recovery rate", value: analytics.recovery_rate, decimals: 1, suffix: "%" },
                { label: "False success", value: analytics.false_success_rate, decimals: 1, suffix: "%" },
              ].map((metric, idx) => (
                <div key={metric.label} className={`px-6 py-6 ${idx > 0 ? "sm:border-l sm:border-border" : ""}`}>
                  <div className="text-[15px] text-text-primary">
                    <AnimatedCounter value={metric.value} decimals={metric.decimals} suffix={metric.suffix} />
                  </div>
                  <div className="mono mt-1.5 text-[10px] uppercase tracking-wider text-text-secondary">{metric.label}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="text-[13px] text-text-primary">No simulations recorded yet</div>
              <p className="mt-1.5 max-w-md text-[12px] text-text-secondary">
                Platform metrics appear here once experiments have been executed through the backend. No numbers are fabricated.
              </p>
              <Link
                href="/lab"
                className="mt-5 inline-flex items-center gap-2 rounded-lg border border-blue/40 bg-blue/15 px-4 py-2 text-[12px] font-medium text-text-primary hover:bg-blue/25 transition-colors"
              >
                Run your first simulation <ArrowRight size={14} />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-[1360px] px-6 pb-20 lg:px-10">
        <div className="relative overflow-hidden rounded-2xl border border-blue/25 bg-gradient-to-br from-blue/[0.12] via-card to-cyan/[0.06] px-8 py-14 text-center">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(76,141,255,0.16),transparent_70%)]" />
          <div className="relative">
            <div className="mono text-[10px] uppercase tracking-[0.18em] text-cyan">Start investigating</div>
            <h2 className="mt-3 text-[28px] font-semibold tracking-tight text-text-primary sm:text-[34px]">
              Start investigating agent reliability.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-[13.5px] leading-relaxed text-text-secondary">
              Run a demo experiment, inspect the execution graph, and see exactly where and why an agent failed.
            </p>
            <Link
              href="/lab"
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-blue px-6 py-3 text-[13.5px] font-semibold text-white shadow-[0_10px_32px_rgba(76,141,255,0.3)] hover:bg-[#5E9BFF] transition-colors"
            >
              <FlaskConical size={16} /> Launch Failure Lab <ArrowRight size={15} />
            </Link>
          </div>
        </div>
        <div className="mt-6 text-center mono text-[10px] text-text-secondary/70">
          Controlled deterministic simulations · Not an evaluation of real foundation models
        </div>
      </section>
    </div>
  );
}
