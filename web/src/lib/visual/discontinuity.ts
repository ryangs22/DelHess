/**
 * Utilitários para detecção de descontinuidades, assíntotas verticais e
 * singularidades em amostragem 1D/2D/3D sem conectar segmentos indevidamente.
 */

export function shouldBreakSegment2D(
  yPrev: number,
  yCurr: number,
  yRange: number,
  jumpRatio = 0.85,
): boolean {
  if (!Number.isFinite(yPrev) || !Number.isFinite(yCurr)) {
    return true;
  }
  const safeRange = Number.isFinite(yRange) && yRange > 0 ? yRange : 1;
  const delta = Math.abs(yCurr - yPrev);

  // Salto abrupto proporcional à altura visível da viewport, típico de polos (1/x, tan(x))
  if (delta > safeRange * jumpRatio && yPrev * yCurr < 0) {
    return true;
  }

  // Valor extremo fora de escala razoável (ex.: tan(pi/2) em float64)
  if (Math.abs(yPrev) > safeRange * 50 || Math.abs(yCurr) > safeRange * 50) {
    return true;
  }

  return false;
}

export function isValidSurfaceTriangle(
  z0: number,
  z1: number,
  z2: number,
  maxAbsJump: number,
): boolean {
  if (!Number.isFinite(z0) || !Number.isFinite(z1) || !Number.isFinite(z2)) {
    return false;
  }
  const d01 = Math.abs(z0 - z1);
  const d12 = Math.abs(z1 - z2);
  const d20 = Math.abs(z2 - z0);
  return d01 <= maxAbsJump && d12 <= maxAbsJump && d20 <= maxAbsJump;
}
