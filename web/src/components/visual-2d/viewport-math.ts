export interface ViewportBounds {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export interface ScreenPoint {
  sx: number;
  sy: number;
}

export interface WorldPoint {
  x: number;
  y: number;
}

export const MIN_VIEWPORT_SPAN = 1e-5;
export const MAX_VIEWPORT_SPAN = 1e5;

/**
 * Ajusta os limites verticais em torno do centro para preservar proporção 1:1
 * entre os eixos x e y na tela (círculos permanecem círculos).
 */
export function normalizeAspectBounds(
  bounds: ViewportBounds,
  width: number,
  height: number,
): ViewportBounds {
  if (width <= 0 || height <= 0) return bounds;
  const xSpan = bounds.xMax - bounds.xMin;
  if (!Number.isFinite(xSpan) || xSpan <= 0) return bounds;

  const yCenter = (bounds.yMin + bounds.yMax) / 2;
  const targetYSpan = xSpan * (height / width);
  return {
    xMin: bounds.xMin,
    xMax: bounds.xMax,
    yMin: yCenter - targetYSpan / 2,
    yMax: yCenter + targetYSpan / 2,
  };
}

export function worldToScreen(
  x: number,
  y: number,
  bounds: ViewportBounds,
  width: number,
  height: number,
): ScreenPoint {
  const xSpan = bounds.xMax - bounds.xMin;
  const ySpan = bounds.yMax - bounds.yMin;
  return {
    sx: ((x - bounds.xMin) / xSpan) * width,
    sy: ((bounds.yMax - y) / ySpan) * height,
  };
}

export function screenToWorld(
  sx: number,
  sy: number,
  bounds: ViewportBounds,
  width: number,
  height: number,
): WorldPoint {
  const xSpan = bounds.xMax - bounds.xMin;
  const ySpan = bounds.yMax - bounds.yMin;
  return {
    x: bounds.xMin + (sx / width) * xSpan,
    y: bounds.yMax - (sy / height) * ySpan,
  };
}

/**
 * Aplica zoom multiplicativo mantendo o ponto âncora (x, y) fixo na tela.
 * factor < 1 aproxima (zoom in); factor > 1 afasta (zoom out).
 */
export function zoomBoundsAt(
  bounds: ViewportBounds,
  factor: number,
  anchorX: number,
  anchorY: number,
): ViewportBounds {
  if (!Number.isFinite(factor) || factor <= 0) return bounds;
  const xSpan = bounds.xMax - bounds.xMin;
  const ySpan = bounds.yMax - bounds.yMin;

  const nextXSpan = Math.min(MAX_VIEWPORT_SPAN, Math.max(MIN_VIEWPORT_SPAN, xSpan * factor));
  const appliedFactor = nextXSpan / xSpan;
  const nextYSpan = ySpan * appliedFactor;

  if (nextYSpan < MIN_VIEWPORT_SPAN || nextYSpan > MAX_VIEWPORT_SPAN) {
    return bounds;
  }

  const rx = (anchorX - bounds.xMin) / xSpan;
  const ry = (anchorY - bounds.yMin) / ySpan;

  const xMin = anchorX - rx * nextXSpan;
  const yMin = anchorY - ry * nextYSpan;

  return {
    xMin,
    xMax: xMin + nextXSpan,
    yMin,
    yMax: yMin + nextYSpan,
  };
}

export function panBoundsByScreenDelta(
  bounds: ViewportBounds,
  dxScreen: number,
  dyScreen: number,
  width: number,
  height: number,
): ViewportBounds {
  if (width <= 0 || height <= 0) return bounds;
  const dxWorld = (dxScreen / width) * (bounds.xMax - bounds.xMin);
  const dyWorld = (dyScreen / height) * (bounds.yMax - bounds.yMin);
  return {
    xMin: bounds.xMin - dxWorld,
    xMax: bounds.xMax - dxWorld,
    yMin: bounds.yMin + dyWorld,
    yMax: bounds.yMax + dyWorld,
  };
}

/**
 * Calcula passo agradável (família 1-2-5 * 10^k) para grade adaptativa.
 */
export function computeNiceStep(span: number, targetTicks = 8): number {
  if (!Number.isFinite(span) || span <= 0 || targetTicks <= 0) return 1;
  const rawStep = span / targetTicks;
  const power = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const fraction = rawStep / power;

  let niceFraction = 1;
  if (fraction >= 5) niceFraction = 5;
  else if (fraction >= 2) niceFraction = 2;

  return niceFraction * power;
}

export function formatTickLabel(value: number, step: number): string {
  if (Math.abs(value) < step * 1e-6) return "0";
  const decimals = step < 1 ? Math.min(6, Math.max(0, -Math.floor(Math.log10(step)) + 1)) : 0;
  const rounded = Number(value.toFixed(decimals));
  if (Math.abs(rounded) >= 1e5 || (Math.abs(rounded) > 0 && Math.abs(rounded) < 1e-4)) {
    return rounded.toExponential(1);
  }
  return String(rounded);
}
