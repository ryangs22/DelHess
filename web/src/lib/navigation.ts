import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  BookOpen,
  Bot,
  Calculator,
  Compass,
  FileText,
  FlaskConical,
  LayoutDashboard,
  Layers,
  ScanSearch,
} from "lucide-react";

export type NavGroup = "core" | "study" | "reference";
export type ModulePhaseStatus = "preview" | "planned";

export interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  description: string;
  icon: LucideIcon;
  group: NavGroup;
  phase: string;
  status: ModulePhaseStatus;
  /** Exibido diretamente na barra inferior mobile (máximo 4 + "Mais"). */
  mobilePrimary?: boolean;
}

export const NAV_GROUP_LABELS: Record<NavGroup, string> = {
  core: "Ferramentas",
  study: "IA & Revisão",
  reference: "Referência",
};

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/calculator",
    label: "Calculadora Simbólica",
    shortLabel: "Calc",
    description:
      "Limites, derivadas, integrais, séries e cálculo vetorial com passos verificáveis.",
    icon: Calculator,
    group: "core",
    phase: "Fase 2–3",
    status: "preview",
    mobilePrimary: true,
  },
  {
    href: "/grapher",
    label: "Estúdio 2D & 3D",
    shortLabel: "Gráficos",
    description:
      "Funções, curvas paramétricas e polares, superfícies z = f(x, y) e campos vetoriais.",
    icon: Compass,
    group: "core",
    phase: "Fase 4",
    status: "planned",
    mobilePrimary: true,
  },
  {
    href: "/lab",
    label: "Laboratório Visual",
    shortLabel: "Lab",
    description:
      "Polinômio de Taylor, gradiente e plano tangente 3D, divergente e rotacional.",
    icon: FlaskConical,
    group: "core",
    phase: "Fase 4",
    status: "planned",
    mobilePrimary: true,
  },
  {
    href: "/tutor",
    label: "Tutor IA",
    shortLabel: "Tutor",
    description:
      "Chat didático com Gemini que consulta o SymPy via tool calling para cada conta.",
    icon: Bot,
    group: "study",
    phase: "Fase 6",
    status: "planned",
    mobilePrimary: true,
  },
  {
    href: "/checker",
    label: "Corretor de Passos",
    shortLabel: "Corretor",
    description:
      "Verificação linha a linha da sua resolução, apontando o primeiro erro com dica.",
    icon: ScanSearch,
    group: "study",
    phase: "Fase 7",
    status: "planned",
  },
  {
    href: "/errors",
    label: "Caderno de Erros",
    shortLabel: "Erros",
    description:
      "Flashcards de revisão espaçada (SM-2) categorizados pelo tipo de falha.",
    icon: Layers,
    group: "study",
    phase: "Fase 7",
    status: "planned",
  },
  {
    href: "/dashboard",
    label: "Progresso",
    shortLabel: "Painel",
    description:
      "Aulas concluídas, distribuição de erros e revisões pendentes.",
    icon: LayoutDashboard,
    group: "study",
    phase: "Fase 8",
    status: "planned",
  },
  {
    href: "/counterexamples",
    label: "Pegadinhas",
    shortLabel: "Pegadinhas",
    description:
      "Contraexemplos clássicos de prova com gráficos interativos.",
    icon: AlertTriangle,
    group: "reference",
    phase: "Fase 8",
    status: "planned",
  },
  {
    href: "/formulas",
    label: "Formulário",
    shortLabel: "Fórmulas",
    description:
      "Catálogo pesquisável de derivadas, integrais e teoremas com Cola de Prova A4.",
    icon: FileText,
    group: "reference",
    phase: "Fase 8",
    status: "planned",
  },
  {
    href: "/learn",
    label: "Aulas Guiadas",
    shortLabel: "Aulas",
    description:
      "Guias objetivos em MDX conectados diretamente aos laboratórios e gráficos.",
    icon: BookOpen,
    group: "reference",
    phase: "Fase 8",
    status: "planned",
  },
];

export const MOBILE_PRIMARY_ITEMS = NAV_ITEMS.filter(
  (item) => item.mobilePrimary,
);

export function findNavItem(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
}
