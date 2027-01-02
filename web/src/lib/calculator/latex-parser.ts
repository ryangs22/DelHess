type TokenKind = "number" | "name" | "command" | "op" | "eof";
type Token = { kind: TokenKind; value: string; at: number };

const functions: Record<string, string> = {
  sin: "sin",
  cos: "cos",
  tan: "tan",
  arcsin: "asin",
  arccos: "acos",
  arctan: "atan",
  sinh: "sinh",
  cosh: "cosh",
  tanh: "tanh",
  ln: "log",
  log: "log",
  exp: "exp",
  Abs: "Abs",
};

export function hasMathPlaceholder(source: string): boolean {
  return /\\placeholder(?![A-Za-z])|#\?|[□▢⬚]/.test(source);
}

// Identifica somente zeros literais (inclusive entre parênteses).
// Não simplifica expressões nem cancela restrições de domínio.
function isLiteralZero(expression: string): boolean {
  return /^[()+\-]*0+(?:\.0+)?\)*$/.test(expression);
}

function protectDenominator(expression: string): string {
  if (isLiteralZero(expression)) throw Error("Divisão por zero não é definida.");
  // Uma fração usada como denominador deve permanecer agrupada.
  let depth = 0;
  for (const c of expression) {
    if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (c === "/" && depth === 0) return `(${expression})`;
  }
  return expression;
}

