import { NextResponse } from "next/server";
import { calculate, MathEngineError } from "@/lib/math-engine-client";
import { operations } from "@/lib/calculator/contracts";

const MAX_REQUEST_BYTES = 8 * 1024;
let inFlight = 0;
const MAX_IN_FLIGHT_PER_INSTANCE = 12;

async function readRequest(request: Request): Promise<unknown> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_REQUEST_BYTES) throw new MathEngineError("http", "Requisição muito grande.", 413);
  if (!request.body) throw new MathEngineError("http", "Corpo da requisição ausente.", 400);
  const reader = request.body.getReader(); const chunks: Uint8Array[] = []; let size = 0;
  try { while (true) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > MAX_REQUEST_BYTES) { await reader.cancel(); throw new MathEngineError("http", "Requisição muito grande.", 413); } chunks.push(value); } }
  finally { reader.releaseLock(); }
  try { return JSON.parse(new TextDecoder().decode(Buffer.concat(chunks))); } catch { throw new MathEngineError("http", "JSON inválido.", 400); }
}

export async function POST(request: Request, context: { params: Promise<{ operation: string }> }) {
  const { operation } = await context.params;
  if (!operations.includes(operation as typeof operations[number])) return NextResponse.json({ error: "Operação não suportada." }, { status: 404 });
  if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return NextResponse.json({ error: "Content-Type deve ser application/json." }, { status: 415 });
  if (inFlight >= MAX_IN_FLIGHT_PER_INSTANCE) return NextResponse.json({ error: "Calculadora ocupada. Tente novamente." }, { status: 429 });
  try {
    const payload = await readRequest(request); inFlight++;
    try { return NextResponse.json(await calculate(operation as typeof operations[number], payload, request.signal)); }
    finally { inFlight--; }
  } catch (error) {
    if (error instanceof MathEngineError) return NextResponse.json({ error: error.message }, { status: error.status ?? (error.kind === "timeout" ? 504 : error.kind === "network" || error.kind === "config" ? 503 : 502) });
    return NextResponse.json({ error: "Falha interna ao processar cálculo." }, { status: 500 });
  }
}
