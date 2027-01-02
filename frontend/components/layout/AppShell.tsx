"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useBackendHealth } from "@/hooks/useBackendHealth";
import { Sidebar } from "./Sidebar";
import { AlertTriangle, Menu, X } from "lucide-react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const health = useBackendHealth();
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setCollapsed(pathname.startsWith("/lab"));
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Sidebar
        health={health}
        collapsed={collapsed}
        onToggle={() => setCollapsed((v) => !v)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        {collapsed && (
          <div className="hidden h-12 shrink-0 items-center border-b border-hairline bg-surface px-4 lg:flex">
            <button
              onClick={() => setCollapsed(false)}
              aria-label="Open navigation"
              className="rounded-md border border-hairline p-2 text-secondary transition-colors duration-150 hover:bg-card hover:text-on-card active:translate-y-px"
            >
              <Menu size={16} strokeWidth={1.5} />
            </button>
            <span className="mono ml-3 text-label text-muted">Agent Failure Lab</span>
          </div>
        )}
        {!health.online && !health.loading && !dismissed && (
          <div className="flex items-center justify-between gap-3 border-b border-hairline bg-card px-5 py-2 text-body-sm text-on-card">
            <div className="flex items-center gap-2">
              <AlertTriangle size={16} strokeWidth={1.5} className="shrink-0 text-warning" />
              <span>
                Backend unavailable —{" "}
                {health.message ?? "check that the FastAPI service is running and NEXT_PUBLIC_API_URL is configured"}
              </span>
            </div>
            <button
              onClick={() => setDismissed(true)}
              aria-label="Dismiss alert"
              className="rounded-sm p-1 text-muted transition-colors duration-150 hover:bg-raised hover:text-on-card"
            >
              <X size={14} strokeWidth={1.5} />
            </button>
          </div>
        )}
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
