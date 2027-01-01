import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Grapher2DPreview } from "@/components/visual-2d/Grapher2DPreview";

export const metadata: Metadata = {
  title: "Estúdio 2D & 3D",
};

export default function GrapherPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Estúdio Gráfico"
        title="Gráficos 2D & 3D"
        description="Explore múltiplas funções no plano cartesiano com parâmetros dinâmicos, inspetor de coordenadas e detecção de descontinuidades."
        actions={<Badge variant="neutral">Cartesiano 2D ativo · 3D em breve</Badge>}
        className="pb-4"
      />

      <Grapher2DPreview />
    </div>
  );
}
