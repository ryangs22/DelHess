import { compileLatexScalar, type EvalScope, type ScalarEvaluator } from "@/lib/math-eval";
import { MAX_SCENE_LAYERS, MAX_SCENE_SLIDERS, type LineStyle } from "@/lib/visual";
import type { CartesianAnalysis } from "./cartesian-analysis";
import { parseGraphConstant } from "./graph-constants";
import { compactLatexLhs, normalizeCartesianInput } from "./normalize-cartesian";

export type StudioLayerKind =
  | "cartesian2d"
  | "parametric2d"
  | "polar2d"
  | "contour2d"
  | "implicit2d";

interface BaseStudioLayer {
  id: string;
  label: string;
  color: string;
  lineWidth: number;
  lineStyle: LineStyle;
  visible: boolean;
}

export interface CartesianStudioLayer extends BaseStudioLayer {
  kind: "cartesian2d";
  latex: string;
  analysis?: CartesianAnalysis;
}

export interface ParametricStudioLayer extends BaseStudioLayer {
  kind: "parametric2d";
  xLatex: string;
  yLatex: string;
  tMin: number;
  tMax: number;
}

export interface PolarStudioLayer extends BaseStudioLayer {
  kind: "polar2d";
  rLatex: string;
  thetaMin: number;
  thetaMax: number;
}

export interface ContourStudioLayer extends BaseStudioLayer {
  kind: "contour2d";
  latex: string;
  levelsText: string;
}

export interface ImplicitStudioLayer extends BaseStudioLayer {
  kind: "implicit2d";
  latex: string;
}

export type StudioLayer =
  | CartesianStudioLayer
  | ParametricStudioLayer
  | PolarStudioLayer
  | ContourStudioLayer
  | ImplicitStudioLayer;

/** Mantém compatibilidade com importações da Fase 4.3a */
export type CartesianLayer = StudioLayer;

export interface DynamicSlider {
  name: string;
  value: number;
  min: number;
  max: number;
  step: number;
}

export type CompiledLayerState =
  | {
      layer: StudioLayer;
      ok: true;
      kind: "cartesian2d";
      evaluator: ScalarEvaluator;
      variables: string[];
      error?: undefined;
    }
  | {
      layer: StudioLayer;
      ok: true;
      kind: "parametric2d";
      xEvaluator: ScalarEvaluator;
      yEvaluator: ScalarEvaluator;
      variables: string[];
      error?: undefined;
    }
  | {
      layer: StudioLayer;
      ok: true;
      kind: "polar2d";
      rEvaluator: ScalarEvaluator;
      variables: string[];
      error?: undefined;
    }
  | {
      layer: StudioLayer;
      ok: true;
      kind: "contour2d" | "implicit2d";
      evaluator: ScalarEvaluator;
      levels: number[];
      variables: string[];
      error?: undefined;
    }
  | {
      layer: StudioLayer;
      ok: false;
      kind: StudioLayerKind;
      error: string;
      variables: string[];
    };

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

const CARTESIAN_NAME_POOL = ["f", "g", "h", "p", "q", "r", "s", "u"] as const;

export function nextLayerLabel(
  existing: readonly StudioLayer[],
  kind: StudioLayerKind = "cartesian2d",
): string {
  const used = new Set(existing.map((l) => l.label));
  if (kind === "parametric2d") {
    for (let i = 1; i <= 12; i++) {
      const candidate = i === 1 ? "c(t)" : `c_${i}(t)`;
      if (!used.has(candidate)) return candidate;
    }
  }
  if (kind === "polar2d") {
    for (let i = 1; i <= 12; i++) {
      const candidate = i === 1 ? "r(θ)" : `r_${i}(θ)`;
      if (!used.has(candidate)) return candidate;
    }
  }
  if (kind === "contour2d") {
    for (let i = 1; i <= 12; i++) {
      const candidate = i === 1 ? "F(x,y)" : `F_${i}(x,y)`;
      if (!used.has(candidate)) return candidate;
    }
  }
  if (kind === "implicit2d") {
    for (let i = 1; i <= 12; i++) {
      const candidate = i === 1 ? "Eq. 1" : `Eq. ${i}`;
      if (!used.has(candidate)) return candidate;
    }
  }

  for (const name of CARTESIAN_NAME_POOL) {
    const candidate = `${name}(x)`;
    if (!used.has(candidate)) return candidate;
  }
  let idx = existing.length + 1;
  while (used.has(`f_${idx}(x)`)) idx++;
  return `f_${idx}(x)`;
}

