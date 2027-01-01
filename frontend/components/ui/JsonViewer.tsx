"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Copy, Check } from "lucide-react";

function JsonNode({ value, depth = 0 }: { value: unknown; depth?: number }) {
  const [open, setOpen] = useState(depth < 2);
  if (value === null || value === undefined) {
    return <span className="text-text-secondary">null</span>;
  }
  if (typeof value === "string") return <span className="text-success">&quot;{value}&quot;</span>;
  if (typeof value === "number") return <span className="text-cyan">{value}</span>;
  if (typeof value === "boolean") return <span className="text-warning">{String(value)}</span>;

  if (Array.isArray(value)) {
    return (
      <span>
        <button onClick={() => setOpen(!open)} className="inline-flex items-center gap-0.5 text-text-secondary hover:text-text-primary">
          {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}[{value.length}]
        </button>
        {open && (
          <span className="block pl-3 border-l border-border/60 ml-1">
            {value.map((item, i) => (
              <div key={i}>
                <JsonNode value={item} depth={depth + 1} />
                {i < value.length - 1 && <span className="text-text-secondary">,</span>}
              </div>
            ))}
          </span>
        )}
      </span>
    );
  }

  const entries = Object.entries(value as Record<string, unknown>);
  return (
    <span>
      <button onClick={() => setOpen(!open)} className="inline-flex items-center gap-0.5 text-text-secondary hover:text-text-primary">
        {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}{"{"}{entries.length}{"}"}
      </button>
      {open && (
        <span className="block pl-3 border-l border-border/60 ml-1">
          {entries.map(([key, item], i) => (
            <div key={key} className="leading-relaxed">
              <span className="text-blue">&quot;{key}&quot;</span>
              <span className="text-text-secondary">: </span>
              <JsonNode value={item} depth={depth + 1} />
              {i < entries.length - 1 && <span className="text-text-secondary">,</span>}
            </div>
          ))}
        </span>
      )}
    </span>
  );
}

export function JsonViewer({ data, compact = false }: { data: unknown; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard unavailable.
    }
  };
  return (
    <div className={`relative rounded-lg border border-border bg-bg-secondary/90 ${compact ? "p-2.5" : "p-3"}`}>
      <button
        onClick={copy}
        title="Copy JSON"
        className="absolute right-2 top-2 rounded p-1 text-text-secondary hover:bg-border/60 hover:text-text-primary transition-colors"
      >
        {copied ? <Check size={13} className="text-success" /> : <Copy size={13} />}
      </button>
      <pre className="mono overflow-x-auto pr-7 text-[11px] leading-relaxed text-text-primary">
        <JsonNode value={data} />
      </pre>
    </div>
  );
}
