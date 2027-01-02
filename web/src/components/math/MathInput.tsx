"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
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
import { normalizeMathPaste } from "./normalize-math-paste";
import { isPowerKey, powerTextAction } from "./math-power-key";

interface MathInputProps {
  value: string;
  onChange: (latex: string) => void;
  contextOperation?: MathContextOperation;
  placeholder?: string;
  label?: string;
  className?: string;
  variant?: "full" | "compact";
  suffix?: ReactNode;
  /** Retorna uma notação completa quando o atalho deve transformar o campo inteiro. */
  transformShortcut?: (id: string, current: string) => string | null;
}

const DESKTOP_QUERY = "(min-width: 1024px)";

function contextIds(operation?: MathContextOperation) {
  if (!operation) return [];
  return operation === "integrate"
    ? ["int", "defint", "ln", "exp"]
    : CONTEXT_SHORTCUT_IDS[operation];
}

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
  onInsert: (shortcut: MathShortcut) => void;
  compact?: boolean;
}) {
  const Icon = shortcut.icon;
  const isCompound = COMPOUND_ICON_IDS.has(shortcut.id);

  if (!compact) {
    return (
      <button
        type="button"
        onClick={() => onInsert(shortcut)}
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
          onClick={() => onInsert(shortcut)}
          aria-label={`Inserir ${shortcut.label}`}
          className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface-subtle text-foreground transition-colors hover:border-accent-soft/45 hover:bg-accent-tint hover:text-accent-soft focus-visible:outline-2 focus-visible:outline-ring active:scale-95"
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
  contextOperation,
  multipleIntegrals,
}: {
  onSelect: (shortcut: MathShortcut) => void;
  contextOperation?: MathContextOperation;
  multipleIntegrals: boolean;
}) {
  const allowed = new Set(["frac", "pow", "sqrt", "abs", "parens", "pi", "euler", "inf", "sin", "cos", "tan", "log", "ln", "exp", ...contextIds(contextOperation), ...(multipleIntegrals ? ["iint", "iiint"] : [])]);
  return (
    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 pt-1 pb-5 sm:px-6">
      {SHORTCUT_CATEGORIES.map((category) => {
        const items = MATH_SHORTCUTS.filter((s) => s.category === category.id && allowed.has(s.id));
        if (items.length === 0) return null;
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
  variant = "full",
  suffix,
  transformShortcut,
}: MathInputProps) {
  const mfRef = useRef<MathfieldElement | null>(null);
  const lastPowerKeyTime = useRef<number | null>(null);
  const [ready, setReady] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    getIsDesktop,
    () => false,
  );

  const primaryShortcuts = getShortcutsByIds(PRIMARY_SHORTCUT_IDS);
  const contextShortcuts = getShortcutsByIds(
    [...new Set(contextIds(contextOperation))].filter(
      (id) => !PRIMARY_SHORTCUT_IDS.includes(id),
    ),
  );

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

    // Captura no contêiner, antes dos handlers internos do MathLive.
    const editor = mf.parentElement;

    // A navegação nativa abre/acessa um expoente sem inserir um template
    // que pode gerar um segundo circunflexo sem base (x^{^2}).
    const moveToPower = () => {
      mf.executeCommand("moveToSuperscript");
      onChange(mf.value);
    };

    const handlePowerKey = (event: KeyboardEvent) => {
      if (!ready || !event.composedPath().includes(mf) || !isPowerKey(event)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      lastPowerKeyTime.current = event.timeStamp;
      if (!event.repeat) moveToPower();
    };

    // Fallback de texto: não processa eventos artificiais do MathLive
    // nem reabre o expoente se a tecla física já foi tratada.
    const handlePowerBeforeInput = (event: InputEvent) => {
      if (!ready || !event.composedPath().includes(mf)) return;
      const action = powerTextAction(event, lastPowerKeyTime.current);
      if (action === "ignore") return;
      if (event.cancelable) event.preventDefault();
      event.stopImmediatePropagation();
      if (action === "move") {
        lastPowerKeyTime.current = event.timeStamp;
        moveToPower();
      }
    };

    const handlePaste = (event: ClipboardEvent) => {
      if (!ready || !event.clipboardData || !event.composedPath().includes(mf)) return;
      const clipboard = event.clipboardData;
      const raw = clipboard.getData("application/x-latex")
        || clipboard.getData("text/x-latex")
        || clipboard.getData("text/plain");
      if (!raw.trim()) return;
      const latex = normalizeMathPaste(raw);
      if (!latex) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      mf.insert(latex, {
        format: "latex",
        mode: "math",
        insertionMode: "replaceSelection",
        selectionMode: "after",
        focus: true,
      });
      onChange(mf.value);
    };
    editor?.addEventListener("keydown", handlePowerKey, true);
    editor?.addEventListener("beforeinput", handlePowerBeforeInput, true);
    editor?.addEventListener("paste", handlePaste, true);
    return () => {
      mf.removeEventListener("input", handleInput);
      editor?.removeEventListener("keydown", handlePowerKey, true);
      editor?.removeEventListener("beforeinput", handlePowerBeforeInput, true);
      editor?.removeEventListener("paste", handlePaste, true);
    };
  }, [onChange, ready]);

  const insertSnippet = (shortcut: MathShortcut) => {
    const mf = mfRef.current;
    if (!mf || !ready) return;
    const transformed = transformShortcut?.(shortcut.id, mf.value) ?? null;
    if (transformed === mf.value) { mf.focus(); return; }
    mf.focus();
    mf.insert(transformed ?? shortcut.latex, {
      insertionMode: transformed === null ? "replaceSelection" : "replaceAll",
      selectionMode: "placeholder",
      focus: true,
    });
    onChange(mf.value);
  };

  const handlePaletteInsert = (shortcut: MathShortcut) => {
    setPaletteOpen(false);
    // Aguarda fechamento do painel para devolver o foco ao MathLive sem perder o cursor.
    requestAnimationFrame(() => insertSnippet(shortcut));
  };

  const toggleKeyboard = () => {
    const mf = mfRef.current;
    if (!mf || !ready || typeof window === "undefined") return;
    const kb = window.mathVirtualKeyboard;
    if (!kb) return;

    // Verifica o campo ativo antes de focar: clicar no teclado de outro
    // campo muda o alvo em vez de fechar o teclado que já estava aberto.
    const wasFocused = document.activeElement === mf;
    const wasVisible = kb.visible;
    mf.focus();
    if (wasFocused && wasVisible) kb.hide();
    else kb.show();
  };

  const clearField = () => {
    const mf = mfRef.current;
    if (!mf) return;
    mf.value = "";
    onChange("");
    mf.focus();
  };

  const full = variant === "full";
  const showPlaceholder = value.trim().length === 0;

  return (
    <TooltipProvider delayDuration={220}>
      <div className={cn("delhess-math-input", className)}>
        <div className="delhess-math-label-row">
          <span className="delhess-calc-label">{label}</span>
          {full && (
            <div className="delhess-math-actions">
              <button
                type="button"
                disabled={!ready}
                onMouseDown={(event) => event.preventDefault()}
                onClick={toggleKeyboard}
                aria-label="Alternar teclado matemático virtual"
                title="Teclado matemático"
                className="delhess-math-action"
              >
                <Keyboard className="size-4" />
                <span>Teclado</span>
              </button>
              <button
                type="button"
                disabled={!ready || value.length === 0}
                onMouseDown={(event) => event.preventDefault()}
                onClick={clearField}
                aria-label="Limpar expressão"
                title="Limpar expressão"
                className="delhess-math-action"
              >
                <Delete className="size-4" />
                <span>Limpar</span>
              </button>
            </div>
          )}
        </div>

        {full && (
          <div className="delhess-math-toolbar" role="toolbar" aria-label="Atalhos matemáticos">
            {primaryShortcuts.map((shortcut) => (
              <ShortcutButton key={shortcut.id} shortcut={shortcut} onInsert={insertSnippet} compact />
            ))}
            {contextShortcuts.map((shortcut) => (
              <ShortcutButton key={shortcut.id} shortcut={shortcut} onInsert={insertSnippet} compact />
            ))}
            <Sheet open={paletteOpen} onOpenChange={setPaletteOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Abrir catálogo de símbolos matemáticos"
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-accent-soft/30 bg-accent-tint px-2.5 text-xs font-medium text-accent-soft transition-colors hover:border-accent-soft/55 hover:bg-accent-soft/20 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <Grid2x2 className="size-3.5" />
                  <span>Símbolos</span>
                </button>
              </SheetTrigger>
              <SheetContent
                side={isDesktop ? "center" : "bottom"}
                onCloseAutoFocus={(event) => {
                  event.preventDefault();
                  mfRef.current?.focus();
                }}
              >
                <SheetHeader className="shrink-0 sm:px-6">
                  <SheetTitle>Símbolos e operadores de Cálculo</SheetTitle>
                  <SheetDescription>Selecione um símbolo para inseri-lo na posição do cursor.</SheetDescription>
                </SheetHeader>
                <SymbolCatalogContent onSelect={handlePaletteInsert} contextOperation={contextOperation} multipleIntegrals={contextOperation === "integrate" && !!transformShortcut} />
              </SheetContent>
            </Sheet>
          </div>
        )}

        <div className={cn("delhess-math-shell", full ? "delhess-math-shell-main" : "delhess-math-shell-compact")}>
          <div className="delhess-math-editor">
            <math-field
              ref={mfRef}
              math-virtual-keyboard-policy="manual"
              aria-label={label}
              className={cn("delhess-math-field", full ? "delhess-math-field-main" : "delhess-math-field-compact")}
            />
            {showPlaceholder && ready && (
              <span aria-hidden="true" className="delhess-math-placeholder">
                {placeholder}
              </span>
            )}
            {!ready && (
              <span className="delhess-math-placeholder" role="status">Carregando editor…</span>
            )}
          </div>

          {suffix && <div className="delhess-math-suffix">{suffix}</div>}

          {!full && (
            <button
              type="button"
              disabled={!ready}
              onMouseDown={(event) => event.preventDefault()}
              onClick={toggleKeyboard}
              aria-label={`Teclado matemático: ${label}`}
              title="Teclado matemático"
              className="delhess-math-compact-keyboard"
            >
              <Keyboard className="size-4" />
            </button>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}
