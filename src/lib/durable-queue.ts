import crypto from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import {
  encodeRespCommand,
  RespStreamParser,
  type IRedisWireTransport,
} from "@/lib/realtime-bus";

export type OutboxTxClient = Prisma.TransactionClient;

export type OutboxTopic =
  | "NOTIFICATION_DISPATCH"
  | "DIGEST_FLUSH"
  | "REALTIME_RELAY"
  | "WEBHOOK_OUTBOUND";

export type OutboxAggregateType = "TASK" | "TICKET" | "COMMENT" | "PROJECT";

export type OutboxStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "DEAD_LETTER";

export interface OutboxRecord {
  id: string;
  topic: OutboxTopic;
  aggregateType: OutboxAggregateType;
  aggregateId: string;
  payload: Record<string, unknown>;
  status: OutboxStatus;
  attempts: number;
  maxAttempts: number;
  nextRunAt: Date;
  lockedAt: Date | null;
  lockedBy: string | null;
  coalesceKey: string | null;
  lastError: string | null;
  createdAt: Date;
  processedAt: Date | null;
}

export interface EnqueueOutboxOptions {
  topic: OutboxTopic;
  aggregateType: OutboxAggregateType;
  aggregateId: string;
  payload: Record<string, unknown>;
  coalesceKey?: string | null;
  coalesceWindowSec?: number;
  /** Nếu true, ngay cả sự kiện đầu tiên cũng giữ lại chờ hết cửa sổ gom 180s */
  coalesceDelay?: boolean;
  maxAttempts?: number;
  runAfter?: Date;
}

export interface EnqueueOutboxResult {
  id: string;
  coalesced: boolean;
  coalescedCount: number;
}

export type OutboxJobProcessor = (record: OutboxRecord) => Promise<void>;

export interface IDurableJobQueue {
  readonly adapterName: "postgres-outbox" | "redis-outbox";
  enqueueInTransaction(
    tx: OutboxTxClient,
    item: EnqueueOutboxOptions
  ): Promise<EnqueueOutboxResult>;
  enqueue(item: EnqueueOutboxOptions): Promise<EnqueueOutboxResult>;
  pollAndProcessBatch(
    batchSize?: number
  ): Promise<{ processed: number; failed: number; deadLettered: number }>;
  registerHandler(topic: OutboxTopic, handler: OutboxJobProcessor): void;
  startWorker(intervalMs?: number): void;
  stopWorker(): Promise<void>;
}

export const DEFAULT_COALESCE_WINDOW_SEC = 180; // 3 phút theo EC-09
export const DEFAULT_MAX_ATTEMPTS = 5;
export const STALE_LOCK_TIMEOUT_MS = 5 * 60 * 1000; // 5 phút giải phóng job treo
export const OUTBOX_BACKOFF_SCHEDULE_SEC = [5, 30, 120, 600, 1800] as const;

export function computeOutboxBackoffSeconds(
  attempts: number,
  randomFactor = Math.random()
): number {
  const index = Math.max(
    0,
    Math.min(attempts - 1, OUTBOX_BACKOFF_SCHEDULE_SEC.length - 1)
  );
  const base = OUTBOX_BACKOFF_SCHEDULE_SEC[index] ?? 1800;
  // Nhiễu ±10% chống thundering herd
  const jitterMultiplier = 0.9 + Math.max(0, Math.min(1, randomFactor)) * 0.2;
  return Math.max(1, Math.round(base * jitterMultiplier));
}

export function buildNotificationCoalesceKey(params: {
  recipientKey: string;
  entityType: "TASK" | "TICKET";
  entityId: string;
  eventKind: string;
}): string {
  return `digest:${params.recipientKey}:${params.entityType}:${params.entityId}:${params.eventKind}`;
}

