import type { EvalScope, ScalarEvaluator } from "@/lib/math-eval";
import type { ViewportBounds, WorldPoint } from "./viewport-math";

export type ContourSegment = [WorldPoint, WorldPoint];

export interface ContourLevelResult {
  level: number;
  segments: ContourSegment[];
}

/**
 * Refina e valida a interseção estimada na aresta. Uma mudança de sinal
 * pode indicar um polo, não uma raiz: exige resíduo pequeno, não só um
 * intervalo estreito. A normalização evita depender da escala de F.
 */
function interpEdge(
  x1: number, y1: number, v1: number,
  x2: number, y2: number, v2: number,
  level: number,
  evaluate: (x: number, y: number) => number,
): WorldPoint | null {
  if (v1 === level) return { x: x1, y: y1 };
  if (v2 === level) return { x: x2, y: y2 };

  const scale = Math.max(Math.abs(level), Math.abs(v1), Math.abs(v2));
  if (scale === 0) return null;
  const target = level / scale;
  const normalizedResidual = (value: number) => {
    const difference = value - level;
    return Number.isFinite(difference) ? difference / scale : value / scale - target;
  };
  const a = normalizedResidual(v1);
  const b = normalizedResidual(v2);
  if (Math.sign(a) === Math.sign(b)) return null;
  const tolerance = 0.025 * Math.min(Math.abs(a), Math.abs(b));
  let left = 0;
  let right = 1;
  let t = Math.min(1, Math.max(0, -a / (b - a)));

  for (let iteration = 0; iteration < 20; iteration++) {
    const x = x1 + t * (x2 - x1);
    const y = y1 + t * (y2 - y1);
    const value = evaluate(x, y);
    if (!Number.isFinite(value)) return null;
    const residual = normalizedResidual(value);
    if (Math.abs(residual) <= tolerance) return { x, y };
    if (Math.sign(residual) === Math.sign(a)) left = t;
    else right = t;
    t = (left + right) / 2;
  }
  return null;
}

/**
 * Marching Squares em grade uniforme sobre a viewport visível.
 * - Ignora células com valores não finitos (fora do domínio) e valida as interseções.
 * - Resolve casos ambíguos de sela (5 e 10) amostrando o centro da célula.
 */
export function computeMarchingSquares(
  evaluator: ScalarEvaluator,
  bounds: ViewportBounds,
  gridSize: number,
  levels: readonly number[],
  baseScope: EvalScope = {},
): ContourLevelResult[] {
  const n = Math.max(16, Math.min(160, Math.floor(gridSize)));
  const xSpan = bounds.xMax - bounds.xMin;
  const ySpan = bounds.yMax - bounds.yMin;
  if (xSpan <= 0 || ySpan <= 0 || levels.length === 0) return [];

  const dx = xSpan / n;
  const dy = ySpan / n;
  const cols = n + 1;
  const values = new Float64Array(cols * cols);

  const evalCell = (x: number, y: number): number => {
    try {
      const v = evaluator({ ...baseScope, x, y });
      if (!Number.isFinite(v)) return NaN;
      return v;
    } catch {
      return NaN;
    }
  };

  for (let j = 0; j <= n; j++) {
    const y = bounds.yMin + j * dy;
    const rowOffset = j * cols;
    for (let i = 0; i <= n; i++) {
      const x = bounds.xMin + i * dx;
      values[rowOffset + i] = evalCell(x, y);
    }
  }

  return levels.map((level) => {
    const segments: ContourSegment[] = [];
    if (!Number.isFinite(level)) return { level, segments };

    for (let j = 0; j < n; j++) {
      const y0 = bounds.yMin + j * dy;
      const y1 = y0 + dy;
      const row0 = j * cols;
      const row1 = (j + 1) * cols;

      for (let i = 0; i < n; i++) {
        // Cantos: bl(0)=bottom-left, br(1)=bottom-right, tr(2)=top-right, tl(3)=top-left
        const v0 = values[row0 + i];
        const v1 = values[row0 + i + 1];
        const v2 = values[row1 + i + 1];
        const v3 = values[row1 + i];

        if (
          !Number.isFinite(v0) ||
          !Number.isFinite(v1) ||
          !Number.isFinite(v2) ||
          !Number.isFinite(v3)
        ) {
          continue;
        }

        const c0 = v0 >= level ? 1 : 0;
        const c1 = v1 >= level ? 2 : 0;
        const c2 = v2 >= level ? 4 : 0;
        const c3 = v3 >= level ? 8 : 0;
        const mask = c0 | c1 | c2 | c3;

        if (mask === 0 || mask === 15) continue;

        const x0 = bounds.xMin + i * dx;
        const x1 = x0 + dx;

        // Arestas: 0=bottom(v0-v1), 1=right(v1-v2), 2=top(v3-v2), 3=left(v0-v3)
        const e0 = () => interpEdge(x0, y0, v0, x1, y0, v1, level, evalCell);
        const e1 = () => interpEdge(x1, y0, v1, x1, y1, v2, level, evalCell);
        const e2 = () => interpEdge(x0, y1, v3, x1, y1, v2, level, evalCell);
        const e3 = () => interpEdge(x0, y0, v0, x0, y1, v3, level, evalCell);

        const add = (a: WorldPoint | null, b: WorldPoint | null) => {
          if (a && b && (a.x !== b.x || a.y !== b.y)) segments.push([a, b]);
        };

        switch (mask) {
          case 1:
          case 14:
            add(e3(), e0());
            break;
          case 2:
          case 13:
            add(e0(), e1());
            break;
          case 3:
          case 12:
            add(e3(), e1());
            break;
          case 4:
          case 11:
            add(e1(), e2());
            break;
          case 6:
          case 9:
            add(e0(), e2());
            break;
          case 7:
          case 8:
            add(e3(), e2());
            break;
          case 5: {
            const vCenter = evalCell(x0 + dx * 0.5, y0 + dy * 0.5);
            if (!Number.isFinite(vCenter)) continue;
            if (vCenter >= level) {
              add(e3(), e2());
              add(e0(), e1());
            } else {
              add(e3(), e0());
              add(e1(), e2());
            }
            break;
          }
          case 10: {
            const vCenter = evalCell(x0 + dx * 0.5, y0 + dy * 0.5);
            if (!Number.isFinite(vCenter)) continue;
            if (vCenter >= level) {
              add(e3(), e0());
              add(e1(), e2());
            } else {
              add(e3(), e2());
              add(e0(), e1());
            }
            break;
          }
        }
      }
    }

    return { level, segments };
  });
}
