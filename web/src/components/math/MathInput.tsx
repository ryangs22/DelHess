"use client";

import { useEffect, useRef, useState } from "react";
import type { MathfieldElement } from "mathlive";
import { Delete, Keyboard } from "lucide-react";
import { cn } from "@/lib/utils";

interface QuickSymbol {
  label: string;
  latex: string;
  ariaLabel: string;
}

const QUICK_SYMBOLS: QuickSymbol[] = [
  { label: "a/b", latex: "\\frac{#?}{#?}", ariaLabel: "Inserir fração" },
  { label: "√", latex: "\\sqrt{#?}", ariaLabel: "Inserir raiz quadrada" },
  { label: "xⁿ", latex: "^{#?}", ariaLabel: "Inserir expoente" },
  { label: "∫", latex: "\\int_{#?}^{#?} #? \\, dx", ariaLabel: "Inserir integral" },
  { label: "d/dx", latex: "\\frac{d}{dx}\\left(#?\\right)", ariaLabel: "Inserir derivada" },
  { label: "∂/∂x", latex: "\\frac{\\partial}{\\partial x}", ariaLabel: "Inserir derivada parcial" },
  { label: "lim", latex: "\\lim_{x \\to #?}", ariaLabel: "Inserir limite" },
  { label: "Σ", latex: "\\sum_{n=#?}^{#?}", ariaLabel: "Inserir somatório" },
  { label: "∞", latex: "\\infty", ariaLabel: "Inserir infinito" },
  { label: "π", latex: "\\pi", ariaLabel: "Inserir pi" },
];

interface MathInputProps {
  value: string;
  onChange: (latex: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
}

/**
 * Campo matemático visual (MathLive Web Component), carregado apenas no cliente.
 * Inclui barra compacta de atalhos de Cálculo otimizada para toque no celular.
 */
export function MathInput({
  value,
  onChange,
  placeholder = "Digite ou use o teclado matemático…",
  label = "Expressão matemática",
  className,
}: MathInputProps) {
  const mfRef = useRef<MathfieldElement | null>(null);
  const [ready, setReady] = useState(false);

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
    mf.insert(latex, { insertionMode: "replaceSelection", focus: true });
    onChange(mf.value);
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

  return (
    <div className={cn("space-y-2.5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {label}
        </span>
        <div className="flex items-center gap-1.5">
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

      {/* Atalhos táteis com scroll horizontal localizado no celular */}
      <div
        className="delhess-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1"
        role="toolbar"
        aria-label="Atalhos de símbolos matemáticos"
      >
        {QUICK_SYMBOLS.map((sym) => (
          <button
            key={sym.label}
            type="button"
            onClick={() => insertSnippet(sym.latex)}
            aria-label={sym.ariaLabel}
            className="inline-flex min-h-10 min-w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface-subtle px-2.5 font-mono text-xs font-medium text-foreground transition-colors hover:border-accent-soft/45 hover:bg-accent-tint hover:text-accent-soft focus-visible:outline-2 focus-visible:outline-ring"
          >
            {sym.label}
          </button>
        ))}
      </div>

      <div className="relative">
        <math-field
          ref={mfRef}
          math-virtual-keyboard-policy="auto"
          placeholder={placeholder}
          aria-label={label}
          className="delhess-math-field"
        />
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
  );
}
