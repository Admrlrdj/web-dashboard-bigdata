import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-1.5 rounded-md font-medium select-none",
    "transition-[background-color,border-color,color,transform] duration-150 ease-out",
    "enabled:active:motion-safe:scale-[0.96]",
    "disabled:opacity-45",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--border-focus)]",
    "[-webkit-tap-highlight-color:transparent]",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--accent-solid)] text-[var(--accent-fg)] border border-transparent hover:bg-[var(--accent-hover)] font-semibold",
        secondary:
          "bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:bg-[var(--bg-hover)]",
        subtle:
          "bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]",
        ghost:
          "bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]",
      },
      size: {
        xs: "min-h-7 px-2 text-xs",
        sm: "min-h-8 px-2.5 text-xs",
        md: "min-h-9 px-3.5 text-xs sm:text-sm",
        icon: "h-8 w-8 p-0",
        touch: "min-h-11 min-w-11 px-3 text-xs",
      },
    },
    defaultVariants: {
      variant: "secondary",
      size: "sm",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);
Button.displayName = "Button";
