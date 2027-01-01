"use client";

import { useId, useState } from "react";
import { formatGraphConstant, parseGraphConstant } from "./graph-constants";

interface GraphConstantInputProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  validate?: (value: number) => string | null;
}

export function GraphConstantInput({ label, value, onChange, validate }: GraphConstantInputProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const parsed = draft === null ? null : parseGraphConstant(draft);
  const error = parsed ? (parsed.ok ? validate?.(parsed.value) ?? null : parsed.error) : null;

  function commit() {
    if (parsed?.ok && !error) {
      onChange(parsed.value);
      setDraft(null);
    }
  }

  return (
    <div className="min-w-0 space-y-1">
      <label htmlFor={id} className="block text-muted-foreground">{label}</label>
      <input
        id={id}
        type="text"
        autoComplete="off"
        spellCheck={false}
        title="Aceita números e constantes como 2π e π/2. Enter aplica o valor."
        value={draft ?? formatGraphConstant(value)}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          }
          if (event.key === "Escape" && draft !== null) {
            event.preventDefault();
            event.stopPropagation();
            setDraft(null);
          }
        }}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className="min-w-0 w-full rounded-lg border border-border bg-surface px-2.5 py-2 font-mono text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      />
      {error && <p id={`${id}-error`} className="leading-snug text-status-error">{error} Mantido o último valor válido.</p>}
    </div>
  );
}
