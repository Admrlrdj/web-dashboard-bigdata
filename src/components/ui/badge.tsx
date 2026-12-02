import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap tabular-nums",
  {
    variants: {
      tone: {
        neutral:
          "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]",
        positive:
          "bg-[var(--sentiment-pos-soft)] text-[var(--sentiment-pos-text)] border-[var(--accent-border)]",
        negative:
          "bg-[var(--sentiment-neg-soft)] text-[var(--sentiment-neg-text)] border-[var(--sentiment-neg)]/30",
        verified:
          "bg-[var(--verified-soft)] text-[var(--verified-text)] border-[var(--verified-solid)]/30",
        warning:
          "bg-[var(--warn-soft)] text-[var(--warn-text)] border-[var(--warn-solid)]/30",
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
