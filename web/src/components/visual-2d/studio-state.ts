import { compileLatexScalar, type EvalScope, type ScalarEvaluator } from "@/lib/math-eval";
import { MAX_SCENE_LAYERS, MAX_SCENE_SLIDERS, type LineStyle } from "@/lib/visual";
import { normalizeCartesianInput } from "./normalize-cartesian";

export interface CartesianLayer {
  id: string;
  label: string;
  latex: string;
  color: string;
  lineWidth: number;
  lineStyle: LineStyle;
  visible: boolean;
}

export interface DynamicSlider {
  name: string;
  value: number;
  min: number;
  max: number;
  step: number;
}

export interface CompiledLayerState {
  layer: CartesianLayer;
  ok: boolean;
  error?: string;
  evaluator?: ScalarEvaluator;
  variables: string[];
}

export const STUDIO_COLOR_PALETTE = [
  "#b64d78", // Rosa intenso DelHess
  "#047857", // Esmeralda
  "#2563eb", // Azul
  "#b45309", // Âmbar
  "#7c3aed", // Violeta
  "#0d9488", // Teal
  "#db2777", // Rosa vivo
  "#64748b", // Ardósia
] as const;

const FUNCTION_NAME_POOL = ["f", "g", "h", "p", "q", "r", "s", "u"] as const;
const RESERVED_CARTESIAN_VARS = new Set(["x", "y"]);

export function nextFunctionLabel(existing: readonly CartesianLayer[]): string {
  const used = new Set(existing.map((l) => l.label));
  for (const name of FUNCTION_NAME_POOL) {
    const candidate = `${name}(x)`;
    if (!used.has(candidate)) return candidate;
  }
  let idx = existing.length + 1;
  while (used.has(`f_${idx}(x)`)) idx++;
  return `f_${idx}(x)`;
}

export function nextLayerColor(existing: readonly CartesianLayer[]): string {
  const used = new Set(existing.map((l) => l.color.toLowerCase()));
  for (const color of STUDIO_COLOR_PALETTE) {
    if (!used.has(color.toLowerCase())) return color;
  }
  return STUDIO_COLOR_PALETTE[existing.length % STUDIO_COLOR_PALETTE.length];
}

