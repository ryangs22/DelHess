import Link from "next/link";
import {
  ArrowRight,
  Box,
  Calculator,
  CheckCircle2,
  Compass,
  MessageSquareText,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { MathRender } from "@/components/math/MathRender";
import { VerificationBadge } from "@/components/math/VerificationBadge";
import { NAV_ITEMS } from "@/lib/navigation";

/** Arte SVG leve e discreta inspirada em curvas de nível e linhas de campo vetorial. */
function ContourFieldArtwork() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 600 420"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-55 dark:opacity-45"
      fill="none"
    >
      <defs>
        <linearGradient id="delhess-contour" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--accent-soft)" stopOpacity="0.45" />
          <stop offset="100%" stopColor="var(--accent-warm)" stopOpacity="0.12" />
        </linearGradient>
      </defs>

      {/* Curvas de nível elípticas */}
      {[46, 86, 128, 172, 218, 266].map((r, idx) => (
        <ellipse
          key={r}
          cx="430"
          cy="210"
          rx={r * 1.15}
          ry={r * 0.72}
          transform="rotate(-14 430 210)"
          stroke="url(#delhess-contour)"
          strokeWidth={idx % 2 === 0 ? "1.1" : "0.75"}
        />
      ))}

      {/* Linhas sutis de gradiente / campo vetorial */}
      <g stroke="var(--accent-soft)" strokeOpacity="0.22" strokeWidth="1">
        <path d="M 110 340 Q 220 270 340 230 T 560 155" />
        <path d="M 70 250 Q 200 220 320 210 T 575 205" />
        <path d="M 120 120 Q 250 160 350 195 T 555 280" />
      </g>

      {/* Pequenos vetores direcionais */}
      <g stroke="var(--accent-warm)" strokeOpacity="0.32" strokeWidth="1.15">
        <line x1="255" y1="262" x2="275" y2="253" />
        <line x1="330" y1="230" x2="352" y2="223" />
        <line x1="275" y1="168" x2="296" y2="177" />
        <line x1="355" y1="200" x2="375" y2="207" />
      </g>
    </svg>
  );
}

