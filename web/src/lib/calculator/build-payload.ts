import { latexToExpression } from "@/lib/calculator/latex-parser";
import type { CalcOperation } from "@/lib/calculator/contracts";
import { extractExplicitOperator } from "@/lib/calculator/explicit-operator";

export type CalcParams = {
  expression: string;
  variable: string;
  order: string;
  point: string;
  direction: "+" | "-" | "+-";
  mode: "indefinite" | "definite" | "multiple";
  dimension: 2 | 3;
  vectorOperation: "gradient" | "hessian" | "divergence" | "curl";
  components: string[];
  lower: string[];
  upper: string[];
  variables: string[];
  degree: string;
};

const variablePattern = /^(?:[a-z]|theta|phi)$/;

function validateVariable(value: string) {
  const variable = value.trim();
  if (!variablePattern.test(variable)) throw Error("Informe uma variável válida.");
  return variable;
}

function validateVariables(p: CalcParams) {
  const vars = p.variables.slice(0, p.dimension).map(validateVariable);
  if (vars.length !== p.dimension || new Set(vars).size !== vars.length) {
    throw Error("Selecione variáveis distintas para cada dimensão.");
  }
  return vars;
}

function parseScalar(latex: string) {
  if (!latex.trim()) throw Error("Informe a expressão matemática.");
  return latexToExpression(latex);
}

function integralBounds(lower: string | undefined, upper: string | undefined) {
  if (!lower?.trim() || !upper?.trim()) throw Error("Informe os dois limites da integral.");
  return {
    point_a: latexToExpression(lower),
    point_b: latexToExpression(upper),
  };
}

export function buildPayload(op: CalcOperation, p: CalcParams): Record<string, unknown> {
  // Um campo vetorial não depende de uma expressão escalar nem da variável
  // simples de derivação. O array de edição pode guardar R para uso posterior.
  if (op === "vector") {
    const variables = validateVariables(p);
    const operation = p.vectorOperation;

    if (operation === "curl" && p.dimension !== 3) {
      throw Error("Rotacional requer três dimensões.");
    }

    if (operation === "divergence" || operation === "curl") {
      const components = p.components.slice(0, p.dimension);
      if (components.length !== p.dimension || components.some((v) => !v.trim())) {
        throw Error("Preencha todos os componentes do campo vetorial.");
      }
      return {
        expression: `(${components.map(latexToExpression).join(",")})`,
        operation,
        variables,
      };
    }

    if (extractExplicitOperator(p.expression)) {
      throw Error("Informe apenas a função escalar para a operação vetorial selecionada.");
    }
    return { expression: parseScalar(p.expression), operation, variables };
  }

  const explicit = extractExplicitOperator(p.expression);
  if (explicit) {
    if (explicit.operation !== op) {
      throw Error(`A notação inserida representa ${explicit.operation}, mas a operação selecionada é ${op}.`);
    }

    const expression = parseScalar(explicit.expression);
    const variable = validateVariable(explicit.variable);

    if (op === "diff") {
      const order = explicit.order;
      if (order === undefined || !Number.isInteger(order) || order < 1 || order > 8) {
        throw Error("A ordem deve estar entre 1 e 8.");
      }
      return { expression, variable, order };
    }

    if (op === "limit") {
      const point = explicit.point;
      if (point === undefined) throw Error("Informe o ponto de aproximação.");
      if (point === "oo" || point === "-oo") return { expression, variable, point, direction: undefined };
      return { expression, variable, point, direction: explicit.direction ?? "+-" };
    }

    if (op === "integrate") {
      if (explicit.lower === undefined && explicit.upper === undefined) {
        return { expression, variable };
      }
      return { expression, variable, ...integralBounds(explicit.lower, explicit.upper) };
    }
  }

  const expression = parseScalar(p.expression);

  if (op === "integrate" && p.mode === "multiple") {
    const vars = validateVariables(p);
    const bounds = vars.map((v, i) => {
      if (!p.lower[i]?.trim() || !p.upper[i]?.trim()) throw Error(`Informe os limites de ${v}.`);
      return [v, latexToExpression(p.lower[i]), latexToExpression(p.upper[i])];
    });
    return { expression, bounds };
  }

  const variable = validateVariable(p.variable);

  if (op === "diff") {
    const order = Number(p.order);
    if (!p.order.trim() || !Number.isInteger(order) || order < 1 || order > 8) {
      throw Error("A ordem deve estar entre 1 e 8.");
    }
    return { expression, variable, order };
  }

  if (op === "limit") {
    const point = latexToExpression(p.point);
    if (["oo", "-oo"].includes(point)) return { expression, variable, point };
    return { expression, variable, point, direction: p.direction };
  }

  if (op === "series") {
    const n = Number(p.degree);
    if (!p.degree.trim() || !Number.isInteger(n) || n < 0 || n > 12) {
      throw Error("O grau deve estar entre 0 e 12.");
    }
    return { expression, variable, point: latexToExpression(p.point || "0"), n };
  }

  if (op === "integrate") {
    if (p.mode === "indefinite") return { expression, variable };
    return { expression, variable, ...integralBounds(p.lower[0], p.upper[0]) };
  }

  throw Error("Operação não suportada.");
}
