import { latexToExpression } from "@/lib/calculator/latex-parser";
import type { CalcOperation } from "@/lib/calculator/contracts";

function readGroup(
  s: string,
  start: number,
): { value: string; end: number } | null {
  const open = s[start];
  const close = open === "{" ? "}" : open === "(" ? ")" : null;

  if (!close) return null;

  let depth = 0;

  for (let i = start; i < s.length; i++) {
    if (s[i] === open) depth++;
    else if (s[i] === close && --depth === 0) {
      return {
        value: s.slice(start + 1, i),
        end: i + 1,
      };
    }
  }

  return null;
}

// Em LaTeX, limites de um único token podem vir sem chaves.
function readScript(s: string, start: number) {
  const offset = s.slice(start).match(/^\s*/)?.[0].length ?? 0;
  const cursor = start + offset;
  const grouped = readGroup(s, cursor);

  if (grouped) return grouped;

  const token = s
    .slice(cursor)
    .match(/^(?:\\[A-Za-z]+|[a-zA-Z0-9])/);

  return token
    ? {
        value: token[0],
        end: cursor + token[0].length,
      }
    : null;
}

function normalizeDelimiters(s: string) {
  return s
    .replace(/\\(?:left|right)(?![A-Za-z])/g, "")
    .replace(/\\,\s*/g, "\\,")
    .trim();
}

export type ExplicitOperator = {
  operation: CalcOperation;
  expression: string;
  variable: string;
  order?: number;
  point?: string;
  direction?: "+" | "-" | "+-";
  lower?: string;
  upper?: string;
};

export function extractExplicitOperator(
  latex: string,
): ExplicitOperator | null {
  const s = normalizeDelimiters(latex);

  // ── Derivadas ───────────────────────────────────────

  const differential = s.startsWith("\\frac")
    ? readGroup(s, 5)
    : null;

  if (differential) {
    const den = readGroup(s, differential.end);

    if (den) {
      // MathLive pode serializar potências como ^2 ou ^{2}.
      const num = differential.value.match(
        /^(d|\\partial)\s*(?:\^(?:\{(\d+)\}|(\d+)))?$/,
      );

      const variable = den.value.match(
        /^(d|\\partial)\s*([a-z])\s*(?:\^(?:\{(\d+)\}|(\d+)))?$/,
      );

      if (num && variable) {
        const tail = s.slice(den.end).trim();
        const group = readGroup(tail, 0);

        if (
          !group ||
          tail.slice(group.end).trim() ||
          !group.value.trim()
        ) {
          throw Error(
            "Informe a função dentro dos parênteses da derivada.",
          );
        }

        const numeratorOrder = Number(num[2] ?? num[3] ?? 1);
        const denominatorOrder = Number(
          variable[3] ?? variable[4] ?? 1,
        );

        if (
          num[1] !== variable[1] ||
          numeratorOrder !== denominatorOrder
        ) {
          throw Error(
            "A notação ou a ordem da derivada não coincide no numerador e denominador.",
          );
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

  // ── Limites ─────────────────────────────────────────

  if (s.startsWith("\\lim_")) {
    const sub = readGroup(s, 5);

    if (!sub) {
      throw Error("Subscrito do limite incompleto.");
    }

    const match = sub.value.match(
      /^\s*([a-z])\s*\\(?:to|rightarrow)\s*(.*?)\s*(?:\^\{?([+-])\}?)?\s*$/,
    );

    if (!match) {
      throw Error("Notação de limite não suportada.");
    }

    const expression = s.slice(sub.end).trim();

    if (!expression) {
      throw Error("Informe a expressão do limite.");
    }

    const point = latexToExpression(match[2]);

    return {
      operation: "limit",
      expression,
      variable: match[1],
      point,
      direction:
        match[3] === "+"
          ? "+"
          : match[3] === "-"
            ? "-"
            : "+-",
    };
  }

  // ── Integrais ───────────────────────────────────────

  if (s.startsWith("\\int")) {
    let cursor = 4;
    let lower: string | undefined;
    let upper: string | undefined;

    // Aceita limites com ou sem chaves e em ambas as ordens.
    while (cursor < s.length && /\s/.test(s[cursor])) {
      cursor++;
    }

    while (s[cursor] === "_" || s[cursor] === "^") {
      const side = s[cursor];
      const group = readScript(s, cursor + 1);

      if (!group) {
        throw Error("Limite da integral incompleto.");
      }

      if (side === "_") {
        if (lower !== undefined) {
          throw Error("Limite inferior duplicado.");
        }

        lower = group.value;
      } else {
        if (upper !== undefined) {
          throw Error("Limite superior duplicado.");
        }

        upper = group.value;
      }

      cursor = group.end;

      while (cursor < s.length && /\s/.test(s[cursor])) {
        cursor++;
      }
    }

    // O MathLive pode representar o diferencial de diferentes
    // maneiras, dependendo do teclado e do símbolo utilizado.
    const tail = s.slice(cursor).trim();

    const differentialMatch = tail.match(
      /(?:\s|\\[,;:!]|\\ |\\(?:quad|qquad)\b)*(?:(?:d|\\(?:mathrm|mathit|operatorname|text)\{\s*d\s*\}|\\differentialD)(?:\s|\\[,;:!]|\\ )*(?:([a-z])|\{([a-z])\})|\\(?:mathrm|mathit|operatorname|text)\{\s*d\s*([a-z])\s*\})\s*$/,
    );

    if (
      !differentialMatch ||
      differentialMatch.index === undefined
    ) {
      throw Error(
        "A integral explícita precisa terminar com um diferencial, como dx.",
      );
    }

    const expression = tail
      .slice(0, differentialMatch.index)
      .trim();

    if (!expression) {
      throw Error("Informe o integrando.");
    }

    // Impede que o final de um comando LaTeX seja confundido
    // com o diferencial da integral.
    if (
      differentialMatch[0].startsWith("d") &&
      /\\[A-Za-z]+$/.test(expression)
    ) {
      throw Error("Diferencial da integral inválido.");
    }

    const variable =
      differentialMatch[1] ??
      differentialMatch[2] ??
      differentialMatch[3];

    return {
      operation: "integrate",
      expression,
      variable,
      lower,
      upper,
    };
  }

  return null;
}