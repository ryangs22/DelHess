import type { EvalScope, ScalarEvaluator } from "@/lib/math-eval";
import { shouldBreakSegment2D } from "@/lib/visual";
import type { ViewportBounds, WorldPoint } from "./viewport-math";

export type CurveSegments = WorldPoint[][];

/**
 * Amostra uma função cartesiana y = f(x) sobre os limites visíveis,
 * separando segmentos em descontinuidades, assíntotas verticais e domínios inválidos.
 */
export function sampleCartesianCurve(
  evaluator: ScalarEvaluator,
  bounds: ViewportBounds,
  samples: number,
  baseScope: EvalScope = {},
  jumpRatio = 0.85,
): CurveSegments {
  const count = Math.max(16, Math.floor(samples));
  const xSpan = bounds.xMax - bounds.xMin;
  const ySpan = bounds.yMax - bounds.yMin;
  if (xSpan <= 0 || ySpan <= 0) return [];

  const segments: CurveSegments = [];
  let current: WorldPoint[] = [];
  let prevY = NaN;

  const evalAt = (x: number): number => {
    try {
      return evaluator({ ...baseScope, x });
    } catch {
      return NaN;
    }
  };

  for (let i = 0; i <= count; i++) {
    const x = bounds.xMin + (i / count) * xSpan;
    const y = evalAt(x);

    if (!Number.isFinite(y)) {
      if (current.length > 0) {
        segments.push(current);
        current = [];
      }
      prevY = NaN;
      continue;
    }

    if (current.length > 0 && shouldBreakSegment2D(prevY, y, ySpan, jumpRatio)) {
      segments.push(current);
      current = [{ x, y }];
    } else {
      current.push({ x, y });
    }
    prevY = y;
  }

  if (current.length > 0) {
    segments.push(current);
  }

  return segments;
}

export interface ParametricSamplePoint {
  x: number;
  y: number;
  param: number;
}

export type ParametricSegments = ParametricSamplePoint[][];

/**
 * Amostragem inicial uniforme com refinamento local limitado. O erro é
 * medido em relação à viewport, não em relação à origem do plano.
 * Não é prova de continuidade: frequências muito altas ou polos muito
 * estreitos ainda podem escapar à resolução disponível.
 */
function sampleAdaptiveCurve<P extends WorldPoint>(
  evaluate: (parameter: number) => P | null,
  min: number,
  max: number,
  samples: number,
  bounds: ViewportBounds,
): P[][] {
  const span = max - min;
  const xSpan = bounds.xMax - bounds.xMin;
  const ySpan = bounds.yMax - bounds.yMin;
  if (![min, max, span, xSpan, ySpan, samples].every(Number.isFinite) ||
      span <= 0 || xSpan <= 0 || ySpan <= 0) return [];

  const count = Math.max(24, Math.min(1600, Math.floor(samples)));
  const segments: P[][] = [];
  let current: P[] = [];
  let extraBudget = count * 3;

  function push(point: P | null) {
    if (!point) {
      if (current.length) segments.push(current);
      current = [];
    } else if (current[current.length - 1] !== point) {
      current.push(point);
    }
  }

  function interval(a: number, pa: P | null, b: number, pb: P | null, depth: number) {
    const mid = a + (b - a) / 2;
    if (mid === a || mid === b) {
      push(pa);
      push(pb);
      return;
    }
    const pm = evaluate(mid);
    if (!pa && !pm && !pb) {
      push(null);
      return;
    }
    const finite = Boolean(pa && pm && pb);
    const deviation = pa && pm && pb
      ? Math.max(Math.abs(pm.x - (pa.x / 2 + pb.x / 2)) / xSpan,
                 Math.abs(pm.y - (pa.y / 2 + pb.y / 2)) / ySpan)
      : Infinity;
    const jump = pa && pb
      ? Math.max(Math.abs(pb.x - pa.x) / xSpan, Math.abs(pb.y - pa.y) / ySpan)
      : Infinity;

    if ((!finite || deviation > 0.005 || jump > 0.2) && depth < 4 && extraBudget >= 2) {
      extraBudget -= 2;
      interval(a, pa, mid, pm, depth + 1);
      interval(mid, pm, b, pb, depth + 1);
      return;
    }
    push(pa);
    // Uma curvatura muito grande junto de um salto descontínuo é incerta.
    // Não desenha uma ponte se o limite de refinamento foi atingido.
    if (!finite || (jump > 0.8 && deviation > 0.08)) push(null);
    else push(pm);
    push(pb);
  }

  let a = min;
  let pa = evaluate(a);
  for (let i = 1; i <= count; i++) {
    const b = i === count ? max : min + i / count * span;
    const pb = evaluate(b);
    interval(a, pa, b, pb, 0);
    a = b;
    pa = pb;
  }
  push(null);
  return segments;
}

export function sampleParametricCurve(
  xEvaluator: ScalarEvaluator,
  yEvaluator: ScalarEvaluator,
  tMin: number,
  tMax: number,
  samples: number,
  bounds: ViewportBounds,
  baseScope: EvalScope = {},
): ParametricSegments {
  return sampleAdaptiveCurve((t) => {
    try {
      const scope = { ...baseScope, t };
      const x = xEvaluator(scope);
      const y = yEvaluator(scope);
      return Number.isFinite(x) && Number.isFinite(y) ? { x, y, param: t } : null;
    } catch {
      return null;
    }
  }, tMin, tMax, samples, bounds);
}

export interface PolarSamplePoint {
  x: number;
  y: number;
  r: number;
  theta: number;
}

export type PolarSegments = PolarSamplePoint[][];

export function samplePolarCurve(
  rEvaluator: ScalarEvaluator,
  thetaMin: number,
  thetaMax: number,
  samples: number,
  bounds: ViewportBounds,
  baseScope: EvalScope = {},
): PolarSegments {
  return sampleAdaptiveCurve((theta) => {
    try {
      const r = rEvaluator({ ...baseScope, theta });
      const x = r * Math.cos(theta);
      const y = r * Math.sin(theta);
      return Number.isFinite(r) && Number.isFinite(x) && Number.isFinite(y)
        ? { x, y, r, theta }
        : null;
    } catch {
      return null;
    }
  }, thetaMin, thetaMax, samples, bounds);
}
