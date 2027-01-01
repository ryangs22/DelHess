"use client";

import { useMemo, useState } from "react";
import { compileLatexScalar } from "@/lib/math-eval";
import { MathInput } from "@/components/math/MathInput";
import { MathViewportShell } from "@/components/math/MathViewportShell";
import { VerificationBadge } from "@/components/math/VerificationBadge";
import { Button } from "@/components/ui/button";
import { Canvas2DViewport, type CartesianCurve2D } from "./Canvas2DViewport";
import { normalizeCartesianInput } from "./normalize-cartesian";

const PRESETS = [
  { label: "a·sin(x)", latex: "a\\sin(x)" },
  { label: "y = sin(x)", latex: "y = \\sin(x)" },
  { label: "1/x", latex: "\\frac{1}{x}" },
  { label: "tan(x)", latex: "\\tan(x)" },
  { label: "√x", latex: "\\sqrt{x}" },
] as const;

export function Grapher2DPreview() {
  const [latex, setLatex] = useState("a\\sin(x)");
  const [paramA, setParamA] = useState(1.5);

  const normalized = useMemo(() => normalizeCartesianInput(latex), [latex]);
  const compiled = useMemo(() => {
    if (!normalized.ok) {
      return { ok: false as const, error: normalized.error };
    }
    return compileLatexScalar(normalized.expressionLatex);
  }, [normalized]);

  const curves = useMemo<CartesianCurve2D[]>(() => {
    if (!compiled.ok) return [];
    return [
      {
        id: "main",
        evaluator: compiled.evaluate,
        label: latex,
      },
    ];
  }, [compiled, latex]);

  const usesParamA = compiled.ok && compiled.variables.includes("a");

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
          <div className="space-y-2">
            <MathInput
              label="Função (ex.: sin(x), y = sin(x) ou f(x) = sin(x))"
              value={latex}
              onChange={setLatex}
              variant="compact"
              placeholder="Ex.: y = a\sin(x)"
            />
            {!compiled.ok && (
              <p role="alert" className="text-xs text-status-error">
                {compiled.error}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-foreground">Exemplos rápidos</p>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((preset) => (
                <Button
                  key={preset.label}
                  type="button"
                  size="sm"
                  variant={latex === preset.latex ? "default" : "secondary"}
                  onClick={() => setLatex(preset.latex)}
                  className="h-8 rounded-full px-3 text-xs"
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>

          {usesParamA && (
            <div className="space-y-2 border-t border-border pt-4">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="param-a-slider" className="font-medium text-foreground">
                  Parâmetro a
                </label>
                <span className="font-mono text-muted-foreground">
                  {paramA.toFixed(1)}
                </span>
              </div>
              <input
                id="param-a-slider"
                type="range"
                min={-4}
                max={4}
                step={0.1}
                value={paramA}
                onChange={(e) => setParamA(Number(e.target.value))}
                aria-label="Parâmetro a"
                className="delhess-slider"
              />
            </div>
          )}
        </div>
      }
    >
      <Canvas2DViewport
        curves={curves}
        scope={{ a: paramA }}
        ariaLabel="Gráfico cartesiano interativo 2D"
      />
    </MathViewportShell>
  );
}
