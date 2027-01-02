"use client";

import { useEffect, useRef, useState } from "react";
import type { EvalScope, ScalarEvaluator } from "@/lib/math-eval";
import { responseSchema, type CalcResponse } from "@/lib/calculator/contracts";
import { MathRender } from "@/components/math/MathRender";
import { VerificationBadge } from "@/components/math/VerificationBadge";
import { Button } from "@/components/ui/button";
import {
  ANALYSIS_COLORS, buildAnalysisPayload, parseAnalysisConstant, sampleIntegralRegion,
  tangentAt, type CartesianAnalysis,
} from "./cartesian-analysis";
import { formatInspectorValue } from "./studio-state";

type Operation = "diff" | "integrate";

function SymbolicResult({ operation, payload }: { operation: Operation; payload: Record<string, unknown> }) {
  const [result, setResult] = useState<CalcResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function calculate() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setResult(null);
    setError("");
    setLoading(true);
    try {
      const response = await fetch(`/api/calc/${operation}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload), signal: controller.signal,
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        const message = data && typeof data === "object" && "error" in data && typeof data.error === "string"
          ? data.error : "Não foi possível consultar o motor matemático.";
        throw Error(message);
      }
      const parsed = responseSchema.safeParse(data);
      if (!parsed.success || parsed.data.operation !== operation) throw Error("Resposta inválida do motor.");
      if (!controller.signal.aborted) setResult(parsed.data);
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Falha no cálculo.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }
  const labels: Record<CalcResponse["status"], string> = {
    exact: "Resultado simbólico", numeric: "Resultado aproximado", unknown: "Resultado inconclusivo",
    does_not_exist: "Não existe", divergent: "Integral divergente", error: "Erro no cálculo",
  };
  return (
    <div className="space-y-2">
      <Button type="button" size="sm" variant="secondary" className="w-full" onClick={calculate} disabled={loading}>
        {loading ? "Calculando…" : operation === "diff" ? "Calcular derivada simbólica" : "Calcular integral definida"}
      </Button>
      <div aria-live="polite" className="min-w-0 space-y-1.5">
        {error && <p className="text-status-error">{error}</p>}
        {result && (
          <div className="min-w-0 space-y-1.5 rounded-lg border border-border bg-surface p-2">
            <VerificationBadge source={result.status === "exact" ? "sympy" : result.status === "numeric" ? "numeric" : "unknown"} customLabel={labels[result.status]} />
            {result.result_latex && <MathRender latex={result.result_latex} displayMode />}
            {result.approx_value != null && <p>≈ {formatInspectorValue(result.approx_value)}</p>}
            {result.warnings?.map((warning, i) => <p key={i} className="break-words text-muted-foreground">{warning}</p>)}
          </div>
        )}
      </div>
    </div>
  );
}

function SymbolicCalculation({ operation, latex, scope, config }: {
  operation: Operation; latex: string; scope: EvalScope; config: CartesianAnalysis;
}) {
  let payload: Record<string, unknown>;
  try {
    payload = buildAnalysisPayload(operation, latex, scope, config);
  } catch (err) {
    return <p className="text-status-error">{err instanceof Error ? err.message : "Entrada inválida."}</p>;
  }
  // Uma mudança de expressão, parâmetros ou limites descarta a resposta e cancela a requisição antiga.
  return <SymbolicResult key={JSON.stringify(payload)} operation={operation} payload={payload} />;
}

function ConstantField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const parsed = parseAnalysisConstant(value);
  return (
    <label className="block min-w-0 space-y-1">
      <span className="block text-muted-foreground">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} maxLength={100}
        autoComplete="off" spellCheck={false} aria-invalid={!parsed.ok}
        className="w-full min-w-0 rounded-lg border border-border bg-surface px-2.5 py-2 font-mono text-foreground focus-visible:outline-2 focus-visible:outline-ring" />
      {!parsed.ok && <span className="block text-status-error">{parsed.error}</span>}
    </label>
  );
}

const OPTIONS = [
  { key: "derivative", label: "Derivada f′(x)", color: ANALYSIS_COLORS.derivative },
  { key: "tangent", label: "Reta tangente", color: ANALYSIS_COLORS.tangent },
  { key: "integral", label: "Integral definida", color: ANALYSIS_COLORS.positive },
] as const;

export function CartesianAnalysisPanel({ latex, evaluator, scope, config, onChange }: {
  latex: string; evaluator: ScalarEvaluator; scope: EvalScope; config: CartesianAnalysis;
  onChange: (patch: Partial<CartesianAnalysis>) => void;
}) {
  const x = parseAnalysisConstant(config.tangentX);
  const tangent = config.tangent && x.ok ? tangentAt(evaluator, scope, x.value) : null;
  const a = parseAnalysisConstant(config.lower), b = parseAnalysisConstant(config.upper);
  const region = config.integral && a.ok && b.ok ? sampleIntegralRegion(evaluator, scope, a.value, b.value) : null;

  return (
    <div className="space-y-3 rounded-lg border border-border bg-surface p-2.5 text-[11px]">
      <div className="space-y-2">
        {OPTIONS.map((option) => (
          <label key={option.key} className="flex min-h-7 cursor-pointer items-center gap-2">
            <input type="checkbox" checked={config[option.key]}
              onChange={(e) => onChange({ [option.key]: e.target.checked })} className="size-4 accent-[var(--primary)]" />
            <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: option.color }} />
            <span className="text-foreground">{option.label}</span>
          </label>
        ))}
      </div>
      {config.derivative && (
        <div className="space-y-2 border-t border-border pt-2">
          <p className="text-muted-foreground">Traçado azul tracejado · estimativa da primeira derivada.</p>
          <SymbolicCalculation operation="diff" latex={latex} scope={scope} config={config} />
        </div>
      )}
      {config.tangent && (
        <div className="space-y-2 border-t border-border pt-2">
          <ConstantField label="Ponto x₀" value={config.tangentX} onChange={(value) => onChange({ tangentX: value })} />
          {tangent ? (
            <div className="space-y-1 text-foreground">
              <p>P ≈ ({formatInspectorValue(tangent.x)}, {formatInspectorValue(tangent.y)})</p>
              <p>Inclinação m ≈ {formatInspectorValue(tangent.slope)}</p>
              <MathRender latex={`y\\approx ${formatInspectorValue(tangent.y)}+(${formatInspectorValue(tangent.slope)})(x-(${formatInspectorValue(tangent.x)}))`} displayMode />
            </div>
          ) : <p className="text-status-numeric">Não foi possível estimar uma tangente finita neste ponto.</p>}
        </div>
      )}
      {config.integral && (
        <div className="space-y-2 border-t border-border pt-2">
          <div className="grid grid-cols-2 gap-1.5">
            <ConstantField label="Limite a" value={config.lower} onChange={(value) => onChange({ lower: value })} />
            <ConstantField label="Limite b" value={config.upper} onChange={(value) => onChange({ upper: value })} />
          </div>
          <div className="flex flex-wrap gap-3 text-muted-foreground">
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm" style={{backgroundColor: ANALYSIS_COLORS.positive}} />Acima do eixo</span>
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm" style={{backgroundColor: ANALYSIS_COLORS.negative}} />Abaixo do eixo</span>
          </div>
          {region?.incomplete && <p className="text-status-numeric">Região não preenchida: lacuna ou resolução insuficiente detectada.</p>}
          {a.ok && b.ok && a.value > b.value && <p className="text-muted-foreground">Limites invertidos: o cálculo mantém a orientação de a até b.</p>}
          <p className="text-muted-foreground">A integral é assinada; o preenchimento é ilustrativo e não demonstra convergência.</p>
          <SymbolicCalculation operation="integrate" latex={latex} scope={scope} config={config} />
        </div>
      )}
      {(config.derivative || config.integral) && <p className="text-muted-foreground">O motor usa os valores atuais dos parâmetros. O traçado numérico não comprova domínio ou continuidade.</p>}
    </div>
  );
}
