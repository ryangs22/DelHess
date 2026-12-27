"use client";

import { useSyncExternalStore } from "react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { SearchPanel } from "./SearchPanel";

const DESKTOP_QUERY = "(min-width: 1024px)";
const subscribe = (listener: () => void) => {
  const media = window.matchMedia(DESKTOP_QUERY);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
};
const getDesktop = () => window.matchMedia(DESKTOP_QUERY).matches;

export function GlobalSearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const desktop = useSyncExternalStore(subscribe, getDesktop, () => false);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={desktop ? "center" : "bottom"}
        className={desktop
          ? "h-auto max-h-[85dvh] w-[min(92vw,50rem)] gap-0 overflow-hidden p-0"
          : "max-h-[85dvh] gap-0 overflow-hidden p-0"}
        aria-describedby="global-search-description"
      >
        <SheetTitle className="sr-only">Pesquisa global do DelHess</SheetTitle>
        <SheetDescription id="global-search-description" className="sr-only">
          Pesquise conceitos, previews e ferramentas planejadas no catálogo local.
        </SheetDescription>
        <div className="min-h-0 p-3 pt-14 sm:p-5 sm:pt-14">
          <SearchPanel
            inputId="global-delhess-search"
            autoFocus
            compact
            onNavigate={() => onOpenChange(false)}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
