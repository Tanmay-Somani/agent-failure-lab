"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BarChart3, BookOpen, FlaskConical, History, LayoutDashboard, Menu, X, Radio } from "lucide-react";
import { useState } from "react";
import type { BackendHealth } from "@/hooks/useBackendHealth";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/lab", label: "Failure Lab", icon: FlaskConical },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/history", label: "Run History", icon: History },
  { href: "/methodology", label: "Methodology", icon: BookOpen },
];

export function Sidebar({ health }: { health: BackendHealth }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const content = (
    <div className="flex h-full flex-col">
      <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 px-5 py-6">
        <div className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-blue/40 bg-gradient-to-br from-blue/25 to-cyan/10 shadow-glow">
          <Activity size={18} className="text-blue" />
          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-cyan" />
        </div>
        <div>
          <div className="text-[14px] font-semibold tracking-tight text-text-primary">Agent Failure Lab</div>
          <div className="mono text-[10px] uppercase tracking-[0.14em] text-text-secondary">Reliability Console</div>
        </div>
      </Link>

      <div className="mx-4 h-px bg-border/80" />

      <nav className="mt-5 flex-1 space-y-1 px-3">
        <div className="mono px-2 pb-2 text-[10px] uppercase tracking-[0.16em] text-text-secondary/70">Workspace</div>
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all ${
                active
                  ? "bg-blue/10 text-text-primary border border-blue/25"
                  : "border border-transparent text-text-secondary hover:bg-border/40 hover:text-text-primary"
              }`}
            >
              {active && <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r bg-blue" />}
              <Icon size={16} className={active ? "text-blue" : "text-text-secondary group-hover:text-text-primary"} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4">
        <div
          className={`rounded-xl border p-3.5 ${
            health.online ? "border-success/25 bg-success/[0.05]" : "border-failure/30 bg-failure/[0.06]"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="mono text-[10px] uppercase tracking-[0.14em] text-text-secondary">Backend</span>
            <span className="flex items-center gap-1.5">
              <Radio size={12} className={health.online ? "text-success" : "text-failure"} />
              <span className={`mono text-[11px] font-medium ${health.online ? "text-success" : "text-failure"}`}>
                {health.loading ? "CHECKING" : health.online ? "ONLINE" : "OFFLINE"}
              </span>
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-[11px] text-text-secondary">
            <span className={`h-1.5 w-1.5 rounded-full ${health.online ? "bg-success node-pulse" : "bg-failure"}`} />
            {health.online ? `SQLite connected · v${health.version}` : health.message ?? "Unable to reach API"}
          </div>
        </div>
        <div className="mt-3 px-1 mono text-[10px] text-text-secondary/60">
          Deterministic simulations · No LLM API
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="relative z-20 hidden w-[248px] shrink-0 border-r border-border bg-bg-secondary/85 backdrop-blur-xl lg:block">
        <div className="sticky top-0 h-screen">{content}</div>
      </aside>

      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-bg-secondary/95 px-4 backdrop-blur-xl lg:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <Activity size={18} className="text-blue" />
          <span className="text-sm font-semibold">Agent Failure Lab</span>
        </Link>
        <div className="flex items-center gap-3">
          <span className={`h-2 w-2 rounded-full ${health.online ? "bg-success" : "bg-failure"}`} title="Backend status" />
          <button onClick={() => setMobileOpen(!mobileOpen)} className="rounded-lg border border-border p-2 text-text-secondary">
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="fixed inset-x-0 top-14 bottom-0 z-40 bg-bg/95 backdrop-blur-xl lg:hidden">
          {content}
        </div>
      )}
    </>
  );
}
