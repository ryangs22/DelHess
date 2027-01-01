/**
 * Normalização específica do Estúdio Cartesiano 2D para aceitar
 * `f(x) = ...`, `y = ...` ou apenas a expressão em `x`, sem alterar
 * o parser compartilhado da calculadora nem converter equações implícitas.
 */

export type NormalizeCartesianResult =
  | { ok: true; expressionLatex: string }
  | { ok: false; error: string };

export function compactLatexLhs(lhs: string): string {
  return lhs
    .replace(/\\(?:left|right|quad|qquad|enspace|enskip|thinspace|medspace|thickspace)\b/g, "")
    .replace(/\\[,;:! ]/g, "")
    .replace(/\s+/g, "");
}

const EXPLICIT_LHS_PATTERN = /^(?:y|[fghpqrsuy](?:_(?:\d+|\{\d+\}))?\((?:x|\{x\})\))$/;

export function normalizeCartesianInput(rawLatex: string): NormalizeCartesianResult {
  if (typeof rawLatex !== "string" || rawLatex.trim().length === 0) {
    return { ok: false, error: "Digite uma expressão para traçar no plano." };
  }

  const trimmed = rawLatex.trim();
  const eqIndex = trimmed.indexOf("=");
  if (eqIndex === -1) {
    return { ok: true, expressionLatex: trimmed };
  }

  if (trimmed.indexOf("=", eqIndex + 1) !== -1) {
    return {
      ok: false,
      error: "Use apenas um sinal de igualdade, no formato y = f(x) ou f(x) = ...",
    };
  }

  const lhs = compactLatexLhs(trimmed.slice(0, eqIndex));
  const rhs = trimmed.slice(eqIndex + 1).trim();

  if (!lhs) {
    return {
      ok: false,
      error: "Informe y = ... ou f(x) = ... antes do sinal de igualdade.",
    };
  }

  if (!rhs) {
    return {
      ok: false,
      error: "Complete a expressão à direita do sinal de igualdade.",
    };
  }

  if (!EXPLICIT_LHS_PATTERN.test(lhs)) {
    return {
      ok: false,
      error:
        "Para equações implícitas, altere o tipo de camada. Aqui use f(x), y = ... ou f(x) = ...",
    };
  }

  return { ok: true, expressionLatex: rhs };
}
