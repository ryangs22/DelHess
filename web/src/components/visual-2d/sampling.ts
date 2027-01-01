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
