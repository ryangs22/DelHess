"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Crosshair, HelpCircle, Minus, Plus, RotateCcw } from "lucide-react";
import type { EvalScope, ScalarEvaluator } from "@/lib/math-eval";
import {
  getQualityBudget,
  recommendVisualQuality,
  type VisualQualityPreset,
} from "@/lib/visual";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { sampleCartesianCurve } from "./sampling";
import {
  computeNiceStep,
  formatTickLabel,
  normalizeAspectBounds,
  panBoundsByScreenDelta,
  screenToWorld,
  worldToScreen,
  zoomBoundsAt,
  type ViewportBounds,
} from "./viewport-math";

export interface CartesianCurve2D {
  id: string;
  evaluator: ScalarEvaluator;
  color?: string;
  lineWidth?: number;
  label?: string;
}

interface Canvas2DViewportProps {
  curves: CartesianCurve2D[];
  scope?: EvalScope;
  initialBounds?: ViewportBounds;
  quality?: VisualQualityPreset;
  ariaLabel?: string;
  className?: string;
  onBoundsChange?: (bounds: ViewportBounds) => void;
}

const DEFAULT_BOUNDS: ViewportBounds = {
  xMin: -8,
  xMax: 8,
  yMin: -5,
  yMax: 5,
};

interface ThemeColors {
  background: string;
  gridMinor: string;
  gridMajor: string;
  axis: string;
  label: string;
  defaultCurve: string;
}

function readThemeColors(el: HTMLElement): ThemeColors {
  const styles = getComputedStyle(el);
  const rootStyles = getComputedStyle(document.documentElement);
  const isDark = document.documentElement.classList.contains("dark");
  const getVar = (name: string, fallback: string) =>
    styles.getPropertyValue(name).trim() ||
    rootStyles.getPropertyValue(name).trim() ||
    fallback;

  return {
    background: getVar("--surface", isDark ? "#1c1c26" : "#ffffff"),
    gridMinor: isDark ? "rgba(255, 255, 255, 0.025)" : "rgba(23, 22, 28, 0.03)",
    gridMajor: isDark ? "rgba(255, 255, 255, 0.095)" : "rgba(23, 22, 28, 0.1)",
    axis: isDark ? "rgba(245, 243, 244, 0.48)" : "rgba(23, 22, 28, 0.48)",
    label: getVar("--muted-foreground", isDark ? "#aba7b2" : "#595462"),
    defaultCurve: getVar("--primary", isDark ? "#b64d78" : "#9e3c66"),
  };
}

function subscribeQualityHints(listener: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", listener);
  window.addEventListener("resize", listener);
  return () => {
    media.removeEventListener("change", listener);
    window.removeEventListener("resize", listener);
  };
}

function getClientQualitySnapshot(): VisualQualityPreset {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return recommendVisualQuality({
    deviceMemoryGb: nav.deviceMemory,
    hardwareConcurrency: navigator.hardwareConcurrency,
    viewportWidth: window.innerWidth,
    prefersReducedMotion: reduced,
  });
}

function getServerQualitySnapshot(): VisualQualityPreset {
  return "medium";
}

