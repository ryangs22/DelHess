import type { ComponentType, SVGProps } from "react";
import {
  AbsIcon,
  ContourIntegralIcon,
  CosIcon,
  CurlIcon,
  DefiniteIntegralIcon,
  DeltaIcon,
  DerivativeIcon,
  DivergenceIcon,
  DoubleIntegralIcon,
  EulerIcon,
  ExpIcon,
  FractionIcon,
  GradientIcon,
  InfinityIcon,
  IntegralIcon,
  LimitIcon,
  LnIcon,
  LogIcon,
  MatrixIcon,
  NablaSymbolIcon,
  NthRootIcon,
  OneSidedLimitIcon,
  ParensIcon,
  PartialIcon,
  PiIcon,
  PlusMinusIcon,
  PowerIcon,
  ProductIcon,
  SecondDerivativeIcon,
  SinIcon,
  SqrtIcon,
  SubscriptIcon,
  SumIcon,
  TanIcon,
  ThetaIcon,
  TripleIntegralIcon,
  VectorIcon,
} from "@/components/icons/math";

export type ShortcutCategoryId =
  | "fundamental"
  | "constants"
  | "functions"
  | "differential"
  | "integral"
  | "series_vector";

export type MathContextOperation =
  | "limit"
  | "diff"
  | "integrate"
  | "series"
  | "vector";

