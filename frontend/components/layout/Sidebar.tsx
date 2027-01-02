"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BarChart3, BookOpen, FlaskConical, History, LayoutDashboard, Menu, X } from "lucide-react";
import { useState } from "react";
import type { BackendHealth } from "@/hooks/useBackendHealth";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/lab", label: "Failure Lab", icon: FlaskConical },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/history", label: "Run history", icon: History },
  { href: "/methodology", label: "Methodology", icon: BookOpen },
];

export function Sidebar({ health }: { health: BackendHealth }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const content = (
    <div className="flex h-full flex-col">
      <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 px-5 py-6">
        <Activity size={18} strokeWidth={1.5} className="shrink-0 text-on-card" />
        <div>
          <div className="text-[14px] font-medium text-on-card">Agent Failure Lab</div>
          <div className="mono text-label text-muted">Reliability console</div>
        </div>
      </Link>

      <div className="mx-4 h-px bg-hairline" />

      <nav className="mt-6 flex-1 space-y-1 px-3" aria-label="Main navigation">
        <div className="mono px-3 pb-2 text-label text-muted">Workspace</div>
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              aria-current={active ? "page" : undefined}
              className={`flex h-9 items-center gap-3 rounded-md px-3 text-body-sm transition-colors ${
                active
                  ? "bg-raised font-medium text-on-card"
                  : "text-secondary hover:bg-card hover:text-on-card"
              }`}
            >
              <Icon size={16} strokeWidth={1.5} className={active ? "text-on-card" : "text-secondary"} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4">
        <div className="rounded-md border border-hairline bg-card px-3 py-3">
          <div className="mono text-label text-muted">Backend</div>
          <div
            className={`mt-1 text-body-sm ${
              health.loading ? "text-secondary" : health.online ? "text-success" : "text-failure"
            }`}
          >
            {health.loading ? "Checking" : health.online ? "Online" : "Offline"}
          </div>
          <div className="mono mt-1 text-label text-muted">
            {health.online ? `SQLite · v${health.version}` : health.message ?? "API unreachable"}
          </div>
        </div>
        <div className="mono mt-3 px-1 text-label text-muted">Deterministic engine · no LLM API</div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="relative z-20 hidden w-[248px] shrink-0 border-r border-hairline bg-surface lg:block">
        <div className="sticky top-0 h-screen">{content}</div>
      </aside>

      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-hairline bg-surface px-4 lg:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <Activity size={16} strokeWidth={1.5} className="text-on-card" />
          <span className="text-body-sm font-medium text-on-card">Agent Failure Lab</span>
        </Link>
        <div className="flex items-center gap-3">
          <span className={`mono text-label ${health.online ? "text-success" : "text-failure"}`}>
            {health.online ? "Online" : "Offline"}
          </span>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            className="rounded-md border border-hairline p-2 text-secondary"
          >
            {mobileOpen ? <X size={16} strokeWidth={1.5} /> : <Menu size={16} strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="fixed inset-x-0 bottom-0 top-14 z-40 bg-surface lg:hidden">
          {content}
        </div>
      )}
    </>
  );
}
