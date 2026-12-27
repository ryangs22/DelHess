"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { MathInput } from "@/components/math/MathInput";
import { MathRender } from "@/components/math/MathRender";
import { VerificationBadge } from "@/components/math/VerificationBadge";
import { CopyMathButton } from "@/components/math/CopyMathButton";
import { EngineStatusBanner } from "@/components/math/EngineStatusBanner";
import { PageHeader } from "@/components/layout/PageHeader";

type CalcOperation = "limit" | "diff" | "integrate" | "series" | "vector";

interface PreviewPreset {
  label: string;
  exprLatex: string;
  previewResultLatex: string;
  previewSympy: string;
  steps: { rule: string; latex: string; note: string }[];
}

const OPERATION_META: Record<
  CalcOperation,
  { label: string; description: string; preset: PreviewPreset }
> = {
  diff: {
    label: "Derivada",
    description: "Derivadas simples, implícitas, de ordem superior e parciais.",
    preset: {
      label: "Regra da cadeia",
      exprLatex: "\\sin(x^2)",
      previewResultLatex: "2x\\cos(x^2)",
      previewSympy: "2*x*cos(x**2)",
      steps: [
        {
          rule: "Identificar composição",
          latex: "f(g(x)) = \\sin(x^2), \\quad g(x) = x^2",
          note: "Exemplo ilustrativo de apresentação de passo.",
        },
        {
          rule: "Aplicar regra da cadeia",
          latex: "\\frac{d}{dx}[\\sin(x^2)] = \\cos(x^2) \\cdot \\frac{d}{dx}(x^2) = 2x\\cos(x^2)",
          note: "Quando o motor Python estiver ativo (Fase 2–3), cada passo será retornado pelo backend.",
        },
      ],
    },
  },
  limit: {
    label: "Limite",
    description: "Limites bilaterais, laterais e no infinito.",
    preset: {
      label: "Limite trigonométrico fundamental",
      exprLatex: "\\frac{\\sin(x)}{x}",
      previewResultLatex: "1",
      previewSympy: "1",
      steps: [
        {
          rule: "Forma indeterminada",
          latex: "\\lim_{x \\to 0} \\frac{\\sin(x)}{x} \\;\\longrightarrow\\; \\frac{0}{0}",
          note: "Exemplo ilustrativo — verificação real entra nas Fases 2 e 3.",
        },
      ],
    },
  },
  integrate: {
    label: "Integral",
    description: "Integrais indefinidas, definidas e múltiplas básicas.",
    preset: {
      label: "Integral por partes",
      exprLatex: "x e^x",
      previewResultLatex: "x e^x - e^x + C",
      previewSympy: "x*exp(x) - exp(x)",
      steps: [
        {
          rule: "Escolha de u e dv",
          latex: "u = x, \\quad dv = e^x\\,dx \\implies du = dx, \\quad v = e^x",
          note: "Exemplo ilustrativo de estrutura de passos.",
        },
        {
          rule: "Substituição na fórmula",
          latex: "\\int x e^x\\,dx = x e^x - \\int e^x\\,dx = (x - 1)e^x + C",
          note: "Quando não houver passo simbólico nativo, o app avisará com transparência.",
        },
      ],
    },
  },
  series: {
    label: "Série",
    description: "Expansões de Taylor e Maclaurin até ordem controlada.",
    preset: {
      label: "Maclaurin extensa (teste de rolagem)",
      exprLatex: "e^x",
      previewResultLatex:
        "1 + x + \\frac{x^2}{2!} + \\frac{x^3}{3!} + \\frac{x^4}{4!} + \\frac{x^5}{5!} + \\frac{x^6}{6!} + \\frac{x^7}{7!} + \\frac{x^8}{8!} + \\mathcal{O}(x^9)",
      previewSympy: "1 + x + x**2/2 + x**3/6 + x**4/24 + x**5/120 + O(x**9)",
      steps: [
        {
          rule: "Derivadas avaliadas em x₀ = 0",
          latex: "f^{(k)}(0) = e^0 = 1 \\quad \\forall k \\ge 0",
          note: "Esta expressão extensa valida o scroll horizontal localizado sem quebrar o layout mobile.",
        },
      ],
    },
  },
  vector: {
    label: "Vetorial",
    description: "Gradiente, Hessiana, divergente e rotacional.",
    preset: {
      label: "Gradiente em ℝ²",
      exprLatex: "x^2 y + \\sin(y)",
      previewResultLatex: "\\nabla f(x, y) = \\left(2xy,\\; x^2 + \\cos(y)\\right)",
      previewSympy: "Matrix([2*x*y, x**2 + cos(y)])",
      steps: [
        {
          rule: "Derivadas parciais",
          latex: "\\frac{\\partial f}{\\partial x} = 2xy, \\qquad \\frac{\\partial f}{\\partial y} = x^2 + \\cos(y)",
          note: "Exemplo ilustrativo de saída vetorial.",
        },
      ],
    },
  },
};