export function formatCoalescedDigestSummary(params: {
  entityLabel: string;
  coalescedCount: number;
  windowSec?: number;
}): string {
  const minutes = Math.max(1, Math.round((params.windowSec ?? DEFAULT_COALESCE_WINDOW_SEC) / 60));
  return `Có ${params.coalescedCount} cập nhật/bình luận mới trên ${params.entityLabel} trong ${minutes} phút qua`;
}

// ============================================================================
// Chốt chặn hạn ngạch Zalo ZNS trả phí (BR-08 / KS-05: <= 1 tin / 15 phút)
// ============================================================================
const ZALO_ZNS_QUOTA_WINDOW_MS = 15 * 60 * 1000;
const zaloZnsRecentMap = new Map<string, number>();

export function tryAcquireZaloZnsQuota(
  userId: string,
  scopeKey = "global",
  nowMs = Date.now(),
  windowMs = ZALO_ZNS_QUOTA_WINDOW_MS
): boolean {
  const key = `${userId}:${scopeKey}`;
  const prevAt = zaloZnsRecentMap.get(key);
  if (typeof prevAt === "number" && nowMs - prevAt < windowMs) {
    return false;
  }
  zaloZnsRecentMap.set(key, nowMs);

  if (zaloZnsRecentMap.size > 2000) {
    for (const [k, ts] of zaloZnsRecentMap.entries()) {
      if (nowMs - ts >= windowMs) {
        zaloZnsRecentMap.delete(k);
      }
    }
  }
  return true;
}

export function resetZaloZnsQuotaForTests(): void {
  zaloZnsRecentMap.clear();
}

// ============================================================================
// Tầng lưu trữ Outbox (Seam hỗ trợ PostgreSQL 17 SKIP LOCKED & In-Memory Test)
// ============================================================================
export interface IOutboxStore {
  findPendingCoalesceCandidate(
    tx: OutboxTxClient | null,
    coalesceKey: string,
    windowStart: Date
  ): Promise<OutboxRecord | null>;
  hasRecentActivityForCoalesceKey(
    tx: OutboxTxClient | null,
    coalesceKey: string,
    windowStart: Date
  ): Promise<boolean>;
  updateCoalescedPayload(
    tx: OutboxTxClient | null,
    id: string,
    payload: Record<string, unknown>
  ): Promise<OutboxRecord>;
  createRecord(
    tx: OutboxTxClient | null,
    input: {
      topic: OutboxTopic;
      aggregateType: OutboxAggregateType;
      aggregateId: string;
      payload: Record<string, unknown>;
      maxAttempts: number;
      nextRunAt: Date;
      coalesceKey: string | null;
      createdAt: Date;
    }
  ): Promise<OutboxRecord>;
  claimBatchSkipLocked(
    batchSize: number,
    workerId: string,
    now: Date
  ): Promise<OutboxRecord[]>;
  markCompleted(id: string, processedAt: Date): Promise<void>;
  markRetryPending(id: string, nextRunAt: Date, lastError: string): Promise<void>;
  markDeadLetter(id: string, processedAt: Date, lastError: string): Promise<void>;
}

function mapRawRowToOutboxRecord(row: {
  id: string;
  topic: string;
  aggregateType: string;
  aggregateId: string;
  payload: unknown;
  status: string;
  attempts: number;
  maxAttempts: number;
  nextRunAt: Date | string;
  lockedAt: Date | string | null;
  lockedBy: string | null;
  coalesceKey: string | null;
  lastError: string | null;
  createdAt: Date | string;
  processedAt: Date | string | null;
}): OutboxRecord {
  const payloadObj =
    typeof row.payload === "string"
      ? (JSON.parse(row.payload) as Record<string, unknown>)
      : ((row.payload ?? {}) as Record<string, unknown>);

  return {
    id: row.id,
    topic: row.topic as OutboxTopic,
    aggregateType: row.aggregateType as OutboxAggregateType,
    aggregateId: row.aggregateId,
    payload: payloadObj,
    status: row.status as OutboxStatus,
    attempts: Number(row.attempts),
    maxAttempts: Number(row.maxAttempts),
    nextRunAt: row.nextRunAt instanceof Date ? row.nextRunAt : new Date(row.nextRunAt),
    lockedAt: row.lockedAt
      ? row.lockedAt instanceof Date
        ? row.lockedAt
        : new Date(row.lockedAt)
      : null,
    lockedBy: row.lockedBy ?? null,
    coalesceKey: row.coalesceKey ?? null,
    lastError: row.lastError ?? null,
    createdAt: row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt),
    processedAt: row.processedAt
      ? row.processedAt instanceof Date
        ? row.processedAt
        : new Date(row.processedAt)
      : null,
  };
}