export const nextFunctionLabel = (existing: readonly StudioLayer[]) =>
  nextLayerLabel(existing, "cartesian2d");

export function nextLayerColor(existing: readonly StudioLayer[]): string {
  const used = new Set(existing.map((l) => l.color.toLowerCase()));
  for (const color of STUDIO_COLOR_PALETTE) {
    if (!used.has(color.toLowerCase())) return color;
  }
  return STUDIO_COLOR_PALETTE[existing.length % STUDIO_COLOR_PALETTE.length];
}

export function createLayerOfKind(
  existing: readonly StudioLayer[],
  kind: StudioLayerKind,
  overrides: Partial<BaseStudioLayer> = {},
): StudioLayer | null {
  if (existing.length >= MAX_SCENE_LAYERS) return null;
  const id =
    overrides.id ??
    `layer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const base: BaseStudioLayer = {
    id,
    label: overrides.label ?? nextLayerLabel(existing, kind),
    color: overrides.color ?? nextLayerColor(existing),
    lineWidth: overrides.lineWidth ?? 2.25,
    lineStyle: overrides.lineStyle ?? "solid",
    visible: overrides.visible ?? true,
  };

  switch (kind) {
    case "cartesian2d":
      return { ...base, kind: "cartesian2d", latex: "x" };
    case "parametric2d":
      return {
        ...base,
        kind: "parametric2d",
        xLatex: "2\\cos(t)",
        yLatex: "2\\sin(t)",
        tMin: 0,
        tMax: 2 * Math.PI,
      };
    case "polar2d":
      return {
        ...base,
        kind: "polar2d",
        rLatex: "2\\cos(3\\theta)",
        thetaMin: 0,
        thetaMax: 2 * Math.PI,
      };
    case "contour2d":
      return {
        ...base,
        kind: "contour2d",
        latex: "x^2 + y^2",
        levelsText: "1; 4; 9",
      };
    case "implicit2d":
      return {
        ...base,
        kind: "implicit2d",
        latex: "x^2 + y^2 = 9",
      };
  }
}

export function createCartesianLayer(
  existing: readonly StudioLayer[],
  overrides: Partial<CartesianStudioLayer> = {},
): CartesianStudioLayer | null {
  const created = createLayerOfKind(existing, "cartesian2d", overrides);
  if (!created || created.kind !== "cartesian2d") return null;
  return { ...created, latex: overrides.latex ?? "" };
}

export function duplicateStudioLayer(
  existing: readonly StudioLayer[],
  sourceId: string,
): StudioLayer | null {
  if (existing.length >= MAX_SCENE_LAYERS) return null;
  const source = existing.find((l) => l.id === sourceId);
  if (!source) return null;
  const id = `layer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    ...source,
    id,
    label: nextLayerLabel(existing, source.kind),
    color: nextLayerColor(existing),
  };
}

export const duplicateCartesianLayer = duplicateStudioLayer;

export function parseLevelsInput(raw: string): { ok: true; levels: number[] } | { ok: false; error: string } {
  const parts = raw
    .split(raw.includes(";") ? ";" : ",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) {
    return { ok: false, error: "Informe ao menos um nível numérico (ex.: 1, 4, 9)." };
  }
  if (parts.length > 16) {
    return { ok: false, error: "Informe no máximo 16 níveis por camada." };
  }
  const levels: number[] = [];
  for (const part of parts) {
    const parsed = parseGraphConstant(part);
    if (!parsed.ok) {
      return { ok: false, error: `Nível inválido: '${part}'. Use números reais.` };
    }
    if (!levels.includes(parsed.value)) levels.push(parsed.value);
  }
  return { ok: true, levels };
}

export function normalizeImplicitInput(
  rawLatex: string,
): { ok: true; diffLatex: string } | { ok: false; error: string } {
  if (typeof rawLatex !== "string" || rawLatex.trim().length === 0) {
    return { ok: false, error: "Digite uma equação implícita (ex.: x^2 + y^2 = 9)." };
  }
  const trimmed = rawLatex.trim();
  const eqIndex = trimmed.indexOf("=");
  if (eqIndex === -1) {
    return { ok: true, diffLatex: trimmed };
  }
  if (trimmed.indexOf("=", eqIndex + 1) !== -1) {
    return { ok: false, error: "Use apenas um sinal de igualdade na equação implícita." };
  }
  const lhs = trimmed.slice(0, eqIndex).trim();
  const rhs = trimmed.slice(eqIndex + 1).trim();
  if (!lhs || !rhs) {
    return { ok: false, error: "Complete ambos os lados da equação (ex.: x^2 + y^2 = 9)." };
  }
  return { ok: true, diffLatex: `(${lhs})-(${rhs})` };
}

