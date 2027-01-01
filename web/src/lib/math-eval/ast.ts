/**
 * Parser estrutural da gramática ASCII do DelHess para AST tipado.
 * Não utiliza execução dinâmica de código.
 */

export const MAX_AST_EXPRESSION_LENGTH = 500;
export const MAX_AST_NODES = 120;
export const MAX_AST_DEPTH = 32;

export const ALLOWED_CONSTANTS = ["pi", "E", "oo"] as const;
export type MathConstantName = (typeof ALLOWED_CONSTANTS)[number];

export const ALLOWED_FUNCTIONS = [
  "sin",
  "cos",
  "tan",
  "asin",
  "acos",
  "atan",
  "sinh",
  "cosh",
  "tanh",
  "exp",
  "log",
  "sqrt",
  "Abs",
] as const;
export type MathFunctionName = (typeof ALLOWED_FUNCTIONS)[number];

export type MathAstNode =
  | { kind: "number"; value: number }
  | { kind: "constant"; name: MathConstantName }
  | { kind: "variable"; name: string }
  | { kind: "unary"; op: "+" | "-"; arg: MathAstNode }
  | { kind: "binary"; op: "+" | "-" | "*" | "/" | "**"; left: MathAstNode; right: MathAstNode }
  | { kind: "call"; fn: MathFunctionName; args: MathAstNode[] }
  | { kind: "vector"; elements: MathAstNode[] };

type AsciiTokenKind = "number" | "ident" | "op" | "eof";
interface AsciiToken {
  kind: AsciiTokenKind;
  value: string;
  at: number;
}

const CONSTANT_SET = new Set<string>(ALLOWED_CONSTANTS);
const FUNCTION_SET = new Set<string>(ALLOWED_FUNCTIONS);
const VARIABLE_PATTERN = /^(?:[a-z]|theta|phi)$/;

