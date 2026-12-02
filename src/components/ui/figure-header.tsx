import * as React from "react";
import { cn } from "@/lib/utils";

interface FigureHeaderProps {
  code: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  techMeta?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function FigureHeader({
  code,
  title,
  subtitle,
  techMeta,
  actions,
  className,
}: FigureHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between border-b border-[var(--border-subtle)] pb-2.5 mb-3.5",
        className
      )}
    >
      <div className="space-y-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--accent-text)]">
            {code}
          </span>
          <h2 className="text-sm sm:text-[15px] font-semibold leading-[1.3] tracking-[-0.01em] text-[var(--text-primary)]">
            {title}
          </h2>
        </div>
        {subtitle ? (
          <p className="text-xs leading-[1.5] text-[var(--text-secondary)] text-pretty max-w-[78ch]">
            {subtitle}
          </p>
        ) : null}
        {techMeta ? (
          <p className="font-mono text-[10px] leading-[1.4] text-[var(--text-muted)] tabular-nums">
            {techMeta}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
