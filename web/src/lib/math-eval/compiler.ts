import { latexToExpression } from "@/lib/calculator/latex-parser";
import { parseAsciiToAst, type MathAstNode, type ParseAstOptions } from "./ast";

export type EvalScope = Record<string, number>;
export type ScalarEvaluator = (scope: EvalScope) => number;
export type VectorEvaluator = (scope: EvalScope) => number[];

function compileScalarNode(node: MathAstNode): ScalarEvaluator {
  switch (node.kind) {
    case "number": {
      const value = node.value;
      return () => value;
    }
    case "constant": {
      const value =
        node.name === "pi" ? Math.PI : node.name === "E" ? Math.E : Infinity;
      return () => value;
    }
    case "variable": {
      const name = node.name;
      return (scope) => {
        const val = scope[name];
        return typeof val === "number" ? val : NaN;
      };
    }
    case "unary": {
      const argFn = compileScalarNode(node.arg);
      return node.op === "-" ? (scope) => -argFn(scope) : argFn;
    }
    case "binary": {
      const leftFn = compileScalarNode(node.left);
      const rightFn = compileScalarNode(node.right);
      switch (node.op) {
        case "+":
          return (scope) => leftFn(scope) + rightFn(scope);
        case "-":
          return (scope) => leftFn(scope) - rightFn(scope);
        case "*":
          return (scope) => leftFn(scope) * rightFn(scope);
        case "/":
          return (scope) => leftFn(scope) / rightFn(scope);
        case "**":
          return (scope) => Math.pow(leftFn(scope), rightFn(scope));
      }
    }
    case "call": {
      const arg0 = compileScalarNode(node.args[0]);
      switch (node.fn) {
        case "sin":
          return (scope) => Math.sin(arg0(scope));
        case "cos":
          return (scope) => Math.cos(arg0(scope));
        case "tan":
          return (scope) => Math.tan(arg0(scope));
        case "asin":
          return (scope) => Math.asin(arg0(scope));
        case "acos":
          return (scope) => Math.acos(arg0(scope));
        case "atan":
          return (scope) => Math.atan(arg0(scope));
        case "sinh":
          return (scope) => Math.sinh(arg0(scope));
        case "cosh":
          return (scope) => Math.cosh(arg0(scope));
        case "tanh":
          return (scope) => Math.tanh(arg0(scope));
        case "exp":
          return (scope) => Math.exp(arg0(scope));
        case "sqrt":
          return (scope) => Math.sqrt(arg0(scope));
        case "Abs":
          return (scope) => Math.abs(arg0(scope));
        case "log": {
          if (node.args.length === 2) {
            const baseFn = compileScalarNode(node.args[1]);
            return (scope) => Math.log(arg0(scope)) / Math.log(baseFn(scope));
          }
          return (scope) => Math.log(arg0(scope));
        }
      }
    }
    case "vector":
      throw new Error("Expressão vetorial não pode ser compilada como escalar.");
  }
}

export type CompiledScalarResult =
  | {
      ok: true;
      ascii: string;
      ast: MathAstNode;
      variables: string[];
      nodeCount: number;
      evaluate: ScalarEvaluator;
    }
  | {
      ok: false;
      error: string;
    };

export type CompiledVectorResult =
  | {
      ok: true;
      ascii: string;
      ast: MathAstNode;
      dimension: number;
      variables: string[];
      nodeCount: number;
      evaluate: VectorEvaluator;
    }
  | {
      ok: false;
      error: string;
    };

export function compileAsciiScalar(
  ascii: string,
  options?: Omit<ParseAstOptions, "allowVector">,
): CompiledScalarResult {
  try {
    const parsed = parseAsciiToAst(ascii, { ...options, allowVector: false });
    return {
      ok: true,
      ascii,
      ast: parsed.ast,
      variables: parsed.variables,
      nodeCount: parsed.nodeCount,
      evaluate: compileScalarNode(parsed.ast),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Erro ao compilar expressão.",
    };
  }
}

export function compileLatexScalar(
  latex: string,
  options?: Omit<ParseAstOptions, "allowVector">,
): CompiledScalarResult {
  try {
    const ascii = latexToExpression(latex);
    return compileAsciiScalar(ascii, options);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Expressão LaTeX inválida.",
    };
  }
}

export function compileLatexVector(
  latex: string,
  expectedDimension?: 2 | 3,
  options?: Omit<ParseAstOptions, "allowVector">,
): CompiledVectorResult {
  try {
    const ascii = latexToExpression(latex);
    const parsed = parseAsciiToAst(ascii, { ...options, allowVector: true });
    if (parsed.ast.kind !== "vector") {
      return { ok: false, error: "Informe um vetor entre parênteses, ex.: (-y, x)." };
    }
    const dim = parsed.ast.elements.length;
    if (expectedDimension && dim !== expectedDimension) {
      return {
        ok: false,
        error: `Esperado vetor com ${expectedDimension} componentes, recebido ${dim}.`,
      };
    }
    const componentFns = parsed.ast.elements.map((el) => compileScalarNode(el));
    return {
      ok: true,
      ascii,
      ast: parsed.ast,
      dimension: dim,
      variables: parsed.variables,
      nodeCount: parsed.nodeCount,
      evaluate: (scope) => componentFns.map((fn) => fn(scope)),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Expressão vetorial inválida.",
    };
  }
}