/** Parse the supported MathLive LaTeX subset into the math-engine ASCII grammar. */
export function latexToExpression(source: string): string {
  if (typeof source !== "string" || source.trim().length === 0) {
    throw new Error("Digite uma expressão matemática.");
  }
  if (source.length > 500) {
    throw new Error("A expressão excede 500 caracteres.");
  }
  if (hasMathPlaceholder(source)) {
    if (/\\(?:frac|dfrac|tfrac)(?![A-Za-z])/.test(source)) {
      throw Error("Complete o numerador e o denominador da fração.");
    }
    if (source.includes("^")) throw Error("Complete o expoente da potência.");
    throw Error("Complete todos os campos da expressão matemática.");
  }

  const tokens: Token[] = [];
  let parenDepth = 0;

  for (let i = 0; i < source.length; ) {
    const c = source[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (c === "\\") {
      if (/^[,;:! ]/.test(source.slice(i + 1))) {
        i += 2;
        continue;
      }
      const m = source.slice(i + 1).match(/^[A-Za-z]+/);
      if (!m) throw Error(`Comando LaTeX inválido na posição ${i}.`);
      const ignoredCommands = [
        "left",
        "right",
        "quad",
        "qquad",
        "enspace",
        "enskip",
        "thinspace",
        "medspace",
        "thickspace",
        "negthinspace",
      ];
      if (ignoredCommands.includes(m[0])) {
        i += m[0].length + 1;
        continue;
      }
      if (["cdot", "times", "ast"].includes(m[0])) {
        tokens.push({ kind: "op", value: "*", at: i });
      } else if (["div", "slash"].includes(m[0])) {
        tokens.push({ kind: "op", value: "/", at: i });
      } else if (["vert", "lvert", "rvert"].includes(m[0])) {
        tokens.push({ kind: "op", value: "|", at: i });
      } else {
        tokens.push({ kind: "command", value: m[0], at: i });
      }
      i += m[0].length + 1;
      continue;
    }

    const n = source.slice(i).match(parenDepth === 0 ? /^\d+(?:[.,]\d+)?/ : /^\d+(?:\.\d+)?/);
    if (n) {
      tokens.push({ kind: "number", value: n[0].replace(",", "."), at: i });
      i += n[0].length;
      continue;
    }

    const id = source.slice(i).match(/^(?:theta|phi|[a-z])/);
    if (id) {
      tokens.push({ kind: "name", value: id[0], at: i });
      i += id[0].length;
      continue;
    }

    const unicodeOperator = ({ "·": "*", "⋅": "*", "×": "*", "÷": "/", "−": "-" } as Record<string, string>)[c];
    if (unicodeOperator) {
      tokens.push({ kind: "op", value: unicodeOperator, at: i++ });
      continue;
    }

    if ("{}()[]+-*/^_|,".includes(c)) {
      if (c === "(") parenDepth++;
      if (c === ")") parenDepth--;
      tokens.push({ kind: "op", value: c, at: i++ });
      continue;
    }

    throw Error(`Símbolo não suportado na posição ${i}: ${c}`);
  }

  tokens.push({ kind: "eof", value: "", at: source.length });
  let pos = 0;

  const peek = () => tokens[pos];
  const take = () => tokens[pos++];
  const accept = (value: string) => (peek().value === value ? (take(), true) : false);
  const expect = (value: string) => {
    if (!accept(value)) throw Error(`Expressão incompleta: esperado '${value}'.`);
  };
  const startsAtom = () =>
    ["number", "name", "command"].includes(peek().kind) || ["(", "{", "|"].includes(peek().value);

  const parseExpr: (min?: number, stop?: string[]) => string = (min = 0, stop = []) => {
    let left = parsePrefix();
    while (peek().kind !== "eof" && !stop.includes(peek().value)) {
      const op = peek().value;
      const implicit = startsAtom();
      const prec =
        op === "+" || op === "-" ? 1 : op === "*" || op === "/" || implicit ? 2 : op === "^" ? 4 : 0;
      if (prec < min || prec === 0) break;
      if (!implicit) take();
      if (op === "^" && (peek().kind === "eof" || ["}", ")", "]"].includes(peek().value))) {
        throw Error("Complete o expoente da potência.");
      }
      if (op === "^" && peek().value === "{" && tokens[pos + 1]?.value === "}") {
        throw Error("Complete o expoente da potência.");
      }
      const right = parseExpr(op === "^" ? prec : prec + 1, stop);
      left = implicit
        ? `${left}*${right}`
        : op === "^"
          ? `(${left})**${right}`
          : `(${left}${op}${op === "/" ? protectDenominator(right) : right})`;
    }
    return left;
  };

  const grouped = (): string => {
    if (accept("{")) {
      const value = parseExpr(0, ["}"]);
      expect("}");
      return `(${value})`;
    }
    if (accept("(")) {
      const parts = [parseExpr(0, [",", ")"])];
      while (accept(",")) parts.push(parseExpr(0, [",", ")"]));
      expect(")");
      if (parts.length > 1) {
        if (parts.length < 2 || parts.length > 3) {
          throw Error("Vetores devem ter dois ou três componentes.");
        }
        return `(${parts.join(",")})`;
      }
      return `(${parts[0]})`;
    }
    return parsePrefix();
  };

  function fractionPart(label: string) {
    if (
      peek().kind === "eof" ||
      (peek().value === "{" && tokens[pos + 1]?.value === "}") ||
      ["}", ")", "]"].includes(peek().value)
    ) {
      throw Error(`Complete o ${label} da fração.`);
    }
    // Uma fração sem chaves consome um token TeX por argumento. O MathLive
    // pode serializar \frac{1}{0} como \frac10. Não leia "10" como numerador.
    const token = peek();
    if (token.kind === "number" && /^\d{2,}$/.test(token.value)) {
      const digit = token.value[0];
      tokens[pos] = { ...token, value: token.value.slice(1), at: token.at + 1 };
      return digit;
    }
    return grouped();
  }

  const parsePrefix = (): string => {
    const t = take();
    if (t.kind === "number") return t.value;
    if (t.kind === "name") return t.value === "e" ? "E" : t.value;
    if (t.value === "+") return grouped();
    if (t.value === "-") return `-${parseExpr(3)}`;
    if (t.value === "|") {
      const value = parseExpr(0, ["|"]);
      expect("|");
      return `Abs(${value})`;
    }
    if (t.value === "{" || t.value === "(") {
      pos--;
      return grouped();
    }
    if (t.kind !== "command") throw Error("Expressão incompleta ou operador inesperado.");
    if (t.value === "pi") return "pi";
    if (t.value === "infty") return "oo";
    if (t.value === "theta" || t.value === "phi") return t.value;
    if (["frac", "dfrac", "tfrac"].includes(t.value)) {
      const numerator = fractionPart("numerador");
      const denominator = fractionPart("denominador");
      return `${numerator}/${protectDenominator(denominator)}`;
    }
    if (t.value === "sqrt") {
      let index = "2";
      if (accept("[")) {
        index = parseExpr(0, ["]"]);
        expect("]");
      }
      const radicand = grouped();
      if (index !== "2") throw Error("Raízes indexadas não são suportadas pelo contrato do motor.");
      return `sqrt(${radicand})`;
    }
    if (Object.hasOwn(functions, t.value)) {
      let base = "";
      if (t.value === "log" && accept("_")) base = grouped();
      const arg = grouped();
      return base ? `log(${arg},${base})` : `${functions[t.value]}(${arg})`;
    }
    throw Error(`Comando LaTeX não suportado: \\${t.value}`);
  };

  const result = parseExpr();
  if (peek().kind !== "eof") throw Error("Expressão incompleta ou separador ambíguo.");
  return result;
}