export class PrismaPostgresOutboxStore implements IOutboxStore {
  private async getClient(tx: OutboxTxClient | null) {
    if (tx) return tx;
    const { prisma } = await import("@/lib/prisma");
    return prisma;
  }

  public async findPendingCoalesceCandidate(
    tx: OutboxTxClient | null,
    coalesceKey: string,
    windowStart: Date
  ): Promise<OutboxRecord | null> {
    const db = await this.getClient(tx);
    const row = await db.transactionalOutbox.findFirst({
      where: {
        coalesceKey,
        status: "PENDING",
        createdAt: { gte: windowStart },
      },
      orderBy: { createdAt: "desc" },
    });
    return row ? mapRawRowToOutboxRecord(row) : null;
  }

  public async hasRecentActivityForCoalesceKey(
    tx: OutboxTxClient | null,
    coalesceKey: string,
    windowStart: Date
  ): Promise<boolean> {
    const db = await this.getClient(tx);
    const count = await db.transactionalOutbox.count({
      where: {
        coalesceKey,
        status: { in: ["PROCESSING", "COMPLETED"] },
        createdAt: { gte: windowStart },
      },
    });
    return count > 0;
  }

  public async updateCoalescedPayload(
    tx: OutboxTxClient | null,
    id: string,
    payload: Record<string, unknown>
  ): Promise<OutboxRecord> {
    const db = await this.getClient(tx);
    const updated = await db.transactionalOutbox.update({
      where: { id },
      data: {
        payload: payload as Prisma.InputJsonValue,
      },
    });
    return mapRawRowToOutboxRecord(updated);
  }

  public async createRecord(
    tx: OutboxTxClient | null,
    input: {
      topic: OutboxTopic;
      aggregateType: OutboxAggregateType;
      aggregateId: string;
      payload: Record<string, unknown>;
      maxAttempts: number;
      nextRunAt: Date;
      coalesceKey: string | null;
      createdAt: Date;
    }
  ): Promise<OutboxRecord> {
    const db = await this.getClient(tx);
    const created = await db.transactionalOutbox.create({
      data: {
        topic: input.topic,
        aggregateType: input.aggregateType,
        aggregateId: input.aggregateId,
        payload: input.payload as Prisma.InputJsonValue,
        status: "PENDING",
        attempts: 0,
        maxAttempts: input.maxAttempts,
        nextRunAt: input.nextRunAt,
        coalesceKey: input.coalesceKey,
        createdAt: input.createdAt,
      },
    });
    return mapRawRowToOutboxRecord(created);
  }

