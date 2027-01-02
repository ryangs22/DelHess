import { compileAsciiScalar, compileLatexScalar, type EvalScope, type ScalarEvaluator } from "@/lib/math-eval";
import { normalizeCartesianInput } from "./normalize-cartesian";
import type { WorldPoint } from "./viewport-math";

export interface CartesianAnalysis {
  derivative: boolean;
  tangent: boolean;
  integral: boolean;
  tangentX: string;
  lower: string;
  upper: string;
}

export const DEFAULT_ANALYSIS: CartesianAnalysis = {
  derivative: false, tangent: false, integral: false,
  tangentX: "1", lower: "0", upper: "2",
};

export const ANALYSIS_COLORS = {
  derivative: "#2563eb", tangent: "#b45309", positive: "#047857", negative: "#b64d78",
} as const;

export type AnalysisConstant =
  | { ok: true; value: number; ascii: string }
  | { ok: false; error: string };

/** Mantém os limites simbólicos: π/2 não vira uma aproximação decimal no POST. */
export function parseAnalysisConstant(raw: string): AnalysisConstant {
  const input = raw.trim().replace(/−/g, "-");
  const numeric = /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?$/.test(input);
  const compiled = numeric
    ? compileAsciiScalar(input.replace(",", ".").replace(/^([+-]?)0+(?=\d)/, "$1"))
    : compileLatexScalar(input
      .replace(/×/g, "*").replace(/÷/g, "/")
      .replace(/π/g, "\\pi ")
      .replace(/(^|[^A-Za-z\\])pi(?![A-Za-z])/g, "$1\\pi ")
      .replace(/(^|[^A-Za-z\\])(sqrt|sin|cos|tan|ln|log|exp)(?=\s*\()/g, "$1\\$2"));
  if (!compiled.ok || compiled.variables.length || compiled.ascii.length > 100) {
    return { ok: false, error: "Informe uma constante real, como π/2 ou -1,5." };
  }
  const value = compiled.evaluate({});
  return Number.isFinite(value)
    ? { ok: true, value, ascii: compiled.ascii }
    : { ok: false, error: "O valor deve ser real e finito." };
}

/** Substitui apenas tokens de variável validados, preservando os literais originais. */
export function analysisExpression(latex: string, scope: EvalScope): string {
  const normalized = normalizeCartesianInput(latex);
  if (!normalized.ok) throw Error(normalized.error);
  const compiled = compileLatexScalar(normalized.expressionLatex);
  if (!compiled.ok) throw Error(compiled.error);
  const vars = new Set(compiled.variables.filter((name) => name !== "x"));
  for (const name of vars) {
    if (!Object.hasOwn(scope, name) || !Number.isFinite(scope[name])) {
      throw Error(`Parâmetro ${name} sem valor válido.`);
    }
  }
  const expression = compiled.ascii.replace(
    /(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z]+/g,
    (token) => vars.has(token) ? `(${scope[token]})` : token,
  );
  if (!compileAsciiScalar(expression).ok) throw Error("Expressão com parâmetros excede os limites do motor.");
  return expression;
}

export function buildAnalysisPayload(
  operation: "diff" | "integrate",
  latex: string,
  scope: EvalScope,
  config: CartesianAnalysis,
) {
  const expression = analysisExpression(latex, scope);
  if (operation === "diff") return { expression, variable: "x", order: 1 };
  const lower = parseAnalysisConstant(config.lower);
  const upper = parseAnalysisConstant(config.upper);
  if (!lower.ok || !upper.ok || !Number.isFinite(upper.value - lower.value)) {
    throw Error("Informe dois limites reais finitos.");
  }
  return { expression, variable: "x", point_a: lower.ascii, point_b: upper.ascii };
}

function evalAt(fn: ScalarEvaluator, scope: EvalScope, x: number): number {
  try { return fn({ ...scope, x }); } catch { return NaN; }
}

/** Estimativa conservadora: não usa uma diferença unilateral em pontos de domínio inválido. */
export function estimateDerivative(fn: ScalarEvaluator, scope: EvalScope): number {
  const x = scope.x;
  if (!Number.isFinite(x)) return NaN;
  const h = 1e-5 * Math.max(1, Math.abs(x));
  const center = evalAt(fn, scope, x);
  const plus = evalAt(fn, scope, x + h), minus = evalAt(fn, scope, x - h);
  const halfPlus = evalAt(fn, scope, x + h / 2), halfMinus = evalAt(fn, scope, x - h / 2);
  if (![center, plus, minus, halfPlus, halfMinus].every(Number.isFinite)) return NaN;
  // Extrapola inclinações unilaterais para reduzir o erro de curvatura.
  const right = (4 * (halfPlus - center) - (plus - center)) / h;
  const left = (4 * (center - halfMinus) - (center - minus)) / h;
  if (!Number.isFinite(right) || !Number.isFinite(left)
    || Math.abs(right - left) > 1e-4 * Math.max(1, Math.abs(right), Math.abs(left))) return NaN;
  const result = (right + left) / 2;
  return Number.isFinite(result) ? result : NaN;
}

export function tangentAt(fn: ScalarEvaluator, scope: EvalScope, x: number) {
  const y = evalAt(fn, scope, x);
  const slope = estimateDerivative(fn, { ...scope, x });
  return Number.isFinite(y) && Number.isFinite(slope) ? { x, y, slope } : null;
}

export interface IntegralStrip { points: WorldPoint[]; positive: boolean }

/**
 * Apenas geometria ilustrativa, não quadratura nem prova de convergência.
 * Se uma lacuna/polo for detectado, evita preencher o intervalo inteiro.
 */
export function sampleIntegralRegion(
  fn: ScalarEvaluator, scope: EvalScope, a: number, b: number, samples = 480,
): { strips: IntegralStrip[]; incomplete: boolean } {
  const min = Math.min(a, b), max = Math.max(a, b);
  const span = max - min;
  if (!Number.isFinite(span) || !Number.isFinite(min) || !Number.isFinite(max)) return { strips: [], incomplete: true };
  if (span === 0) return { strips: [], incomplete: false };
  const count = Math.max(32, Math.min(800, Math.floor(samples)));
  const points: WorldPoint[] = [];
  const reference = Math.max(1e-12, ...Array.from({ length: 9 }, (_, i) =>
    Math.abs(evalAt(fn, scope, min + span * (i / 8)))).filter(Number.isFinite));
  let extraBudget = count * 4;
  function addInterval(p: WorldPoint, q: WorldPoint, depth: number): boolean {
    const x = p.x + (q.x - p.x) / 2;
    const mid = { x, y: evalAt(fn, scope, x) };
    if (!Number.isFinite(mid.y)) return false;
    const scale = Math.max(reference * 1e-8, Math.abs(p.y), Math.abs(q.y), Math.abs(mid.y));
    if (Math.abs(mid.y - p.y / 2 - q.y / 2) > 0.45 * scale) {
      if (depth >= 5 || extraBudget < 2 || x === p.x || x === q.x) return false;
      extraBudget -= 2;
      return addInterval(p, mid, depth + 1) && addInterval(mid, q, depth + 1);
    }
    points.push(mid, q);
    return true;
  }
  let prev = { x: min, y: evalAt(fn, scope, min) };
  if (!Number.isFinite(prev.y)) return { strips: [], incomplete: true };
  points.push(prev);
  for (let i = 1; i <= count; i++) {
    const x = i === count ? max : min + span * (i / count);
    const next = { x, y: evalAt(fn, scope, x) };
    if (!Number.isFinite(next.y) || !addInterval(prev, next, 0)) {
      return { strips: [], incomplete: true };
    }
    prev = next;
  }
  const strips: IntegralStrip[] = [];
  let current: IntegralStrip | undefined;
  function append(p: WorldPoint, q: WorldPoint, positive: boolean) {
    if (!current || current.positive !== positive) {
      current = { positive, points: [p] };
      strips.push(current);
    }
    current.points.push(q);
  }
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1], q = points[i];
    if ((p.y < 0 && q.y > 0) || (p.y > 0 && q.y < 0)) {
      const scale = Math.max(Math.abs(p.y), Math.abs(q.y));
      const t = (Math.abs(p.y) / scale) / (Math.abs(p.y) / scale + Math.abs(q.y) / scale);
      const zero = { x: p.x + (q.x - p.x) * t, y: 0 };
      append(p, zero, p.y > 0);
      append(zero, q, q.y > 0);
    } else if (p.y !== 0 || q.y !== 0) {
      append(p, q, p.y > 0 || q.y > 0);
    } else {
      current = undefined;
    }
  }
  return { strips, incomplete: false };
}

/** Recorta a polilinha em x, interpolando bordas em vez de deformar o preenchimento. */
export function clipIntegralStrip(points: readonly WorldPoint[], min: number, max: number): WorldPoint[] {
  const visible: WorldPoint[] = [];
  if (min >= max) return visible;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (b.x <= min || a.x >= max || a.x >= b.x) continue;
    const interpolate = (x: number): WorldPoint => {
      if (x === a.x) return a;
      if (x === b.x) return b;
      const t = (x - a.x) / (b.x - a.x);
      return { x, y: (1 - t) * a.y + t * b.y };
    };
    const left = interpolate(Math.max(a.x, min)), right = interpolate(Math.min(b.x, max));
    if (visible.length === 0) visible.push(left);
    visible.push(right);
  }
  return visible;
}
