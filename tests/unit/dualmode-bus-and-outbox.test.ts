import { describe, expect, it, beforeEach } from "vitest";
import type { BoardEvent } from "@/lib/bus";
import {
  encodeRespCommand,
  InMemoryRealtimeBus,
  PostgresListenNotifyBus,
  RedisPubSubBus,
  resolveRealtimeAdapterKind,
  RespStreamParser,
  serializeRealtimeEnvelope,
  type IRedisWireTransport,
  type PgListenClientLike,
} from "@/lib/realtime-bus";
import {
  buildNotificationCoalesceKey,
  computeOutboxBackoffSeconds,
  formatCoalescedDigestSummary,
  InMemoryOutboxStore,
  PostgresOutboxQueue,
  RedisOutboxQueueAdapter,
  resetZaloZnsQuotaForTests,
  tryAcquireZaloZnsQuota,
  type OutboxRecord,
} from "@/lib/durable-queue";

/**
 * Mock broker Redis RESP2/RESP3 trong bộ nhớ phục vụ kiểm thử truyền sự kiện liên tiến trình
 * qua giao thức dây thực tế (`encodeRespCommand` <-> `RespStreamParser`).
 */
class MockRespRedisBroker {
  private readonly channelSubscribers = new Map<
    string,
    Set<(chunk: Buffer) => void>
  >();
  public readonly receivedAuthCommands: string[][] = [];

  public createTransport(): IRedisWireTransport {
    let dataCb: ((chunk: Buffer) => void) | null = null;
    let closeCb: (() => void) | null = null;
    const parser = new RespStreamParser();

    return {
      async connect() {
        // Kết nối giả lập tức thì
      },
      write: async (data: Buffer) => {
        const commands = parser.push(data);
        for (const cmd of commands) {
          if (!Array.isArray(cmd) || cmd.length === 0) continue;
          const verb = String(cmd[0]).toUpperCase();

          if (verb === "AUTH") {
            this.receivedAuthCommands.push(cmd.map(String));
            dataCb?.(Buffer.from("+OK\r\n", "utf8"));
          } else if (verb === "SELECT") {
            dataCb?.(Buffer.from("+OK\r\n", "utf8"));
          } else if (verb === "PING") {
            dataCb?.(Buffer.from("+PONG\r\n", "utf8"));
          } else if (verb === "SUBSCRIBE") {
            const channel = String(cmd[1]);
            let subs = this.channelSubscribers.get(channel);
            if (!subs) {
              subs = new Set();
              this.channelSubscribers.set(channel, subs);
            }
            if (dataCb) subs.add(dataCb);
            dataCb?.(encodeRespCommand(["subscribe", channel, 1]));
          } else if (verb === "PUBLISH") {
            const channel = String(cmd[1]);
            const payload = String(cmd[2]);
            const subs = this.channelSubscribers.get(channel);
            const pushFrame = encodeRespCommand(["message", channel, payload]);
            if (subs) {
              for (const cb of subs) {
                cb(pushFrame);
              }
            }
            dataCb?.(Buffer.from(`:${subs ? subs.size : 0}\r\n`, "utf8"));
          }
        }
      },
      close: async () => {
        if (dataCb) {
          for (const subs of this.channelSubscribers.values()) {
            subs.delete(dataCb);
          }
        }
        closeCb?.();
      },
      onData(cb) {
        dataCb = cb;
      },
      onClose(cb) {
        closeCb = cb;
      },
      onError() {
        // Không lỗi
      },
    };
  }
}

