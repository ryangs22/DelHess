"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Copy,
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
import { Canvas2DViewport, type CartesianCurve2D } from "./Canvas2DViewport";
import {
  STUDIO_COLOR_PALETTE,
  compileCartesianLayer,
  createCartesianLayer,
  duplicateCartesianLayer,
  slidersToScope,
  syncDynamicSliders,
  type CartesianLayer,
  type CompiledLayerState,
  type DynamicSlider,
} from "./studio-state";

const INITIAL_LAYERS: CartesianLayer[] = [
  {
    id: "layer-f",
    label: "f(x)",
    latex: "a\\sin(x)",
    color: STUDIO_COLOR_PALETTE[0],
    lineWidth: 2.25,
    lineStyle: "solid",
    visible: true,
  },
  {
    id: "layer-g",
    label: "g(x)",
    latex: "0.25x^2 - 1",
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

export function Grapher2DPreview() {
  const [layers, setLayers] = useState<CartesianLayer[]>(INITIAL_LAYERS);
  const [sliders, setSliders] = useState<DynamicSlider[]>([
    { name: "a", value: 1.5, min: -5, max: 5, step: 0.1 },
  ]);
  const [editingStyleId, setEditingStyleId] = useState<string | null>(null);
  const [editingSliderName, setEditingSliderName] = useState<string | null>(null);

  const compiledLayers = useMemo<CompiledLayerState[]>(
    () => layers.map((layer) => compileCartesianLayer(layer)),
    [layers],
  );

  const { activeSliders, overflowNames } = useMemo(() => {
    const synced = syncDynamicSliders(compiledLayers, sliders);
    return { activeSliders: synced.sliders, overflowNames: synced.overflowNames };
  }, [compiledLayers, sliders]);

  const scope = useMemo(() => slidersToScope(activeSliders), [activeSliders]);

  const curves = useMemo<CartesianCurve2D[]>(() => {
    const active: CartesianCurve2D[] = [];
    for (const entry of compiledLayers) {
      if (!entry.layer.visible || !entry.ok || !entry.evaluator) continue;
      active.push({
        id: entry.layer.id,
        label: entry.layer.label,
        color: entry.layer.color,
        lineWidth: entry.layer.lineWidth,
        lineStyle: entry.layer.lineStyle,
        evaluator: entry.evaluator,
      });
    }
    return active;
  }, [compiledLayers]);

  const updateLayer = useCallback((id: string, patch: Partial<CartesianLayer>) => {
    setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }, []);

  const handleAddLayer = () => {
    setLayers((prev) => {
      const created = createCartesianLayer(prev, { latex: "x" });
      return created ? [...prev, created] : prev;
    });
  };

  const handleDuplicateLayer = (id: string) => {
    setLayers((prev) => {
      const dup = duplicateCartesianLayer(prev, id);
      return dup ? [...prev, dup] : prev;
    });
  };

  const handleDeleteLayer = (id: string) => {
    setLayers((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((l) => l.id !== id);
    });
    if (editingStyleId === id) setEditingStyleId(null);
  };

  const updateSlider = (name: string, patch: Partial<DynamicSlider>) => {
    setSliders((prev) => {
      const base = prev.some((s) => s.name === name)
        ? prev
        : [...prev, ...activeSliders.filter((a) => !prev.some((p) => p.name === a.name))];
      return base.map((s) => {
        if (s.name !== name) return s;
        const next = { ...s, ...patch };
        if (next.min >= next.max) {
          next.max = next.min + 1;
        }
        next.step = Number.isFinite(next.step) && next.step > 0 ? next.step : 0.1;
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
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-foreground">
              Funções ({layers.length}/{MAX_SCENE_LAYERS})
            </p>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleAddLayer}
              disabled={layers.length >= MAX_SCENE_LAYERS}
              className="h-8 rounded-full px-3 text-xs"
            >
              <Plus className="size-3.5" />
              <span>Adicionar função</span>
            </Button>
          </div>

          <div className="space-y-3">
            {compiledLayers.map(({ layer, ok, error }) => {
              const styleOpen = editingStyleId === layer.id;
              return (
                <div
                  key={layer.id}
                  className={cn(
                    "space-y-2 rounded-xl border border-border bg-surface-subtle/60 p-2.5 transition-opacity",
                    !layer.visible && "opacity-65",
                  )}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingStyleId(styleOpen ? null : layer.id)}
                        aria-label={`Personalizar aparência de ${layer.label}`}
                        title="Cor e estilo do traçado"
                        className="inline-flex size-6 items-center justify-center rounded-full border border-border bg-surface transition-transform hover:scale-105"
                      >
                        <span
                          className="size-3 rounded-full"
                          style={{ backgroundColor: layer.color }}
                        />
                      </button>
                      <span className="font-mono text-xs font-semibold text-foreground">
                        {layer.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-0.5">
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
                        title="Duplicar função"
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
                        title="Excluir função"
                        className="size-7 rounded-lg"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>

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

                  <MathInput
                    label={`Expressão de ${layer.label}`}
                    value={layer.latex}
                    onChange={(nextLatex) => updateLayer(layer.id, { latex: nextLatex })}
                    variant="compact"
                    placeholder="Ex.: sin(x) ou y = x^2"
                  />

                  {!ok && error && (
                    <p role="alert" className="text-[11px] leading-snug text-status-error">
                      {error}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {activeSliders.length > 0 && (
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between text-xs">
                <p className="font-medium text-foreground">
                  Parâmetros ({activeSliders.length}/{MAX_SCENE_SLIDERS})
                </p>
              </div>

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
                        <label className="space-y-0.5 text-muted-foreground">
                          <span>Mín</span>
                          <input
                            type="number"
                            value={slider.min}
                            onChange={(e) =>
                              updateSlider(slider.name, { min: Number(e.target.value) })
                            }
                            className="w-full rounded-md border border-border bg-surface px-1.5 py-1 font-mono text-foreground"
                          />
                        </label>
                        <label className="space-y-0.5 text-muted-foreground">
                          <span>Máx</span>
                          <input
                            type="number"
                            value={slider.max}
                            onChange={(e) =>
                              updateSlider(slider.name, { max: Number(e.target.value) })
                            }
                            className="w-full rounded-md border border-border bg-surface px-1.5 py-1 font-mono text-foreground"
                          />
                        </label>
                        <label className="space-y-0.5 text-muted-foreground">
                          <span>Passo</span>
                          <input
                            type="number"
                            min={0.01}
                            step={0.05}
                            value={slider.step}
                            onChange={(e) =>
                              updateSlider(slider.name, { step: Number(e.target.value) })
                            }
                            className="w-full rounded-md border border-border bg-surface px-1.5 py-1 font-mono text-foreground"
                          />
                        </label>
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
        curves={curves}
        scope={scope}
        ariaLabel="Plano cartesiano interativo com múltiplas funções"
      />
    </MathViewportShell>
  );
}
