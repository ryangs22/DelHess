"use client";

import { useEffect, useState } from "react";
import {
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  SlidersHorizontal,
} from "lucide-react";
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
  expandable?: boolean;
  className?: string;
}

/**
 * Moldura estrutural preparada para gráficos 2D/3D e laboratórios (Fase 4).
 * - Adapta-se à altura útil da janela (dvh) para evitar rolagem desnecessária.
 * - Suporta expansão em tela cheia, painel recolhível no desktop e bottom sheet no mobile.
 */
export function MathViewportShell({
  title,
  children,
  controls,
  toolbar,
  expandable = true,
  className,
}: MathViewportShellProps) {
  const [panelOpen, setPanelOpen] = useState(true);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const onViewportChange = (e: MediaQueryListEvent) => {
      if (!e.matches) setExpanded(false);
    };
    window.addEventListener("keydown", onKeyDown);
    desktopQuery.addEventListener("change", onViewportChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      desktopQuery.removeEventListener("change", onViewportChange);
    };
  }, [expanded]);

  return (
    <>
      {expanded && (
        <div
          aria-hidden="true"
          onClick={() => setExpanded(false)}
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm"
        />
      )}

      <div
        className={cn(
          "grid grid-cols-1 gap-4",
          controls && panelOpen && "xl:grid-cols-[minmax(0,1fr)_20.5rem]",
          expanded
            ? "fixed inset-2 z-50 sm:inset-4"
            : "lg:h-[clamp(24rem,calc(100dvh-13rem),46rem)]",
          className,
        )}
      >
        <section className="flex min-h-[18rem] min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface h-[clamp(18rem,56dvh,32rem)] lg:h-full">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3.5 py-2 sm:px-4">
            <div className="flex min-w-0 items-center gap-2">
              <h2 className="truncate text-sm font-medium text-foreground">
                {title}
              </h2>
              {toolbar}
            </div>

            <div className="flex items-center gap-1.5">
              {controls && (
                <>
                  {/* Mobile/tablet: controles em bottom sheet */}
                  <div className="xl:hidden">
                    <Sheet>
                      <SheetTrigger asChild>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="h-8 rounded-full px-3 text-xs"
                        >
                          <SlidersHorizontal className="size-3.5" />
                          <span>Parâmetros</span>
                        </Button>
                      </SheetTrigger>
                      <SheetContent side="bottom">
                        <SheetHeader>
                          <SheetTitle>Parâmetros · {title}</SheetTitle>
                        </SheetHeader>
                        <div className="delhess-no-scrollbar max-h-[65dvh] overflow-x-hidden overflow-y-auto px-5 pb-5">
                          {controls}
                        </div>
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
                    className="hidden h-8 rounded-full px-2.5 text-xs xl:inline-flex"
                  >
                    {panelOpen ? (
                      <PanelRightClose className="size-4" />
                    ) : (
                      <PanelRightOpen className="size-4" />
                    )}
                    <span>{panelOpen ? "Ocultar" : "Parâmetros"}</span>
                  </Button>
                </>
              )}

              {expandable && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setExpanded((prev) => !prev)}
                  aria-label={expanded ? "Sair do modo expandido" : "Expandir visualização"}
                  title={expanded ? "Restaurar tamanho (Esc)" : "Expandir tela"}
                  className="hidden size-8 rounded-full lg:inline-flex"
                >
                  {expanded ? (
                    <Minimize2 className="size-4" />
                  ) : (
                    <Maximize2 className="size-4" />
                  )}
                </Button>
              )}
            </div>
          </div>

          <div className="relative min-h-0 flex-1">{children}</div>
        </section>

        {controls && panelOpen && (
          <aside
            aria-label={`Parâmetros de ${title}`}
            className="delhess-no-scrollbar hidden min-h-0 min-w-0 overflow-x-hidden overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface p-4 xl:block"
          >
            {controls}
          </aside>
        )}
      </div>
    </>
  );
}