type CachedScalar =
  | { ok: true; evaluator: ScalarEvaluator; variables: string[] }
  | { ok: false; error: string };

const MAX_COMPILE_CACHE = 96;
const scalarCache = new Map<string, CachedScalar>();

function compileScalarCached(latex: string): CachedScalar {
  const cached = scalarCache.get(latex);
  if (cached) return cached;

  const compiled = compileLatexScalar(latex);
  const entry: CachedScalar = compiled.ok
    ? { ok: true, evaluator: compiled.evaluate, variables: compiled.variables }
    : { ok: false, error: compiled.error };

  if (scalarCache.size >= MAX_COMPILE_CACHE) {
    const oldest = scalarCache.keys().next().value;
    if (oldest !== undefined) scalarCache.delete(oldest);
  }
  scalarCache.set(latex, entry);
  return entry;
}

function normalizeExplicitFunction(raw: string, lhsPattern: RegExp, example: string): CachedScalar {
  const parts = raw.split("=");
  if (parts.length === 1) return compileScalarCached(raw);
  if (parts.length !== 2 || !lhsPattern.test(compactLatexLhs(parts[0])) || !parts[1].trim()) {
    return { ok: false, error: `Informe apenas a expressão ou use ${example}.` };
  }
  return compileScalarCached(parts[1].trim());
}

function independentVarsForKind(kind: StudioLayerKind): Set<string> {
  switch (kind) {
    case "cartesian2d":
      return new Set(["x", "y"]);
    case "parametric2d":
      return new Set(["t", "x", "y"]);
    case "polar2d":
      return new Set(["theta", "x", "y"]);
    case "contour2d":
    case "implicit2d":
      return new Set(["x", "y"]);
  }
}

export function compileStudioLayer(layer: StudioLayer): CompiledLayerState {
  switch (layer.kind) {
    case "cartesian2d": {
      const normalized = normalizeCartesianInput(layer.latex);
      if (!normalized.ok) {
        return { layer, ok: false, kind: layer.kind, error: normalized.error, variables: [] };
      }
      const compiled = compileScalarCached(normalized.expressionLatex);
      if (!compiled.ok) {
        return { layer, ok: false, kind: layer.kind, error: compiled.error, variables: [] };
      }
      if (compiled.variables.includes("y")) {
        return {
          layer,
          ok: false,
          kind: layer.kind,
          error: "No modo cartesiano, use apenas x como variável independente.",
          variables: [],
        };
      }
      return {
        layer,
        ok: true,
        kind: "cartesian2d",
        evaluator: compiled.evaluator,
        variables: compiled.variables,
      };
    }

    case "parametric2d": {
      if (!Number.isFinite(layer.tMin) || !Number.isFinite(layer.tMax) || !Number.isFinite(layer.tMax - layer.tMin) || layer.tMin >= layer.tMax) {
        return {
          layer,
          ok: false,
          kind: layer.kind,
          error: "O intervalo de t deve ter t mín < t máx.",
          variables: [],
        };
      }
      const cx = normalizeExplicitFunction(layer.xLatex, /^x\(t\)$/, "x(t) = ...");
      if (!cx.ok) {
        return { layer, ok: false, kind: layer.kind, error: `x(t): ${cx.error}`, variables: [] };
      }
      const cy = normalizeExplicitFunction(layer.yLatex, /^y\(t\)$/, "y(t) = ...");
      if (!cy.ok) {
        return { layer, ok: false, kind: layer.kind, error: `y(t): ${cy.error}`, variables: [] };
      }
      const vars = Array.from(new Set([...cx.variables, ...cy.variables])).sort();
      if (vars.some((variable) => variable === "x" || variable === "y")) {
        return { layer, ok: false, kind: layer.kind, error: "Use t como variável independente das duas expressões paramétricas, não x ou y.", variables: [] };
      }
      return {
        layer,
        ok: true,
        kind: "parametric2d",
        xEvaluator: cx.evaluator,
        yEvaluator: cy.evaluator,
        variables: vars,
      };
    }

    case "polar2d": {
      if (
        !Number.isFinite(layer.thetaMin) ||
        !Number.isFinite(layer.thetaMax) ||
        !Number.isFinite(layer.thetaMax - layer.thetaMin) ||
        layer.thetaMin >= layer.thetaMax
      ) {
        return {
          layer,
          ok: false,
          kind: layer.kind,
          error: "O intervalo de θ deve ter θ mín < θ máx.",
          variables: [],
        };
      }
      const cr = normalizeExplicitFunction(
        layer.rLatex,
        /^r\((?:theta|\\theta|θ)\)$/,
        "r(θ) = ...",
      );
      if (!cr.ok) {
        return { layer, ok: false, kind: layer.kind, error: cr.error, variables: [] };
      }
      if (cr.variables.some((variable) => variable === "x" || variable === "y")) {
        return { layer, ok: false, kind: layer.kind, error: "Use θ como variável independente polar, não x ou y.", variables: [] };
      }
      return {
        layer,
        ok: true,
        kind: "polar2d",
        rEvaluator: cr.evaluator,
        variables: cr.variables,
      };
    }

    case "contour2d": {
      const levelsParsed = parseLevelsInput(layer.levelsText);
      if (!levelsParsed.ok) {
        return { layer, ok: false, kind: layer.kind, error: levelsParsed.error, variables: [] };
      }
      const cf = normalizeExplicitFunction(
        layer.latex,
        /^[Ffgh]\(x,y\)$/,
        "F(x,y) = ...",
      );
      if (!cf.ok) {
        return { layer, ok: false, kind: layer.kind, error: cf.error, variables: [] };
      }
      return {
        layer,
        ok: true,
        kind: "contour2d",
        evaluator: cf.evaluator,
        levels: levelsParsed.levels,
        variables: cf.variables,
      };
    }

    case "implicit2d": {
      const normalized = normalizeImplicitInput(layer.latex);
      if (!normalized.ok) {
        return { layer, ok: false, kind: layer.kind, error: normalized.error, variables: [] };
      }
      const cf = compileScalarCached(normalized.diffLatex);
      if (!cf.ok) {
        return { layer, ok: false, kind: layer.kind, error: cf.error, variables: [] };
      }
      return {
        layer,
        ok: true,
        kind: "implicit2d",
        evaluator: cf.evaluator,
        levels: [0],
        variables: cf.variables,
      };
    }
  }
}

