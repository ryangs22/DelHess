"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Copy,
  ChevronDown,
  Eye,
  EyeOff,
  Palette,
  Plus,
  Settings2,
  Trash2,
} from "lucide-react";
import {
  MAX_SCENE_LAYERS,
  MAX_SCENE_SLIDERS,
  type LineStyle,
} from "@/lib/visual";
import { MathInput } from "@/components/math/MathInput";
import { MathViewportShell } from "@/components/math/MathViewportShell";
import { VerificationBadge } from "@/components/math/VerificationBadge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CartesianAnalysisPanel } from "./CartesianAnalysisPanel";
import { ANALYSIS_COLORS, DEFAULT_ANALYSIS, estimateDerivative, parseAnalysisConstant, sampleIntegralRegion, tangentAt, type CartesianAnalysis, type IntegralStrip } from "./cartesian-analysis";
import { LayerKindSelect } from "./LayerKindSelect";
import { GraphConstantInput } from "./GraphConstantInput";
import {
  Canvas2DViewport,
  type CartesianCurve2D,
  type ContourLayer2D,
  type ParametricCurve2D,
  type PolarCurve2D,
} from "./Canvas2DViewport";
import {
  STUDIO_COLOR_PALETTE,
  compileStudioLayer,
  createLayerOfKind,
  duplicateStudioLayer,
  nextLayerLabel,
  slidersToScope,
  syncDynamicSliders,
  type CompiledLayerState,
  type DynamicSlider,
  type StudioLayer,
  type StudioLayerKind,
} from "./studio-state";

const INITIAL_LAYERS: StudioLayer[] = [
  {
    id: "layer-f",
    kind: "cartesian2d",
    label: "f(x)",
    latex: "a\\sin(x)",
    color: STUDIO_COLOR_PALETTE[0],
    lineWidth: 2.25,
    lineStyle: "solid",
    visible: true,
  },
  {
    id: "layer-c",
    kind: "parametric2d",
    label: "c(t)",
    xLatex: "2\\cos(t)",
    yLatex: "2\\sin(t)",
    tMin: 0,
    tMax: 2 * Math.PI,
    color: STUDIO_COLOR_PALETTE[1],
    lineWidth: 2.25,
    lineStyle: "dashed",
    visible: true,
  },
];

const LINE_WIDTH_OPTIONS = [
  { label: "Fina", value: 1.5 },
  { label: "Média", value: 2.25 },
  { label: "Grossa", value: 3.25 },
] as const;

const LINE_STYLE_OPTIONS: { label: string; value: LineStyle }[] = [
  { label: "Sólida", value: "solid" },
  { label: "Tracejada", value: "dashed" },
  { label: "Pontilhada", value: "dotted" },
];

const STUDIO_PRESETS: { label: string; build: (existing: StudioLayer[]) => StudioLayer | null }[] = [
  {
    label: "Circunferência (param.)",
    build: (existing) => createLayerOfKind(existing, "parametric2d"),
  },
  {
    label: "Elipse (param.)",
    build: (existing) => {
      const base = createLayerOfKind(existing, "parametric2d");
      return base && base.kind === "parametric2d"
        ? { ...base, xLatex: "3\\cos(t)", yLatex: "1.8\\sin(t)" }
        : null;
    },
  },
  {
    label: "Lissajous",
    build: (existing) => {
      const base = createLayerOfKind(existing, "parametric2d");
      return base && base.kind === "parametric2d"
        ? { ...base, xLatex: "3\\sin(3t)", yLatex: "2.5\\sin(2t)" }
        : null;
    },
  },
  {
    label: "Cicloide",
    build: (existing) => {
      const base = createLayerOfKind(existing, "parametric2d");
      return base && base.kind === "parametric2d"
        ? { ...base, xLatex: "t-\\sin(t)", yLatex: "1-\\cos(t)", tMin: -2 * Math.PI, tMax: 2 * Math.PI }
        : null;
    },
  },
  {
    label: "Rosácea polar",
    build: (existing) => createLayerOfKind(existing, "polar2d"),
  },
  {
    label: "Cardioide",
    build: (existing) => {
      const base = createLayerOfKind(existing, "polar2d");
      return base && base.kind === "polar2d"
        ? { ...base, rLatex: "1.5(1+\\cos(\\theta))" }
        : null;
    },
  },
  {
    label: "Espiral Arquimedes",
    build: (existing) => {
      const base = createLayerOfKind(existing, "polar2d");
      return base && base.kind === "polar2d"
        ? { ...base, rLatex: "0.35\\theta", thetaMin: 0, thetaMax: 6 * Math.PI }
        : null;
    },
  },
  {
    label: "Níveis x²+y²",
    build: (existing) => createLayerOfKind(existing, "contour2d"),
  },
  {
    label: "Níveis xy",
    build: (existing) => {
      const base = createLayerOfKind(existing, "contour2d");
      return base && base.kind === "contour2d"
        ? { ...base, latex: "xy", levelsText: "-4; -1; 1; 4" }
        : null;
    },
  },
  {
    label: "Implícita x²+y²=9",
    build: (existing) => createLayerOfKind(existing, "implicit2d"),
  },
];