  public async claimBatchSkipLocked(
    batchSize: number,
    workerId: string,
    now: Date
  ): Promise<OutboxRecord[]> {
    const { prisma } = await import("@/lib/prisma");
    const safeLimit = Math.max(1, Math.min(100, Math.floor(batchSize)));
    const staleCutoff = new Date(now.getTime() - STALE_LOCK_TIMEOUT_MS);

    const rows = await prisma.$queryRaw<
      Array<{
        id: string;
        topic: string;
        aggregateType: string;
        aggregateId: string;
        payload: unknown;
        status: string;
        attempts: number;
        maxAttempts: number;
        nextRunAt: Date;
        lockedAt: Date | null;
        lockedBy: string | null;
        coalesceKey: string | null;
        lastError: string | null;
        createdAt: Date;
        processedAt: Date | null;
      }>
    >(Prisma.sql`
      WITH claimed AS (
        SELECT "id"
        FROM "TransactionalOutbox"
        WHERE (
          ("status" = 'PENDING' AND "nextRunAt" <= ${now})
          OR ("status" = 'PROCESSING' AND "lockedAt" < ${staleCutoff})
        )
        ORDER BY "nextRunAt" ASC
        FOR UPDATE SKIP LOCKED
        LIMIT ${safeLimit}
      )
      UPDATE "TransactionalOutbox" o
      SET
        "status" = 'PROCESSING',
        "lockedAt" = ${now},
        "lockedBy" = ${workerId},
        "attempts" = o."attempts" + 1
      FROM claimed
      WHERE o."id" = claimed."id"
      RETURNING o.*;
    `);

    return rows.map(mapRawRowToOutboxRecord);
  }

  public async markCompleted(id: string, processedAt: Date): Promise<void> {
    const { prisma } = await import("@/lib/prisma");
    await prisma.transactionalOutbox.update({
      where: { id },
      data: {
        status: "COMPLETED",
        processedAt,
        lastError: null,
        lockedAt: null,
        lockedBy: null,
      },
    });
  }

  public async markRetryPending(
    id: string,
    nextRunAt: Date,
    lastError: string
  ): Promise<void> {
    const { prisma } = await import("@/lib/prisma");
    await prisma.transactionalOutbox.update({
      where: { id },
      data: {
        status: "PENDING",
        nextRunAt,
        lastError: lastError.slice(0, 4000),
        lockedAt: null,
        lockedBy: null,
      },
    });
  }

  public async markDeadLetter(
    id: string,
    processedAt: Date,
    lastError: string
  ): Promise<void> {
    const { prisma } = await import("@/lib/prisma");
    await prisma.transactionalOutbox.update({
      where: { id },
      data: {
        status: "DEAD_LETTER",
        processedAt,
        lastError: lastError.slice(0, 4000),
        lockedAt: null,
        lockedBy: null,
      },
    });
  }
}

export class InMemoryOutboxStore implements IOutboxStore {
  public readonly records = new Map<string, OutboxRecord>();

  public async findPendingCoalesceCandidate(
    _tx: OutboxTxClient | null,
    coalesceKey: string,
    windowStart: Date
  ): Promise<OutboxRecord | null> {
    let best: OutboxRecord | null = null;
    for (const rec of this.records.values()) {
      if (
        rec.coalesceKey === coalesceKey &&
        rec.status === "PENDING" &&
        rec.createdAt >= windowStart
      ) {
        if (!best || rec.createdAt > best.createdAt) {
          best = rec;
        }
      }
    }
    return best ? { ...best, payload: { ...best.payload } } : null;
  }

  public async hasRecentActivityForCoalesceKey(
    _tx: OutboxTxClient | null,
    coalesceKey: string,
    windowStart: Date
  ): Promise<boolean> {
    for (const rec of this.records.values()) {
      if (
        rec.coalesceKey === coalesceKey &&
        (rec.status === "PROCESSING" || rec.status === "COMPLETED") &&
        rec.createdAt >= windowStart
      ) {
        return true;
      }
    }
    return false;
  }

  public async updateCoalescedPayload(
    _tx: OutboxTxClient | null,
    id: string,
    payload: Record<string, unknown>
  ): Promise<OutboxRecord> {
    const existing = this.records.get(id);
    if (!existing) throw new Error(`Outbox record not found: ${id}`);
    const updated: OutboxRecord = { ...existing, payload: { ...payload } };
    this.records.set(id, updated);
    return { ...updated };
  }

