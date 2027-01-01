"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StudioLayerKind } from "./studio-state";

const OPTIONS: { value: StudioLayerKind; label: string; formula: string }[] = [
  { value: "cartesian2d", label: "Cartesiana", formula: "y = f(x)" },
  { value: "parametric2d", label: "Paramétrica", formula: "(x(t), y(t))" },
  { value: "polar2d", label: "Polar (rad)", formula: "r = f(θ)" },
  { value: "contour2d", label: "Curvas de nível", formula: "F(x, y) = c" },
  { value: "implicit2d", label: "Implícita", formula: "F(x, y) = 0" },
];

interface LayerKindSelectProps {
  value: StudioLayerKind;
  label: string;
  onChange: (value: StudioLayerKind) => void;
}

/** Disclosure em fluxo: não é recortado pelo painel rolável nem pelo sheet mobile. */
export function LayerKindSelect({ value, label, onChange }: LayerKindSelectProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const options = useRef<(HTMLButtonElement | null)[]>([]);
  const selected = OPTIONS.find((option) => option.value === value) ?? OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  return (
    <div
      ref={root}
      className="min-w-0 space-y-1"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
        if (!open || !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const current = options.current.findIndex((option) => option === document.activeElement);
        const next = event.key === "Home" ? 0 : event.key === "End" ? OPTIONS.length - 1
          : current < 0 ? (event.key === "ArrowDown" ? 0 : OPTIONS.length - 1)
            : (current + (event.key === "ArrowDown" ? 1 : -1) + OPTIONS.length) % OPTIONS.length;
        options.current[next]?.focus();
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-label={`Tipo de camada de ${label}: ${selected.label}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((previous) => !previous)}
        className={cn(
          "flex min-h-9 w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-left text-xs text-foreground transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-ring",
          open && "border-primary",
        )}
      >
        <span className="font-medium">{selected.label}</span>
        <span aria-hidden="true" className="ml-auto hidden truncate font-mono text-[10px] text-muted-foreground sm:inline">{selected.formula}</span>
        <ChevronDown className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      <div
        id={id}
        hidden={!open}
        role="group"
        aria-label="Tipos de gráfico"
        className="rounded-lg border border-border bg-surface p-1 shadow-sm"
      >
        {OPTIONS.map((option, index) => (
          <button
            key={option.value}
            ref={(element) => { options.current[index] = element; }}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => {
              onChange(option.value);
              setOpen(false);
              trigger.current?.focus();
            }}
            className={cn(
              "flex min-h-10 w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-ring",
              value === option.value && "bg-accent-tint text-foreground",
            )}
          >
            <span className="min-w-0">
              <span className="block font-medium">{option.label}</span>
              <span className="block font-mono text-[10px] text-muted-foreground">{option.formula}</span>
            </span>
            {value === option.value && <Check className="size-4 shrink-0 text-primary" />}
          </button>
        ))}
      </div>
    </div>
  );
}
