import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-mono font-medium whitespace-nowrap tabular-nums",
  {
    variants: {
      tone: {
        neutral:
          "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]",
        accent:
          "bg-[var(--accent-soft)] text-[var(--accent-text)] border-[var(--accent-border)]",
        positive:
          "bg-[var(--sentiment-pos-soft)] text-[var(--sentiment-pos-text)] border-[var(--sentiment-pos)]/35",
        negative:
          "bg-[var(--sentiment-neg-soft)] text-[var(--sentiment-neg-text)] border-[var(--sentiment-neg)]/35",
        verified:
          "bg-[var(--verified-soft)] text-[var(--verified-text)] border-[var(--verified-solid)]/35",
        warning:
          "bg-[var(--warn-soft)] text-[var(--warn-text)] border-[var(--warn-solid)]/35",
      },
    },
    defaultVariants: {
      tone: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
