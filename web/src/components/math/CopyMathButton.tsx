"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

interface CopyMathButtonProps {
  value: string;
  label: string;
  className?: string;
}

export function CopyMathButton({
  value,
  label,
  className,
}: CopyMathButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? `${label} copiado` : `Copiar ${label}`}
      className={cn(
        "inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-surface-subtle px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-accent-soft/45 hover:bg-accent-tint hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
        copied &&
          "border-[var(--status-sympy-border)] bg-[var(--status-sympy-bg)] text-[var(--status-sympy)]",
        className,
      )}
    >
      {copied ? (
        <Check className="size-3.5 shrink-0" />
      ) : (
        <Copy className="size-3.5 shrink-0" />
      )}
      <span>{copied ? "Copiado" : label}</span>
    </button>
  );
}
