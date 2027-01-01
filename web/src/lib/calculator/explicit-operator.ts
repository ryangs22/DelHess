import { latexToExpression, hasMathPlaceholder } from "@/lib/calculator/latex-parser";
import type { CalcOperation } from "@/lib/calculator/contracts";

function readGroup(s: string, start: number): { value: string; end: number } | null {
  const open = s[start];
  const close = open === "{" ? "}" : open === "(" ? ")" : null;
  if (!close) return null;
  let depth = 0;
  for (let i = start; i < s.length; i++) {
    if (s[i] === open) depth++;
    else if (s[i] === close && --depth === 0) {
      return { value: s.slice(start + 1, i), end: i + 1 };
    }
  }
  return null;
}

function readScript(s: string, start: number) {
  const cursor = skipSpace(s, start);
  const grouped = readGroup(s, cursor);
  if (grouped) return grouped;
  const token = s.slice(cursor).match(/^(?:\\[A-Za-z]+|[a-zA-Z0-9])/);
  return token ? { value: token[0], end: cursor + token[0].length } : null;
}

function skipSpace(s: string, start: number) {
  while (start < s.length && /\s/.test(s[start])) start++;
  return start;
}

function normalizeDelimiters(s: string) {
  return s
    .replace(/\\(?:left|right)(?![A-Za-z])/g, "")
    .replace(/\\,\s*/g, "\\,")
    .trim();
}

export type IntegralBound = { variable: string; lower?: string; upper?: string };
export type ExplicitOperator = {
  operation: CalcOperation;
  expression: string;
  variable: string;
  order?: number;
  point?: string;
  direction?: "+" | "-" | "+-";
  lower?: string;
  upper?: string;
  /** Ordem de integração: interna para externa, igual ao contrato FastAPI. */
  bounds?: IntegralBound[];
  requiresIteratedBounds?: boolean;
};

const integralToken = /^\\(iiint|iint|int)(?![A-Za-z])/;
const differentialEnd =
  /(?:\s|\\[,;:!]|\\ |\\(?:quad|qquad)\b)*(?:(?:d|\\(?:mathrm|mathit|operatorname|text)\{\s*d\s*\}|\\differentialD|ⅆ)(?:\s|\\[,;:!]|\\ )*(?:([a-z])|\{([a-z])\})|\\(?:mathrm|mathit|operatorname|text)\{\s*d\s*([a-z])\s*\})\s*$/;

