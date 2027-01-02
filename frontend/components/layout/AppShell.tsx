"use client";

import { useBackendHealth } from "@/hooks/useBackendHealth";
import { Sidebar } from "./Sidebar";
import { AlertTriangle, X } from "lucide-react";
import { useState } from "react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const health = useBackendHealth();
  const [dismissed, setDismissed] = useState(false);

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Sidebar health={health} />
      <div className="flex min-w-0 flex-1 flex-col">
        {!health.online && !health.loading && !dismissed && (
          <div className="flex items-center justify-between gap-3 border-b border-hairline bg-card px-5 py-2 text-body-sm text-on-card">
            <div className="flex items-center gap-2">
              <AlertTriangle size={16} strokeWidth={1.5} className="shrink-0 text-warning" />
              <span>
                Backend unavailable —{" "}
                {health.message ?? "check that the FastAPI service is running and NEXT_PUBLIC_API_URL is configured"}
              </span>
            </div>
            <button onClick={() => setDismissed(true)} aria-label="Dismiss alert" className="text-muted hover:text-on-card">
              <X size={14} strokeWidth={1.5} />
            </button>
          </div>
        )}
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
