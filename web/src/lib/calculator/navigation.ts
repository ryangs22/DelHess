import type { CalcOperation } from "./contracts";
import type { CalcParams } from "./build-payload";

type CalculatorPreset = {
  operation: CalcOperation;
  params?: Partial<CalcParams>;
  seriesKind?: "taylor" | "maclaurin";
};

/** Presets de navegação, sem carregar expressões arbitrárias da URL. */
const presets = {
  derivative: { operation: "diff" },
  partial: { operation: "diff", params: { expression: "x^2y^3", variable: "x", order: "1" } },
  "partial-second": {
    operation: "diff",
    params: { expression: "x^3y^2", variable: "x", order: "2" },
  },
  limit: { operation: "limit" },
  integral: { operation: "integrate" },
  "double-integral": { operation: "integrate", params: { mode: "multiple", dimension: 2 } },
  "triple-integral": { operation: "integrate", params: { mode: "multiple", dimension: 3 } },
  series: { operation: "series" },
  taylor: { operation: "series", seriesKind: "taylor" },
  maclaurin: { operation: "series", seriesKind: "maclaurin" },
  gradient: { operation: "vector", params: { vectorOperation: "gradient", expression: "x^2+y^2" } },
  hessian: { operation: "vector", params: { vectorOperation: "hessian", expression: "x^2+y^2" } },
  divergence: { operation: "vector", params: { vectorOperation: "divergence" } },
  curl: { operation: "vector", params: { vectorOperation: "curl", dimension: 3 } },
} satisfies Record<string, CalculatorPreset>;

export type CalculatorTool = keyof typeof presets;

export function getCalculatorPreset(tool: string | null): CalculatorPreset | undefined {
  if (tool === null || !Object.prototype.hasOwnProperty.call(presets, tool)) return undefined;
  return presets[tool as CalculatorTool];
}

export function calculatorDestination(tool: CalculatorTool) {
  return { pathname: "/calculator" as const, query: { tool } };
}