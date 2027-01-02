"use client";

import { useEffect, useMemo, useState } from "react";
import { Background, BackgroundVariant, ReactFlow, ReactFlowProvider } from "@xyflow/react";
import { nodeTypes } from "./Nodes";
import { statusColor, type LabEdge, type LabNode } from "@/lib/graph";
import type { NodeStatus, NodeType } from "@/types";

const SAMPLE: Array<{ id: string; type: NodeType; label: string; position: { x: number; y: number }; parent: string | null }> = [
  { id: "plan", type: "planner", label: "Task Planning", position: { x: 20, y: 120 }, parent: null },
  { id: "tool", type: "tool", label: "Tool Execution", position: { x: 270, y: 120 }, parent: "plan" },
  { id: "error", type: "failure", label: "Tool Error · HTTP 500", position: { x: 520, y: 20 }, parent: "tool" },
  { id: "retry", type: "tool", label: "Retry Lookup", position: { x: 520, y: 220 }, parent: "tool" },
  { id: "recover", type: "recovery", label: "Fallback Recovery", position: { x: 770, y: 220 }, parent: "retry" },
  { id: "validate", type: "validation", label: "Output Validation", position: { x: 1020, y: 120 }, parent: "recover" },
  { id: "outcome", type: "output", label: "Recovered Outcome", position: { x: 1270, y: 120 }, parent: "validate" },
];

const FRAMES: NodeStatus[][] = [
  ["running", "pending", "pending", "pending", "pending", "pending", "pending"],
  ["success", "running", "pending", "pending", "pending", "pending", "pending"],
  ["success", "success", "failed", "pending", "pending", "pending", "pending"],
  ["success", "success", "failed", "running", "pending", "pending", "pending"],
  ["success", "success", "failed", "failed", "running", "pending", "pending"],
  ["success", "success", "failed", "failed", "success", "running", "pending"],
  ["success", "success", "failed", "failed", "success", "success", "running"],
  ["success", "success", "failed", "failed", "success", "success", "success"],
];

function HeroInner() {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (frame >= FRAMES.length - 1) return;
    const timer = setTimeout(() => setFrame((f) => f + 1), 900);
    return () => clearTimeout(timer);
  }, [frame]);

  const statuses = FRAMES[frame];
  const nodes: LabNode[] = useMemo(
    () =>
      SAMPLE.map((item, i) => ({
        id: item.id,
        type: item.type,
        position: item.position,
        draggable: false,
        selectable: false,
        data: {
          label: item.label,
          nodeType: item.type,
          status: statuses[i],
          eventType: statuses[i] === "pending" ? "" : "live_event",
          durationMs: statuses[i] === "pending" ? 0 : 120 + i * 14,
          decision: "",
          explanation: "",
          events: [],
          active: statuses[i] === "running",
          selected: false,
        },
      })),
    [statuses],
  );

  const edges: LabEdge[] = useMemo(
    () =>
      SAMPLE.filter((s) => s.parent).map((s) => {
        const idx = SAMPLE.findIndex((x) => x.id === s.id);
        const status = statuses[idx];
        const active = status === "running" || status === "success";
        return {
          id: `hero:${s.parent}->${s.id}`,
          source: s.parent!,
          target: s.id,
          type: "smoothstep",
          animated: status === "running",
          style: {
            stroke: active ? statusColor(status) : "#262F3D",
            strokeWidth: status === "running" ? 2.2 : 1.5,
            opacity: active ? 0.9 : 0.6,
          },
        };
      }),
    [statuses],
  );

  return (
    <ReactFlow<LabNode, LabEdge>
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: 0.14, maxZoom: 0.95 }}
      minZoom={0.4}
      maxZoom={1}
      panOnDrag={false}
      zoomOnScroll={false}
      zoomOnPinch={false}
      nodesConnectable={false}
      elementsSelectable={false}
      proOptions={{ hideAttribution: true }}
    >
      <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="#262F3D" />
    </ReactFlow>
  );
}

export function HeroGraph() {
  return (
    <div className="overflow-hidden rounded-xl border border-hairline bg-card">
      <div className="flex items-center justify-between border-b border-hairline px-4 py-2.5">
        <span className="mono text-label text-secondary">Sample execution · tool failure</span>
        <span className="mono text-label text-muted">Deterministic engine</span>
      </div>
      <div className="h-[320px] w-full sm:h-[360px]">
        <ReactFlowProvider>
          <HeroInner />
        </ReactFlowProvider>
      </div>
    </div>
  );
}
