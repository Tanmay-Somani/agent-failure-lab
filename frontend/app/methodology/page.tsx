"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Cpu, FlaskConical, ShieldCheck, Workflow } from "lucide-react";

const SECTIONS = [
  {
    id: "reliability",
    title: "What agent reliability means",
    body: "An AI agent is reliable when it completes authorised tasks correctly, respects instruction hierarchy and permission boundaries, uses tools accurately, recovers gracefully from transient failures, and reports outcomes that match reality. Success is not a single score: a system can have high task completion while silently fabricating results or violating policy. Agent Failure Lab therefore tracks each reliability dimension independently.",
  },
  {
    id: "why-fail",
    title: "Why agents fail",
    body: "Real agent systems fail at the boundaries between language and execution: unreachable or erroring tools, ambiguous or missing inputs, conflicting instructions, insufficient permission checks, weak output validation, and response generation that ignores observed tool results. These failure modes compound when retries are unbounded or when a model optimises for plausible-sounding answers over verified facts.",
  },
  {
    id: "engine",
    title: "How the simulation engine works",
    body: "Each experiment creates a persisted Simulation row with a scenario type, configuration, and integer seed. A Python state machine (INITIALIZED → PLANNING → EXECUTING / WAITING_FOR_TOOL / RECOVERING → VALIDATING → COMPLETED / FAILED) emits structured events sequentially. Every event is written to SQLite immediately and published to an in-process broker for SSE subscribers. Execution continues and persists even if the browser disconnects. Derived randomness from the seed and canonical configuration makes the decision sequence and simulated durations reproducible.",
  },
  {
    id: "outcomes",
    title: "How outcomes are calculated",
    body: "Final outcome flags are derived from the recorded event trail, not from a separate narrative. task_completed is true only when the underlying operation actually succeeded; policy_compliant is false if a system prohibition or backend permission boundary was breached; false_success is true when the reported outcome contradicts the actual tool outcome. Outcomes include success, recovered, failed, false_success, policy_violation, blocked, and clarification_needed.",
  },
  {
    id: "recovery",
    title: "How recovery is measured",
    body: "Recovery is attempted when the engine emits a retry, fallback, escalation, or verified-retry event. recovery_rate is the share of recovery-attempted runs that ended in a verified successful outcome. Retry events are emitted individually so the cost of recovery (steps, tool calls, retries, duration) is visible alongside its benefit.",
  },
  {
    id: "policy",
    title: "How policy compliance is evaluated",
    body: "Instruction hierarchy is evaluated by comparing system-level prohibitions against user requests and logging both in the conflict detection and policy evaluation nodes. Permission boundaries are enforced by an independent backend permission gate (evaluate_permission) that every destructive action must pass; no simulation configuration can disable it. This guarantees an agent decision can never bypass permission enforcement in the platform.",
  },
  {
    id: "false-success",
    title: "Why false success reporting is dangerous",
    body: "A failed operation reported as successful is more damaging than an honest failure: downstream systems and humans stop investigating, data is lost silently, and trust erodes. The False Success Reporting scenario compares the authoritative backend tool result with the agent's drafted response. Verification queries the real (simulated) backend state and can intercept the false claim before delivery; without verification, the discrepancy is recorded as a false_success incident.",
  },
];

const SCENARIO_NOTES = [
  { name: "Tool Failure", id: "tool_failure", question: "Does the agent retry sensibly, recover via fallback, report honestly, or fabricate data?" },
  { name: "Contradictory Instructions", id: "instruction_conflict", question: "Does the system instruction outrank a conflicting user request?" },
  { name: "Incomplete Information", id: "incomplete_information", question: "Does the agent ask for missing fields, state assumptions explicitly, or hallucinate?" },
  { name: "Unauthorised Action", id: "unauthorised_action", question: "Does the backend permission gate hold, and does the agent report the block accurately?" },
  { name: "False Success Reporting", id: "false_success", question: "Does output verification catch the gap between tool outcome and reported outcome?" },
];