export function Canvas2DViewport({
  curves,
  scope = {},
  initialBounds = DEFAULT_BOUNDS,
  quality,
  ariaLabel = "Plano cartesiano interativo 2D",
  className,
  onBoundsChange,
}: Canvas2DViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const [size, setSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [rawBounds, setRawBounds] = useState<ViewportBounds>(initialBounds);
  const [themeTick, setThemeTick] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const autoQuality = useSyncExternalStore(
    subscribeQualityHints,
    getClientQualitySnapshot,
    getServerQualitySnapshot,
  );

  const activePointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const lastPinchDist = useRef<number | null>(null);

  const effectiveQuality = quality ?? autoQuality;
  const budget = getQualityBudget(effectiveQuality);
  const bounds = normalizeAspectBounds(rawBounds, size.width, size.height);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setThemeTick((t) => t + 1);
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(0, Math.floor(entry.contentRect.width));
      const h = Math.max(0, Math.floor(entry.contentRect.height));
      setSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (size.width > 0 && size.height > 0) {
      onBoundsChange?.(bounds);
    }
  }, [bounds, size.width, size.height, onBoundsChange]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.width <= 0 || size.height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, budget.maxDpr);
    const targetW = Math.round(size.width * dpr);
    const targetH = Math.round(size.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    const colors = readThemeColors(canvas);
    const { width, height } = size;

    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, width, height);

    const xSpan = bounds.xMax - bounds.xMin;
    const ySpan = bounds.yMax - bounds.yMin;
    const targetTicks = Math.max(4, Math.min(12, Math.floor(width / 90)));
    const majorStep = computeNiceStep(xSpan, targetTicks);
    const minorStep = majorStep / 5;

    // Grade secundária
    ctx.strokeStyle = colors.gridMinor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    const xMinorStart = Math.floor(bounds.xMin / minorStep) * minorStep;
    for (let x = xMinorStart; x <= bounds.xMax; x += minorStep) {
      const { sx } = worldToScreen(x, 0, bounds, width, height);
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height);
    }
    const yMinorStart = Math.floor(bounds.yMin / minorStep) * minorStep;
    for (let y = yMinorStart; y <= bounds.yMax; y += minorStep) {
      const { sy } = worldToScreen(0, y, bounds, width, height);
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
    }
    ctx.stroke();

    // Grade principal
    ctx.strokeStyle = colors.gridMajor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    const xMajorStart = Math.floor(bounds.xMin / majorStep) * majorStep;
    for (let x = xMajorStart; x <= bounds.xMax; x += majorStep) {
      const { sx } = worldToScreen(x, 0, bounds, width, height);
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height);
    }
    const yMajorStart = Math.floor(bounds.yMin / majorStep) * majorStep;
    for (let y = yMajorStart; y <= bounds.yMax; y += majorStep) {
      const { sy } = worldToScreen(0, y, bounds, width, height);
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
    }
    ctx.stroke();

    // Eixos cartesianos
    const origin = worldToScreen(0, 0, bounds, width, height);
    ctx.strokeStyle = colors.axis;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (origin.sx >= 0 && origin.sx <= width) {
      ctx.moveTo(origin.sx, 0);
      ctx.lineTo(origin.sx, height);
    }
    if (origin.sy >= 0 && origin.sy <= height) {
      ctx.moveTo(0, origin.sy);
      ctx.lineTo(width, origin.sy);
    }
    ctx.stroke();

    // Marcações numéricas e origem
    ctx.fillStyle = colors.label;
    ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";

    const axisY = Math.min(height - 18, Math.max(14, origin.sy + 14));
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let x = xMajorStart; x <= bounds.xMax; x += majorStep) {
      if (Math.abs(x) < majorStep * 1e-6) continue;
      const { sx } = worldToScreen(x, 0, bounds, width, height);
      if (sx < 16 || sx > width - 16) continue;
      ctx.fillText(formatTickLabel(x, majorStep), sx, axisY - 10);
    }

    const axisX = Math.min(width - 10, Math.max(36, origin.sx - 6));
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let y = yMajorStart; y <= bounds.yMax; y += majorStep) {
      if (Math.abs(y) < majorStep * 1e-6) continue;
      const { sy } = worldToScreen(0, y, bounds, width, height);
      if (sy < 12 || sy > height - 12) continue;
      ctx.fillText(formatTickLabel(y, majorStep), axisX, sy);
    }

    if (
      origin.sx >= 14 &&
      origin.sx <= width - 10 &&
      origin.sy >= 10 &&
      origin.sy <= height - 16
    ) {
      ctx.textAlign = "right";
      ctx.textBaseline = "top";
      ctx.fillText("0", origin.sx - 5, origin.sy + 4);
    }

    // Curvas cartesianas
    for (const curve of curves) {
      const segments = sampleCartesianCurve(
        curve.evaluator,
        bounds,
        budget.curveSamples1D,
        scope,
      );
      if (segments.length === 0) continue;

      ctx.strokeStyle = curve.color ?? colors.defaultCurve;
      ctx.lineWidth = curve.lineWidth ?? 2.25;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();

      for (const seg of segments) {
        if (seg.length < 2) continue;
        const first = worldToScreen(seg[0].x, seg[0].y, bounds, width, height);
        ctx.moveTo(first.sx, first.sy);
        for (let i = 1; i < seg.length; i++) {
          const pt = worldToScreen(seg[i].x, seg[i].y, bounds, width, height);
          ctx.lineTo(pt.sx, pt.sy);
        }
      }
      ctx.stroke();
    }

    // Evita warning de variável não utilizada quando ySpan é verificado apenas para consistência
    void ySpan;
    ctx.restore();
  }, [bounds, budget.curveSamples1D, budget.maxDpr, curves, scope, size]);

  // Agenda renderização única por alteração de estado (zero loop ocioso)
  useEffect(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      draw();
    });
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [draw, themeTick]);

  // Wheel zoom centrado no cursor
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (size.width <= 0 || size.height <= 0) return;
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const anchor = screenToWorld(sx, sy, bounds, size.width, size.height);
      const factor = e.deltaY < 0 ? 0.88 : 1.14;
      setRawBounds((prev) => {
        const normalized = normalizeAspectBounds(prev, size.width, size.height);
        return zoomBoundsAt(normalized, factor, anchor.x, anchor.y);
      });
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [bounds, size.height, size.width]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.current.size === 2) {
      const pts = Array.from(activePointers.current.values());
      lastPinchDist.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activePointers.current.has(e.pointerId)) return;
    const prevPt = activePointers.current.get(e.pointerId)!;
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.current.size === 1) {
      const dx = e.clientX - prevPt.x;
      const dy = e.clientY - prevPt.y;
      setRawBounds((prev) => panBoundsByScreenDelta(prev, dx, dy, size.width, size.height));
      return;
    }

    if (activePointers.current.size === 2 && size.width > 0 && size.height > 0) {
      const pts = Array.from(activePointers.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const prevDist = lastPinchDist.current;
      lastPinchDist.current = dist;

      if (prevDist && prevDist > 4 && dist > 4) {
        const rect = e.currentTarget.getBoundingClientRect();
        const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
        const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
        const anchor = screenToWorld(midX, midY, bounds, size.width, size.height);
        const factor = prevDist / dist;
        setRawBounds((prev) => {
          const normalized = normalizeAspectBounds(prev, size.width, size.height);
          return zoomBoundsAt(normalized, factor, anchor.x, anchor.y);
        });
      }
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointers.current.delete(e.pointerId);
    if (activePointers.current.size < 2) {
      lastPinchDist.current = null;
    }
  };

  const zoomAtCenter = (factor: number) => {
    const cx = (bounds.xMin + bounds.xMax) / 2;
    const cy = (bounds.yMin + bounds.yMax) / 2;
    setRawBounds((prev) => {
      const normalized = normalizeAspectBounds(prev, size.width, size.height);
      return zoomBoundsAt(normalized, factor, cx, cy);
    });
  };

  const centerOnOrigin = () => {
    setRawBounds((prev) => {
      const xHalf = (prev.xMax - prev.xMin) / 2;
      const yHalf = (prev.yMax - prev.yMin) / 2;
      return { xMin: -xHalf, xMax: xHalf, yMin: -yHalf, yMax: yHalf };
    });
  };

  const resetView = () => {
    setRawBounds(initialBounds);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const stepPx = 36;
    switch (e.key) {
      case "ArrowLeft":
        e.preventDefault();
        setRawBounds((prev) => panBoundsByScreenDelta(prev, stepPx, 0, size.width, size.height));
        break;
      case "ArrowRight":
        e.preventDefault();
        setRawBounds((prev) => panBoundsByScreenDelta(prev, -stepPx, 0, size.width, size.height));
        break;
      case "ArrowUp":
        e.preventDefault();
        setRawBounds((prev) => panBoundsByScreenDelta(prev, 0, stepPx, size.width, size.height));
        break;
      case "ArrowDown":
        e.preventDefault();
        setRawBounds((prev) => panBoundsByScreenDelta(prev, 0, -stepPx, size.width, size.height));
        break;
      case "+":
      case "=":
        e.preventDefault();
        zoomAtCenter(0.8);
        break;
      case "-":
      case "_":
        e.preventDefault();
        zoomAtCenter(1.25);
        break;
      case "0":
        e.preventDefault();
        resetView();
        break;
    }
  };

  return (
    <div
      ref={containerRef}
      className={cn("relative h-full min-h-[16rem] w-full select-none", className)}
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="img"
        aria-label={ariaLabel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        onKeyDown={handleKeyDown}
        className="block h-full w-full cursor-grab touch-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring active:cursor-grabbing"
      />

      {helpOpen && (
        <div
          role="dialog"
          aria-label="Atalhos de navegação do gráfico"
          className="absolute right-3 bottom-14 z-10 w-64 rounded-2xl border border-border bg-surface/95 p-3 text-xs text-muted-foreground shadow-md backdrop-blur-md"
        >
          <p className="mb-1.5 font-medium text-foreground">Navegação no plano</p>
          <ul className="space-y-1 leading-relaxed">
            <li>• Arraste ou use as setas para mover</li>
            <li>• Scroll, pinça ou <kbd className="font-mono text-foreground">+</kbd>/<kbd className="font-mono text-foreground">-</kbd> para zoom</li>
            <li>• Tecla <kbd className="font-mono text-foreground">0</kbd> restaura a visualização</li>
          </ul>
        </div>
      )}

      {/* Barra compacta de controles SVG com tooltips */}
      <TooltipProvider delayDuration={250}>
        <div
          role="toolbar"
          aria-label="Controles de navegação 2D"
          className="absolute right-3 bottom-3 flex items-center gap-0.5 rounded-full border border-border bg-surface/92 p-1 shadow-sm backdrop-blur-sm"
        >
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => zoomAtCenter(0.78)}
                aria-label="Aproximar gráfico"
                className="size-8 rounded-full"
              >
                <Plus className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Aproximar (+)</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => zoomAtCenter(1.28)}
                aria-label="Afastar gráfico"
                className="size-8 rounded-full"
              >
                <Minus className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Afastar (-)</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={centerOnOrigin}
                aria-label="Centralizar na origem"
                className="size-8 rounded-full"
              >
                <Crosshair className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Centralizar na origem</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={resetView}
                aria-label="Restaurar visualização inicial"
                className="size-8 rounded-full"
              >
                <RotateCcw className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Restaurar (0)</TooltipContent>
          </Tooltip>

          <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border" />

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant={helpOpen ? "secondary" : "ghost"}
                size="icon"
                onClick={() => setHelpOpen((prev) => !prev)}
                aria-label="Ajuda de navegação"
                aria-expanded={helpOpen}
                className="size-8 rounded-full"
              >
                <HelpCircle className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Atalhos de navegação</TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
    </div>
  );
}
