import { z } from "zod";
import {
  assertSovereignEndpointAllowed,
  getEgressTelemetryStats,
  getSovereignMode,
} from "./egress-guard";
import { AiCircuitBreaker, defaultAiCircuitBreaker } from "./circuit-breaker";
import type { AiSovereignMode } from "@/contracts/wave3-plan09-ai";

export interface AiCompletionRequest<T> {
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  fallbackData: () => T;
  timeoutMs?: number;
}

export interface AiCompletionResult<T> {
  data: T;
  provider: "ollama-local" | "cloud-llm" | "local-heuristic";
  latencyMs: number;
  fallbackUsed: boolean;
  schemaFallback?: boolean;
}

export interface IAIProviderAdapter {
  readonly providerName: "ollama-local" | "cloud-llm" | "local-heuristic";
  readonly isLocalSovereign: boolean;
  completeJson<T>(
    input: AiCompletionRequest<T>,
    signal?: AbortSignal
  ): Promise<AiCompletionResult<T>>;
  embedText(text: string, signal?: AbortSignal): Promise<number[]>;
}

/**
 * Chuẩn hóa tiếng Việt không dấu, chữ thường dùng cho embedding cục bộ & so khớp từ khóa.
 */
export function normalizeVietnameseText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Sinh vector đặc trưng 64 chiều chuẩn hóa L2 hoàn toàn cục bộ (< 1ms, không cần GPU).
 * Dùng làm fallback ổn định cho Hybrid RAG khi chưa bật BGE-M3 / Ollama.
 */
export function computeDeterministicEmbedding(text: string, dims = 64): number[] {
  const vec = new Array<number>(dims).fill(0);
  const normalized = normalizeVietnameseText(text);
  if (!normalized) return vec;

  const tokens = normalized.split(" ").filter(Boolean);
  for (const token of tokens) {
    let h = 2166136261;
    for (let i = 0; i < token.length; i++) {
      h ^= token.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const idx = Math.abs(h) % dims;
    vec[idx] += 1;

    // Char trigram hashing để bắt gần đúng chính tả tiếng Việt
    if (token.length >= 3) {
      for (let i = 0; i <= token.length - 3; i++) {
        const tri = token.slice(i, i + 3);
        let th = 5381;
        for (let j = 0; j < tri.length; j++) {
          th = ((th << 5) + th + tri.charCodeAt(j)) | 0;
        }
        vec[Math.abs(th) % dims] += 0.35;
      }
    }
  }

  let norm = 0;
  for (const v of vec) norm += v * v;
  norm = Math.sqrt(norm);
  if (norm > 0) {
    for (let i = 0; i < vec.length; i++) {
      vec[i] = Number((vec[i] / norm).toFixed(6));
    }
  }
  return vec;
}

export class LocalHeuristicAdapter implements IAIProviderAdapter {
  readonly providerName = "local-heuristic" as const;
  readonly isLocalSovereign = true;

  async completeJson<T>(input: AiCompletionRequest<T>): Promise<AiCompletionResult<T>> {
    const start = performance.now();
    const candidate = input.fallbackData();
    const parsed = input.schema.parse(candidate);
    return {
      data: parsed,
      provider: this.providerName,
      latencyMs: Math.round(performance.now() - start),
      fallbackUsed: false,
    };
  }

  async embedText(text: string): Promise<number[]> {
    return computeDeterministicEmbedding(text);
  }
}

export class OllamaVllmLocalAdapter implements IAIProviderAdapter {
  readonly providerName = "ollama-local" as const;
  readonly isLocalSovereign = true;

  private readonly baseUrl: string;
  private readonly chatModel: string;
  private readonly embedModel: string;

  constructor(options?: { baseUrl?: string; chatModel?: string; embedModel?: string }) {
    this.baseUrl = (options?.baseUrl || process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434").replace(/\/$/, "");
    this.chatModel = options?.chatModel || process.env.OLLAMA_MODEL || "qwen2.5:14b";
    this.embedModel = options?.embedModel || process.env.OLLAMA_EMBED_MODEL || "bge-m3";
  }

  async completeJson<T>(
    input: AiCompletionRequest<T>,
    signal?: AbortSignal
  ): Promise<AiCompletionResult<T>> {
    const start = performance.now();
    const endpoint = `${this.baseUrl}/api/chat`;
    const bodyStr = JSON.stringify({
      model: this.chatModel,
      stream: false,
      format: "json",
      messages: [
        { role: "system", content: input.systemPrompt },
        { role: "user", content: input.userPrompt },
      ],
    });

    assertSovereignEndpointAllowed(endpoint, getSovereignMode(), Buffer.byteLength(bodyStr));

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: bodyStr,
      signal,
    });

    if (!res.ok) {
      throw new Error(`OLLAMA_HTTP_${res.status}`);
    }

    const payload = (await res.json()) as {
      message?: { content?: string };
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent =
      payload.message?.content ?? payload.choices?.[0]?.message?.content ?? "";
    const jsonObj = JSON.parse(rawContent);
    const validated = input.schema.safeParse(jsonObj);

    if (!validated.success) {
      return {
        data: input.schema.parse(input.fallbackData()),
        provider: "local-heuristic",
        latencyMs: Math.round(performance.now() - start),
        fallbackUsed: true,
        schemaFallback: true,
      };
    }

    return {
      data: validated.data,
      provider: this.providerName,
      latencyMs: Math.round(performance.now() - start),
      fallbackUsed: false,
    };
  }

  async embedText(text: string, signal?: AbortSignal): Promise<number[]> {
    const endpoint = `${this.baseUrl}/api/embeddings`;
    const bodyStr = JSON.stringify({ model: this.embedModel, prompt: text });
    assertSovereignEndpointAllowed(endpoint, getSovereignMode(), Buffer.byteLength(bodyStr));

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: bodyStr,
      signal,
    });
    if (!res.ok) throw new Error(`OLLAMA_EMBED_HTTP_${res.status}`);
    const payload = (await res.json()) as { embedding?: number[] };
    if (!Array.isArray(payload.embedding) || payload.embedding.length === 0) {
      return computeDeterministicEmbedding(text);
    }
    return payload.embedding;
  }
}

