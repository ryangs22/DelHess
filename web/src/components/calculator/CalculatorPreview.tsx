"use client";

import { Suspense, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Minus, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MathInput } from "@/components/math/MathInput";
import { MathRender } from "@/components/math/MathRender";
import { PageHeader } from "@/components/layout/PageHeader";
import type { CalcOperation } from "@/lib/calculator/contracts";
import { useCalculator } from "@/lib/calculator/use-calculator";
import type { CalcParams } from "@/lib/calculator/build-payload";
import { extractExplicitOperator } from "@/lib/calculator/explicit-operator";
import { InfinityIcon } from "@/components/icons/math";
import { getCalculatorPreset } from "@/lib/calculator/navigation";
import { integralModeParams, isIntegralShortcut, makeIntegralShortcut, resetIntegralDraft, syncIntegralParams } from "@/lib/calculator/integral-editor";
import { vectorPresentations } from "@/lib/calculator/vector-display";

const labels: Record<CalcOperation, string> = {
  diff: "Derivada",
  limit: "Limite",
  integrate: "Integral",
  series: "Série",
  vector: "Vetorial",
};

const descriptions: Record<CalcOperation, string> = {
  diff: "Calcule derivadas e derivadas parciais.",
  limit: "Calcule limites bilaterais, laterais e no infinito.",
  integrate: "Calcule integrais simples e múltiplas.",
  series: "Explore expansões de Taylor e Maclaurin.",
  vector: "Calcule operações sobre funções e campos vetoriais.",
};

const statuses: Record<string, string> = {
  exact: "Resultado exato",
  numeric: "Resultado numérico",
  unknown: "Resultado inconclusivo",
  does_not_exist: "O limite não existe",
  divergent: "Integral divergente",
  error: "Erro no cálculo",
};

function createParams(): CalcParams {
  return {
    expression: "x^3",
    variable: "x",
    order: "1",
    point: "0",
    direction: "+-",
    mode: "indefinite",
    dimension: 2,
    vectorOperation: "gradient",
    components: ["", "", ""],
    lower: ["0", "0", "0"],
    upper: ["1", "1", "1"],
    variables: ["x", "y", "z"],
    degree: "5",
  };
}

function initialParams(): Record<CalcOperation, CalcParams> {
  return {
    diff: createParams(),
    limit: createParams(),
    integrate: createParams(),
    series: createParams(),
    vector: createParams(),
  };
}

function replaceAt(items: string[], index: number, value: string) {
  return items.map((item, i) => (i === index ? value : item));
}

function Label({ children }: { children: ReactNode }) {
  return <span className="delhess-calc-label">{children}</span>;
}

function Field({
  title,
  value,
  onChange,
  readOnly = false,
}: {
  title: string;
  value: string;
  onChange?: (v: string) => void;
  readOnly?: boolean;
}) {
  return (
    <label className="delhess-calc-field">
      <Label>{title}</Label>
      <Input
        className="delhess-calc-input"
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        readOnly={readOnly}
        autoComplete="off"
        spellCheck={false}
      />
    </label>
  );
}

type Choice = { value: string; label: string; disabled?: boolean };

function Segments({
  value,
  onChange,
  options,
  label,
  wide = false,
}: {
  value: string;
  onChange: (v: string) => void;
  options: Choice[];
  label: string;
  wide?: boolean;
}) {
  return (
    <fieldset className="delhess-calc-field">
      <legend className="delhess-calc-label mb-2">{label}</legend>
      <div className={wide ? "delhess-calc-segments delhess-calc-segments-wide" : "delhess-calc-segments"}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: string;
  min: number;
  max: number;
  onChange: (v: string) => void;
}) {
  const parsed = Number(value);
  const current = value !== "" && Number.isInteger(parsed) ? parsed : min;
  const clamp = (n: number) => Math.min(max, Math.max(min, n));

  return (
    <div className="delhess-calc-field">
      <Label>{label}</Label>
      <div className="delhess-calc-stepper">
        <button
          type="button"
          aria-label={`Diminuir ${label}`}
          disabled={current <= min}
          onClick={() => onChange(String(clamp(current - 1)))}
        >
          <Minus className="size-4" />
        </button>
        <input
          aria-label={label}
          inputMode="numeric"
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, ""))}
          onBlur={() => {
            const next = String(clamp(current));
            if (next !== value) onChange(next);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowUp" || event.key === "ArrowDown") {
              event.preventDefault();
              onChange(String(clamp(current + (event.key === "ArrowUp" ? 1 : -1))));
            }
          }}
        />
        <button
          type="button"
          aria-label={`Aumentar ${label}`}
          disabled={current >= max}
          onClick={() => onChange(String(clamp(current + 1)))}
        >
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  );
}

