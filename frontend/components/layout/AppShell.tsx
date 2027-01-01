"use client";

import { useBackendHealth } from "@/hooks/useBackendHealth";
import { Sidebar } from "./Sidebar";
import { AlertTriangle, X } from "lucide-react";
import { useState } from "react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const health = useBackendHealth();
  const [dismissed, setDismissed] = useState(false);

  return (
    <div className="relative z-10 flex min-h-screen flex-col lg:flex-row">
      <Sidebar health={health} />
      <div className="flex min-w-0 flex-1 flex-col">
        {!health.online && !health.loading && !dismissed && (
          <div className="flex items-center justify-between gap-3 border-b border-failure/30 bg-failure/10 px-5 py-2.5 text-xs text-text-primary">
            <div className="flex items-center gap-2">
              <AlertTriangle size={15} className="text-failure" />
              <span>
                Backend unavailable —{" "}
                {health.message ?? "check that the FastAPI service is running and NEXT_PUBLIC_API_URL is configured."}
              </span>
            </div>
            <button onClick={() => setDismissed(true)} className="text-text-secondary hover:text-text-primary">
              <X size={14} />
            </button>
          </div>
        )}
        <main className="relative min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
