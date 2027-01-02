"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Copy, Check } from "lucide-react";

function JsonNode({ value, depth = 0 }: { value: unknown; depth?: number }) {
  const [open, setOpen] = useState(depth < 2);
  if (value === null || value === undefined) {
    return <span className="text-muted">null</span>;
  }
  if (typeof value === "string") return <span className="text-success">&quot;{value}&quot;</span>;
  if (typeof value === "number") return <span className="text-teal">{value}</span>;
  if (typeof value === "boolean") return <span className="text-warning">{String(value)}</span>;

  if (Array.isArray(value)) {
    return (
      <span>
        <button onClick={() => setOpen(!open)} className="inline-flex items-center gap-0.5 text-muted hover:text-on-card">
          {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}[{value.length}]
        </button>
        {open && (
          <span className="ml-1 block border-l border-hairline pl-3">
            {value.map((item, i) => (
              <div key={i}>
                <JsonNode value={item} depth={depth + 1} />
                {i < value.length - 1 && <span className="text-muted">,</span>}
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
      <button onClick={() => setOpen(!open)} className="inline-flex items-center gap-0.5 text-muted hover:text-on-card">
        {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}{"{"}{entries.length}{"}"}
      </button>
      {open && (
        <span className="ml-1 block border-l border-hairline pl-3">
          {entries.map(([key, item], i) => (
            <div key={key} className="leading-relaxed">
              <span className="text-accent">&quot;{key}&quot;</span>
              <span className="text-muted">: </span>
              <JsonNode value={item} depth={depth + 1} />
              {i < entries.length - 1 && <span className="text-muted">,</span>}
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
    <div className={`relative rounded-md border border-hairline bg-background ${compact ? "p-2.5" : "p-3"}`}>
      <button
        onClick={copy}
        title="Copy JSON"
        className="absolute right-2 top-2 rounded-sm p-1 text-muted transition-colors hover:bg-raised hover:text-on-card"
      >
        {copied ? <Check size={13} strokeWidth={1.5} className="text-success" /> : <Copy size={13} strokeWidth={1.5} />}
      </button>
      <pre className="mono overflow-x-auto pr-7 text-label leading-relaxed text-on-card">
        <JsonNode value={data} />
      </pre>
    </div>
  );
}
