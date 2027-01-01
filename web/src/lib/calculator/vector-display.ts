/** Separa apenas delimitadores no nível externo, sem avaliar LaTeX. */
function splitOuter(source: string, separator: "," | "\\"): string[] | null {
  const parts: string[] = [];
  let start = 0;
  const stack: string[] = [];
  const close: Record<string, string> = { "{": "}", "(": ")", "[": "]" };

  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char === "\\") {
      if (separator === "\\" && source[i + 1] === "\\" && stack.length === 0) {
        parts.push(source.slice(start, i).trim());
        i++;
        start = i + 1;
        continue;
      }
      // Comandos e símbolos escapados não são separadores.
      if (source[i + 1] && !/[A-Za-z]/.test(source[i + 1])) {
        i++;
        continue;
      }
    }
    if (Object.hasOwn(close, char)) stack.push(close[char]);
    else if ("})]".includes(char)) {
      if (stack.pop() !== char) return null;
    } else if (separator === "," && char === "," && stack.length === 0) {
      parts.push(source.slice(start, i).trim());
      start = i + 1;
    }
  }

  if (stack.length) return null;
  parts.push(source.slice(start).trim());
  return parts.map((part) => part.replace(/^(?:\\[,;:!]|\\ |\s)+/, "").trim());
}

/** Usa somente os componentes LaTeX retornados pelo motor. */
export function vectorPresentations(latex: string, shape?: number[] | null) {
  const source = latex.trim();
  if (shape && (shape.length !== 1 || ![2, 3].includes(shape[0]))) return null;

  const matrix = source.match(
    /^(?:\\left(?:\[|\(|\.)\s*)?\\begin\{(matrix|pmatrix|bmatrix)\}([\s\S]*)\\end\{\1\}(?:\s*\\right(?:\]|\)|\.))?$/
  );
  let entries: string[] | null;

  if (matrix) {
    entries = splitOuter(matrix[2], "\\");
    // Uma matriz com múltiplas colunas não é uma representação de coluna.
    if (entries?.some((part) => part.includes("&") || /\\begin\{/.test(part))) return null;
  } else {
    const tuple = source.match(/^(?:\\left\s*)?\(([\s\S]*)\)(?:\s*)$/);
    if (!tuple) return null;
    const inner = tuple[1].replace(/\\right\s*$/, "");
    entries = splitOuter(inner, ",");
  }

  if (
    !entries ||
    ![2, 3].includes(entries.length) ||
    entries.some((v) => !v) ||
    (shape && shape[0] !== entries.length)
  ) {
    return null;
  }

  return {
    row: `\\left(${entries.join(",\\;")}\\right)`,
    column: `\\begin{pmatrix}${entries.join("\\\\")}\\end{pmatrix}`,
  };
}