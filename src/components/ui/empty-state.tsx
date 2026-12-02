import * as React from "react";
import { Button } from "./button";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div
      role="status"
      className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/60 p-6"
    >
      <p className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
        {title}
      </p>
      <p className="text-sm text-[var(--text-secondary)] max-w-[60ch] text-pretty">
        {description}
      </p>
      {actionLabel && onAction ? (
        <Button variant="primary" size="sm" onClick={onAction} className="mt-1">
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

interface LoadingStateProps {
  label: string;
}

export function LoadingState({ label }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 space-y-4"
    >
      <p className="text-sm font-medium text-[var(--text-secondary)]">{label}</p>
      <div className="space-y-2.5" aria-hidden="true">
        <div className="h-3 w-3/4 rounded bg-[var(--bg-subtle)]" />
        <div className="h-3 w-1/2 rounded bg-[var(--bg-subtle)]" />
        <div className="h-28 w-full rounded-lg bg-[var(--bg-subtle)]" />
      </div>
    </div>
  );
}
