/** Converte a notação usual de texto copiado para LaTeX antes de inserir no MathLive.
 * Não interpreta nem simplifica a expressão; o parser matemático continua validando-a.
 */
const SUPERSCRIPTS: Record<string, string> = {
  "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
  "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁺": "+", "⁻": "-",
};

const FUNCTIONS: Record<string, string> = {
  sin: "sin", cos: "cos", tan: "tan",
  asin: "arcsin", acos: "arccos", atan: "arctan",
  arcsin: "arcsin", arccos: "arccos", arctan: "arctan",
  sinh: "sinh", cosh: "cosh", tanh: "tanh",
  ln: "ln", log: "log", exp: "exp", sqrt: "sqrt",
};

function readGroup(source: string, start: number): number | null {
  const open = source[start];
  const close = open === "(" ? ")" : open === "{" ? "}" : null;
  if (!close) return null;
  let depth = 0;
  for (let i = start; i < source.length; i++) {
    if (source[i] === open) depth++;
    if (source[i] === close && --depth === 0) return i + 1;
  }
  return null;
}

/** Lê o argumento de uma potência sem transformar x^2x em x^(2x). */
function readPowerArgument(source: string, start: number, depth = 0): { latex: string; end: number } | null {
  if (depth > 32) return null;
  let cursor = start;
  while (/\s/.test(source[cursor] ?? "")) cursor++;
  const signed = source[cursor] === "+" || source[cursor] === "-";
  const sign = signed ? source[cursor++] : "";
  const group = readGroup(source, cursor);
  let latex: string;
  if (group !== null) {
    latex = normalizePowers(source.slice(cursor + 1, group - 1));
    cursor = group;
  } else {
    const token = source.slice(cursor).match(/^(?:\d+(?:\.\d+)?|\.[0-9]+|\\[A-Za-z]+|[A-Za-z])/);
    if (!token) return null;
    latex = token[0];
    cursor += latex.length;
    if (/^\\(?:sin|cos|tan|arcsin|arccos|arctan|sinh|cosh|tanh|ln|log|exp|sqrt)$/.test(latex)) {
      const argStart = cursor + (source.slice(cursor).match(/^\s*/)?.[0].length ?? 0);
      const argEnd = readGroup(source, argStart);
      if (argEnd !== null) {
        latex += " " + normalizePowers(source.slice(argStart, argEnd));
        cursor = argEnd;
      }
    }
  }
  // Potências encadeadas em texto simples mantêm associatividade à direita.
  let next = cursor;
  while (/\s/.test(source[next] ?? "")) next++;
  if (source[next] === "^") {
    const following = readPowerArgument(source, next + 1, depth + 1);
    if (following) {
      latex = "{" + latex + "}^{" + following.latex + "}";
      cursor = following.end;
    }
  }
  return { latex: sign + latex, end: cursor };
}

function normalizePowers(source: string): string {
  let result = "";
  for (let i = 0; i < source.length;) {
    if (source[i] === "\\") {
      const command = source.slice(i).match(/^\\(?:[A-Za-z]+|.)/);
      if (command) {
        result += command[0];
        i += command[0].length;
        continue;
      }
    }
    if (source[i] === "^") {
      // LaTeX já agrupado permanece intacto (inclusive os comandos do MathLive).
      const cursor = i + 1 + (source.slice(i + 1).match(/^\s*/)?.[0].length ?? 0);
      if (source[cursor] !== "{") {
        const argument = readPowerArgument(source, i + 1);
        if (argument) {
          result += "^{" + argument.latex + "}";
          i = argument.end;
          continue;
        }
      }
    }
    result += source[i++];
  }
  return result;
}

function normalizeRootsAndAbs(source: string): string {
  let result = "";
  for (let i = 0; i < source.length;) {
    const command = source.slice(i).match(/^(?:√|\\sqrt(?![A-Za-z])|(?:abs|Abs)(?=\s*\())/);
    if (!command) {
      const latexCommand = source.slice(i).match(/^\\(?:[A-Za-z]+|.)/);
      if (latexCommand) {
        result += latexCommand[0];
        i += latexCommand[0].length;
      } else result += source[i++];
      continue;
    }
    const name = command[0];
    const start = i + name.length;
    const cursor = start + (source.slice(start).match(/^\s*/)?.[0].length ?? 0);
    const end = readGroup(source, cursor);
    if ((name === "abs" || name === "Abs") && end !== null) {
      result += "\\left|" + normalizeRootsAndAbs(source.slice(cursor + 1, end - 1)) + "\\right|";
      i = end;
      continue;
    }
    if (name === "√" || name === "\\sqrt") {
      // Preserva raízes LaTeX indexadas/agrupadas; converte somente a forma textual √(...).
      if (source[cursor] === "(" && end !== null) {
        result += "\\sqrt{" + normalizeRootsAndAbs(source.slice(cursor + 1, end - 1)) + "}";
        i = end;
        continue;
      }
      if (name === "√") {
        const literal = source.slice(cursor).match(/^(?:\d+(?:\.\d+)?|[a-z]|\\[A-Za-z]+)/);
        if (literal) {
          result += "\\sqrt{" + literal[0] + "}";
          i = cursor + literal[0].length;
          continue;
        }
      }
      result += "\\sqrt ";
    } else result += name;
    i = start;
  }
  return result;
}

export function normalizeMathPaste(raw: string): string {
  let text = raw.trim();
  // Delimitadores comuns de cópia de fórmulas; não modifica o conteúdo interno.
  if (text.startsWith("$$") && text.endsWith("$$")) text = text.slice(2, -2).trim();
  else if (text.startsWith("$") && text.endsWith("$")) text = text.slice(1, -1).trim();
  else if ((text.startsWith("\\(") && text.endsWith("\\)")) || (text.startsWith("\\[") && text.endsWith("\\]"))) {
    text = text.slice(2, -2).trim();
  }
  text = text
    .replace(/\^?[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, (match) =>
      "^{" + Array.from(match.replace(/^\^/, ""), (c) => SUPERSCRIPTS[c]).join("") + "}")
    .replace(/[−–]/g, "-")
    .replace(/[·⋅×∗]/g, "\\cdot ")
    .replace(/[÷⁄∕]/g, "/")
    .replace(/π/g, "\\pi ")
    .replace(/θ/g, "\\theta ")
    .replace(/φ/g, "\\phi ")
    .replace(/∞/g, "\\infty ")
    .replace(/\*\*/g, "^")
    .replace(/(?<!\\)\*/g, "\\cdot ");

  // Conserva comandos existentes e reconhece funções de texto simples.
  text = text.replace(/\\[A-Za-z]+|[A-Za-z]+/g, (word, offset: number, input: string) => {
    if (word.startsWith("\\")) return word;
    if (["pi", "theta", "phi"].includes(word)) return "\\" + word + " ";
    if (!/^\s*\(/.test(input.slice(offset + word.length))) return word;
    return Object.hasOwn(FUNCTIONS, word) ? "\\" + FUNCTIONS[word] + " " : word;
  });
  return normalizePowers(normalizeRootsAndAbs(text));
}
