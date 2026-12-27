"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/layout/BrandMark";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { SidebarDock } from "@/components/layout/SidebarDock";
import { MobileBottomBar } from "@/components/layout/MobileBottomBar";
import { cn } from "@/lib/utils";
import { Search } from "lucide-react";
import { GlobalSearchDialog } from "@/components/search/GlobalSearchDialog";

/**
 * Shell compartilhado pelas áreas internas `(app)`.
 * Reserva corretamente o espaço da pílula lateral no desktop e da barra inferior no mobile.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const [dockExpanded, setDockExpanded] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      const target = event.target;
      const active = document.activeElement;
      const isEditing = (element: Element | null) =>
        element instanceof HTMLElement &&
        (element.closest("math-field") || element.isContentEditable || element.matches("input, textarea, select"));
      if (isEditing(target instanceof Element ? target : null) || isEditing(active)) return;
      event.preventDefault();
      setSearchOpen(true);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <SidebarDock
        expanded={dockExpanded}
        onToggleExpanded={() => setDockExpanded((prev) => !prev)}
        onOpenSearch={() => setSearchOpen(true)}
      />

      {/* Barra superior compacta exclusiva do mobile/tablet */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border/80 bg-background/90 px-4 backdrop-blur-md lg:hidden">
        <BrandMark />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Abrir pesquisa global"
            className="inline-flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-accent-tint hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Search aria-hidden="true" className="size-4" />
          </button>
          <Link
            href="/"
            className="inline-flex min-h-9 items-center rounded-full border border-border px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Início
          </Link>
          <ThemeToggle className="min-h-9 min-w-9" />
        </div>
      </header>

      {/* Área principal com folga calculada para não sobrepor a navegação */}
      <div
        className={cn(
          "min-h-dvh transition-[padding-left] duration-200 ease-out",
          "pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-10",
          dockExpanded ? "lg:pl-[17rem]" : "lg:pl-[6.5rem]",
        )}
      >
        <main className="mx-auto w-full max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-8 xl:px-10 2xl:max-w-[1680px]">
          {children}
        </main>
      </div>

      <MobileBottomBar />
      <GlobalSearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