export function createCartesianLayer(
  existing: readonly CartesianLayer[],
  overrides: Partial<CartesianLayer> = {},
): CartesianLayer | null {
  if (existing.length >= MAX_SCENE_LAYERS) return null;
  const id = overrides.id ?? `layer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    label: overrides.label ?? nextFunctionLabel(existing),
    latex: overrides.latex ?? "",
    color: overrides.color ?? nextLayerColor(existing),
    lineWidth: overrides.lineWidth ?? 2.25,
    lineStyle: overrides.lineStyle ?? "solid",
    visible: overrides.visible ?? true,
  };
}

export function duplicateCartesianLayer(
  existing: readonly CartesianLayer[],
  sourceId: string,
): CartesianLayer | null {
  if (existing.length >= MAX_SCENE_LAYERS) return null;
  const source = existing.find((l) => l.id === sourceId);
  if (!source) return null;
  return createCartesianLayer(existing, {
    latex: source.latex,
    lineWidth: source.lineWidth,
    lineStyle: source.lineStyle,
    visible: source.visible,
  });
}

const MAX_COMPILE_CACHE = 64;
const compileCache = new Map<
  string,
  { ok: true; evaluator: ScalarEvaluator; variables: string[] } | { ok: false; error: string }
>();

export function compileCartesianLayer(layer: CartesianLayer): CompiledLayerState {
  const cached = compileCache.get(layer.latex);
  if (cached) {
    return cached.ok
      ? { layer, ok: true, evaluator: cached.evaluator, variables: cached.variables }
      : { layer, ok: false, error: cached.error, variables: [] };
  }

  const normalized = normalizeCartesianInput(layer.latex);
  if (!normalized.ok) {
    if (compileCache.size >= MAX_COMPILE_CACHE) {
      const oldestKey = compileCache.keys().next().value;
      if (oldestKey !== undefined) compileCache.delete(oldestKey);
    }
    compileCache.set(layer.latex, { ok: false, error: normalized.error });
    return { layer, ok: false, error: normalized.error, variables: [] };
  }
  const compiled = compileLatexScalar(normalized.expressionLatex);
  if (!compiled.ok) {
    if (compileCache.size >= MAX_COMPILE_CACHE) {
      const oldestKey = compileCache.keys().next().value;
      if (oldestKey !== undefined) compileCache.delete(oldestKey);
    }
    compileCache.set(layer.latex, { ok: false, error: compiled.error });
    return { layer, ok: false, error: compiled.error, variables: [] };
  }
  if (compiled.variables.includes("y")) {
    const msg =
      "No modo cartesiano, use apenas x como variável independente (y não é permitido no lado direito).";
    if (compileCache.size >= MAX_COMPILE_CACHE) {
      const oldestKey = compileCache.keys().next().value;
      if (oldestKey !== undefined) compileCache.delete(oldestKey);
    }
    compileCache.set(layer.latex, { ok: false, error: msg });
    return { layer, ok: false, error: msg, variables: [] };
  }

  if (compileCache.size >= MAX_COMPILE_CACHE) {
    const oldestKey = compileCache.keys().next().value;
    if (oldestKey !== undefined) compileCache.delete(oldestKey);
  }
  compileCache.set(layer.latex, {
    ok: true,
    evaluator: compiled.evaluate,
    variables: compiled.variables,
  });
  return {
    layer,
    ok: true,
    evaluator: compiled.evaluate,
    variables: compiled.variables,
  };
}

/**
 * Sincroniza a lista de sliders com os parâmetros livres detectados nas camadas,
 * preservando valores e limites já configurados pelo usuário e respeitando MAX_SCENE_SLIDERS.
 */
export function syncDynamicSliders(
  compiledLayers: readonly CompiledLayerState[],
  currentSliders: readonly DynamicSlider[],
): { sliders: DynamicSlider[]; overflowNames: string[] } {
  const detected: string[] = [];
  const seen = new Set<string>();

  for (const entry of compiledLayers) {
    if (!entry.ok) continue;
    for (const v of entry.variables) {
      if (RESERVED_CARTESIAN_VARS.has(v) || seen.has(v)) continue;
      seen.add(v);
      detected.push(v);
    }
  }

  const existingMap = new Map(currentSliders.map((s) => [s.name, s]));
  const activeNames = detected.slice(0, MAX_SCENE_SLIDERS);
  const overflowNames = detected.slice(MAX_SCENE_SLIDERS);

  const sliders: DynamicSlider[] = activeNames.map((name) => {
    const prev = existingMap.get(name);
    if (prev) return prev;
    return { name, value: 1, min: -5, max: 5, step: 0.1 };
  });

  return { sliders, overflowNames };
}

export function slidersToScope(sliders: readonly DynamicSlider[]): EvalScope {
  const scope: EvalScope = {};
  for (const s of sliders) {
    scope[s.name] = s.value;
  }
  return scope;
}

export interface InspectedCurvePoint {
  curveId: string;
  label: string;
  color: string;
  x: number;
  y: number;
  screenDistancePx: number;
}

export interface CurveInspectTarget {
  id: string;
  label?: string;
  color?: string;
  evaluator: ScalarEvaluator;
}

/**
 * Encontra a curva válida mais próxima do cursor dentro de um raio em pixels,
 * respeitando domínio e descontinuidades.
 */
export function findNearestCurvePoint(
  curves: readonly CurveInspectTarget[],
  worldX: number,
  worldY: number,
  pxPerUnitY: number,
  scope: EvalScope,
  maxDistancePx = 28,
): InspectedCurvePoint | null {
  if (!Number.isFinite(worldX) || !Number.isFinite(worldY) || pxPerUnitY <= 0) {
    return null;
  }

  let best: InspectedCurvePoint | null = null;
  for (const curve of curves) {
    let y = NaN;
    try {
      y = curve.evaluator({ ...scope, x: worldX });
    } catch {
      y = NaN;
    }
    if (!Number.isFinite(y)) continue;

    const distPx = Math.abs(y - worldY) * pxPerUnitY;
    if (distPx <= maxDistancePx && (!best || distPx < best.screenDistancePx)) {
      best = {
        curveId: curve.id,
        label: curve.label ?? curve.id,
        color: curve.color ?? "#b64d78",
        x: worldX,
        y,
        screenDistancePx: distPx,
      };
    }
  }
  return best;
}

export function formatInspectorValue(value: number): string {
  if (!Number.isFinite(value)) return "Indefinido";
  if (Math.abs(value) < 1e-9) return "0";
  if (Math.abs(value) >= 1e5 || Math.abs(value) < 1e-3) {
    return value.toExponential(3);
  }
  return Number(value.toFixed(4)).toString();
}
