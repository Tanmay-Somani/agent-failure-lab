"use client";

import { OUTCOME_META, type NodeStatus } from "@/types";

const TONES: Record<string, { text: string; dot: string; label: string }> = {
  pending: { text: "#7C8798", dot: "#7C8798", label: "Pending" },
  running: { text: "#6BA3FF", dot: "#6BA3FF", label: "Running" },
  success: { text: "#45C48E", dot: "#45C48E", label: "Success" },
  suspicious: { text: "#E3AF4F", dot: "#E3AF4F", label: "Suspicious" },
  failed: { text: "#E9636F", dot: "#E9636F", label: "Failed" },
  blocked: { text: "#E3AF4F", dot: "#E3AF4F", label: "Blocked" },
  info: { text: "#6BA3FF", dot: "#6BA3FF", label: "Info" },
};

export function StatusBadge({
  status,
  size = "sm",
}: {
  status: string;
  size?: "sm" | "md";
}) {
  const meta = OUTCOME_META[status];
  const style = TONES[meta?.tone ?? status] ?? TONES.info;
  const label = meta?.label ?? style.label;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm border border-hairline bg-raised ${
        size === "md" ? "px-2 py-1 text-[11px]" : "px-1.5 py-0.5 text-[10px]"
      }`}
      style={{ color: style.text }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: style.dot }} />
      {label}
    </span>
  );
}

export function statusTone(status: NodeStatus | string): { color: string; bg: string; border: string } {
  const style = TONES[status] ?? TONES.info;
  return { color: style.dot, bg: "#1E2633", border: "#262F3D" };
}
