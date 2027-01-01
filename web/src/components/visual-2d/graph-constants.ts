import { compileLatexScalar } from "@/lib/math-eval";

export type GraphConstantResult =
  | { ok: true; value: number }
  | { ok: false; error: string };

/** Campos de intervalo e nível aceitam constantes, nunca variáveis livres. */
export function parseGraphConstant(raw: string): GraphConstantResult {
  const literal = raw.trim().replace(/−/g, "-");
  if (/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?$/.test(literal)) {
    const value = Number(literal.replace(",", "."));
    return Number.isFinite(value)
      ? { ok: true, value }
      : { ok: false, error: "O valor deve ser real e finito." };
  }
  const input = literal
    .replace(/−/g, "-")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/π/g, "\\pi ")
    .replace(/(^|[^A-Za-z\\])pi(?![A-Za-z])/g, "$1\\pi ")
    .replace(/(^|[^A-Za-z\\])(sqrt|sin|cos|tan|ln|log|exp)(?=\s*\()/g, "$1\\$2");
  if (!input) return { ok: false, error: "Informe um valor." };
  const compiled = compileLatexScalar(input);
  if (!compiled.ok || compiled.variables.length > 0) {
    return { ok: false, error: "Use uma constante real, como 2π, π/2 ou -1,5." };
  }
  const value = compiled.evaluate({});
  return Number.isFinite(value)
    ? { ok: true, value }
    : { ok: false, error: "O valor deve ser real e finito." };
}

export function formatGraphConstant(value: number): string {
  // Mostra múltiplos simples de π sem arredondar o valor utilizado pelo motor.
  for (const denominator of [1, 2, 3, 4, 6, 8, 12]) {
    const numerator = Math.round(value / Math.PI * denominator);
    if (numerator === 0 || Math.abs(numerator) > 24) continue;
    if (Math.abs(value - numerator * Math.PI / denominator) > 1e-12 * Math.abs(value)) continue;
    const sign = numerator < 0 ? "-" : "";
    const coefficient = Math.abs(numerator) === 1 ? "" : String(Math.abs(numerator));
    return sign + coefficient + "π" + (denominator === 1 ? "" : "/" + denominator);
  }
  return String(value);
}
