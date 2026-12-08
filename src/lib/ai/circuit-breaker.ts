export type CircuitBreakerState = "CLOSED" | "OPEN" | "HALF_OPEN";

export interface CircuitBreakerOptions {
  timeoutMs?: number;
  failureThreshold?: number;
  resetTimeoutMs?: number;
}

export interface CircuitExecutionResult<T> {
  value: T;
  fallbackUsed: boolean;
  circuitState: CircuitBreakerState;
  latencyMs: number;
  errorReason?: string;
}

/**
 * CircuitBreaker 8s (EC-08):
 * - Gắn AbortSignal timeout (mặc định 8.000 ms) cho mọi yêu cầu LLM.
 * - Sau 3 lỗi/timeout liên tiếp → chuyển sang OPEN trong 30s, tự hạ cấp êm dịu sang LocalHeuristicAdapter.
 */
export class AiCircuitBreaker {
  private readonly timeoutMs: number;
  private readonly failureThreshold: number;
  private readonly resetTimeoutMs: number;

  private state: CircuitBreakerState = "CLOSED";
  private consecutiveFailures = 0;
  private openedAt = 0;

  constructor(options: CircuitBreakerOptions = {}) {
    this.timeoutMs = options.timeoutMs ?? 8_000;
    this.failureThreshold = options.failureThreshold ?? 3;
    this.resetTimeoutMs = options.resetTimeoutMs ?? 30_000;
  }

  getSnapshot(): { state: CircuitBreakerState; consecutiveFailures: number } {
    this.evaluateHalfOpen();
    return {
      state: this.state,
      consecutiveFailures: this.consecutiveFailures,
    };
  }

  reset(): void {
    this.state = "CLOSED";
    this.consecutiveFailures = 0;
    this.openedAt = 0;
  }

  private evaluateHalfOpen(): void {
    if (this.state === "OPEN" && Date.now() - this.openedAt >= this.resetTimeoutMs) {
      this.state = "HALF_OPEN";
    }
  }

  private recordFailure(): void {
    this.consecutiveFailures += 1;
    if (this.consecutiveFailures >= this.failureThreshold || this.state === "HALF_OPEN") {
      this.state = "OPEN";
      this.openedAt = Date.now();
    }
  }

  private recordSuccess(): void {
    this.consecutiveFailures = 0;
    this.state = "CLOSED";
    this.openedAt = 0;
  }

  async execute<T>(
    primary: (signal: AbortSignal) => Promise<T>,
    fallback: () => Promise<T> | T,
    overrideTimeoutMs?: number
  ): Promise<CircuitExecutionResult<T>> {
    const started = performance.now();
    this.evaluateHalfOpen();

    if (this.state === "OPEN") {
      const value = await fallback();
      return {
        value,
        fallbackUsed: true,
        circuitState: this.state,
        latencyMs: Math.round(performance.now() - started),
        errorReason: "CIRCUIT_OPEN",
      };
    }

    const effectiveTimeout = overrideTimeoutMs ?? this.timeoutMs;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;

    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new Error(`AI_TIMEOUT_${effectiveTimeout}MS`));
        }, effectiveTimeout);
      });

      const value = await Promise.race([primary(controller.signal), timeoutPromise]);
      this.recordSuccess();
      return {
        value,
        fallbackUsed: false,
        circuitState: this.state,
        latencyMs: Math.round(performance.now() - started),
      };
    } catch (err) {
      this.recordFailure();
      const value = await fallback();
      return {
        value,
        fallbackUsed: true,
        circuitState: this.state,
        latencyMs: Math.round(performance.now() - started),
        errorReason: err instanceof Error ? err.message : "AI_PROVIDER_ERROR",
      };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}

export const defaultAiCircuitBreaker = new AiCircuitBreaker({
  timeoutMs: 8_000,
  failureThreshold: 3,
  resetTimeoutMs: 30_000,
});