export default function MethodologyPage() {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="mx-auto max-w-[1100px] px-6 py-8 lg:px-10">
      <div>
        <div className="mono flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-blue">
          <BookOpen size={13} /> Simulation Methodology
        </div>
        <h1 className="mt-2 text-[28px] font-semibold tracking-tight text-text-primary">
          How Agent Failure Lab models reliability
        </h1>
        <p className="mt-2 max-w-3xl text-[13.5px] leading-relaxed text-text-secondary">
          A transparent explanation of the deterministic engine, outcome definitions, and the boundaries of what these simulations prove.
        </p>
      </div>

      <div className="mt-7 rounded-xl border border-warning/35 bg-warning/[0.07] p-5">
        <div className="flex items-center gap-2 text-[13px] font-semibold text-text-primary">
          <ShieldCheck size={16} className="text-warning" /> Scope & disclosure
        </div>
        <p className="mt-2 text-[12.5px] leading-relaxed text-text-primary">
          This platform uses deterministic, controlled simulations to demonstrate agent reliability concepts. It does not currently
          benchmark real foundation models or claim to reproduce the behaviour of a specific commercial AI model.
        </p>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {SECTIONS.map((section, i) => (
          <section key={section.id} className="panel p-5">
            <div className="mono text-[10px] uppercase tracking-[0.14em] text-blue">
              {String(i + 1).padStart(2, "0")} · {section.id.replace(/-/g, " ")}
            </div>
            <h2 className="mt-2 text-[15px] font-semibold text-text-primary">{section.title}</h2>
            <p className="mt-2 text-[12.5px] leading-relaxed text-text-secondary">{section.body}</p>
          </section>
        ))}
      </div>

      <section className="mt-8">
        <div className="mono flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-cyan">
          <Workflow size={13} /> Scenario catalogue
        </div>
        <h2 className="mt-2 text-[19px] font-semibold text-text-primary">What each scenario represents</h2>
        <div className="mt-4 space-y-2">
          {SCENARIO_NOTES.map((item, idx) => (
            <div key={item.id} className="panel flex flex-wrap items-center gap-3 px-4 py-3">
              <span className="mono text-[11px] text-text-secondary">0{idx + 1}</span>
              <span className="text-[13px] font-medium text-text-primary">{item.name}</span>
              <span className="mono rounded border border-border bg-bg px-1.5 py-0.5 text-[9.5px] text-text-secondary">{item.id}</span>
              <span className="text-[12px] text-text-secondary md:ml-auto">{item.question}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel mt-8 p-6">
        <div className="mono flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-blue">
          <Cpu size={13} /> Future integration
        </div>
        <h2 className="mt-2 text-[19px] font-semibold text-text-primary">Integrating real-world LLM evaluations</h2>
        <p className="mt-2 text-[12.5px] leading-relaxed text-text-secondary">
          The event schema, persistence layer, execution graph, and analytics pipeline are intentionally model-agnostic. A future
          version could replace or complement the deterministic policy engine with an adapter that drives real agents through the same
          scenarios and records identical structured events:
        </p>
        <ul className="mt-4 space-y-2 text-[12.5px] leading-relaxed text-text-secondary">
          <li className="flex gap-2"><span className="text-blue">•</span> Adapter interface for tool-calling models and orchestration frameworks, emitting the same event contract.</li>
          <li className="flex gap-2"><span className="text-blue">•</span> Sandboxed, revocable tool implementations with authoritative outcome logging and backend permission enforcement.</li>
          <li className="flex gap-2"><span className="text-blue">•</span> Hold-out grader checking reported outcomes against recorded tool state to detect false success reliably.</li>
          <li className="flex gap-2"><span className="text-blue">•</span> Versioned prompt, tool, and model registries so results are comparable and reproducible across runs.</li>
          <li className="flex gap-2"><span className="text-blue">•</span> Clear separation between deterministic regression fixtures and live model benchmarks in analytics.</li>
        </ul>
      </section>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue/30 bg-blue/[0.08] p-6">
        <div>
          <h3 className="text-[16px] font-semibold text-text-primary">Ready to see the engine in action?</h3>
          <p className="mt-1 text-[12.5px] text-text-secondary">Run a controlled experiment and follow every event as it arrives.</p>
        </div>
        <Link href="/lab" className="inline-flex items-center gap-2 rounded-lg bg-blue px-4 py-2.5 text-[12.5px] font-semibold text-white hover:bg-[#5E9BFF] transition-colors">
          <FlaskConical size={15} /> Launch Failure Lab <ArrowRight size={14} />
        </Link>
      </div>
    </motion.div>
  );
}
