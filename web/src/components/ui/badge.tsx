import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        default: "border-accent-soft/30 bg-accent-tint text-accent-soft",
        warm: "border-accent-warm/30 bg-accent-warm-surface text-accent-warm",
        neutral: "border-border bg-surface-subtle text-muted-foreground",
        sympy:
          "border-[var(--status-sympy-border)] bg-[var(--status-sympy-bg)] text-[var(--status-sympy)]",
        ai: "border-[var(--status-ai-border)] bg-[var(--status-ai-bg)] text-[var(--status-ai)]",
        numeric:
          "border-[var(--status-numeric-border)] bg-[var(--status-numeric-bg)] text-[var(--status-numeric)]",
        error:
          "border-[var(--status-error-border)] bg-[var(--status-error-bg)] text-[var(--status-error)]",
        unknown:
          "border-[var(--status-unknown-border)] bg-[var(--status-unknown-bg)] text-[var(--status-unknown)]",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