export default function LandingPage() {
  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border/70">
        <ContourFieldArtwork />
        <div className="relative mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-12 lg:px-10 lg:py-24 2xl:max-w-[1680px]">
          <div className="max-w-2xl space-y-6">
            <Badge variant="default" className="px-3 py-1">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-accent-soft"
              />
              <span>Cálculo 1 a 4 · SymPy + IA didática</span>
            </Badge>

            <div className="space-y-4">
              <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[3.5rem]">
                <span className="font-serif italic font-normal text-accent-soft">
                  Do limite
                </span>{" "}
                ao campo vetorial.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Uma plataforma de estudo construída em torno de uma regra clara:{" "}
                <strong className="font-medium text-foreground">
                  a IA explica — o motor simbólico calcula, valida e prova.
                </strong>
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button asChild size="lg" className="rounded-full">
                <Link href="/calculator">
                  <Calculator className="size-4" />
                  <span>Explorar preview da Calculadora</span>
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="rounded-full"
              >
                <a href="#ferramentas">Ver módulos do MVP</a>
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              Projeto em construção · Fase 1 concluindo identidade visual,
              navegação e componentes matemáticos base.
            </p>
          </div>

          {/* Cartão conceitual de equação (sem simular cálculo real do backend) */}
          <Card className="relative border-border-strong/70 bg-surface/90 shadow-sm backdrop-blur-sm">
            <CardHeader className="border-b border-border/70 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  Exemplo conceitual · Teorema de Stokes
                </span>
                <Badge variant="warm">Ilustrativo</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <div className="rounded-xl border border-border bg-surface-subtle px-4 py-3.5">
                <MathRender
                  displayMode
                  latex="\oint_{\partial S} \mathbf{F} \cdot d\mathbf{r} = \iint_{S} (\nabla \times \mathbf{F}) \cdot d\mathbf{S}"
                />
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-surface-subtle/60 px-3.5 py-2.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Gradiente
                  </p>
                  <MathRender
                    className="mt-1 text-sm text-foreground"
                    latex="\nabla f = \left(\frac{\partial f}{\partial x}, \frac{\partial f}{\partial y}\right)"
                  />
                </div>
                <div className="rounded-xl border border-border bg-surface-subtle/60 px-3.5 py-2.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Hessiana
                  </p>
                  <MathRender
                    className="mt-1 text-sm text-foreground"
                    latex="H_f = \begin{bmatrix} f_{xx} & f_{xy} \\ f_{yx} & f_{yy} \end{bmatrix}"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Princípio Central: SymPy vs IA */}
      <section
        id="principio"
        className="mx-auto w-full max-w-[1440px] px-4 py-14 sm:px-6 sm:py-20 lg:px-10 2xl:max-w-[1680px]"
      >
        <div className="mb-8 max-w-2xl space-y-2">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-accent-soft">
            Separação de responsabilidades
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Origem explícita em cada resposta
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            IAs generativas erram sinais e passagens algébricas. No DelHess, a
            interface sempre diferencia o que sai do motor simbólico do que é
            explicação didática.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Card className="border-[var(--status-sympy-border)] bg-surface">
            <CardHeader className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <VerificationBadge source="sympy" />
                <CheckCircle2
                  className="size-4 text-[var(--status-sympy)]"
                  aria-hidden="true"
                />
              </div>
              <CardTitle>Resultado exato e validado</CardTitle>
              <CardDescription>
                Derivadas, limites, integrais, equivalência de passos e
                aproximações numéricas passarão pelo microserviço FastAPI +
                SymPy antes de chegar à tela. Se não for possível provar, o
                sistema retorna <code className="font-mono">unknown</code> —
                nunca um chute.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-xl border border-border bg-surface-subtle px-4 py-3">
                <MathRender
                  displayMode
                  latex="\frac{d}{dx}\left[\sin(x^2)\right] = 2x\cos(x^2)"
                />
              </div>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Exemplo ilustrativo do formato de exibição (integração na Fase 2–3)
              </p>
            </CardContent>
          </Card>

          <Card className="border-[var(--status-ai-border)] bg-surface">
            <CardHeader className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <VerificationBadge source="ai" />
                <MessageSquareText
                  className="size-4 text-[var(--status-ai)]"
                  aria-hidden="true"
                />
              </div>
              <CardTitle>Intuição didática sem substituir prova</CardTitle>
              <CardDescription>
                Quando o SymPy não entrega passos prontos ou o aluno precisa de
                uma dica no corretor, o Gemini traduz o resultado verificado em
                linguagem simples — sempre identificado como explicação da IA.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="rounded-xl border border-border bg-surface-subtle px-4 py-3 text-sm leading-relaxed text-muted-foreground">
                “Pense na regra da cadeia como camadas: primeiro derive a função
                externa mantendo o interior intacto; depois multiplique pela
                taxa de variação do interior.”
              </p>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Exemplo ilustrativo do formato de exibição (integração na Fase 6)
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Reserva estrutural para a demonstração 3D (Fase 4) */}
      <section
        id="visualizacao"
        className="border-y border-border/70 bg-surface-subtle/35"
      >
        <div className="mx-auto w-full max-w-[1440px] px-4 py-14 sm:px-6 sm:py-20 lg:px-10 2xl:max-w-[1680px]">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div className="space-y-4">
              <Badge variant="neutral">
                <Compass className="size-3.5 text-accent-soft" />
                <span>Previsto para a Fase 4</span>
              </Badge>
              <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Estúdio 2D, superfícies 3D e campos vetoriais
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                As cenas interativas serão carregadas sob demanda com suporte a
                toque, pinch-to-zoom, reset de câmera e adaptação automática de
                qualidade para celulares intermediários.
              </p>
              <Button asChild variant="secondary" className="rounded-full">
                <Link href="/grapher">
                  <span>Conhecer a estrutura do Estúdio</span>
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>

            <div className="relative flex min-h-[16rem] flex-col items-center justify-center overflow-hidden rounded-3xl border border-dashed border-border-strong bg-surface p-6 text-center sm:min-h-[20rem]">
              <ContourFieldArtwork />
              <div className="relative max-w-sm space-y-3">
                <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl border border-accent-soft/35 bg-accent-tint text-accent-soft">
                  <Box className="size-6" />
                </span>
                <p className="text-sm font-medium text-foreground">
                  Espaço reservado para a mini-demo 3D (React Three Fiber)
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Three.js ainda não é carregado nesta fase para manter a página
                  leve e respeitar o plano incremental.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Módulos do MVP */}
      <section
        id="ferramentas"
        className="mx-auto w-full max-w-[1440px] px-4 py-14 sm:px-6 sm:py-20 lg:px-10 2xl:max-w-[1680px]"
      >
        <div className="mb-8 max-w-2xl space-y-2">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-accent-soft">
            Escopo do MVP
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Poucas ferramentas, bem acabadas
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Cada módulo entra em fases progressivas. Abaixo, o estado real atual
            da plataforma.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 transition-colors duration-150 hover:border-accent-soft/45 hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-ring"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex size-10 items-center justify-center rounded-xl border border-accent-soft/25 bg-accent-tint text-accent-soft transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-4.5" />
                  </span>
                  <Badge
                    variant={item.status === "preview" ? "default" : "neutral"}
                  >
                    {item.status === "preview" ? "Preview UI" : item.phase}
                  </Badge>
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold tracking-tight text-foreground">
                    {item.label}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
