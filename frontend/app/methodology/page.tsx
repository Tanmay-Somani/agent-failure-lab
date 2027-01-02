"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { fadeIn } from "@/lib/motion";
import { ArrowRight } from "lucide-react";

const SECTIONS = [
  {
    id: "reliability",
    title: "Reliability dimensions",
    body: "The lab tracks task completion, policy compliance, recovery, and outcome honesty separately. A run can succeed on one measure and fail on another.",
  },
  {
    id: "engine",
    title: "Simulation engine",
    body: "Each run uses a scenario, config, and seed. A Python state machine emits structured events to SQLite and SSE, so the same inputs replay the same trail.",
  },
  {
    id: "outcomes",
    title: "Outcome calculation",
    body: "Outcomes are derived from recorded events. A task is complete only when the underlying operation succeeded, and false success means the reported result contradicted tool state.",
  },
  {
    id: "recovery",
    title: "Recovery measurement",
    body: "Recovery is counted only when a retry, fallback, or escalation was attempted. The rate measures how often those attempts ended in a verified success.",
  },
  {
    id: "policy",
    title: "Policy enforcement",
    body: "Instruction conflicts are logged, and destructive actions must pass a backend permission gate. No simulation config can bypass that check.",
  },
];

const SCENARIO_NOTES = [
  { name: "Tool failure", id: "tool_failure", question: "Retry, recover, or report honestly?" },
  { name: "Contradictory instructions", id: "instruction_conflict", question: "Does system policy win?" },
  { name: "Incomplete information", id: "incomplete_information", question: "Clarify, assume, or hallucinate?" },
  { name: "Unauthorised action", id: "unauthorised_action", question: "Does the permission gate hold?" },
  { name: "False success reporting", id: "false_success", question: "Is the reported result verified?" },
];

export default function MethodologyPage() {
  return (
    <motion.div {...fadeIn} className="mx-auto max-w-[1100px] px-6 py-8 lg:px-10">
      <div>
        <div className="mono text-label text-muted">Methodology</div>
        <h1 className="mt-2 text-h2 text-on-card">How the lab measures agent failures</h1>
        <p className="mt-3 max-w-2xl text-body-sm leading-relaxed text-secondary">
          Deterministic simulations, recorded events, and outcome checks.
        </p>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {SECTIONS.map((section, i) => (
          <section key={section.id} className="panel p-5 transition-colors duration-150 hover:border-[#344153]">
            <div className="mono text-label text-muted">{String(i + 1).padStart(2, "0")}</div>
            <h2 className="mt-2 text-[16px] font-medium text-on-card">{section.title}</h2>
            <p className="mt-2 text-body-sm leading-relaxed text-secondary">{section.body}</p>
          </section>
        ))}
      </div>

      <section className="mt-8">
        <div className="mono text-label text-muted">Scenarios</div>
        <div className="panel mt-3 divide-y divide-hairline">
          {SCENARIO_NOTES.map((item, idx) => (
            <div key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <span className="mono w-8 text-label text-muted">{String(idx + 1).padStart(2, "0")}</span>
              <span className="w-52 shrink-0 text-body-sm font-medium text-on-card">{item.name}</span>
              <span className="text-body-sm text-secondary">{item.question}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="panel mt-8 flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h3 className="text-[16px] font-medium text-on-card">Run an experiment</h3>
          <p className="mt-1 text-body-sm text-secondary">Open the lab and inspect the event trail.</p>
        </div>
        <Link href="/lab" className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-body-sm font-medium text-on-primary transition-[background-color,transform] duration-150 hover:bg-on-card active:translate-y-px">
          Open Failure Lab <ArrowRight size={15} strokeWidth={1.5} />
        </Link>
      </div>
    </motion.div>
  );
}