function readIntegral(s: string): ExplicitOperator | null {
  if (!integralToken.test(s)) return null;
  const outerFirst: Omit<IntegralBound, "variable">[] = [];
  let cursor = 0;
  let requiresIteratedBounds = false;

  while (true) {
    if (outerFirst.length) {
      const separation =
        s.slice(cursor).match(/^(?:\s|\\[,;:!]|\\ |\\(?:quad|qquad)\b)*/)?.[0] ?? "";
      if (integralToken.test(s.slice(cursor + separation.length))) {
        cursor += separation.length;
      }
    }
    const token = s.slice(cursor).match(integralToken);
    if (!token) break;
    cursor = skipSpace(s, cursor + token[0].length);
    const limits = s.slice(cursor).match(/^\\(?:limits|nolimits)(?![A-Za-z])/);
    if (limits) cursor = skipSpace(s, cursor + limits[0].length);
    const count = token[1] === "int" ? 1 : token[1] === "iint" ? 2 : 3;
    const bound: Omit<IntegralBound, "variable"> = {};

    while (s[cursor] === "_" || s[cursor] === "^") {
      const key = s[cursor] === "_" ? "lower" : "upper";
      const group = readScript(s, cursor + 1);
      if (!group) throw Error("Limite da integral incompleto.");
      if (bound[key] !== undefined) throw Error("Limite da integral duplicado.");
      bound[key] = group.value;
      cursor = skipSpace(s, group.end);
    }

    if (count > 1 && (bound.lower !== undefined || bound.upper !== undefined)) {
      // Uma região ou um único par de limites não define todos os intervalos.
      // Reconhece a dimensão para a UI, mas nunca inventa limites para cálculo.
      requiresIteratedBounds = true;
      delete bound.lower;
      delete bound.upper;
    }

    outerFirst.push(bound, ...Array.from({ length: count - 1 }, () => ({})));
    if (outerFirst.length > 3) throw Error("São suportadas até três integrais iteradas.");
  }

  let expression = s.slice(cursor).trim();
  const outerVariables: string[] = [];

  for (let i = 0; i < outerFirst.length; i++) {
    const match = expression.match(differentialEnd);
    if (!match || match.index === undefined) {
      throw Error("Informe um diferencial para cada integral, como dx, dy e dz.");
    }
    const remaining = expression.slice(0, match.index).trim();
    if (match[0].startsWith("d") && /\\[A-Za-z]+$/.test(remaining)) {
      // Pode ser um comando completo, por exemplo \\sin seguido de dx.
      // Sem separador, não é possível distinguir do nome do comando.
      throw Error("Separe o integrando do diferencial.");
    }
    outerVariables.push(match[1] ?? match[2] ?? match[3]);
    expression = remaining;
  }

  if (!expression) throw Error("Informe o integrando.");

  // Um diferencial adicional claramente separado não deve virar um produto.
  const extra = expression.match(differentialEnd);
  if (extra && !extra[0].startsWith("d") && extra.index !== undefined && extra.index > 0) {
    throw Error("O número de diferenciais deve coincidir com o número de integrais.");
  }

  // Não interprete integrais aninhadas que ficaram no integrando como álgebra.
  if (integralToken.test(expression)) throw Error("Informe todos os diferenciais da integral.");

  const bounds = outerFirst.map((b, i) => ({ ...b, variable: outerVariables[i] })).reverse();
  const first = bounds[0];
  if (bounds.length === 1) {
    return {
      operation: "integrate",
      expression,
      variable: first.variable,
      lower: first.lower,
      upper: first.upper,
    };
  }
  return {
    operation: "integrate",
    expression,
    variable: first.variable,
    bounds,
    ...(requiresIteratedBounds ? { requiresIteratedBounds: true } : {}),
  };
}

export function extractExplicitOperator(latex: string): ExplicitOperator | null {
  const s = normalizeDelimiters(latex);
  const differential = s.startsWith("\\frac") ? readGroup(s, 5) : null;
  if (differential) {
    const den = readGroup(s, differential.end);
    if (den) {
      const num = differential.value.match(/^(d|\\partial)\s*(?:\^(?:\{(\d+)\}|(\d+)))?$/);
      const variable = den.value.match(/^(d|\\partial)\s*([a-z])\s*(?:\^(?:\{(\d+)\}|(\d+)))?$/);
      if (num && variable) {
        const tail = s.slice(den.end).trim();
        const group = readGroup(tail, 0);
        if (!group || tail.slice(group.end).trim() || !group.value.trim()) {
          throw Error("Informe a função dentro dos parênteses da derivada.");
        }
        const numeratorOrder = Number(num[2] ?? num[3] ?? 1);
        const denominatorOrder = Number(variable[3] ?? variable[4] ?? 1);
        if (num[1] !== variable[1] || numeratorOrder !== denominatorOrder) {
          throw Error("A notação ou a ordem da derivada não coincide no numerador e denominador.");
        }
        return {
          operation: "diff",
          expression: group.value,
          variable: variable[2],
          order: numeratorOrder,
        };
      }
    }
  }

  if (s.startsWith("\\lim_")) {
    const sub = readGroup(s, 5);
    if (!sub) throw Error("Subscrito do limite incompleto.");
    const match = sub.value.match(
      /^\s*([a-z])\s*\\(?:to|rightarrow)\s*(.*?)\s*(?:\^\{?([+-])\}?)?\s*$/
    );
    if (!match) throw Error("Notação de limite não suportada.");
    const expression = s.slice(sub.end).trim();
    if (!expression) throw Error("Informe a expressão do limite.");
    if (!match[2].trim() || hasMathPlaceholder(match[2])) {
      throw Error("Informe o ponto de aproximação.");
    }
    const point = latexToExpression(match[2]);
    return {
      operation: "limit",
      expression,
      variable: match[1],
      point,
      direction: match[3] === "+" ? "+" : match[3] === "-" ? "-" : "+-",
    };
  }

  return readIntegral(s);
}