function MathField({
  title,
  value,
  onChange,
  suffix,
}: {
  title: string;
  value: string;
  onChange: (v: string) => void;
  suffix?: ReactNode;
}) {
  return (
    <MathInput
      label={title}
      value={value}
      onChange={onChange}
      variant="compact"
      placeholder="Digite..."
      suffix={suffix}
    />
  );
}

const directionOptions = [
  { value: "+-", label: "Bilateral", latex: "x\\to a" },
  { value: "-", label: "Esquerda", latex: "x\\to a^{-}" },
  { value: "+", label: "Direita", latex: "x\\to a^{+}" },
] as const;

function DirectionCards({
  value,
  onChange,
}: {
  value: CalcParams["direction"];
  onChange: (value: CalcParams["direction"]) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="delhess-calc-label mb-2">Direção de aproximação</legend>
      <div className="delhess-calc-directions">
        {directionOptions.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={value === item.value}
            onClick={() => onChange(item.value)}
          >
            <span>{item.label}</span>
            <MathRender latex={item.latex} displayMode={false} />
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function isInfinite(point: string) {
  const normalized = point.trim().replace(/\s/g, "");
  return ["oo", "+oo", "-oo", "\\infty", "+\\infty", "-\\infty", "∞", "+∞", "-∞"].includes(normalized);
}

function displayPoint(point: string) {
  if (point === "oo" || point === "+oo") return "\\infty";
  if (point === "-oo") return "-\\infty";
  return point;
}

export function CalculatorPreview() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground" role="status">Carregando calculadora…</p>}>
      <CalculatorNavigation />
    </Suspense>
  );
}

function CalculatorNavigation() {
  const tool = useSearchParams()?.get("tool") ?? null;
  const preset = getCalculatorPreset(tool);
  // Uma navegação para outro preset reinicializa somente a calculadora.
  return <CalculatorWorkspace key={preset ? tool : "default"} preset={preset} />;
}

function CalculatorWorkspace({ preset }: { preset: ReturnType<typeof getCalculatorPreset> }) {
  const [op, setOp] = useState<CalcOperation>(preset?.operation ?? "diff");
  const [params, setParams] = useState(() => {
    const initial = initialParams();
    if (preset) initial[preset.operation] = { ...initial[preset.operation], ...preset.params };
    return initial;
  });
  const [seriesKind, setSeriesKind] = useState<"taylor" | "maclaurin">(preset?.seriesKind ?? "maclaurin");
  const calc = useCalculator();
  // O ciclo de símbolos pertence ao rascunho, não ao último cálculo.
  const integralShortcutActive = useRef(false);
  const p = params[op];
  const dim = p.dimension;
  const vars = p.variables.slice(0, dim);
  const fieldOperation = op === "vector" && (p.vectorOperation === "divergence" || p.vectorOperation === "curl");
  const vectorForms = op === "vector" && (p.vectorOperation === "gradient" || p.vectorOperation === "curl") && calc.result?.result_type === "vector" && calc.result.result_latex
    ? vectorPresentations(calc.result.result_latex, calc.result.shape)
    : null;
  let hasExplicitOperator = false;
  try {
    hasExplicitOperator = extractExplicitOperator(p.expression)?.operation === op;
  } catch {
    // Durante a edição, o operador pode estar incompleto.
  }

  function updateMany(values: Partial<CalcParams>) {
    setParams((previous) => {
      const old = previous[op];
      let synced = old;
      let expression = old.expression;
      // Alterar parâmetros estruturados deve alterar o cálculo, não ser
      // ignorado pela precedência de um operador explícito no campo.
      try {
        const explicit = extractExplicitOperator(old.expression);
        if (explicit?.operation === op) {
          expression = explicit.expression;
          if (op === "integrate") synced = syncIntegralParams(old, explicit);
        }
      } catch {
        // Preserva a entrada incompleta para o usuário terminar de digitá-la.
      }
      return {
        ...previous,
        [op]: { ...synced, expression, ...values },
      };
    });
    calc.invalidate();
  }

  function update<K extends keyof CalcParams>(key: K, value: CalcParams[K]) {
    updateMany({ [key]: value } as Partial<CalcParams>);
  }

  function changeExpression(value: string) {
    if (op === "integrate" && !value.trim()) integralShortcutActive.current = false;
    setParams((previous) => {
      const old = previous[op];
      let next = { ...old, expression: value };
      try {
        const explicit = extractExplicitOperator(value);
        if (explicit?.operation === op) {
          next.variable = explicit.variable;
          if (explicit.order !== undefined) next.order = String(explicit.order);
          if (explicit.point !== undefined) next.point = displayPoint(explicit.point);
          if (explicit.direction !== undefined) next.direction = explicit.direction;
          if (explicit.operation === "integrate") {
            next = syncIntegralParams(next, explicit);
          }
        }
      } catch {
        // Uma notação ainda incompleta é normal enquanto o usuário está digitando.
      }
      return { ...previous, [op]: next };
    });
    calc.invalidate();
  }

  function transformIntegralShortcut(id: string, current: string) {
    if (!isIntegralShortcut(id)) return null;
    const continuing = integralShortcutActive.current && !!current.trim();
    const next = makeIntegralShortcut(id, current, p, continuing);
    integralShortcutActive.current = true;
    // Sincroniza imediatamente a modalidade, mesmo antes de o MathLive
    // serializar os placeholders do novo template.
    try {
      const explicit = extractExplicitOperator(next);
      if (explicit?.operation === "integrate") {
        setParams(previous => ({
          ...previous,
          integrate: syncIntegralParams(
            continuing ? previous.integrate : resetIntegralDraft(previous.integrate),
            explicit,
          ),
        }));
      }
    } catch {
      // O usuário ainda pode completar uma notação em edição.
    }
    return next;
  }

  function submit() {
    if (op === "integrate") integralShortcutActive.current = false;
    const payload = op === "series" && seriesKind === "maclaurin" ? { ...p, point: "0" } : p;
    void calc.calculate(op, payload);
  }

  return (
    <div className="delhess-calculator space-y-6">
      <PageHeader
        eyebrow="Motor matemático conectado"
        title="Calculadora Simbólica"
        description="Calcule limites, derivadas, integrais, séries e operações vetoriais com o motor SymPy."
      />
      <Tabs value={op} onValueChange={(value) => {
        integralShortcutActive.current = false;
        setOp(value as CalcOperation);
        calc.invalidate();
      }}>
        <TabsList aria-label="Operações de cálculo" className="w-full justify-start overflow-x-auto sm:w-auto">
          {Object.entries(labels).map(([key, title]) => (
            <TabsTrigger key={key} value={key}>{title}</TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={op} className="mt-5">
          <div className="delhess-calc-layout">
            <Card className="delhess-calc-card min-w-0">
              <CardHeader className="space-y-1.5">
                <CardTitle>{labels[op]}</CardTitle>
                <CardDescription>{descriptions[op]}</CardDescription>
              </CardHeader>
              <CardContent className="delhess-calc-content">
                {!fieldOperation && (
                  <MathInput
                    label={op === "vector" ? "Função escalar" : "Expressão matemática"}
                    value={p.expression}
                    onChange={changeExpression}
                    contextOperation={op}
                    transformShortcut={op === "integrate" ? transformIntegralShortcut : undefined}
                    variant="full"
                  />
                )}

                {hasExplicitOperator && !fieldOperation && (
                  <p className="text-xs text-muted-foreground">
                    Alterar um parâmetro abaixo mantém a função e substitui a notação explícita pelo cálculo estruturado.
                  </p>
                )}

                {op === "diff" && (
                  <div className="delhess-calc-grid">
                    <Field title="Variável de derivação" value={p.variable} onChange={(v) => update("variable", v)} />
                    <Stepper label="Ordem da derivada" value={p.order} min={1} max={8} onChange={(v) => update("order", v)} />
                  </div>
                )}

                {op === "limit" && (
                  <div className="delhess-calc-section">
                    <div className="delhess-calc-grid delhess-calc-limit-grid">
                      <Field title="Variável" value={p.variable} onChange={(v) => update("variable", v)} />
                      <MathField
                        title="Ponto de aproximação"
                        value={p.point}
                        onChange={(v) => update("point", v)}
                        suffix={
                          <>
                            <button
                              type="button"
                              aria-label="Infinito negativo"
                              onClick={() => update("point", "-\\infty")}
                              className="delhess-calc-infinity"
                            >
                              <span className="inline-flex items-center" aria-hidden="true">
                                <Minus className="size-3" />
                                <InfinityIcon className="size-4" />
                              </span>
                            </button>

                            <button
                              type="button"
                              aria-label="Infinito positivo"
                              onClick={() => update("point", "\\infty")}
                              className="delhess-calc-infinity"
                            >
                              <span className="inline-flex items-center" aria-hidden="true">
                                <Plus className="size-3" />
                                <InfinityIcon className="size-4" />
                              </span>
                            </button>
                          </>
                        }
                      />
                    </div>
                    {!isInfinite(p.point) && <DirectionCards value={p.direction} onChange={(v) => update("direction", v)} />}
                  </div>
                )}

                {op === "integrate" && (
                  <div className="delhess-calc-section">
                    <Segments
                      label="Tipo de integral"
                      value={p.mode === "multiple" ? (dim === 2 ? "double" : "triple") : p.mode}
                      wide
                      options={[
                        { value: "indefinite", label: "Indefinida" },
                        { value: "definite", label: "Definida" },
                        { value: "double", label: "Dupla" },
                        { value: "triple", label: "Tripla" },
                      ]}
                      onChange={(v) => {
                        updateMany(integralModeParams(p, v as "indefinite" | "definite" | "double" | "triple"));
                      }}
                    />
                    {p.mode === "indefinite" ? (
                      <Field title="Variável de integração" value={p.variable} onChange={(v) => update("variable", v)} />
                    ) : (
                      <div className="delhess-calc-section">
                        {Array.from({ length: p.mode === "multiple" ? dim : 1 }, (_, i) => (
                          <div key={i} className="delhess-calc-bound">
                            {p.mode === "multiple" && <Label>{i === 0 ? "Integral interna" : i === dim - 1 ? "Integral externa" : "Integral intermediária"}</Label>}
                            <div className="delhess-calc-grid delhess-calc-bound-grid">
                              <Field
                                title="Variável"
                                value={p.mode === "multiple" ? vars[i] : p.variable}
                                onChange={(v) => p.mode === "multiple" ? update("variables", replaceAt(p.variables, i, v)) : update("variable", v)}
                              />
                              <MathField title="Inferior" value={p.lower[i]} onChange={(v) => update("lower", replaceAt(p.lower, i, v))} />
                              <MathField title="Superior" value={p.upper[i]} onChange={(v) => update("upper", replaceAt(p.upper, i, v))} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {op === "series" && (
                  <div className="delhess-calc-section">
                    <Segments
                      label="Expansão"
                      value={seriesKind}
                      options={[{ value: "taylor", label: "Taylor" }, { value: "maclaurin", label: "Maclaurin" }]}
                      onChange={(v) => {
                        setSeriesKind(v as "taylor" | "maclaurin");
                        calc.invalidate();
                      }}
                    />
                    <div className="delhess-calc-grid delhess-calc-series-grid">
                      <Field title="Variável" value={p.variable} onChange={(v) => update("variable", v)} />
                      {seriesKind === "maclaurin" ? <Field title="Centro" value="0" readOnly /> : <MathField title="Centro" value={p.point} onChange={(v) => update("point", v)} />}
                      <Stepper label="Grau da expansão" value={p.degree} min={0} max={12} onChange={(v) => update("degree", v)} />
                    </div>
                  </div>
                )}

                {op === "vector" && (
                  <div className="delhess-calc-section">
                    <Segments
                      label="Operação vetorial"
                      value={p.vectorOperation}
                      wide
                      options={[
                        { value: "gradient", label: "Gradiente" },
                        { value: "hessian", label: "Hessiana" },
                        { value: "divergence", label: "Divergente" },
                        { value: "curl", label: "Rotacional" },
                      ]}
                      onChange={(v) => updateMany({
                        vectorOperation: v as CalcParams["vectorOperation"],
                        ...(v === "curl" ? { dimension: 3 as const } : {}),
                      })}
                    />
                    <Segments
                      label="Dimensão"
                      value={String(dim)}
                      options={[
                        { value: "2", label: "2D", disabled: p.vectorOperation === "curl" },
                        { value: "3", label: "3D" },
                      ]}
                      onChange={(v) => update("dimension", Number(v) as 2 | 3)}
                    />
                    <div className="delhess-calc-grid delhess-calc-variable-grid">
                      {vars.map((v, i) => (
                        <Field key={i} title={`Variável ${i + 1}`} value={v} onChange={(next) => update("variables", replaceAt(p.variables, i, next))} />
                      ))}
                    </div>
                    {fieldOperation && (
                      <div className="delhess-calc-section">
                        {vars.map((_, i) => (
                          <MathField key={i} title={`Componente ${["P", "Q", "R"][i]}`} value={p.components[i]} onChange={(v) => update("components", replaceAt(p.components, i, v))} />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <Button
                  type="button"
                  disabled={calc.loading}
                  onClick={submit}
                  className="delhess-calc-submit w-full"
                >
                  <Sparkles className="size-4" />
                  {calc.loading ? "Calculando…" : "Calcular"}
                </Button>
                {calc.error && <p role="alert" className="delhess-calc-error">{calc.error}</p>}
              </CardContent>
            </Card>

            <Card className="min-w-0 self-start" aria-live="polite">
              <CardHeader className="space-y-2">
                <CardTitle>Resultado do motor</CardTitle>
                {calc.result && (
                  <CardDescription className={`delhess-result-status delhess-result-${calc.result.status}`}>
                    {statuses[calc.result.status] ?? "Resultado"}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                {calc.loading && <p className="text-sm text-muted-foreground">Calculando com o motor simbólico…</p>}
                {!calc.loading && !calc.result && <p className="text-sm text-muted-foreground">O resultado aparecerá após o cálculo.</p>}
                {calc.result?.result_latex && (
                  vectorForms ? (
                    <div className="space-y-3">
                      <div>
                        <Label>Vetor em linha</Label>
                        <div className="delhess-calc-result mt-2">
                          <MathRender latex={vectorForms.row} displayMode className="text-lg" />
                        </div>
                      </div>
                      <div>
                        <Label>Vetor coluna</Label>
                        <div className="delhess-calc-result mt-2">
                          <MathRender latex={vectorForms.column} displayMode className="text-lg" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="delhess-calc-result">
                      <MathRender latex={calc.result.result_latex} displayMode className="text-lg" />
                    </div>
                  )
                )}
                {calc.result?.approx_value != null && <p className="text-sm">Aproximação: <code>{calc.result.approx_value}</code></p>}
                {calc.result?.meta?.limit_kind === "infinite" && <p className="text-sm text-muted-foreground">O motor identificou limite infinito.</p>}
                {calc.result?.meta?.expansion_kind === "truncated" && <p className="text-sm text-muted-foreground">Expansão truncada com resto assintótico fornecido pelo motor.</p>}
                {calc.result?.warnings?.map((warning, i) => <p key={i} className="text-sm text-muted-foreground">{warning}</p>)}
                {calc.result?.status === "unknown" && !calc.result.result_latex && <p className="text-sm text-muted-foreground">O motor não conseguiu determinar o resultado.</p>}
                {calc.result?.status === "error" && <p role="alert" className="delhess-calc-error">O motor informou um erro no cálculo.</p>}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