  public async createRecord(
    _tx: OutboxTxClient | null,
    input: {
      topic: OutboxTopic;
      aggregateType: OutboxAggregateType;
      aggregateId: string;
      payload: Record<string, unknown>;
      maxAttempts: number;
      nextRunAt: Date;
      coalesceKey: string | null;
      createdAt: Date;
    }
  ): Promise<OutboxRecord> {
    const rec: OutboxRecord = {
      id: crypto.randomUUID(),
      topic: input.topic,
      aggregateType: input.aggregateType,
      aggregateId: input.aggregateId,
      payload: { ...input.payload },
      status: "PENDING",
      attempts: 0,
      maxAttempts: input.maxAttempts,
      nextRunAt: input.nextRunAt,
      lockedAt: null,
      lockedBy: null,
      coalesceKey: input.coalesceKey,
      lastError: null,
      createdAt: input.createdAt,
      processedAt: null,
    };
    this.records.set(rec.id, rec);
    return { ...rec };
  }

  public async claimBatchSkipLocked(
    batchSize: number,
    workerId: string,
    now: Date
  ): Promise<OutboxRecord[]> {
    const staleCutoff = new Date(now.getTime() - STALE_LOCK_TIMEOUT_MS);
    const eligible = Array.from(this.records.values())
      .filter(
        (rec) =>
          (rec.status === "PENDING" && rec.nextRunAt <= now) ||
          (rec.status === "PROCESSING" &&
            rec.lockedAt !== null &&
            rec.lockedAt < staleCutoff)
      )
      .sort((a, b) => a.nextRunAt.getTime() - b.nextRunAt.getTime())
      .slice(0, Math.max(1, batchSize));

    const claimed: OutboxRecord[] = [];
    for (const rec of eligible) {
      rec.status = "PROCESSING";
      rec.lockedAt = now;
      rec.lockedBy = workerId;
      rec.attempts += 1;
      claimed.push({ ...rec, payload: { ...rec.payload } });
    }
    return claimed;
  }

  public async markCompleted(id: string, processedAt: Date): Promise<void> {
    const rec = this.records.get(id);
    if (!rec) return;
    rec.status = "COMPLETED";
    rec.processedAt = processedAt;
    rec.lastError = null;
    rec.lockedAt = null;
    rec.lockedBy = null;
  }

  public async markRetryPending(
    id: string,
    nextRunAt: Date,
    lastError: string
  ): Promise<void> {
    const rec = this.records.get(id);
    if (!rec) return;
    rec.status = "PENDING";
    rec.nextRunAt = nextRunAt;
    rec.lastError = lastError;
    rec.lockedAt = null;
    rec.lockedBy = null;
  }

  public async markDeadLetter(
    id: string,
    processedAt: Date,
    lastError: string
  ): Promise<void> {
    const rec = this.records.get(id);
    if (!rec) return;
    rec.status = "DEAD_LETTER";
    rec.processedAt = processedAt;
    rec.lastError = lastError;
    rec.lockedAt = null;
    rec.lockedBy = null;
  }
}

// ============================================================================
// DigestCoalescer 180s (EC-09) — Gom các thông báo dồn dập cùng khóa thành 1 bản tin
// ============================================================================
export class DigestCoalescer {
  constructor(private readonly defaultWindowSec = DEFAULT_COALESCE_WINDOW_SEC) {}

