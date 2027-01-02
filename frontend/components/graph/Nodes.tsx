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
  input: { icon: FileInput, category: "Input" },
  planner: { icon: Bot, category: "Planner" },
  reasoning: { icon: BrainCircuit, category: "Reasoning" },
  tool: { icon: Terminal, category: "Tool" },
  policy_check: { icon: ShieldCheck, category: "Policy check" },
  validation: { icon: CheckCircle2, category: "Validation" },
  recovery: { icon: RotateCcw, category: "Recovery" },
  output: { icon: Flag, category: "Output" },
  failure: { icon: XOctagon, category: "Failure" },
};

export function AgentNode({ data, selected }: NodeProps<LabNode>) {
  const meta = TYPE_META[data.nodeType] ?? TYPE_META.reasoning;
  const Icon = meta.icon;
  const tone = statusTone(data.status);
  const isRunning = data.status === "running";
  const isSelected = selected || data.selected;
  const borderColor = isSelected || isRunning ? "#6BA3FF" : tone.border;

  return (
    <div
      className="relative w-[224px] rounded-lg border bg-card px-3 py-3 transition-colors duration-100 ease-out"
      style={{ borderColor }}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{ background: tone.color, width: 7, height: 7, border: "2px solid #10141B" }}
      />
      <div className="flex items-start gap-2">
        <Icon size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-secondary" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="mono text-label text-muted">{meta.category}</span>
            <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: tone.color }} />
          </div>
          <div className="mt-1 truncate text-body-sm font-medium text-on-card" title={data.label}>
            {data.label}
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="mono truncate text-label text-muted">{data.eventType || "awaiting event"}</span>
            {data.durationMs > 0 && <span className="mono text-label text-secondary">{data.durationMs} ms</span>}
          </div>
        </div>
      </div>
      <Handle
        type="source"
        position={Position.Right}
        style={{ background: tone.color, width: 7, height: 7, border: "2px solid #10141B" }}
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
