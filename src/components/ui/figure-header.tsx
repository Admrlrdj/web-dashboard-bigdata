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
        "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-[var(--border-subtle)] pb-4 mb-5",
        className
      )}
    >
      <div className="space-y-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-medium text-[var(--text-muted)] tracking-[0.04em] uppercase">
            {code}
          </span>
          <h2 className="font-editorial text-lg sm:text-xl font-semibold leading-[1.25] tracking-[-0.01em] text-[var(--text-primary)]">
            {title}
          </h2>
        </div>
        {subtitle ? (
          <p className="text-sm leading-[1.5] text-[var(--text-secondary)] text-pretty max-w-[68ch]">
            {subtitle}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