export class CloudLlmAdapter implements IAIProviderAdapter {
  readonly providerName = "cloud-llm" as const;
  readonly isLocalSovereign = false;

  private readonly endpoint: string;
  private readonly apiKey: string;
  private readonly model: string;

  constructor(options?: { endpoint?: string; apiKey?: string; model?: string }) {
    this.endpoint =
      options?.endpoint ||
      process.env.OPENAI_BASE_URL ||
      "https://api.openai.com/v1/chat/completions";
    this.apiKey = options?.apiKey || process.env.OPENAI_API_KEY || "";
    this.model = options?.model || process.env.OPENAI_MODEL || "gpt-4o-mini";
  }

  async completeJson<T>(
    input: AiCompletionRequest<T>,
    signal?: AbortSignal
  ): Promise<AiCompletionResult<T>> {
    const start = performance.now();
    if (!this.apiKey) {
      throw new Error("CLOUD_API_KEY_MISSING");
    }

    const bodyStr = JSON.stringify({
      model: this.model,
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: input.systemPrompt },
        { role: "user", content: input.userPrompt },
      ],
    });

    assertSovereignEndpointAllowed(this.endpoint, getSovereignMode(), Buffer.byteLength(bodyStr));

    const res = await fetch(this.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: bodyStr,
      signal,
    });

    if (!res.ok) throw new Error(`CLOUD_LLM_HTTP_${res.status}`);
    const payload = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = payload.choices?.[0]?.message?.content ?? "";
    const parsedJson = JSON.parse(rawContent);
    const validated = input.schema.safeParse(parsedJson);

    if (!validated.success) {
      return {
        data: input.schema.parse(input.fallbackData()),
        provider: "local-heuristic",
        latencyMs: Math.round(performance.now() - start),
        fallbackUsed: true,
        schemaFallback: true,
      };
    }

    return {
      data: validated.data,
      provider: this.providerName,
      latencyMs: Math.round(performance.now() - start),
      fallbackUsed: false,
    };
  }

  async embedText(text: string): Promise<number[]> {
    return computeDeterministicEmbedding(text);
  }
}

export class SovereignAiService {
  private readonly heuristic = new LocalHeuristicAdapter();
  private readonly circuitBreaker: AiCircuitBreaker;

  constructor(circuitBreaker: AiCircuitBreaker = defaultAiCircuitBreaker) {
    this.circuitBreaker = circuitBreaker;
  }

  resolvePrimaryAdapter(mode: AiSovereignMode = getSovereignMode()): IAIProviderAdapter {
    if (mode === "HEURISTIC_ONLY") {
      return this.heuristic;
    }
    if (
      mode === "HYBRID_CLOUD" &&
      process.env.AI_ALLOW_CLOUD_EGRESS === "true" &&
      Boolean(process.env.OPENAI_API_KEY)
    ) {
      return new CloudLlmAdapter();
    }
    if (process.env.OLLAMA_BASE_URL) {
      return new OllamaVllmLocalAdapter();
    }
    return this.heuristic;
  }

  getStatus() {
    const mode = getSovereignMode();
    const adapter = this.resolvePrimaryAdapter(mode);
    const cb = this.circuitBreaker.getSnapshot();
    const modelName =
      adapter.providerName === "ollama-local"
        ? process.env.OLLAMA_MODEL || "qwen2.5:14b"
        : adapter.providerName === "cloud-llm"
          ? process.env.OPENAI_MODEL || "gpt-4o-mini"
          : "kztek-local-heuristic-v3";

    return {
      mode,
      isLocalSovereign: mode !== "HYBRID_CLOUD",
      activeProvider: adapter.providerName,
      modelName,
      circuitState: cb.state,
      consecutiveFailures: cb.consecutiveFailures,
      egressStats: getEgressTelemetryStats(),
    };
  }

  async completeJson<T>(
    input: AiCompletionRequest<T>,
    customPrimary?: IAIProviderAdapter
  ): Promise<AiCompletionResult<T>> {
    const primary = customPrimary ?? this.resolvePrimaryAdapter();

    if (primary.providerName === "local-heuristic") {
      return this.heuristic.completeJson(input);
    }

    const exec = await this.circuitBreaker.execute(
      (signal) => primary.completeJson(input, signal),
      async () => {
        const fb = await this.heuristic.completeJson(input);
        return { ...fb, fallbackUsed: true };
      },
      input.timeoutMs
    );

    return {
      ...exec.value,
      fallbackUsed: exec.fallbackUsed || exec.value.fallbackUsed,
      latencyMs: exec.latencyMs,
    };
  }

  async embedText(text: string): Promise<number[]> {
    const primary = this.resolvePrimaryAdapter();
    if (primary.providerName === "local-heuristic") {
      return this.heuristic.embedText(text);
    }
    const exec = await this.circuitBreaker.execute(
      (signal) => primary.embedText(text, signal),
      () => this.heuristic.embedText(text),
      5_000
    );
    return exec.value;
  }
}

export const sovereignAi = new SovereignAiService();