function tokenizeAscii(source: string): AsciiToken[] {
  const tokens: AsciiToken[] = [];
  let i = 0;

  while (i < source.length) {
    const ch = source[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (source.startsWith("**", i)) {
      tokens.push({ kind: "op", value: "**", at: i });
      i += 2;
      continue;
    }

    const numMatch = source.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
    if (numMatch) {
      const value = Number(numMatch[0]);
      if (!Number.isFinite(value)) {
        throw new Error(`Literal numérico fora dos limites na posição ${i}.`);
      }
      tokens.push({ kind: "number", value: numMatch[0], at: i });
      i += numMatch[0].length;
      continue;
    }

    const identMatch = source.slice(i).match(/^[A-Za-z]+/);
    if (identMatch) {
      tokens.push({ kind: "ident", value: identMatch[0], at: i });
      i += identMatch[0].length;
      continue;
    }

    if ("+-*/(),".includes(ch)) {
      tokens.push({ kind: "op", value: ch, at: i });
      i++;
      continue;
    }

    throw new Error(`Caractere não suportado na gramática ASCII na posição ${i}: ${ch}`);
  }

  tokens.push({ kind: "eof", value: "", at: source.length });
  return tokens;
}

export interface ParseAstOptions {
  allowVector?: boolean;
  maxLength?: number;
  maxNodes?: number;
  maxDepth?: number;
}

export interface ParsedAstResult {
  ast: MathAstNode;
  nodeCount: number;
  variables: string[];
}

export function parseAsciiToAst(source: string, options: ParseAstOptions = {}): ParsedAstResult {
  const allowVector = options.allowVector ?? true;
  const maxLength = options.maxLength ?? MAX_AST_EXPRESSION_LENGTH;
  const maxNodes = options.maxNodes ?? MAX_AST_NODES;
  const maxDepth = options.maxDepth ?? MAX_AST_DEPTH;

  if (typeof source !== "string" || source.trim().length === 0) {
    throw new Error("Expressão vazia.");
  }
  if (source.length > maxLength) {
    throw new Error(`A expressão excede ${maxLength} caracteres.`);
  }

  const tokens = tokenizeAscii(source);
  let pos = 0;
  let nodeCount = 0;

  const peek = () => tokens[pos];
  const take = () => tokens[pos++];
  const accept = (value: string) => (peek().value === value ? (take(), true) : false);
  const expect = (value: string) => {
    if (!accept(value)) {
      throw new Error(`Expressão incompleta: esperado '${value}'.`);
    }
  };

  const trackNode = <T extends MathAstNode>(node: T, depth: number): T => {
    nodeCount++;
    if (nodeCount > maxNodes) {
      throw new Error(`A expressão excede o limite de ${maxNodes} elementos.`);
    }
    if (depth > maxDepth) {
      throw new Error(`A expressão excede a profundidade máxima de ${maxDepth} níveis.`);
    }
    return node;
  };

  const parseExpr = (minPrec: number, depth: number, stop: string[] = []): MathAstNode => {
    let left = parsePrefix(depth);

    while (peek().kind !== "eof" && !stop.includes(peek().value)) {
      const op = peek().value;
      const prec =
        op === "+" || op === "-"
          ? 1
          : op === "*" || op === "/"
            ? 2
            : op === "**"
              ? 4
              : 0;
      if (prec < minPrec || prec === 0) break;

      take();
      const right = parseExpr(op === "**" ? prec : prec + 1, depth + 1, stop);
      left = trackNode(
        {
          kind: "binary",
          op: op as "+" | "-" | "*" | "/" | "**",
          left,
          right,
        },
        depth,
      );
    }

    return left;
  };

  const parsePrefix = (depth: number): MathAstNode => {
    if (depth > maxDepth) {
      throw new Error(`A expressão excede a profundidade máxima de ${maxDepth} níveis.`);
    }
    const token = take();

    if (token.kind === "number") {
      return trackNode({ kind: "number", value: Number(token.value) }, depth);
    }

    if (token.value === "+" || token.value === "-") {
      const arg = parseExpr(3, depth + 1);
      return trackNode({ kind: "unary", op: token.value, arg }, depth);
    }

    if (token.value === "(") {
      if (accept(")")) {
        throw new Error("Agrupamento vazio não é permitido.");
      }
      const first = parseExpr(0, depth + 1, [",", ")"]);
      if (accept(",")) {
        if (!allowVector) {
          throw new Error("Expressão vetorial não permitida neste contexto.");
        }
        const elements: MathAstNode[] = [first];
        do {
          elements.push(parseExpr(0, depth + 1, [",", ")"]));
        } while (accept(","));
        expect(")");
        if (elements.length < 2 || elements.length > 3) {
          throw new Error("Vetores devem ter dois ou três componentes.");
        }
        if (elements.some((el) => el.kind === "vector")) {
          throw new Error("Vetores aninhados não são permitidos.");
        }
        return trackNode({ kind: "vector", elements }, depth);
      }
      expect(")");
      return first;
    }

    if (token.kind === "ident") {
      if (FUNCTION_SET.has(token.value)) {
        expect("(");
        const args: MathAstNode[] = [parseExpr(0, depth + 1, [",", ")"])];
        while (accept(",")) {
          args.push(parseExpr(0, depth + 1, [",", ")"]));
        }
        expect(")");
        if (token.value === "log") {
          if (args.length < 1 || args.length > 2) {
            throw new Error("log() aceita um ou dois argumentos.");
          }
        } else if (args.length !== 1) {
          throw new Error(`${token.value}() aceita exatamente um argumento.`);
        }
        return trackNode({ kind: "call", fn: token.value as MathFunctionName, args }, depth);
      }

      if (CONSTANT_SET.has(token.value)) {
        return trackNode({ kind: "constant", name: token.value as MathConstantName }, depth);
      }

      if (VARIABLE_PATTERN.test(token.value)) {
        return trackNode({ kind: "variable", name: token.value }, depth);
      }

      throw new Error(`Símbolo não suportado: '${token.value}'.`);
    }

    throw new Error("Expressão incompleta ou operador inesperado.");
  };

  const ast = parseExpr(0, 1);
  if (peek().kind !== "eof") {
    throw new Error("Expressão incompleta ou separador ambíguo.");
  }

  const variables = extractVariablesFromAst(ast);
  return { ast, nodeCount, variables };
}

export function extractVariablesFromAst(node: MathAstNode): string[] {
  const vars = new Set<string>();
  const visit = (current: MathAstNode) => {
    switch (current.kind) {
      case "variable":
        vars.add(current.name);
        break;
      case "unary":
        visit(current.arg);
        break;
      case "binary":
        visit(current.left);
        visit(current.right);
        break;
      case "call":
        for (const arg of current.args) visit(arg);
        break;
      case "vector":
        for (const el of current.elements) visit(el);
        break;
      case "number":
      case "constant":
        break;
    }
  };
  visit(node);
  return Array.from(vars).sort();
}
