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
      className="flex flex-col items-start gap-2.5 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/70 p-5"
    >
      <p className="text-sm font-semibold text-[var(--text-primary)]">
        {title}
      </p>
      <p className="text-xs text-[var(--text-secondary)] max-w-[60ch] text-pretty">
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
      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3"
    >
      <p className="font-mono text-xs text-[var(--text-secondary)]">{label}</p>
      <div className="space-y-2" aria-hidden="true">
        <div className="h-2.5 w-3/4 rounded bg-[var(--bg-subtle)]" />
        <div className="h-2.5 w-1/2 rounded bg-[var(--bg-subtle)]" />
        <div className="h-24 w-full rounded bg-[var(--bg-subtle)]" />
      </div>
    </div>
  );
}
