import katex from "katex";
import { cn } from "@/lib/utils";

interface MathRenderProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

/**
 * Renderização segura de LaTeX via KaTeX (funciona em Server e Client Components).
 * Equações extensas rolam localmente sem provocar overflow horizontal global.
 */
export function MathRender({
  latex,
  displayMode = false,
  className,
}: MathRenderProps) {
  let html = "";
  let hasError = false;

  try {
    html = katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
      strict: "ignore",
      trust: false,
    });
  } catch {
    hasError = true;
  }

  if (hasError) {
    return (
      <code
        className={cn(
          "inline-block max-w-full overflow-x-auto rounded-lg border border-[var(--status-error-border)] bg-[var(--status-error-bg)] px-2 py-1 font-mono text-xs text-[var(--status-error)]",
          className,
        )}
      >
        {latex}
      </code>
    );
  }

  if (displayMode) {
    return (
      <div
        className={cn("delhess-math-scroll", className)}
        role="img"
        aria-label={`Expressão matemática: ${latex}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      className={cn("inline-block max-w-full align-middle", className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
