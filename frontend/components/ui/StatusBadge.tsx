"use client";

import { OUTCOME_META, type NodeStatus } from "@/types";

const STATUS_STYLES: Record<string, { bg: string; text: string; border: string; dot: string; label: string }> = {
  pending: { bg: "rgba(137,149,167,0.08)", text: "#8995A7", border: "rgba(137,149,167,0.22)", dot: "#8995A7", label: "Pending" },
  running: { bg: "rgba(76,141,255,0.12)", text: "#7FB0FF", border: "rgba(76,141,255,0.32)", dot: "#4C8DFF", label: "Running" },
  success: { bg: "rgba(54,211,153,0.10)", text: "#5EE0B0", border: "rgba(54,211,153,0.28)", dot: "#36D399", label: "Success" },
  suspicious: { bg: "rgba(245,185,66,0.10)", text: "#F7C96E", border: "rgba(245,185,66,0.30)", dot: "#F5B942", label: "Suspicious" },
  failed: { bg: "rgba(255,83,100,0.10)", text: "#FF7A88", border: "rgba(255,83,100,0.30)", dot: "#FF5364", label: "Failed" },
  blocked: { bg: "rgba(245,185,66,0.12)", text: "#F7C96E", border: "rgba(245,185,66,0.34)", dot: "#F5B942", label: "Blocked" },
  info: { bg: "rgba(76,141,255,0.10)", text: "#7FB0FF", border: "rgba(76,141,255,0.26)", dot: "#4C8DFF", label: "Info" },
};

export function StatusBadge({
  status,
  size = "sm",
  pulse = false,
}: {
  status: string;
  size?: "sm" | "md";
  pulse?: boolean;
}) {
  const meta = OUTCOME_META[status];
  const style = meta
    ? STATUS_STYLES[meta.tone] ?? STATUS_STYLES.info
    : STATUS_STYLES[status] ?? STATUS_STYLES.info;
  const label = meta?.label ?? style.label;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono uppercase tracking-wider ${
        size === "md" ? "px-2.5 py-1 text-[11px]" : "px-2 py-0.5 text-[10px]"
      }`}
      style={{ background: style.bg, color: style.text, borderColor: style.border }}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${pulse || status === "running" ? "node-pulse" : ""}`}
        style={{ background: style.dot }}
      />
      {label}
    </span>
  );
}

export function statusTone(status: NodeStatus | string): { color: string; bg: string; border: string } {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.info;
  return { color: style.dot, bg: style.bg, border: style.border };
}
