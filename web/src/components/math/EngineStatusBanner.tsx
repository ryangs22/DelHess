import { CloudOff, Info, Loader2, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export type EngineState = "preview" | "online" | "waking" | "offline";

interface EngineStatusBannerProps {
  state: EngineState;
  message?: string;
  className?: string;
}

const STATE_CONFIG: Record<
  EngineState,
  {
    icon: typeof Info;
    title: string;
    defaultMessage: string;
    classes: string;
    spin?: boolean;
  }
> = {
  preview: {
    icon: Info,
    title: "Modo preview da interface",
    defaultMessage:
      "O motor simbólico (FastAPI + SymPy) será integrado nas Fases 2 e 3. Os exemplos exibidos são apenas demonstrativos.",
    classes:
      "border-accent-warm/30 bg-accent-warm-surface text-foreground",
  },
  online: {
    icon: ShieldCheck,
    title: "Motor simbólico disponível",
    defaultMessage: "Cálculos processados pelo SymPy em ambiente isolado.",
    classes:
      "border-[var(--status-sympy-border)] bg-[var(--status-sympy-bg)] text-[var(--status-sympy)]",
  },
  waking: {
    icon: Loader2,
    title: "Acordando o motor simbólico…",
    defaultMessage:
      "A primeira requisição após inatividade pode levar alguns segundos.",
    classes:
      "border-[var(--status-numeric-border)] bg-[var(--status-numeric-bg)] text-[var(--status-numeric)]",
    spin: true,
  },
  offline: {
    icon: CloudOff,
    title: "Motor simbólico indisponível",
    defaultMessage:
      "Não foi possível conectar ao serviço de cálculo. Tente novamente em instantes.",
    classes:
      "border-[var(--status-error-border)] bg-[var(--status-error-bg)] text-[var(--status-error)]",
  },
};

export function EngineStatusBanner({
  state,
  message,
  className,
}: EngineStatusBannerProps) {
  const config = STATE_CONFIG[state];
  const Icon = config.icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex items-start gap-3 rounded-2xl border px-4 py-3 text-xs leading-relaxed sm:text-sm",
        config.classes,
        className,
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 size-4 shrink-0",
          state === "preview" && "text-accent-soft",
          config.spin && "animate-spin",
        )}
        aria-hidden="true"
      />
      <div className="min-w-0 space-y-0.5">
        <p className="font-semibold text-foreground">{config.title}</p>
        <p className="text-muted-foreground">
          {message ?? config.defaultMessage}
        </p>
      </div>
    </div>
  );
}
