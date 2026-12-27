"use client";

import { useState } from "react";
import { PanelRightClose, PanelRightOpen, SlidersHorizontal } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface MathViewportShellProps {
  title: string;
  children: React.ReactNode;
  controls?: React.ReactNode;
  toolbar?: React.ReactNode;
  className?: string;
}

/**
 * Moldura estrutural preparada para gráficos 2D/3D e laboratórios (Fase 4).
 * - Maximiza a área do canvas e isola gestos com `touch-none` no slot gráfico.
 * - Painel recolhível no desktop e bottom sheet no celular.
 */
export function MathViewportShell({
  title,
  children,
  controls,
  toolbar,
  className,
}: MathViewportShellProps) {
  const [panelOpen, setPanelOpen] = useState(true);

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4",
        controls && panelOpen && "xl:grid-cols-[minmax(0,1fr)_21rem]",
        className,
      )}
    >
      <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3.5 py-2.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate text-sm font-medium text-foreground">
              {title}
            </h2>
            {toolbar}
          </div>

          {controls && (
            <div className="flex items-center gap-2">
              {/* Mobile/tablet: controles em bottom sheet */}
              <div className="xl:hidden">
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="secondary" size="sm" className="min-h-9 rounded-full">
                      <SlidersHorizontal className="size-3.5" />
                      <span>Parâmetros</span>
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="bottom">
                    <SheetHeader>
                      <SheetTitle>Parâmetros · {title}</SheetTitle>
                    </SheetHeader>
                    <div className="overflow-y-auto px-5 pb-4">{controls}</div>
                  </SheetContent>
                </Sheet>
              </div>

              {/* Desktop: recolher/expandir painel lateral */}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setPanelOpen((prev) => !prev)}
                aria-label={panelOpen ? "Recolher painel" : "Mostrar painel"}
                className="hidden min-h-9 rounded-full xl:inline-flex"
              >
                {panelOpen ? (
                  <PanelRightClose className="size-4" />
                ) : (
                  <PanelRightOpen className="size-4" />
                )}
                <span>{panelOpen ? "Ocultar" : "Parâmetros"}</span>
              </Button>
            </div>
          )}
        </div>

        <div className="relative min-h-[18rem] flex-1 sm:min-h-[24rem]">
          {children}
        </div>
      </section>

      {controls && panelOpen && (
        <aside
          aria-label={`Parâmetros de ${title}`}
          className="hidden min-w-0 rounded-2xl border border-border bg-surface p-5 xl:block"
        >
          {controls}
        </aside>
      )}
    </div>
  );
}