export function Grapher2DPreview() {
  const [layers, setLayers] = useState<StudioLayer[]>(INITIAL_LAYERS);
  const [sliders, setSliders] = useState<DynamicSlider[]>([
    { name: "a", value: 1.5, min: -5, max: 5, step: 0.1 },
  ]);
  const [editingStyleId, setEditingStyleId] = useState<string | null>(null);
  const [editingSliderName, setEditingSliderName] = useState<string | null>(null);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [analysisOpenId, setAnalysisOpenId] = useState<string | null>(null);

  const compiledLayers = useMemo<CompiledLayerState[]>(
    () => layers.map((layer) => compileStudioLayer(layer)),
    [layers],
  );

  const { activeSliders, overflowNames } = useMemo(() => {
    const synced = syncDynamicSliders(compiledLayers, sliders);
    return { activeSliders: synced.sliders, overflowNames: synced.overflowNames };
  }, [compiledLayers, sliders]);

  const scope = useMemo(() => slidersToScope(activeSliders), [activeSliders]);

  const { cartesianCurves, parametricCurves, polarCurves, contourLayers, integralStrips, tangentPoints } = useMemo(() => {
    const cartesian: CartesianCurve2D[] = [];
    const parametric: ParametricCurve2D[] = [];
    const polar: PolarCurve2D[] = [];
    const contour: ContourLayer2D[] = [];
    const integralStrips: IntegralStrip[] = [];
    const tangentPoints: { x: number; y: number }[] = [];

    for (const entry of compiledLayers) {
      if (!entry.layer.visible || !entry.ok) continue;
      const common = {
        id: entry.layer.id,
        label: entry.layer.label,
        color: entry.layer.color,
        lineWidth: entry.layer.lineWidth,
        lineStyle: entry.layer.lineStyle,
      };
      if (entry.kind === "cartesian2d") {
        cartesian.push({ ...common, evaluator: entry.evaluator });
        if (entry.layer.kind !== "cartesian2d") continue;
        const analysis = entry.layer.analysis;
        if (!analysis) continue;
        if (analysis.derivative) {
          cartesian.push({
            id: common.id + "-derivative", label: common.label.replace("(x)", "′(x)"),
            color: ANALYSIS_COLORS.derivative, lineWidth: 1.8, lineStyle: "dashed",
            evaluator: (currentScope) => estimateDerivative(entry.evaluator, currentScope),
          });
        }
        if (analysis.tangent) {
          const x = parseAnalysisConstant(analysis.tangentX);
          const tangent = x.ok ? tangentAt(entry.evaluator, scope, x.value) : null;
          if (tangent) {
            cartesian.push({
              id: common.id + "-tangent", label: "Tangente · " + common.label,
              color: ANALYSIS_COLORS.tangent, lineWidth: 1.7, lineStyle: "dotted",
              evaluator: (currentScope) => tangent.y + tangent.slope * (currentScope.x - tangent.x),
            });
            tangentPoints.push(tangent);
          }
        }
        if (analysis.integral) {
          const a = parseAnalysisConstant(analysis.lower), b = parseAnalysisConstant(analysis.upper);
          if (a.ok && b.ok) integralStrips.push(...sampleIntegralRegion(entry.evaluator, scope, a.value, b.value).strips);
        }
      } else if (entry.kind === "parametric2d" && entry.layer.kind === "parametric2d") {
        parametric.push({
          ...common,
          xEvaluator: entry.xEvaluator,
          yEvaluator: entry.yEvaluator,
          tMin: entry.layer.tMin,
          tMax: entry.layer.tMax,
        });
      } else if (entry.kind === "polar2d" && entry.layer.kind === "polar2d") {
        polar.push({
          ...common,
          rEvaluator: entry.rEvaluator,
          thetaMin: entry.layer.thetaMin,
          thetaMax: entry.layer.thetaMax,
        });
      } else if (entry.kind === "contour2d" || entry.kind === "implicit2d") {
        contour.push({
          ...common,
          evaluator: entry.evaluator,
          levels: entry.levels,
        });
      }
    }

    return {
      cartesianCurves: cartesian,
      parametricCurves: parametric,
      polarCurves: polar,
      contourLayers: contour,
      integralStrips,
      tangentPoints,
    };
  }, [compiledLayers, scope]);

  const updateLayer = useCallback((id: string, patch: Partial<StudioLayer>) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === id ? ({ ...l, ...patch } as StudioLayer) : l)),
    );
  }, []);

  const handleChangeKind = (id: string, nextKind: StudioLayerKind) => {
    if (analysisOpenId === id) setAnalysisOpenId(null);
    setLayers((prev) =>
      prev.map((l) => {
        if (l.id !== id || l.kind === nextKind) return l;
        const others = prev.filter((item) => item.id !== id);
        const template = createLayerOfKind(others, nextKind, {
          id: l.id,
          color: l.color,
          lineWidth: l.lineWidth,
          lineStyle: l.lineStyle,
          visible: l.visible,
          label: nextLayerLabel(others, nextKind),
        });
        return template ?? l;
      }),
    );
  };

  const handleAddLayer = () => {
    setLayers((prev) => {
      const created = createLayerOfKind(prev, "cartesian2d");
      return created ? [...prev, created] : prev;
    });
  };

  const handleApplyPreset = (build: (existing: StudioLayer[]) => StudioLayer | null) => {
    setLayers((prev) => {
      const created = build(prev);
      return created ? [...prev, created] : prev;
    });
    setPresetsOpen(false);
  };

  const handleDuplicateLayer = (id: string) => {
    setLayers((prev) => {
      const dup = duplicateStudioLayer(prev, id);
      return dup ? [...prev, dup] : prev;
    });
  };

  const handleDeleteLayer = (id: string) => {
    setLayers((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((l) => l.id !== id);
    });
    if (editingStyleId === id) setEditingStyleId(null);
    if (analysisOpenId === id) setAnalysisOpenId(null);
  };

  const updateSlider = (name: string, patch: Partial<DynamicSlider>) => {
    setSliders((prev) => {
      const base = prev.some((s) => s.name === name)
        ? prev
        : [...prev, ...activeSliders.filter((a) => !prev.some((p) => p.name === a.name))];
      return base.map((s) => {
        if (s.name !== name) return s;
        const next = { ...s, ...patch };
        if (![next.min, next.max, next.step, next.value].every(Number.isFinite)
          || next.min >= next.max || !Number.isFinite(next.max - next.min) || next.step <= 0) {
          return s;
        }
        next.value = Math.min(next.max, Math.max(next.min, next.value));
        return next;
      });
    });
  };

  return (
    <MathViewportShell
      title="Plano Cartesiano"
      toolbar={
        <VerificationBadge
          source="numeric"
          customLabel="Visualização numérica"
        />
      }
      controls={
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-foreground">
              Camadas ({layers.length}/{MAX_SCENE_LAYERS})
            </p>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={presetsOpen ? "default" : "ghost"}
                onClick={() => setPresetsOpen((p) => !p)}
                disabled={layers.length >= MAX_SCENE_LAYERS}
                className="h-7 rounded-full px-2.5 text-[11px]"
              >
                Exemplos
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={handleAddLayer}
                disabled={layers.length >= MAX_SCENE_LAYERS}
                className="h-7 rounded-full px-2.5 text-[11px]"
              >
                <Plus className="size-3.5" />
                <span>Adicionar</span>
              </Button>
            </div>
          </div>

          {presetsOpen && (
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-border bg-surface-subtle/60 p-2">
              {STUDIO_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleApplyPreset(preset.build)}
                  className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] text-foreground transition-colors hover:border-primary hover:bg-accent-tint"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-3">
            {compiledLayers.map((entry) => {
              const { layer, ok } = entry;
              const styleOpen = editingStyleId === layer.id;
              return (
                <div
                  key={layer.id}
                  className={cn(
                    "space-y-2 rounded-xl border border-border bg-surface-subtle/60 p-2.5 transition-opacity",
                    !layer.visible && "opacity-65",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingStyleId(styleOpen ? null : layer.id)}
                        aria-label={`Personalizar aparência de ${layer.label}`}
                        title="Cor e estilo do traçado"
                        className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-surface transition-transform hover:scale-105"
                      >
                        <span
                          className="size-3 rounded-full"
                          style={{ backgroundColor: layer.color }}
                        />
                      </button>
                      <span className="truncate font-mono text-xs font-semibold text-foreground">
                        {layer.label}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button
                        type="button"
                        variant={styleOpen ? "secondary" : "ghost"}
                        size="icon"
                        onClick={() => setEditingStyleId(styleOpen ? null : layer.id)}
                        aria-label={`Estilo de ${layer.label}`}
                        title="Cor, espessura e traçado"
                        className="size-7 rounded-lg"
                      >
                        <Palette className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => updateLayer(layer.id, { visible: !layer.visible })}
                        aria-label={layer.visible ? `Ocultar ${layer.label}` : `Mostrar ${layer.label}`}
                        title={layer.visible ? "Ocultar" : "Mostrar"}
                        className="size-7 rounded-lg"
                      >
                        {layer.visible ? (
                          <Eye className="size-3.5" />
                        ) : (
                          <EyeOff className="size-3.5 text-muted-foreground" />
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDuplicateLayer(layer.id)}
                        disabled={layers.length >= MAX_SCENE_LAYERS}
                        aria-label={`Duplicar ${layer.label}`}
                        title="Duplicar camada"
                        className="size-7 rounded-lg"
                      >
                        <Copy className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteLayer(layer.id)}
                        disabled={layers.length <= 1}
                        aria-label={`Excluir ${layer.label}`}
                        title="Excluir camada"
                        className="size-7 rounded-lg"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>

                  <LayerKindSelect
                    key={layer.id}
                    label={layer.label}
                    value={layer.kind}
                    onChange={(kind) => handleChangeKind(layer.id, kind)}
                  />

                  {styleOpen && (
                    <div className="space-y-2 rounded-lg border border-border bg-surface p-2 text-[11px]">
                      <div className="flex flex-wrap gap-1.5">
                        {STUDIO_COLOR_PALETTE.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => updateLayer(layer.id, { color: hex })}
                            aria-label={`Selecionar cor ${hex}`}
                            className={cn(
                              "size-5 rounded-full border-2 transition-transform hover:scale-110",
                              layer.color === hex
                                ? "border-foreground"
                                : "border-transparent",
                            )}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-1 pt-1">
                        {LINE_WIDTH_OPTIONS.map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => updateLayer(layer.id, { lineWidth: opt.value })}
                            className={cn(
                              "rounded-md border px-2 py-0.5 text-[11px]",
                              layer.lineWidth === opt.value
                                ? "border-primary bg-accent-tint text-foreground"
                                : "border-border text-muted-foreground",
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {LINE_STYLE_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => updateLayer(layer.id, { lineStyle: opt.value })}
                            className={cn(
                              "rounded-md border px-2 py-0.5 text-[11px]",
                              layer.lineStyle === opt.value
                                ? "border-primary bg-accent-tint text-foreground"
                                : "border-border text-muted-foreground",
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {layer.kind === "cartesian2d" && (
                    <MathInput
                      label={`Expressão de ${layer.label}`}
                      value={layer.latex}
                      onChange={(latex) => updateLayer(layer.id, { latex })}
                      variant="compact"
                      placeholder="Ex.: sin(x) ou y = x^2"
                    />
                  )}

                  {layer.kind === "parametric2d" && (
                    <div className="space-y-2">
                      <MathInput
                        label="x(t)"
                        value={layer.xLatex}
                        onChange={(xLatex) => updateLayer(layer.id, { xLatex })}
                        variant="compact"
                        placeholder="Ex.: 2\cos(t)"
                      />
                      <MathInput
                        label="y(t)"
                        value={layer.yLatex}
                        onChange={(yLatex) => updateLayer(layer.id, { yLatex })}
                        variant="compact"
                        placeholder="Ex.: 2\sin(t)"
                      />
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <GraphConstantInput
                          label="t mín"
                          value={layer.tMin}
                          onChange={(value) => updateLayer(layer.id, { tMin: value })}
                        />
                        <GraphConstantInput
                          label="t máx"
                          value={layer.tMax}
                          onChange={(value) => updateLayer(layer.id, { tMax: value })}
                        />
                      </div>
                    </div>
                  )}

                  {layer.kind === "polar2d" && (
                    <div className="space-y-2">
                      <MathInput
                        label="r(θ) · θ em radianos"
                        value={layer.rLatex}
                        onChange={(rLatex) => updateLayer(layer.id, { rLatex })}
                        variant="compact"
                        placeholder="Ex.: 1+\cos(\theta)"
                      />
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <GraphConstantInput
                          label="θ mín (rad)"
                          value={layer.thetaMin}
                          onChange={(value) => updateLayer(layer.id, { thetaMin: value })}
                        />
                        <GraphConstantInput
                          label="θ máx (rad)"
                          value={layer.thetaMax}
                          onChange={(value) => updateLayer(layer.id, { thetaMax: value })}
                        />
                      </div>
                    </div>
                  )}

                  {layer.kind === "contour2d" && (
                    <div className="space-y-2">
                      <MathInput
                        label="Função F(x, y)"
                        value={layer.latex}
                        onChange={(latex) => updateLayer(layer.id, { latex })}
                        variant="compact"
                        placeholder="Ex.: x^2 + y^2"
                      />
                      <label className="block space-y-0.5 text-[11px] text-muted-foreground">
                        <span>Níveis c</span>
                        <input
                          type="text"
                          aria-describedby={`${layer.id}-levels-help`}
                          value={layer.levelsText}
                          onChange={(e) =>
                            updateLayer(layer.id, { levelsText: e.target.value })
                          }
                          placeholder="1; 4; 9"
                          className="w-full rounded-lg border border-border bg-surface px-2.5 py-2 font-mono text-foreground"
                        />
                        <span id={`${layer.id}-levels-help`} className="block leading-snug">
                          Separe com ponto e vírgula: 0,5; 2π; 4. Listas antigas com vírgulas continuam válidas.
                        </span>
                      </label>
                    </div>
                  )}

                  {layer.kind === "implicit2d" && (
                    <MathInput
                      label="Equação implícita"
                      value={layer.latex}
                      onChange={(latex) => updateLayer(layer.id, { latex })}
                      variant="compact"
                      placeholder="Ex.: x^2 + y^2 = 9"
                    />
                  )}

                  {layer.kind === "cartesian2d" && entry.ok && entry.kind === "cartesian2d" && (
                    <div className="space-y-2">
                      <button
                        type="button"
                        aria-expanded={analysisOpenId === layer.id}
                        aria-label={`Análise de cálculo de ${layer.label}`}
                        onClick={() => setAnalysisOpenId(analysisOpenId === layer.id ? null : layer.id)}
                        className="flex min-h-9 w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground hover:border-primary"
                      >
                        <span>Análise de cálculo {layer.analysis && (layer.analysis.derivative || layer.analysis.tangent || layer.analysis.integral) ? "•" : ""}</span>
                        <ChevronDown className={cn("size-3.5 transition-transform", analysisOpenId === layer.id && "rotate-180")} />
                      </button>
                      {analysisOpenId === layer.id && (
                        <CartesianAnalysisPanel
                          latex={layer.latex}
                          evaluator={entry.evaluator}
                          scope={scope}
                          config={layer.analysis ?? DEFAULT_ANALYSIS}
                          onChange={(patch: Partial<CartesianAnalysis>) => updateLayer(layer.id, {
                            analysis: { ...(layer.analysis ?? DEFAULT_ANALYSIS), ...patch },
                          })}
                        />
                      )}
                    </div>
                  )}

                  {!ok && (
                    <p role="alert" className="text-[11px] leading-snug text-status-error">
                      {entry.error}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {activeSliders.length > 0 && (
            <div className="space-y-3 border-t border-border pt-3.5">
              <p className="text-xs font-medium text-foreground">
                Parâmetros ({activeSliders.length}/{MAX_SCENE_SLIDERS})
              </p>

              {activeSliders.map((slider) => {
                const configOpen = editingSliderName === slider.name;
                return (
                  <div key={slider.name} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <label
                        htmlFor={`slider-${slider.name}`}
                        className="font-mono font-medium text-foreground"
                      >
                        {slider.name} = {Number(slider.value.toFixed(3))}
                      </label>
                      <Button
                        type="button"
                        variant={configOpen ? "secondary" : "ghost"}
                        size="icon"
                        onClick={() =>
                          setEditingSliderName(configOpen ? null : slider.name)
                        }
                        aria-label={`Configurar intervalo de ${slider.name}`}
                        title="Configurar mínimo, máximo e passo"
                        className="size-6 rounded-md"
                      >
                        <Settings2 className="size-3.5" />
                      </Button>
                    </div>

                    <input
                      id={`slider-${slider.name}`}
                      type="range"
                      min={slider.min}
                      max={slider.max}
                      step={slider.step}
                      value={slider.value}
                      onChange={(e) =>
                        updateSlider(slider.name, { value: Number(e.target.value) })
                      }
                      aria-label={`Parâmetro ${slider.name}`}
                      className="delhess-slider"
                    />

                    {configOpen && (
                      <div className="grid grid-cols-3 gap-1.5 pt-1 text-[11px]">
                        <GraphConstantInput
                          label="Mín"
                          value={slider.min}
                          onChange={(value) => updateSlider(slider.name, { min: value })}
                          validate={(value) => value < slider.max && Number.isFinite(slider.max - value) ? null : "Deve ser menor que o máximo."}
                        />
                        <GraphConstantInput
                          label="Máx"
                          value={slider.max}
                          onChange={(value) => updateSlider(slider.name, { max: value })}
                          validate={(value) => value > slider.min && Number.isFinite(value - slider.min) ? null : "Deve ser maior que o mínimo."}
                        />
                        <GraphConstantInput
                          label="Passo"
                          value={slider.step}
                          onChange={(value) => updateSlider(slider.name, { step: value })}
                          validate={(value) => value > 0 ? null : "O passo deve ser positivo."}
                        />
                      </div>
                    )}
                  </div>
                );
              })}

              {overflowNames.length > 0 && (
                <p className="text-[11px] text-status-numeric">
                  Limite de {MAX_SCENE_SLIDERS} parâmetros atingido. Ignorados:{" "}
                  {overflowNames.join(", ")}.
                </p>
              )}
            </div>
          )}
        </div>
      }
    >
      <Canvas2DViewport
        curves={cartesianCurves}
        parametricCurves={parametricCurves}
        polarCurves={polarCurves}
        contourLayers={contourLayers}
        integralStrips={integralStrips}
        tangentPoints={tangentPoints}
        scope={scope}
        ariaLabel="Estúdio 2D com funções cartesianas, paramétricas, polares e curvas de nível"
      />
    </MathViewportShell>
  );
}