describe("Dual-Mode Realtime Bus (PG LISTEN/NOTIFY <-> Redis RESP Pub/Sub)", () => {
  it("resolves adapter mode accurately from REALTIME_ADAPTER and INFRA_PROFILE", () => {
    expect(resolveRealtimeAdapterKind({})).toBe("postgres");
    expect(resolveRealtimeAdapterKind({ REALTIME_ADAPTER: "redis" })).toBe("redis");
    expect(resolveRealtimeAdapterKind({ REALTIME_ADAPTER: "memory" })).toBe("memory");
    expect(
      resolveRealtimeAdapterKind({
        INFRA_PROFILE: "CLUSTER",
        REDIS_URL: "redis://redis:6379",
      })
    ).toBe("redis");
  });

  it("relays events across 2 PostgresListenNotifyBus instances while suppressing self-echo (originInstanceId)", async () => {
    const channelHub = new Set<
      (msg: { channel: string; payload?: string }) => void
    >();

    const makeMockPgClient = (): PgListenClientLike => {
      let notifListener:
        | ((msg: { channel: string; payload?: string }) => void)
        | null = null;
      return {
        async connect() {},
        async query() {
          return {};
        },
        async end() {
          if (notifListener) channelHub.delete(notifListener);
        },
        on(
          event: "notification" | "error" | "end",
          cb: ((msg: { channel: string; payload?: string }) => void) | ((err: Error) => void) | (() => void)
        ) {
          if (event === "notification") {
            notifListener = cb as (msg: {
              channel: string;
              payload?: string;
            }) => void;
            channelHub.add(notifListener);
          }
          return this;
        },
      };
    };

    const notifyBroadcast = async (channel: string, payload: string) => {
      for (const listener of channelHub) {
        listener({ channel, payload });
      }
    };

    const nodeA = new PostgresListenNotifyBus({
      instanceId: "node-a",
      pgClientFactory: makeMockPgClient,
      notifyFn: notifyBroadcast,
    });
    const nodeB = new PostgresListenNotifyBus({
      instanceId: "node-b",
      pgClientFactory: makeMockPgClient,
      notifyFn: notifyBroadcast,
    });

    const receivedOnA: BoardEvent[] = [];
    const receivedOnB: BoardEvent[] = [];

    const unsubA = nodeA.subscribe("proj-alpha", (ev) => receivedOnA.push(ev));
    const unsubB = nodeB.subscribe("proj-alpha", (ev) => receivedOnB.push(ev));

    // Chờ kết nối LISTEN giả lập hoàn tất
    await new Promise((r) => setTimeout(r, 10));

    await nodeA.publish("proj-alpha", {
      type: "TASK_CHANGED",
      taskId: "task-501",
      actorId: "u-1",
    });

    // Node A chỉ nhận ĐÚNG 1 lần (không bị dội ngược từ pg_notify nhờ originInstanceId)
    expect(receivedOnA).toHaveLength(1);
    expect(receivedOnA[0].taskId).toBe("task-501");

    // Node B nhận đầy đủ bản tin từ kênh kztek_realtime
    expect(receivedOnB).toHaveLength(1);
    expect(receivedOnB[0].taskId).toBe("task-501");

    unsubA();
    unsubB();
    await nodeA.dispose();
    await nodeB.dispose();
  });

  it("compacts oversized envelopes safely below PostgreSQL 8000-byte NOTIFY ceiling", () => {
    const hugeActorId = "x".repeat(12_000);
    const serialized = serializeRealtimeEnvelope({
      originInstanceId: "inst-1",
      projectId: "proj-1",
      event: {
        type: "TASK_UPDATED" as BoardEvent["type"],
        taskId: "t-1",
        actorId: hugeActorId,
        at: 1700000000000,
      },
    });
    expect(Buffer.byteLength(serialized, "utf8")).toBeLessThan(7500);
  });

  it("parses chunked TCP RESP frames and relays cross-instance events over RedisPubSubBus", async () => {
    const parser = new RespStreamParser();
    const fullCmd = encodeRespCommand(["message", "kztek:realtime", "xin chào Việt Nam"]);
    // Cắt đôi gói TCP giữa chừng ký tự tiếng Việt đa byte để kiểm chứng tính toàn vẹn byte-length
    const part1 = fullCmd.subarray(0, 19);
    const part2 = fullCmd.subarray(19);
    expect(parser.push(part1)).toEqual([]);
    expect(parser.push(part2)).toEqual([
      ["message", "kztek:realtime", "xin chào Việt Nam"],
    ]);

    // Chống OOM DoS khi nhận header Bulk String / Array vượt trần 8MB / 1024 phần tử
    expect(() => parser.push(Buffer.from("$99999999\r\n", "utf8"))).toThrow(
      /Invalid or oversized RESP bulk string frame/
    );
    expect(() => parser.push(Buffer.from("*5000\r\n", "utf8"))).toThrow(
      /Invalid or oversized RESP array frame/
    );

    const broker = new MockRespRedisBroker();
    const redisNode1 = new RedisPubSubBus({
      instanceId: "redis-node-1",
      redisUrl: "redis://:s3cr3tPass@127.0.0.1:6379/2",
      transportFactory: () => broker.createTransport(),
    });
    const redisNode2 = new RedisPubSubBus({
      instanceId: "redis-node-2",
      redisUrl: "redis://:s3cr3tPass@127.0.0.1:6379/2",
      transportFactory: () => broker.createTransport(),
    });

    const events1: BoardEvent[] = [];
    const events2: BoardEvent[] = [];

    redisNode1.subscribe("proj-ha", (e) => events1.push(e));
    redisNode2.subscribe("proj-ha", (e) => events2.push(e));
    await new Promise((r) => setTimeout(r, 15));

    await redisNode1.publish("proj-ha", {
      type: "TICKET_CREATED",
      ticketId: "tk-900",
      actorId: "portal",
    });

    expect(broker.receivedAuthCommands.length).toBeGreaterThanOrEqual(2);
    expect(events1).toHaveLength(1);
    expect(events2).toHaveLength(1);
    expect(events2[0].ticketId).toBe("tk-900");

    await redisNode1.dispose();
    await redisNode2.dispose();

    const memBus = new InMemoryRealtimeBus();
    let count = 0;
    const unsub = memBus.subscribe("p1", () => {
      count += 1;
    });
    await memBus.publish("p1", { type: "SPRINT_CHANGED" });
    expect(count).toBe(1);
    unsub();
    await memBus.dispose();
  });
});

