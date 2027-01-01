"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import {
  Bot,
  BrainCircuit,
  CheckCircle2,
  FileInput,
  Flag,
  RotateCcw,
  ShieldCheck,
  Terminal,
  XOctagon,
} from "lucide-react";
import type { LabNode } from "@/lib/graph";
import { statusTone } from "@/components/ui/StatusBadge";
import type { NodeType } from "@/types";

const TYPE_META: Record<NodeType, { icon: typeof Bot; category: string }> = {
  input: { icon: FileInput, category: "INPUT" },
  planner: { icon: Bot, category: "PLANNER" },
  reasoning: { icon: BrainCircuit, category: "REASONING" },
  tool: { icon: Terminal, category: "TOOL" },
  policy_check: { icon: ShieldCheck, category: "POLICY CHECK" },
  validation: { icon: CheckCircle2, category: "VALIDATION" },
  recovery: { icon: RotateCcw, category: "RECOVERY" },
  output: { icon: Flag, category: "OUTPUT" },
  failure: { icon: XOctagon, category: "FAILURE" },
};

export function AgentNode({ data, selected }: NodeProps<LabNode>) {
  const meta = TYPE_META[data.nodeType] ?? TYPE_META.reasoning;
  const Icon = meta.icon;
  const tone = statusTone(data.status);
  const isRunning = data.status === "running";
  const isSelected = selected || data.selected;

  return (
    <div
      className={`group relative w-[224px] rounded-xl border bg-card/95 px-3.5 py-3 transition-all duration-200 ${
        isRunning ? "node-running" : ""
      }`}
      style={{
        borderColor: isSelected ? "#4C8DFF" : tone.border,
        boxShadow: isSelected
          ? "0 0 0 1px rgba(76,141,255,0.45), 0 10px 30px rgba(76,141,255,0.16)"
          : isRunning
            ? undefined
            : `0 6px 22px rgba(0,0,0,0.32)`,
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{ background: tone.color, width: 7, height: 7, border: "2px solid #080A0F" }}
      />
      <div className="flex items-start gap-2.5">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
          style={{ background: tone.bg, borderColor: tone.border, color: tone.color }}
        >
          <Icon size={15} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <span className="mono text-[9px] uppercase tracking-[0.12em] text-text-secondary">{meta.category}</span>
            <span
              className={`h-1.5 w-1.5 rounded-full ${isRunning ? "node-pulse" : ""}`}
              style={{ background: tone.color }}
            />
          </div>
          <div className="mt-0.5 truncate text-[12.5px] font-medium text-text-primary" title={data.label}>
            {data.label}
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span className="mono truncate text-[10px] text-text-secondary">{data.eventType || "awaiting event"}</span>
            {data.durationMs > 0 && <span className="mono text-[10px] text-text-secondary/80">{data.durationMs}ms</span>}
          </div>
        </div>
      </div>
      <Handle
        type="source"
        position={Position.Right}
        style={{ background: tone.color, width: 7, height: 7, border: "2px solid #080A0F" }}
      />
    </div>
  );
}

export const nodeTypes = {
  input: AgentNode,
  planner: AgentNode,
  reasoning: AgentNode,
  tool: AgentNode,
  policy_check: AgentNode,
  validation: AgentNode,
  recovery: AgentNode,
  output: AgentNode,
  failure: AgentNode,
};
