import type { CalcParams } from "@/lib/calculator/build-payload";
import {
  extractExplicitOperator,
  type ExplicitOperator,
  type IntegralBound,
} from "@/lib/calculator/explicit-operator";

export type IntegralShortcutId = "int" | "defint" | "iint" | "iiint";

export function isIntegralShortcut(id: string): id is IntegralShortcutId {
  return ["int", "defint", "iint", "iiint"].includes(id);
}

function displayBound(value?: string): string {
  const text = value?.trim() ?? "";
  // Os placeholders visuais do editor não são valores matemáticos.
  return /^(?:#\?|\\placeholder(?:\[[^\]]*\])?(?:\{\s*\})?|[□▢⬚])$/.test(text) ? "" : text;
}

/** Mantém os campos estruturados em sincronia com a notação explícita. */
export function syncIntegralParams(params: CalcParams, explicit: ExplicitOperator): CalcParams {
  if (explicit.operation !== "integrate") return params;
  const next = { ...params, variable: explicit.variable };
  if (explicit.bounds) {
    const bounds = explicit.bounds;
    next.mode = "multiple";
    next.dimension = bounds.length === 3 ? 3 : 2;
    next.variables = [...params.variables];
    next.lower = [...params.lower];
    next.upper = [...params.upper];
    bounds.forEach((b, i) => {
      next.variables[i] = b.variable;
      next.lower[i] = displayBound(b.lower);
      next.upper[i] = displayBound(b.upper);
    });
    return next;
  }

  next.mode =
    explicit.lower !== undefined || explicit.upper !== undefined ? "definite" : "indefinite";
  next.variables = [explicit.variable, ...params.variables.slice(1)];
  if (next.mode === "definite") {
    next.lower = [displayBound(explicit.lower), ...params.lower.slice(1)];
    next.upper = [displayBound(explicit.upper), ...params.upper.slice(1)];
  }
  return next;
}

function freshVariable(preferred: string, used: Set<string>) {
  const candidate = [preferred, "x", "y", "z", "u", "v", "w"].find(
    (v) => /^[a-z]$/.test(v) && !used.has(v)
  );
  if (!candidate) throw Error("Não foi possível selecionar outra variável de integração.");
  used.add(candidate);
  return candidate;
}

/** Ao passar de uma variável para várias, não cria duplicatas automaticamente. */
export function integralModeParams(
  params: CalcParams,
  mode: "indefinite" | "definite" | "double" | "triple"
): Partial<CalcParams> {
  if (mode === "indefinite" || mode === "definite") {
    return { mode, ...(params.mode === "multiple" ? { variable: params.variables[0] } : {}) };
  }
  const dimension = mode === "double" ? 2 : 3;
  if (params.mode === "multiple") {
    // Conserva os valores já editados; se for necessário adicionar uma variável,
    // escolhe apenas a nova, sem alterar as anteriores.
    if (params.dimension === 2 && dimension === 3) {
      const used = new Set(params.variables.slice(0, 2));
      return {
        mode: "multiple",
        dimension,
        variables: [...params.variables.slice(0, 2), freshVariable(params.variables[2] ?? "z", used)],
      };
    }
    return { mode: "multiple", dimension };
  }
  const used = new Set([params.variable]);
  const variables = [
    params.variable,
    freshVariable(params.variables[1] ?? "y", used),
    freshVariable(params.variables[2] ?? "z", used),
  ];
  return { mode: "multiple", dimension, variables };
}

/**
- Um novo ciclo não usa a expressão, os limites ou as variáveis anteriores.
- Somente uma sequência ativa de atalhos pode promover e conservar um rascunho.
 */
export function makeIntegralShortcut(
  id: IntegralShortcutId,
  current: string,
  params: CalcParams,
  continueDraft = false
): string {
  let explicit: ExplicitOperator | null = null;
  let incompleteIntegral = false;

  if (continueDraft) {
    try {
      explicit = extractExplicitOperator(current);
    } catch {
      // Se o MathLive omitir o placeholder do integrando vazio, a modalidade
      // já sincronizada permite continuar o ciclo sem empilhar operadores.
      incompleteIntegral = /^\s*\\(?:int|iint|iiint)(?![A-Za-z])/.test(current);
    }
    if (explicit && explicit.operation !== "integrate") return current;
  }

  const oldBounds: IntegralBound[] = !continueDraft
    ? []
    : explicit?.bounds ??
      (explicit
        ? [
            {
              variable: explicit.variable,
              lower: explicit.lower,
              upper: explicit.upper,
            },
          ]
        : params.mode === "multiple"
          ? params.variables.slice(0, params.dimension).map((variable, i) => ({
              variable,
              lower: params.lower[i],
              upper: params.upper[i],
            }))
          : [
              {
                variable: params.variable,
                ...(params.mode === "definite"
                  ? { lower: params.lower[0], upper: params.upper[0] }
                  : {}),
              },
            ]);

  const oldCount = oldBounds.length;
  const wasDefined =
    oldCount > 1 || oldBounds[0]?.lower !== undefined || oldBounds[0]?.upper !== undefined;
  let count = id === "iint" ? 2 : id === "iiint" ? 3 : 1;
  let defined = id !== "int";
  if ((id === "int" || id === "defint") && oldCount > 0) {
    count = wasDefined ? Math.min(oldCount + 1, 3) : 1;
    defined = true;
  }

  const used = new Set(oldBounds.slice(0, count).map((b) => b.variable));
  const bounds: IntegralBound[] = Array.from({ length: count }, (_, i) => {
    const previous = oldBounds[i];
    const variable = previous?.variable ?? freshVariable(["x", "y", "z"][i], used);
    used.add(variable);
    return { variable, lower: previous?.lower, upper: previous?.upper };
  });

  const integrand =
    (continueDraft && !incompleteIntegral ? (explicit?.expression ?? current).trim() : "") || "#?";
  const wrap = (value?: string) => displayBound(value) || "#?";
  const prefix = [...bounds]
    .reverse()
    .map((bound) => (defined ? `\\int_{${wrap(bound.lower)}}^{${wrap(bound.upper)}}` : "\\int"))
    .join("\\,");
  const differentials = bounds.map((bound) => `\\,d${bound.variable}`).join("");

  return `${prefix} ${displayBound(integrand) || "#?"}${differentials}`;
}

/** Limpa apenas os parâmetros do rascunho anterior de integração. */
export function resetIntegralDraft(params: CalcParams): CalcParams {
  return {
    ...params,
    variable: "x",
    variables: ["x", "y", "z"],
    lower: ["", "", ""],
    upper: ["", "", ""],
    mode: "indefinite",
    dimension: 2,
  };
}