export function CalculatorPreview() {
  const [operation, setOperation] = useState<CalcOperation>("diff");
  const [latex, setLatex] = useState(OPERATION_META.diff.preset.exprLatex);
  const [variable, setVariable] = useState("x");
  const [paramA, setParamA] = useState("0");
  const [paramB, setParamB] = useState("5");
  const [stepsOpen, setStepsOpen] = useState(true);
  const [requestedNotice, setRequestedNotice] = useState(false);

  const current = OPERATION_META[operation];

  const handleOperationChange = (next: string) => {
    const op = next as CalcOperation;
    setOperation(op);
    setLatex(OPERATION_META[op].preset.exprLatex);
    setRequestedNotice(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Preview de interface · Fase 1"
        title="Calculadora Simbólica"
        description="Layout, teclado MathLive, parâmetros, rolagem localizada de equações KaTeX e estrutura de passos prontos para integração com o motor SymPy."
        actions={<VerificationBadge source="preview" />}
      />

      <EngineStatusBanner state="preview" />

      <Tabs value={operation} onValueChange={handleOperationChange}>
        <TabsList aria-label="Operações de cálculo" className="w-full justify-start sm:w-auto">
          {(Object.keys(OPERATION_META) as CalcOperation[]).map((op) => (
            <TabsTrigger key={op} value={op}>
              {OPERATION_META[op].label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={operation} className="mt-5">
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
            {/* Painel de entrada */}
            <Card className="min-w-0">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>{current.label}</CardTitle>
                  <Badge variant="neutral">{current.preset.label}</Badge>
                </div>
                <CardDescription>{current.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <MathInput
                  value={latex}
                  onChange={setLatex}
                  contextOperation={operation}
                  label="Expressão de entrada (MathLive)"
                />

                {/* Parâmetros adaptáveis por operação */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="space-y-1.5 text-xs font-medium text-muted-foreground">
                    <span>Variável</span>
                    <Input
                      value={variable}
                      onChange={(e) => setVariable(e.target.value)}
                      placeholder="x"
                      className="font-mono"
                    />
                  </label>

                  {(operation === "limit" ||
                    operation === "integrate" ||
                    operation === "series") && (
                    <label className="space-y-1.5 text-xs font-medium text-muted-foreground">
                      <span>
                        {operation === "limit"
                          ? "Ponto (a)"
                          : operation === "series"
                            ? "Centro (x₀)"
                            : "Limite inf."}
                      </span>
                      <Input
                        value={paramA}
                        onChange={(e) => setParamA(e.target.value)}
                        placeholder="0"
                        className="font-mono"
                      />
                    </label>
                  )}

                  {(operation === "integrate" || operation === "series") && (
                    <label className="space-y-1.5 text-xs font-medium text-muted-foreground">
                      <span>
                        {operation === "series" ? "Ordem (n)" : "Limite sup."}
                      </span>
                      <Input
                        value={paramB}
                        onChange={(e) => setParamB(e.target.value)}
                        placeholder={operation === "series" ? "5" : "b"}
                        className="font-mono"
                      />
                    </label>
                  )}
                </div>

                <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                  <Button
                    type="button"
                    size="lg"
                    className="w-full rounded-full sm:w-auto"
                    onClick={() => setRequestedNotice(true)}
                  >
                    <Sparkles className="size-4" />
                    <span>Calcular (Preview UI)</span>
                  </Button>
                  <button
                    type="button"
                    onClick={() => setLatex(current.preset.exprLatex)}
                    className="min-h-10 cursor-pointer text-xs font-medium text-accent-soft transition-colors hover:underline"
                  >
                    Restaurar exemplo
                  </button>
                </div>

                {requestedNotice && (
                  <p
                    role="status"
                    className="rounded-xl border border-accent-warm/30 bg-accent-warm-surface px-3.5 py-2.5 text-xs leading-relaxed text-foreground"
                  >
                    Cálculo simbólico real ainda não conectado. Na{" "}
                    <strong>Fase 2</strong> o microserviço FastAPI + SymPy será
                    construído e, na <strong>Fase 3</strong>, este botão enviará
                    o LaTeX para <code className="font-mono">POST /api/calc/{operation}</code>.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Painel de resultado (explicitamente preview) */}
            <Card className="min-w-0">
              <CardHeader className="border-b border-border/70 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>Saída demonstrativa</CardTitle>
                  <VerificationBadge source="preview" />
                </div>
                <CardDescription>
                  Representação visual do contrato planejado (D7) — não é um
                  resultado calculado pelo backend.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-5">
                <div className="rounded-2xl border border-border bg-surface-subtle px-4 py-4">
                  <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                    Entrada atual (renderizada em KaTeX)
                  </p>
                  <MathRender
                    displayMode
                    latex={latex || "\\text{(vazio)}"}
                    className="text-foreground"
                  />
                </div>

                <div className="rounded-2xl border border-accent-warm/30 bg-accent-warm-surface/60 px-4 py-4">
                  <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-accent-warm">
                    Exemplo de saída · não verificado pelo SymPy
                  </p>
                  <MathRender
                    displayMode
                    latex={current.preset.previewResultLatex}
                    className="text-lg text-foreground"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <CopyMathButton
                    value={current.preset.previewResultLatex}
                    label="Copiar LaTeX"
                  />
                  <CopyMathButton
                    value={current.preset.previewSympy}
                    label="Copiar SymPy"
                  />
                </div>

                {/* Acordeão de passos */}
                <div className="overflow-hidden rounded-2xl border border-border">
                  <button
                    type="button"
                    onClick={() => setStepsOpen((prev) => !prev)}
                    aria-expanded={stepsOpen}
                    className="flex min-h-12 w-full cursor-pointer items-center justify-between bg-surface-subtle/60 px-4 py-3 text-left text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle"
                  >
                    <span>
                      Passos demonstrativos ({current.preset.steps.length})
                    </span>
                    {stepsOpen ? (
                      <ChevronUp className="size-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="size-4 text-muted-foreground" />
                    )}
                  </button>

                  {stepsOpen && (
                    <ol className="divide-y divide-border bg-surface">
                      {current.preset.steps.map((step, index) => (
                        <li key={step.rule} className="space-y-2 p-4">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-tint font-mono text-xs font-medium text-accent-soft">
                              {index + 1}
                            </span>
                            <span className="text-sm font-medium text-foreground">
                              {step.rule}
                            </span>
                          </div>
                          <div className="rounded-xl border border-border/80 bg-surface-subtle/60 px-3 py-2.5">
                            <MathRender displayMode latex={step.latex} />
                          </div>
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {step.note}
                          </p>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