  public async coalesceOrCreate(
    store: IOutboxStore,
    tx: OutboxTxClient | null,
    item: EnqueueOutboxOptions,
    now: Date
  ): Promise<EnqueueOutboxResult> {
    const maxAttempts = item.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
    const cleanKey = item.coalesceKey?.trim() || null;

    if (!cleanKey) {
      const created = await store.createRecord(tx, {
        topic: item.topic,
        aggregateType: item.aggregateType,
        aggregateId: item.aggregateId,
        payload: { ...item.payload, coalescedCount: 1 },
        maxAttempts,
        nextRunAt: item.runAfter ?? now,
        coalesceKey: null,
        createdAt: now,
      });
      return { id: created.id, coalesced: false, coalescedCount: 1 };
    }

    const windowSec = Math.max(1, item.coalesceWindowSec ?? this.defaultWindowSec);
    const windowStart = new Date(now.getTime() - windowSec * 1000);

    // 1. Nếu đang có bản ghi PENDING cùng khóa trong cửa sổ 180s -> gộp nguyên tử vào mảng events
    const pendingCandidate = await store.findPendingCoalesceCandidate(
      tx,
      cleanKey,
      windowStart
    );

    if (pendingCandidate) {
      const prevEvents = Array.isArray(pendingCandidate.payload.events)
        ? (pendingCandidate.payload.events as unknown[])
        : [pendingCandidate.payload];
      const nextCount = prevEvents.length + 1;
      const mergedPayload: Record<string, unknown> = {
        ...pendingCandidate.payload,
        ...item.payload,
        events: [...prevEvents, item.payload],
        coalescedCount: nextCount,
        coalescedWindowSec: windowSec,
      };
      const updated = await store.updateCoalescedPayload(
        tx,
        pendingCandidate.id,
        mergedPayload
      );
      return {
        id: updated.id,
        coalesced: true,
        coalescedCount: nextCount,
      };
    }

    // 2. Chưa có bản ghi PENDING: kiểm tra xem vừa có thông báo cùng khóa đã phát trong 180s chưa
    const shouldDelayForDigest =
      item.coalesceDelay === true ||
      item.topic === "DIGEST_FLUSH" ||
      (await store.hasRecentActivityForCoalesceKey(tx, cleanKey, windowStart));

    const nextRunAt =
      item.runAfter ??
      (shouldDelayForDigest ? new Date(now.getTime() + windowSec * 1000) : now);

    const created = await store.createRecord(tx, {
      topic: item.topic,
      aggregateType: item.aggregateType,
      aggregateId: item.aggregateId,
      payload: {
        ...item.payload,
        events: [item.payload],
        coalescedCount: 1,
        coalescedWindowSec: windowSec,
      },
      maxAttempts,
      nextRunAt,
      coalesceKey: cleanKey,
      createdAt: now,
    });

    return { id: created.id, coalesced: false, coalescedCount: 1 };
  }
}

// ============================================================================
// PostgresOutboxQueue — Worker SELECT ... FOR UPDATE SKIP LOCKED + Backoff + DLQ
// ============================================================================
export interface PostgresOutboxQueueOptions {
  store?: IOutboxStore;
  workerId?: string;
  coalesceWindowSec?: number;
  nowProvider?: () => Date;
  randomProvider?: () => number;
  autoWakeInRuntime?: boolean;
}

export class PostgresOutboxQueue implements IDurableJobQueue {
  public readonly adapterName: "postgres-outbox" | "redis-outbox" = "postgres-outbox";
  protected readonly store: IOutboxStore;
  protected readonly coalescer: DigestCoalescer;
  protected readonly workerId: string;
  protected readonly nowProvider: () => Date;
  protected readonly randomProvider: () => number;
  protected readonly autoWakeInRuntime: boolean;

  private readonly handlers = new Map<OutboxTopic, OutboxJobProcessor>();
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private activeDrainPromise: Promise<{
    processed: number;
    failed: number;
    deadLettered: number;
  }> | null = null;
  private stopped = false;

  constructor(options: PostgresOutboxQueueOptions = {}) {
    this.store = options.store ?? new PrismaPostgresOutboxStore();
    this.coalescer = new DigestCoalescer(
      options.coalesceWindowSec ?? DEFAULT_COALESCE_WINDOW_SEC
    );
    this.workerId = options.workerId ?? `worker-${crypto.randomUUID().slice(0, 8)}`;
    this.nowProvider = options.nowProvider ?? (() => new Date());
    this.randomProvider = options.randomProvider ?? (() => Math.random());
    this.autoWakeInRuntime =
      options.autoWakeInRuntime ??
      (process.env.NODE_ENV !== "test" &&
        process.env.NEXT_PHASE !== "phase-production-build");
  }