export interface MathShortcut {
  id: string;
  label: string;
  latex: string;
  category: ShortcutCategoryId;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

export const SHORTCUT_CATEGORIES: {
  id: ShortcutCategoryId;
  title: string;
}[] = [
  { id: "fundamental", title: "Operações fundamentais" },
  { id: "constants", title: "Constantes e símbolos" },
  { id: "functions", title: "Funções" },
  { id: "differential", title: "Cálculo diferencial" },
  { id: "integral", title: "Cálculo integral" },
  { id: "series_vector", title: "Séries e cálculo vetorial" },
];

export const MATH_SHORTCUTS: MathShortcut[] = [
  // Fundamentais
  { id: "frac", label: "Fração", latex: "\\frac{#?}{#?}", category: "fundamental", icon: FractionIcon },
  { id: "pow", label: "Potência", latex: "^{#?}", category: "fundamental", icon: PowerIcon },
  { id: "sub", label: "Subscrito", latex: "_{#?}", category: "fundamental", icon: SubscriptIcon },
  { id: "sqrt", label: "Raiz quadrada", latex: "\\sqrt{#?}", category: "fundamental", icon: SqrtIcon },
  { id: "nthroot", label: "Raiz de índice n", latex: "\\sqrt[#?]{#?}", category: "fundamental", icon: NthRootIcon },
  { id: "abs", label: "Valor absoluto", latex: "\\left|#?\\right|", category: "fundamental", icon: AbsIcon },
  { id: "parens", label: "Parênteses", latex: "\\left(#?\\right)", category: "fundamental", icon: ParensIcon },
  { id: "pm", label: "Mais ou menos", latex: "\\pm", category: "fundamental", icon: PlusMinusIcon },

  // Constantes e símbolos
  { id: "pi", label: "Pi (π)", latex: "\\pi", category: "constants", icon: PiIcon },
  { id: "euler", label: "Euler (e)", latex: "e", category: "constants", icon: EulerIcon },
  { id: "inf", label: "Infinito (∞)", latex: "\\infty", category: "constants", icon: InfinityIcon },
  { id: "theta", label: "Theta (θ)", latex: "\\theta", category: "constants", icon: ThetaIcon },
  { id: "delta", label: "Delta (Δ)", latex: "\\Delta", category: "constants", icon: DeltaIcon },
  { id: "nabla", label: "Nabla (∇)", latex: "\\nabla", category: "constants", icon: NablaSymbolIcon },

  // Funções
  { id: "sin", label: "Seno", latex: "\\sin\\left(#?\\right)", category: "functions", icon: SinIcon },
  { id: "cos", label: "Cosseno", latex: "\\cos\\left(#?\\right)", category: "functions", icon: CosIcon },
  { id: "tan", label: "Tangente", latex: "\\tan\\left(#?\\right)", category: "functions", icon: TanIcon },
  { id: "log", label: "Logaritmo", latex: "\\log\\left(#?\\right)", category: "functions", icon: LogIcon },
  { id: "ln", label: "Logaritmo natural", latex: "\\ln\\left(#?\\right)", category: "functions", icon: LnIcon },
  { id: "exp", label: "Exponencial (eˣ)", latex: "e^{#?}", category: "functions", icon: ExpIcon },

  // Cálculo diferencial
  { id: "diff", label: "Derivada ordinária", latex: "\\frac{d}{dx}\\left(#?\\right)", category: "differential", icon: DerivativeIcon },
  { id: "diff2", label: "2ª derivada", latex: "\\frac{d^2}{dx^2}\\left(#?\\right)", category: "differential", icon: SecondDerivativeIcon },
  { id: "partial", label: "Derivada parcial", latex: "\\frac{\\partial}{\\partial x}\\left(#?\\right)", category: "differential", icon: PartialIcon },
  { id: "lim", label: "Limite", latex: "\\lim_{x \\to #?}", category: "differential", icon: LimitIcon },
  { id: "lim-side", label: "Limite lateral", latex: "\\lim_{x \\to #?^{+}}", category: "differential", icon: OneSidedLimitIcon },

  // Cálculo integral
  { id: "int", label: "Integral indefinida", latex: "\\int #? \\, dx", category: "integral", icon: IntegralIcon },
  { id: "defint", label: "Integral definida", latex: "\\int_{#?}^{#?} #? \\, dx", category: "integral", icon: DefiniteIntegralIcon },
  { id: "iint", label: "Integral dupla", latex: "\\iint_{#?} #? \\, dA", category: "integral", icon: DoubleIntegralIcon },
  { id: "iiint", label: "Integral tripla", latex: "\\iiint_{#?} #? \\, dV", category: "integral", icon: TripleIntegralIcon },
  { id: "oint", label: "Integral de linha", latex: "\\oint_{#?} #? \\, d\\mathbf{r}", category: "integral", icon: ContourIntegralIcon },

  // Séries e cálculo vetorial
  { id: "sum", label: "Somatório", latex: "\\sum_{n=#?}^{#?} #?", category: "series_vector", icon: SumIcon },
  { id: "prod", label: "Produtório", latex: "\\prod_{n=#?}^{#?} #?", category: "series_vector", icon: ProductIcon },
  { id: "vec", label: "Vetor", latex: "\\vec{#?}", category: "series_vector", icon: VectorIcon },
  { id: "matrix", label: "Matriz 2×2", latex: "\\begin{bmatrix} #? & #? \\\\ #? & #? \\end{bmatrix}", category: "series_vector", icon: MatrixIcon },
  { id: "grad", label: "Gradiente (∇f)", latex: "\\nabla #?", category: "series_vector", icon: GradientIcon },
  { id: "div", label: "Divergente (∇·F)", latex: "\\nabla \\cdot \\mathbf{#?}", category: "series_vector", icon: DivergenceIcon },
  { id: "curl", label: "Rotacional (∇×F)", latex: "\\nabla \\times \\mathbf{#?}", category: "series_vector", icon: CurlIcon },
];

export const PRIMARY_SHORTCUT_IDS = [
  "frac",
  "pow",
  "sqrt",
  "parens",
  "pi",
  "inf",
];

export const CONTEXT_SHORTCUT_IDS: Record<MathContextOperation, string[]> = {
  diff: ["diff", "diff2", "partial", "ln"],
  limit: ["lim", "lim-side", "sin", "exp"],
  integrate: ["int", "defint", "iint", "oint"],
  series: ["sum", "prod", "sub", "euler"],
  vector: ["grad", "div", "curl", "matrix"],
};

export function getShortcutsByIds(ids: string[]): MathShortcut[] {
  const byId = new Map(MATH_SHORTCUTS.map((s) => [s.id, s]));
  return ids.map((id) => byId.get(id)).filter((s): s is MathShortcut => Boolean(s));
}
