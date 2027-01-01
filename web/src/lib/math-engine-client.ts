import "server-only";
import {
  calcRequestSchemas,
  operations,
  responseSchema,
  type CalcOperation,
  type CalcResponse,
} from "@/lib/calculator/contracts";

export class MathEngineError extends Error {
  constructor(
    readonly kind: "config" | "timeout" | "network" | "http" | "invalid-response",
    message: string,
    readonly status?: number
  ) {
    super(message);
  }
}

const MAX_RESPONSE_BYTES = 256 * 1024;
const TIMEOUT_MS = 34_000;

async function readLimited(response: Response): Promise<unknown> {
  const declared = Number(response.headers.get("content-length") ?? 0);
  if (declared > MAX_RESPONSE_BYTES) {
    throw new MathEngineError("invalid-response", "Resposta do motor acima do limite.");
  }
  if (!response.body) {
    throw new MathEngineError("invalid-response", "Resposta vazia do motor.");
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_RESPONSE_BYTES) {
        await reader.cancel();
        throw new MathEngineError("invalid-response", "Resposta do motor acima do limite.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  try {
    return JSON.parse(new TextDecoder().decode(Buffer.concat(chunks)));
  } catch {
    throw new MathEngineError("invalid-response", "Resposta JSON inválida do motor.");
  }
}

export async function calculate(
  operation: CalcOperation,
  payload: unknown,
  signal?: AbortSignal
): Promise<CalcResponse> {
  if (!operations.includes(operation)) {
    throw new MathEngineError("http", "Operação inválida.", 404);
  }

  const checked = calcRequestSchemas[operation].safeParse(payload);
  if (!checked.success) {
    throw new MathEngineError("http", "Parâmetros inválidos.", 422);
  }

  const base = process.env.MATH_ENGINE_URL;
  const key = process.env.MATH_ENGINE_API_KEY;
  if (!base || !key) {
    throw new MathEngineError("config", "Motor matemático indisponível.");
  }

  let url: URL;
  try {
    url = new URL(base);
    if (!/^https?:$/.test(url.protocol)) throw Error();
  } catch {
    throw new MathEngineError("config", "Configuração inválida do motor matemático.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort("timeout"), TIMEOUT_MS);
  const abort = () => controller.abort(signal?.reason);
  signal?.addEventListener("abort", abort, { once: true });

  try {
    let response: Response;
    try {
      response = await fetch(new URL(`/calc/${operation}`, url), {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "X-API-Key": key,
        },
        body: JSON.stringify(checked.data),
        cache: "no-store",
        signal: controller.signal,
      });
    } catch {
      if (controller.signal.aborted && controller.signal.reason === "timeout") {
        throw new MathEngineError("timeout", "O cálculo excedeu o tempo limite.", 504);
      }
      if (signal?.aborted) {
        throw new MathEngineError("network", "Requisição cancelada.", 499);
      }
      throw new MathEngineError("network", "Motor matemático indisponível.", 503);
    }

    if (!response.ok) {
      await response.body?.cancel();
      throw new MathEngineError(
        "http",
        response.status === 422
          ? "Expressão ou parâmetros rejeitados pelo motor."
          : response.status === 401
            ? "Falha de autenticação do motor."
            : "Falha no motor matemático.",
        response.status === 422 ? 422 : 502
      );
    }

    const raw = await readLimited(response);
    const parsed = responseSchema.safeParse(raw);
    if (!parsed.success || parsed.data.operation !== operation) {
      throw new MathEngineError(
        "invalid-response",
        "Contrato de resposta inválido do motor.",
        502
      );
    }

    return parsed.data;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
  }
}