  public registerHandler(topic: OutboxTopic, handler: OutboxJobProcessor): void {
    this.handlers.set(topic, handler);
  }

  public async enqueueInTransaction(
    tx: OutboxTxClient,
    item: EnqueueOutboxOptions
  ): Promise<EnqueueOutboxResult> {
    const now = this.nowProvider();
    return this.coalescer.coalesceOrCreate(this.store, tx, item, now);
  }

  public async enqueue(item: EnqueueOutboxOptions): Promise<EnqueueOutboxResult> {
    const now = this.nowProvider();
    const res = await this.coalescer.coalesceOrCreate(this.store, null, item, now);
    if (this.autoWakeInRuntime && !this.stopped) {
      this.wakeWorker();
    }
    return res;
  }

  public wakeWorker(): void {
    if (this.stopped) return;
    setImmediate(() => {
      if (!this.stopped) {
        void this.pollAndProcessBatch().catch((err) => {
          if (process.env.NODE_ENV !== "test") {
            console.error("[PostgresOutboxQueue] wakeWorker error:", err);
          }
        });
      }
    });
  }

  public async pollAndProcessBatch(
    batchSize = 20
  ): Promise<{ processed: number; failed: number; deadLettered: number }> {
    if (this.activeDrainPromise) {
      return this.activeDrainPromise;
    }

    const run = (async () => {
      const now = this.nowProvider();
      const claimed = await this.store.claimBatchSkipLocked(
        batchSize,
        this.workerId,
        now
      );

      let processed = 0;
      let failed = 0;
      let deadLettered = 0;

      for (const job of claimed) {
        const handler = this.handlers.get(job.topic);
        try {
          if (!handler) {
            throw new Error(`No Outbox handler registered for topic: ${job.topic}`);
          }
          await handler(job);
          await this.store.markCompleted(job.id, this.nowProvider());
          processed += 1;
        } catch (err) {
          const errMessage = err instanceof Error ? err.message : String(err);
          const finishNow = this.nowProvider();

          if (job.attempts >= job.maxAttempts) {
            await this.store.markDeadLetter(job.id, finishNow, errMessage);
            deadLettered += 1;
            if (process.env.NODE_ENV !== "test") {
              console.error(
                `[PostgresOutboxQueue] Job ${job.id} (${job.topic}) moved to DEAD_LETTER after ${job.attempts} attempts:`,
                errMessage
              );
            }
          } else {
            const backoffSec = computeOutboxBackoffSeconds(
              job.attempts,
              this.randomProvider()
            );
            const nextRunAt = new Date(finishNow.getTime() + backoffSec * 1000);
            await this.store.markRetryPending(job.id, nextRunAt, errMessage);
            failed += 1;
          }
        }
      }

      return { processed, failed, deadLettered };
    })();

    this.activeDrainPromise = run.finally(() => {
      this.activeDrainPromise = null;
    });

    return this.activeDrainPromise;
  }

  public startWorker(intervalMs = 2000): void {
    this.stopped = false;
    if (this.pollTimer) return;
    if (
      process.env.NODE_ENV === "test" &&
      process.env.OUTBOX_ENABLE_WORKER_IN_TEST !== "true"
    ) {
      return;
    }

    const timer = setInterval(() => {
      void this.pollAndProcessBatch().catch((err) => {
        if (process.env.NODE_ENV !== "test") {
          console.error("[PostgresOutboxQueue] Poll error:", err);
        }
      });
    }, Math.max(200, intervalMs));
    timer.unref?.();
    this.pollTimer = timer;
  }

