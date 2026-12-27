import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/layout/PageHeader";
import type { NavItem } from "@/lib/navigation";

interface PlannedModuleCardProps {
  item: NavItem;
  highlights: string[];
  viewportReady?: boolean;
}

export function PlannedModuleCard({
  item,
  highlights,
  viewportReady = false,
}: PlannedModuleCardProps) {
  const Icon = item.icon;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Planejado · ${item.phase}`}
        title={item.label}
        description={item.description}
        actions={
          <Badge variant="neutral">
            <Clock className="size-3.5" />
            <span>Aguardando implementação</span>
          </Badge>
        }
      />

      <div
        className={
          viewportReady
            ? "grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]"
            : "max-w-2xl"
        }
      >
        <Card className="border-dashed border-border-strong">
          <CardHeader>
            <div className="mb-1 inline-flex size-11 items-center justify-center rounded-2xl border border-accent-soft/30 bg-accent-tint text-accent-soft">
              <Icon className="size-5" />
            </div>
            <CardTitle>Estrutura pronta para a {item.phase}</CardTitle>
            <CardDescription>
              Esta rota está conectada à navegação do DelHess para validar o
              App Shell e a responsividade. Nenhuma funcionalidade fictícia é
              simulada aqui.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="space-y-2 text-sm text-muted-foreground">
              {highlights.map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-2 size-1.5 shrink-0 rounded-full bg-accent-soft"
                  />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <Button asChild variant="secondary" className="rounded-full">
              <Link href="/calculator">
                <span>Ir para o preview da Calculadora</span>
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        {viewportReady && (
          <Card className="bg-surface-subtle/60">
            <CardHeader>
              <CardTitle className="text-sm">
                Reserva de painel adaptável
              </CardTitle>
              <CardDescription className="text-xs">
                Na Fase 4, controles, sliders de toque e legendas ocuparão esta
                lateral no desktop e serão recolhidos em drawer/bottom sheet no
                celular.
              </CardDescription>
            </CardHeader>
          </Card>
        )}
      </div>
    </div>
  );
}
