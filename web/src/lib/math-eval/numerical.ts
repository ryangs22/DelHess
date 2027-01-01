import type { EvalScope, ScalarEvaluator } from "./compiler";

const DEFAULT_STEP = 1e-5;

/**
 * Aproximação numérica por diferenças finitas centradas.
 * Uso exclusivo para visualização interativa; resultados simbólicos exatos vêm do SymPy.
 */
export function numericalDerivative(
  fn: ScalarEvaluator,
  variable: string,
  scope: EvalScope,
  h = DEFAULT_STEP,
): number {
  const base = scope[variable];
  if (typeof base !== "number" || !Number.isFinite(base)) return NaN;

  const scale = Math.max(1, Math.abs(base));
  const step = h * scale;
  const fPlus = fn({ ...scope, [variable]: base + step });
  const fMinus = fn({ ...scope, [variable]: base - step });

  if (Number.isFinite(fPlus) && Number.isFinite(fMinus)) {
    return (fPlus - fMinus) / (2 * step);
  }

  const fCenter = fn(scope);
  if (!Number.isFinite(fCenter)) return NaN;

  if (Number.isFinite(fPlus)) return (fPlus - fCenter) / step;
  if (Number.isFinite(fMinus)) return (fCenter - fMinus) / step;
  return NaN;
}

export function numericalGradient(
  fn: ScalarEvaluator,
  variables: readonly string[],
  scope: EvalScope,
  h = DEFAULT_STEP,
): number[] {
  return variables.map((variable) => numericalDerivative(fn, variable, scope, h));
}

export function numericalDivergence2D(
  pFn: ScalarEvaluator,
  qFn: ScalarEvaluator,
  scope: EvalScope,
  h = DEFAULT_STEP,
): number {
  const dPdx = numericalDerivative(pFn, "x", scope, h);
  const dQdy = numericalDerivative(qFn, "y", scope, h);
  if (!Number.isFinite(dPdx) || !Number.isFinite(dQdy)) return NaN;
  return dPdx + dQdy;
}

export function numericalCurl2D(
  pFn: ScalarEvaluator,
  qFn: ScalarEvaluator,
  scope: EvalScope,
  h = DEFAULT_STEP,
): number {
  const dQdx = numericalDerivative(qFn, "x", scope, h);
  const dPdy = numericalDerivative(pFn, "y", scope, h);
  if (!Number.isFinite(dQdx) || !Number.isFinite(dPdy)) return NaN;
  return dQdx - dPdy;
}

export function numericalDivergence3D(
  pFn: ScalarEvaluator,
  qFn: ScalarEvaluator,
  rFn: ScalarEvaluator,
  scope: EvalScope,
  h = DEFAULT_STEP,
): number {
  const dPdx = numericalDerivative(pFn, "x", scope, h);
  const dQdy = numericalDerivative(qFn, "y", scope, h);
  const dRdz = numericalDerivative(rFn, "z", scope, h);
  if (!Number.isFinite(dPdx) || !Number.isFinite(dQdy) || !Number.isFinite(dRdz)) {
    return NaN;
  }
  return dPdx + dQdy + dRdz;
}
