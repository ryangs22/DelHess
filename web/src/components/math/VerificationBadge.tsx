import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  HelpCircle,
  MessageSquareText,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type VerificationSource =
  | "sympy"
  | "ai"
  | "numeric"
  | "unknown"
  | "preview";

interface BadgeConfig {
  label: string;
  icon: typeof CheckCircle2;
  variant: "sympy" | "ai" | "numeric" | "unknown" | "warm";
}

const CONFIG: Record<VerificationSource, BadgeConfig> = {
  sympy: {
    label: "Verificado pelo SymPy",
    icon: CheckCircle2,
    variant: "sympy",
  },
  ai: {
    label: "Explicação da IA",
    icon: MessageSquareText,
    variant: "ai",
  },
  numeric: {
    label: "Aproximação numérica",
    icon: AlertTriangle,
    variant: "numeric",
  },
  unknown: {
    label: "Inconclusivo",
    icon: HelpCircle,
    variant: "unknown",
  },
  preview: {
    label: "Preview estático (não verificado)",
    icon: Eye,
    variant: "warm",
  },
};

interface VerificationBadgeProps {
  source: VerificationSource;
  customLabel?: string;
  className?: string;
}

export function VerificationBadge({
  source,
  customLabel,
  className,
}: VerificationBadgeProps) {
  const { label, icon: Icon, variant } = CONFIG[source];
  return (
    <Badge variant={variant} className={cn("py-1", className)}>
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{customLabel ?? label}</span>
    </Badge>
  );
}
