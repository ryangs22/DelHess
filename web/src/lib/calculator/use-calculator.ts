"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CalcOperation, CalcResponse } from "@/lib/calculator/contracts";
import { buildPayload, type CalcParams } from "@/lib/calculator/build-payload";

export function useCalculator() {
  const [result, setResult] = useState<CalcResponse | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  const seq = useRef(0),
    controller = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      seq.current++;
      controller.current?.abort();
      controller.current = null;
    },
    []
  );

  const invalidate = useCallback(() => {
    seq.current++;
    controller.current?.abort();
    controller.current = null;
    setResult(null);
    setError("");
    setLoading(false);
  }, []);

  const calculate = useCallback(async (op: CalcOperation, params: CalcParams) => {
    controller.current?.abort();
    const current = ++seq.current,
      abort = new AbortController();
    controller.current = abort;
    setLoading(true);
    setResult(null);
    setError("");
    try {
      const payload = buildPayload(op, params);
      const response = await fetch(`/api/calc/${op}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
        signal: abort.signal,
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Falha na comunicação com o motor.");
      if (current === seq.current && data.operation === op) setResult(data as CalcResponse);
    } catch (e) {
      if (current === seq.current && !abort.signal.aborted) {
        setError(e instanceof Error ? e.message : "Falha no cálculo.");
      }
    } finally {
      if (current === seq.current) setLoading(false);
    }
  }, []);

  return { result, error, loading, calculate, invalidate };
}