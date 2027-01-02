import type { Edge, Node } from "@xyflow/react";
import type { GraphOutlineNode, NodeStatus, NodeType, SimulationEvent } from "@/types";

export interface LabNodeData extends Record<string, unknown> {
  label: string;
  nodeType: NodeType;
  status: NodeStatus;
  eventType: string;
  durationMs: number;
  decision: string;
  explanation: string;
  events: SimulationEvent[];
  active: boolean;
  selected: boolean;
}

export type LabNode = Node<LabNodeData, NodeType>;
export type LabEdge = Edge<{ status: NodeStatus; active: boolean; label?: string }>;

const STATUS_COLOR: Record<NodeStatus, string> = {
  pending: "#7C8798",
  running: "#6BA3FF",
  success: "#45C48E",
  suspicious: "#E3AF4F",
  failed: "#E9636F",
  blocked: "#E3AF4F",
};

export function statusColor(status: NodeStatus): string {
  return STATUS_COLOR[status] ?? "#6BA3FF";
}

function computeLayout(
  order: string[],
  parents: Map<string, string | null>,
): Map<string, { x: number; y: number }> {
  const depth = new Map<string, number>();
  const byDepth = new Map<number, string[]>();

  for (const id of order) {
    const parent = parents.get(id);
    const parentDepth = parent && depth.has(parent) ? (depth.get(parent) ?? 0) + 1 : 0;
    const d = Math.min(parentDepth, 6);
    depth.set(id, d);
    const list = byDepth.get(d) ?? [];
    list.push(id);
    byDepth.set(d, list);
  }

  const positions = new Map<string, { x: number; y: number }>();
  byDepth.forEach((ids, d) => {
    const count = ids.length;
    ids.forEach((id, index) => {
      positions.set(id, {
        x: 40 + d * 285,
        y: 40 + (index - (count - 1) / 2) * 168 + 220,
      });
    });
  });
  return positions;
}

export function buildGraphFromEvents(
  events: SimulationEvent[],
  outline?: GraphOutlineNode[],
): { nodes: LabNode[]; edges: LabEdge[] } {
  const order: string[] = [];
  const parents = new Map<string, string | null>();
  const nodeMeta = new Map<string, { type: NodeType; label: string }>();
  const eventMap = new Map<string, SimulationEvent[]>();

  // Seed stable layout order from the backend-declared graph outline when present.
  for (const item of outline ?? []) {
    if (!order.includes(item.id)) order.push(item.id);
    parents.set(item.id, item.parent || null);
    nodeMeta.set(item.id, { type: item.type, label: item.label });
  }

  const latestSeq = events.length ? events[events.length - 1].sequence_number : 0;

  for (const event of events) {
    if (!order.includes(event.node_id)) order.push(event.node_id);
    if (!parents.has(event.node_id) || parents.get(event.node_id) == null) {
      parents.set(event.node_id, event.parent_node_id);
    }
    if (!nodeMeta.has(event.node_id)) {
      nodeMeta.set(event.node_id, { type: event.node_type, label: event.node_label || event.node_id });
    }
    const list = eventMap.get(event.node_id) ?? [];
    list.push(event);
    eventMap.set(event.node_id, list);
  }

  const positions = computeLayout(order, parents);
  const nodes: LabNode[] = order.map((id) => {
    const nodeEvents = eventMap.get(id) ?? [];
    const latest = nodeEvents[nodeEvents.length - 1];
    const meta = nodeMeta.get(id) ?? { type: "reasoning" as NodeType, label: id };
    return {
      id,
      type: meta.type,
      position: positions.get(id) ?? { x: 40, y: 40 },
      draggable: false,
      data: {
        label: meta.label,
        nodeType: meta.type,
        status: latest?.status ?? "pending",
        eventType: latest?.event_type ?? "",
        durationMs: latest?.duration_ms ?? 0,
        decision: latest?.decision ?? "",
        explanation: latest?.explanation ?? "",
        events: nodeEvents,
        active: latest ? latest.sequence_number >= latestSeq - 1 : false,
        selected: false,
      },
    };
  });

  const edgeMap = new Map<string, LabEdge>();
  for (const event of events) {
    const parent = event.parent_node_id;
    if (!parent || parent === event.node_id) continue;
    if (!order.includes(parent)) continue;
    const id = `edge:${parent}->${event.node_id}`;
    edgeMap.set(id, {
      id,
      source: parent,
      target: event.node_id,
      type: "smoothstep",
      animated: event.sequence_number >= latestSeq - 1 || event.status === "running",
      style: {
        stroke: statusColor(event.status),
        strokeWidth: event.sequence_number >= latestSeq - 1 ? 2.4 : 1.5,
        opacity: event.sequence_number >= latestSeq - 1 ? 0.95 : 0.55,
      },
      label: event.event_type === "retry" ? `retry ${(event.input as { attempt?: number })?.attempt ?? ""}` : undefined,
      labelStyle: { fill: "#A3AEBE", fontSize: 10, fontFamily: "Geist Mono, ui-monospace, monospace" },
      labelBgStyle: { fill: "#10141B", fillOpacity: 0.92 },
      data: { status: event.status, active: event.sequence_number >= latestSeq - 1 },
    });
  }

  return { nodes, edges: Array.from(edgeMap.values()) };
}