export const compileCartesianLayer = compileStudioLayer;

export function syncDynamicSliders(
  compiledLayers: readonly CompiledLayerState[],
  currentSliders: readonly DynamicSlider[],
): { sliders: DynamicSlider[]; overflowNames: string[] } {
  const detected: string[] = [];
  const seen = new Set<string>();

  for (const entry of compiledLayers) {
    if (!entry.ok) continue;
    const reserved = independentVarsForKind(entry.kind);
    for (const v of entry.variables) {
      if (reserved.has(v) || seen.has(v)) continue;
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
  detail?: string;
  screenDistancePx: number;
}

export interface CurveInspectTarget {
  id: string;
  label?: string;
  color?: string;
  evaluator: ScalarEvaluator;
}

export function formatInspectorValue(value: number): string {
  if (!Number.isFinite(value)) return "Indefinido";
  if (Math.abs(value) < 1e-9) return "0";
  if (Math.abs(value) >= 1e5 || Math.abs(value) < 1e-3) {
    return value.toExponential(3);
  }
  return Number(value.toFixed(4)).toString();
}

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

export interface SampledInspectCandidate {
  curveId: string;
  label: string;
  color: string;
  x: number;
  y: number;
  detail?: string;
}

export function findNearestSampledCandidate(
  candidates: readonly SampledInspectCandidate[],
  worldX: number,
  worldY: number,
  pxPerUnitX: number,
  pxPerUnitY: number,
  maxDistancePx = 28,
): InspectedCurvePoint | null {
  if (
    !Number.isFinite(worldX) ||
    !Number.isFinite(worldY) ||
    pxPerUnitX <= 0 ||
    pxPerUnitY <= 0
  ) {
    return null;
  }

  let best: InspectedCurvePoint | null = null;
  for (const pt of candidates) {
    const distPx = Math.hypot((pt.x - worldX) * pxPerUnitX, (pt.y - worldY) * pxPerUnitY);
    if (distPx <= maxDistancePx && (!best || distPx < best.screenDistancePx)) {
      best = {
        curveId: pt.curveId,
        label: pt.label,
        color: pt.color,
        x: pt.x,
        y: pt.y,
        detail: pt.detail,
        screenDistancePx: distPx,
      };
    }
  }
  return best;
}
