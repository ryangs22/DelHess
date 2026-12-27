import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandMarkProps {
  href?: string;
  compact?: boolean;
  className?: string;
}

/** Marca tipográfica do DelHess usando o operador nabla (∇). */
export function BrandMark({
  href = "/",
  compact = false,
  className,
}: BrandMarkProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        aria-hidden="true"
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-accent-soft/35 bg-accent-tint font-serif text-lg font-semibold leading-none text-accent-soft"
      >
        ∇
      </span>
      {!compact && (
        <span className="text-[1.05rem] font-semibold tracking-tight text-foreground">
          Del<span className="text-accent-soft">Hess</span>
        </span>
      )}
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      aria-label="DelHess — Página inicial"
      className="inline-flex items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {content}
    </Link>
  );
}
