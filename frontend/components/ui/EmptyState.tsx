"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  secondaryActionLabel,
  secondaryActionHref,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  secondaryActionHref?: string;
}) {
  return (
    <div className="panel flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-blue/25 bg-blue/10 text-blue">
        <Icon size={24} />
      </div>
      <h3 className="text-lg font-medium text-text-primary">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-text-secondary">{description}</p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="mt-6 inline-flex items-center gap-2 rounded-lg border border-blue/40 bg-blue/15 px-4 py-2 text-sm font-medium text-text-primary hover:bg-blue/25 transition-colors"
        >
          {actionLabel} <ArrowRight size={15} />
        </Link>
      )}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-6 inline-flex items-center gap-2 rounded-lg border border-blue/40 bg-blue/15 px-4 py-2 text-sm font-medium text-text-primary hover:bg-blue/25 transition-colors"
        >
          {actionLabel} <ArrowRight size={15} />
        </button>
      )}
      {secondaryActionLabel && secondaryActionHref && (
        <Link
          href={secondaryActionHref}
          className="mono mt-4 text-[11px] text-text-secondary hover:text-text-primary"
        >
          {secondaryActionLabel}
        </Link>
      )}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-border/60 ${className}`} />;
}
