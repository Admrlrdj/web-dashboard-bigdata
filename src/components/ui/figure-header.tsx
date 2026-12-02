import * as React from "react";
import { cn } from "@/lib/utils";

interface FigureHeaderProps {
  code: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function FigureHeader({
  code,
  title,
  subtitle,
  actions,
  className,
}: FigureHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border-subtle)] pb-2.5 mb-3.5",
        className
      )}
    >
      <div className="space-y-0.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--accent-text)]">
            {code}
          </span>
          <h2 className="text-sm sm:text-[15px] font-semibold leading-[1.3] tracking-[-0.01em] text-[var(--text-primary)]">
            {title}
          </h2>
        </div>
        {subtitle ? (
          <p className="text-xs leading-[1.45] text-[var(--text-muted)] text-pretty max-w-[76ch]">
            {subtitle}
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
