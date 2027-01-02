"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  secondaryActionLabel,
  secondaryActionHref,
}: {
  icon?: unknown;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  secondaryActionHref?: string;
}) {
  const buttonClass =
    "mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-body-sm font-medium text-on-primary transition-colors hover:bg-on-card";

  return (
    <div className="panel flex flex-col items-start px-8 py-12">
      <h3 className="text-h3 text-on-card">{title}</h3>
      <p className="mt-2 max-w-lg text-body-sm leading-relaxed text-secondary">{description}</p>
      {actionLabel && actionHref && (
        <Link href={actionHref} className={buttonClass}>
          {actionLabel} <ArrowRight size={14} strokeWidth={1.5} />
        </Link>
      )}
      {actionLabel && onAction && (
        <button onClick={onAction} className={buttonClass}>
          {actionLabel} <ArrowRight size={14} strokeWidth={1.5} />
        </button>
      )}
      {secondaryActionLabel && secondaryActionHref && (
        <Link href={secondaryActionHref} className="mono mt-4 text-label text-accent hover:underline">
          {secondaryActionLabel}
        </Link>
      )}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-raised ${className}`} />;
}
