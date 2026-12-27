"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { MathfieldElement } from "mathlive";
import { Delete, Grid2x2, Keyboard } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  CONTEXT_SHORTCUT_IDS,
  MATH_SHORTCUTS,
  PRIMARY_SHORTCUT_IDS,
  SHORTCUT_CATEGORIES,
  getShortcutsByIds,
  type MathContextOperation,
  type MathShortcut,
} from "@/components/math/math-shortcuts";
import { cn } from "@/lib/utils";

interface MathInputProps {
  value: string;
  onChange: (latex: string) => void;
  contextOperation?: MathContextOperation;
  placeholder?: string;
  label?: string;
  className?: string;
}

const DESKTOP_QUERY = "(min-width: 1024px)";

const COMPOUND_ICON_IDS = new Set([
  "diff",
  "diff2",
  "partial",
  "lim",
  "lim-side",
  "defint",
  "iint",
  "iiint",
  "oint",
  "grad",
  "div",
  "curl",
  "nthroot",
]);

function subscribeDesktop(listener: () => void) {
  const media = window.matchMedia(DESKTOP_QUERY);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

function getIsDesktop() {
  return window.matchMedia(DESKTOP_QUERY).matches;
}

function ShortcutButton({
  shortcut,
  onInsert,
  compact = false,
}: {
  shortcut: MathShortcut;
  onInsert: (latex: string) => void;
  compact?: boolean;
}) {
  const Icon = shortcut.icon;
  const isCompound = COMPOUND_ICON_IDS.has(shortcut.id);

  if (!compact) {
    return (
      <button
        type="button"
        onClick={() => onInsert(shortcut.latex)}
        title={shortcut.label}
        aria-label={`Inserir ${shortcut.label}`}
        className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-surface-subtle/70 px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:border-accent-soft/45 hover:bg-accent-tint focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.98]"
      >
        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface text-accent-soft">
          <Icon className={isCompound ? "size-[1.4rem]" : "size-[1.2rem]"} />
        </span>
        <span className="min-w-0 flex-1 whitespace-normal leading-snug [overflow-wrap:anywhere]">
          {shortcut.label}
        </span>
      </button>
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={() => onInsert(shortcut.latex)}
          aria-label={`Inserir ${shortcut.label}`}
          className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface-subtle text-foreground transition-colors hover:border-accent-soft/45 hover:bg-accent-tint hover:text-accent-soft focus-visible:outline-2 focus-visible:outline-ring active:scale-95"
        >
          <Icon className={isCompound ? "size-[1.45rem]" : "size-[1.2rem]"} />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top">{shortcut.label}</TooltipContent>
    </Tooltip>
  );
}

/** Conteúdo compartilhado do catálogo (reutilizado no Dialog desktop e no bottom sheet mobile). */
function SymbolCatalogContent({
  onSelect,
}: {
  onSelect: (latex: string) => void;
}) {
  return (
    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 pt-1 pb-5 sm:px-6">
      {SHORTCUT_CATEGORIES.map((category) => {
        const items = MATH_SHORTCUTS.filter((s) => s.category === category.id);
        return (
          <section key={category.id} className="space-y-2.5">
            <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              {category.title}
            </h3>
            <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
              {items.map((shortcut) => (
                <ShortcutButton
                  key={shortcut.id}
                  shortcut={shortcut}
                  onInsert={onSelect}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/**
 * Campo matemático visual (MathLive Web Component), carregado apenas no cliente.
 * - Placeholder independente em HTML/CSS (preserva espaços e tipografia da interface).
 * - Barra compacta com símbolos frequentes + contextuais + catálogo responsivo
 *   (Dialog centralizado >= 1024px; bottom sheet < 1024px).
 */
export function MathInput({
  value,
  onChange,
  contextOperation,
  placeholder = "Digite ou use o teclado matemático...",
  label = "Expressão matemática",
  className,
}: MathInputProps) {
  const mfRef = useRef<MathfieldElement | null>(null);
  const [ready, setReady] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    getIsDesktop,
    () => false,
  );

  const primaryShortcuts = getShortcutsByIds(PRIMARY_SHORTCUT_IDS);
  const contextShortcuts = contextOperation
    ? getShortcutsByIds(CONTEXT_SHORTCUT_IDS[contextOperation])
    : [];

  useEffect(() => {
    let active = true;

    import("mathlive").then(() => {
      if (!active) return;
      const mf = mfRef.current;
      if (mf) {
        mf.smartFence = true;
        mf.smartMode = false;
        if (mf.value !== value) {
          mf.value = value;
        }
      }
      setReady(true);
    });

    return () => {
      active = false;
    };
    // Carrega o Web Component uma única vez na montagem do cliente.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const mf = mfRef.current;
    if (ready && mf && mf.value !== value) {
      mf.value = value;
    }
  }, [value, ready]);

  useEffect(() => {
    const mf = mfRef.current;
    if (!mf) return;

    const handleInput = () => {
      onChange(mf.value);
    };

    mf.addEventListener("input", handleInput);
    return () => {
      mf.removeEventListener("input", handleInput);
    };
  }, [onChange, ready]);

  const insertSnippet = (latex: string) => {
    const mf = mfRef.current;
    if (!mf) return;
    mf.focus();
    mf.insert(latex, {
      insertionMode: "replaceSelection",
      selectionMode: "placeholder",
      focus: true,
    });
    onChange(mf.value);
  };

  const handlePaletteInsert = (latex: string) => {
    setPaletteOpen(false);
    // Aguarda fechamento do painel para devolver o foco ao MathLive sem perder o cursor.
    requestAnimationFrame(() => insertSnippet(latex));
  };

  const toggleKeyboard = () => {
    const mf = mfRef.current;
    if (!mf || typeof window === "undefined") return;
    mf.focus();
    const kb = window.mathVirtualKeyboard;
    if (!kb) return;
    if (kb.visible) {
      kb.hide();
    } else {
      kb.show();
    }
  };

  const clearField = () => {
    const mf = mfRef.current;
    if (!mf) return;
    mf.value = "";
    onChange("");
    mf.focus();
  };

  const showPlaceholder = value.trim().length === 0;

  return (
    <TooltipProvider delayDuration={220}>
      <div className={cn("space-y-2.5", className)}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            {label}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={toggleKeyboard}
              aria-label="Alternar teclado matemático virtual"
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface-subtle px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-accent-soft/40 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Keyboard className="size-3.5 text-accent-soft" />
              <span>Teclado</span>
            </button>
            <button
              type="button"
              onClick={clearField}
              aria-label="Limpar expressão"
              className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border border-border bg-surface-subtle px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Delete className="size-3.5" />
              <span>Limpar</span>
            </button>
          </div>
        </div>

        {/* Barra principal compacta + atalhos contextuais + catálogo completo */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="delhess-no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto"
            role="toolbar"
            aria-label="Atalhos matemáticos frequentes"
          >
            {primaryShortcuts.map((shortcut) => (
              <ShortcutButton
                key={shortcut.id}
                shortcut={shortcut}
                onInsert={insertSnippet}
                compact
              />
            ))}

            {contextShortcuts.length > 0 && (
              <>
                <span
                  aria-hidden="true"
                  className="mx-0.5 h-6 w-px shrink-0 bg-border"
                />
                {contextShortcuts.map((shortcut) => (
                  <ShortcutButton
                    key={shortcut.id}
                    shortcut={shortcut}
                    onInsert={insertSnippet}
                    compact
                  />
                ))}
              </>
            )}
          </div>

          <Sheet open={paletteOpen} onOpenChange={setPaletteOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Abrir catálogo completo de símbolos matemáticos"
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-accent-soft/30 bg-accent-tint px-3 text-xs font-medium text-accent-soft transition-colors hover:border-accent-soft/55 hover:bg-accent-soft/20 focus-visible:outline-2 focus-visible:outline-ring"
              >
                <Grid2x2 className="size-3.5" />
                <span>Símbolos</span>
              </button>
            </SheetTrigger>
            <SheetContent
              side={isDesktop ? "center" : "bottom"}
              onCloseAutoFocus={(event) => {
                // Evita roubar o foco de volta para o botão quando um símbolo é inserido.
                event.preventDefault();
                mfRef.current?.focus();
              }}
            >
              <SheetHeader className="shrink-0 sm:px-6">
                <SheetTitle>Símbolos e operadores de Cálculo</SheetTitle>
                <SheetDescription>
                  Selecione um símbolo para inserir o template LaTeX na posição
                  do cursor.
                </SheetDescription>
              </SheetHeader>
              <SymbolCatalogContent onSelect={handlePaletteInsert} />
            </SheetContent>
          </Sheet>
        </div>

        {/* Campo MathLive com camada de placeholder independente (evita colapso de espaços) */}
        <div className="relative">
          <math-field
            ref={mfRef}
            math-virtual-keyboard-policy="auto"
            aria-label={label}
            className="delhess-math-field"
          />

          {showPlaceholder && (
            <span
              aria-hidden="true"
              className="delhess-math-placeholder pointer-events-none absolute inset-y-0 left-4 right-14 flex items-center font-sans text-sm text-muted-foreground/80"
            >
              {placeholder}
            </span>
          )}

          {!ready && (
            <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-surface px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
              carregando editor…
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span>
            LaTeX capturado:{" "}
            <code className="break-all font-mono text-foreground/85">
              {value || "(vazio)"}
            </code>
          </span>
        </div>
      </div>
    </TooltipProvider>
  );
}