  public async stopWorker(): Promise<void> {
    this.stopped = true;
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.activeDrainPromise) {
      await this.activeDrainPromise.catch(() => undefined);
    }
  }
}

// ============================================================================
// RedisOutboxQueueAdapter — Bền vững ACID trên PG17 + Đánh thức tức thì qua Redis
// ============================================================================
export interface RedisOutboxQueueOptions extends PostgresOutboxQueueOptions {
  wakeChannel?: string;
  transportFactory?: (role: "pub" | "sub") => IRedisWireTransport;
}

export class RedisOutboxQueueAdapter extends PostgresOutboxQueue {
  public override readonly adapterName = "redis-outbox" as const;
  private readonly wakeChannel: string;
  private readonly transportFactory?: (role: "pub" | "sub") => IRedisWireTransport;
  private pubWire: IRedisWireTransport | null = null;
  private subWire: IRedisWireTransport | null = null;

  constructor(options: RedisOutboxQueueOptions = {}) {
    super(options);
    this.wakeChannel = options.wakeChannel ?? "kztek:outbox:wake";
    this.transportFactory = options.transportFactory;
  }

  public async connectWakeSignal(): Promise<void> {
    if (!this.transportFactory) return;
    const pub = this.transportFactory("pub");
    const sub = this.transportFactory("sub");
    const parser = new RespStreamParser();

    sub.onData((chunk) => {
      const frames = parser.push(chunk);
      for (const frame of frames) {
        if (
          Array.isArray(frame) &&
          String(frame[0] ?? "").toLowerCase() === "message" &&
          frame[1] === this.wakeChannel
        ) {
          this.wakeWorker();
        }
      }
    });

    await Promise.all([pub.connect(), sub.connect()]);
    await sub.write(encodeRespCommand(["SUBSCRIBE", this.wakeChannel]));
    this.pubWire = pub;
    this.subWire = sub;
  }

  public override async enqueue(
    item: EnqueueOutboxOptions
  ): Promise<EnqueueOutboxResult> {
    const result = await super.enqueue(item);
    if (this.pubWire) {
      await this.pubWire
        .write(encodeRespCommand(["PUBLISH", this.wakeChannel, result.id]))
        .catch(() => undefined);
    }
    return result;
  }

  public override async stopWorker(): Promise<void> {
    await super.stopWorker();
    const pub = this.pubWire;
    const sub = this.subWire;
    this.pubWire = null;
    this.subWire = null;
    await Promise.all([
      pub ? pub.close().catch(() => undefined) : Promise.resolve(),
      sub ? sub.close().catch(() => undefined) : Promise.resolve(),
    ]);
  }
}

export function createDurableJobQueueFromEnv(
  env: Record<string, string | undefined> = process.env
): IDurableJobQueue {
  const mode = (env.OUTBOX_ADAPTER ?? env.REALTIME_ADAPTER ?? "").trim().toLowerCase();
  if (mode === "redis" || ((env.INFRA_PROFILE ?? "").toUpperCase() === "CLUSTER" && env.REDIS_URL)) {
    return new RedisOutboxQueueAdapter();
  }
  return new PostgresOutboxQueue();
}

const globalForDurableQueue = globalThis as unknown as {
  __kztekDurableJobQueue?: IDurableJobQueue;
};

export function getDurableJobQueue(): IDurableJobQueue {
  if (!globalForDurableQueue.__kztekDurableJobQueue) {
    globalForDurableQueue.__kztekDurableJobQueue = createDurableJobQueueFromEnv();
  }
  return globalForDurableQueue.__kztekDurableJobQueue;
}

export async function resetDurableJobQueueForTests(
  nextQueue?: IDurableJobQueue
): Promise<void> {
  if (globalForDurableQueue.__kztekDurableJobQueue) {
    await globalForDurableQueue.__kztekDurableJobQueue.stopWorker();
  }
  globalForDurableQueue.__kztekDurableJobQueue = nextQueue;
}