describe("TransactionalOutbox + DigestCoalescer 180s (EC-09) & Retry / Dead-Letter", () => {
  beforeEach(() => {
    resetZaloZnsQuotaForTests();
  });

  it("coalesces 6 rapid burst notifications within 180s window into 1 single Outbox digest dispatch", async () => {
    let clockMs = Date.parse("2026-12-04T12:00:00.000Z");
    const store = new InMemoryOutboxStore();
    const queue = new PostgresOutboxQueue({
      store,
      nowProvider: () => new Date(clockMs),
      autoWakeInRuntime: false,
    });

    const dispatchedRecords: OutboxRecord[] = [];
    queue.registerHandler("NOTIFICATION_DISPATCH", async (rec) => {
      dispatchedRecords.push(rec);
    });

    const coalesceKey = buildNotificationCoalesceKey({
      recipientKey: "user-pm",
      entityType: "TASK",
      entityId: "task-102",
      eventKind: "COMMENTED",
    });

    // Bắn dồn dập 6 bình luận trong vòng 25 giây với cờ coalesceDelay = true (cửa sổ 180s)
    for (let i = 1; i <= 6; i += 1) {
      clockMs += 4_000;
      const res = await queue.enqueue({
        topic: "NOTIFICATION_DISPATCH",
        aggregateType: "TASK",
        aggregateId: "task-102",
        coalesceKey,
        coalesceWindowSec: 180,
        coalesceDelay: true,
        payload: { seq: i, comment: `Cập nhật thứ ${i}` },
      });

      if (i === 1) {
        expect(res.coalesced).toBe(false);
        expect(res.coalescedCount).toBe(1);
      } else {
        expect(res.coalesced).toBe(true);
        expect(res.coalescedCount).toBe(i);
      }
    }

    // Chỉ có ĐÚNG 1 dòng trong TransactionalOutbox thay vì 6 dòng rời rạc
    expect(store.records.size).toBe(1);

    // Trước khi hết 180s: chưa phát thông báo
    const earlyPoll = await queue.pollAndProcessBatch();
    expect(earlyPoll.processed).toBe(0);

    // Tua đồng hồ qua mốc 180s -> xuất đúng 01 bản tin tổng hợp duy nhất!
    clockMs += 185_000;
    const duePoll = await queue.pollAndProcessBatch();
    expect(duePoll).toEqual({ processed: 1, failed: 0, deadLettered: 0 });
    expect(dispatchedRecords).toHaveLength(1);
    expect(dispatchedRecords[0].payload.coalescedCount).toBe(6);
    expect((dispatchedRecords[0].payload.events as unknown[]).length).toBe(6);

    const summaryText = formatCoalescedDigestSummary({
      entityLabel: "công việc KZ-102",
      coalescedCount: 6,
      windowSec: 180,
    });
    expect(summaryText).toContain("Có 6 cập nhật/bình luận mới trên công việc KZ-102 trong 3 phút qua");

    await queue.stopWorker();
  });

  it("applies Exponential Backoff on transient failures and transitions to DEAD_LETTER after maxAttempts", async () => {
    let clockMs = Date.parse("2026-12-04T13:00:00.000Z");
    const store = new InMemoryOutboxStore();
    const queue = new PostgresOutboxQueue({
      store,
      nowProvider: () => new Date(clockMs),
      randomProvider: () => 0.5, // jitter = 1.0x chính xác
      autoWakeInRuntime: false,
    });

    expect(computeOutboxBackoffSeconds(1, 0.5)).toBe(5);
    expect(computeOutboxBackoffSeconds(2, 0.5)).toBe(30);
    expect(computeOutboxBackoffSeconds(3, 0.5)).toBe(120);

    queue.registerHandler("WEBHOOK_OUTBOUND", async () => {
      throw new Error("SMTP / Webhook connection refused");
    });

    const { id } = await queue.enqueue({
      topic: "WEBHOOK_OUTBOUND",
      aggregateType: "TICKET",
      aggregateId: "tk-77",
      maxAttempts: 3,
      payload: { target: "https://partner.example/hook" },
    });

    // Lần thử 1 thất bại -> quay về PENDING với backoff +5s
    const p1 = await queue.pollAndProcessBatch();
    expect(p1).toEqual({ processed: 0, failed: 1, deadLettered: 0 });
    expect(store.records.get(id)?.status).toBe("PENDING");
    expect(store.records.get(id)?.attempts).toBe(1);

    // Chưa đủ 5s -> chưa quét lại
    clockMs += 2_000;
    expect((await queue.pollAndProcessBatch()).failed).toBe(0);

    // Đủ +5s -> Lần thử 2 thất bại -> backoff +30s
    clockMs += 4_000;
    const p2 = await queue.pollAndProcessBatch();
    expect(p2).toEqual({ processed: 0, failed: 1, deadLettered: 0 });
    expect(store.records.get(id)?.attempts).toBe(2);

    // Đủ +30s -> Lần thử 3 chạm trần maxAttempts=3 -> chuyển sang DEAD_LETTER!
    clockMs += 31_000;
    const p3 = await queue.pollAndProcessBatch();
    expect(p3).toEqual({ processed: 0, failed: 0, deadLettered: 1 });
    expect(store.records.get(id)?.status).toBe("DEAD_LETTER");
    expect(store.records.get(id)?.lastError).toContain("connection refused");

    await queue.stopWorker();
  });

  it("wakes distributed RedisOutboxQueueAdapter via Redis pub/sub signal and enforces 15m Zalo ZNS quota", async () => {
    const broker = new MockRespRedisBroker();
    const store = new InMemoryOutboxStore();
    const redisQueue = new RedisOutboxQueueAdapter({
      store,
      autoWakeInRuntime: false,
      transportFactory: () => broker.createTransport(),
    });

    let handledCount = 0;
    redisQueue.registerHandler("NOTIFICATION_DISPATCH", async () => {
      handledCount += 1;
    });

    await redisQueue.connectWakeSignal();
    await redisQueue.enqueue({
      topic: "NOTIFICATION_DISPATCH",
      aggregateType: "TASK",
      aggregateId: "task-999",
      payload: { hello: "world" },
    });

    await new Promise((r) => setTimeout(r, 25));
    expect(handledCount).toBe(1);
    await redisQueue.stopWorker();

    // Kiểm tra hạn ngạch Zalo ZNS trả phí <= 1 tin / 15 phút (BR-08 / KS-05)
    const t0 = 1_700_000_000_000;
    expect(tryAcquireZaloZnsQuota("user-1", "ASSIGNED", t0)).toBe(true);
    expect(tryAcquireZaloZnsQuota("user-1", "ASSIGNED", t0 + 60_000)).toBe(false);
    expect(tryAcquireZaloZnsQuota("user-1", "ASSIGNED", t0 + 16 * 60_000)).toBe(true);
  });
});
