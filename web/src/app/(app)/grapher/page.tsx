import type { Metadata } from "next";
import { Box, Move3d, Maximize2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { MathViewportShell } from "@/components/math/MathViewportShell";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Estúdio 2D & 3D (Planejado)",
};

export default function GrapherPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Planejado · Fase 4"
        title="Estúdio de Gráficos 2D & 3D"
        description="Estrutura preparada para receber Canvas 2D, React Three Fiber, gestos de toque, pinch-to-zoom, reset de câmera e adaptação automática de qualidade."
        actions={<Badge variant="neutral">Estrutura sem WebGL ainda</Badge>}
      />

      <MathViewportShell
        title="Viewport matemática"
        toolbar={
          <Badge variant="warm" className="text-[10px]">
            Reserva Fase 4
          </Badge>
        }
        controls={
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-medium text-foreground">
                Slider de parâmetro (exemplo tátil)
              </p>
              <input
                type="range"
                min={-5}
                max={5}
                step={0.1}
                defaultValue={1}
                disabled
                aria-label="Parâmetro demonstrativo"
                className="delhess-slider opacity-60"
              />
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Alvo de toque ampliado e estilização DelHess prontos para a
                avaliação client-side com Compute Engine na Fase 4.
              </p>
            </div>

            <div className="space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
              <p className="font-medium text-foreground">
                Preparação mobile-first
              </p>
              <ul className="space-y-1.5">
                <li className="flex items-center gap-2">
                  <Move3d className="size-3.5 text-accent-soft" />
                  <span>Gestos isolados para evitar conflito com scroll</span>
                </li>
                <li className="flex items-center gap-2">
                  <Maximize2 className="size-3.5 text-accent-soft" />
                  <span>Slot previsto para modo expandido/tela cheia</span>
                </li>
              </ul>
            </div>
          </div>
        }
      >
        <div className="flex h-full min-h-[18rem] flex-col items-center justify-center p-6 text-center sm:min-h-[24rem]">
          <span className="mb-3 inline-flex size-12 items-center justify-center rounded-2xl border border-accent-soft/30 bg-accent-tint text-accent-soft">
            <Box className="size-6" />
          </span>
          <p className="text-sm font-medium text-foreground">
            Área gráfica reservada para a Fase 4
          </p>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
            Three.js e o avaliador client-side ainda não são carregados nesta
            rota. Em telas menores, abra <strong>Parâmetros</strong> para testar
            o bottom sheet adaptável.
          </p>
        </div>
      </MathViewportShell>
    </div>
  );
}
