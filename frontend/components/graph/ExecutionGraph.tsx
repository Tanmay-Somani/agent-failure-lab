"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type NodeMouseHandler,
} from "@xyflow/react";
import { Maximize2 } from "lucide-react";
import { buildGraphFromEvents, statusColor, type LabEdge, type LabNode } from "@/lib/graph";
import { nodeTypes } from "./Nodes";
import type { GraphOutlineNode, NodeStatus, SimulationEvent } from "@/types";

function GraphInner({
  events,
  outline,
  selectedNodeId,
  onSelectNode,
}: {
  events: SimulationEvent[];
  outline?: GraphOutlineNode[];
  selectedNodeId: string | null;
  onSelectNode: (id: string | null) => void;
}) {
  const { fitView } = useReactFlow();
  const { nodes, edges } = useMemo(() => buildGraphFromEvents(events, outline), [events, outline]);
  const lastFitCount = useRef(-1);

  const decoratedNodes: LabNode[] = useMemo(
    () => nodes.map((n) => ({ ...n, data: { ...n.data, selected: n.id === selectedNodeId } })),
    [nodes, selectedNodeId],
  );

  useEffect(() => {
    if (nodes.length > 0 && nodes.length !== lastFitCount.current) {
      lastFitCount.current = nodes.length;
      const timer = setTimeout(() => fitView({ padding: 0.22, duration: 450, maxZoom: 1.05 }), 60);
      return () => clearTimeout(timer);
    }
  }, [nodes.length, fitView]);

  const handleNodeClick: NodeMouseHandler<LabNode> = useCallback(
    (_event, node) => onSelectNode(node.id),
    [onSelectNode],
  );

  return (
    <div className="relative h-full w-full">
      <ReactFlow<LabNode, LabEdge>
        nodes={decoratedNodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={handleNodeClick}
        onPaneClick={() => onSelectNode(null)}
        fitView
        fitViewOptions={{ padding: 0.22, maxZoom: 1.05 }}
        minZoom={0.35}
        maxZoom={1.6}
        proOptions={{ hideAttribution: true }}
        nodesConnectable={false}
        elementsSelectable
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="#202B3A" />
        <Controls showInteractive={false} position="bottom-left" />
        <MiniMap
          position="bottom-right"
          pannable
          zoomable
          nodeColor={(node) => statusColor((node.data as LabNode["data"]).status)}
          maskColor="rgba(8,10,15,0.72)"
          style={{ width: 132, height: 84 }}
        />
      </ReactFlow>
      <button
        onClick={() => fitView({ padding: 0.22, duration: 500 })}
        title="Fit graph to screen"
        className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-lg border border-border bg-card/90 px-2.5 py-1.5 text-[11px] text-text-secondary hover:text-text-primary transition-colors"
      >
        <Maximize2 size={13} /> Fit
      </button>
    </div>
  );
}

const LEGEND: Array<{ label: string; status: NodeStatus }> = [
  { label: "Running", status: "running" },
  { label: "Success", status: "success" },
  { label: "Suspicious", status: "suspicious" },
  { label: "Failed", status: "failed" },
  { label: "Blocked", status: "blocked" },
];

export function ExecutionGraph({
  events,
  outline,
  selectedNodeId,
  onSelectNode,
}: {
  events: SimulationEvent[];
  outline?: GraphOutlineNode[];
  selectedNodeId: string | null;
  onSelectNode: (id: string | null) => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b border-border/70 px-4 py-2">
        <span className="mono text-[10px] uppercase tracking-[0.14em] text-text-secondary">Execution Graph</span>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          {LEGEND.map(({ label, status }) => (
            <span key={status} className="flex items-center gap-1.5 text-[10px] text-text-secondary">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: statusColor(status) }} />
              {label}
            </span>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1">
        <ReactFlowProvider>
          <GraphInner events={events} outline={outline} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        </ReactFlowProvider>
      </div>
    </div>
  );
}
