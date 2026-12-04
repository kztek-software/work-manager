import crypto from "node:crypto";
import net from "node:net";
import tls from "node:tls";
import pg from "pg";
import { Prisma } from "@/generated/prisma/client";
import type { BoardEvent } from "@/lib/bus";

export type BoardEventListener = (event: BoardEvent) => void;

export interface RealtimeEnvelope {
  originInstanceId: string;
  projectId: string;
  event: BoardEvent;
}

export interface IRealtimeBus {
  readonly adapterName: "pg-listen-notify" | "redis-pubsub" | "in-memory";
  readonly instanceId: string;
  publish(projectId: string, event: Omit<BoardEvent, "at"> & { at?: number }): Promise<void>;
  subscribe(projectId: string, listener: BoardEventListener): () => void;
  healthCheck(): Promise<{ ok: boolean; adapter: string; connected: boolean }>;
  dispose(): Promise<void>;
}

const PG_CHANNEL_NAME = "kztek_realtime";
const REDIS_CHANNEL_NAME = "kztek:realtime";
const PG_NOTIFY_SAFE_BYTE_LIMIT = 7500;
const RECONNECT_SCHEDULE_MS = [500, 1000, 2000, 5000, 15000];

function normalizeBoardEvent(partial: Omit<BoardEvent, "at"> & { at?: number }): BoardEvent {
  return {
    ...partial,
    at: typeof partial.at === "number" ? partial.at : Date.now(),
  };
}

export function serializeRealtimeEnvelope(envelope: RealtimeEnvelope): string {
  const encoded = JSON.stringify(envelope);
  if (Buffer.byteLength(encoded, "utf8") <= PG_NOTIFY_SAFE_BYTE_LIMIT) {
    return encoded;
  }

  // Rút gọn an toàn nếu payload vượt ngưỡng 7.500 bytes (trần NOTIFY PG là 8.000 bytes)
  const compact: RealtimeEnvelope = {
    originInstanceId: envelope.originInstanceId,
    projectId: envelope.projectId,
    event: {
      type: envelope.event.type,
      taskId: envelope.event.taskId ? envelope.event.taskId.slice(0, 64) : undefined,
      ticketId: envelope.event.ticketId ? envelope.event.ticketId.slice(0, 64) : undefined,
      actorId: envelope.event.actorId ? envelope.event.actorId.slice(0, 64) : undefined,
      at: envelope.event.at,
    },
  };
  return JSON.stringify(compact);
}

function dispatchToLocalMap(
  localListeners: Map<string, Set<BoardEventListener>>,
  projectId: string,
  event: BoardEvent
): void {
  const listeners = localListeners.get(projectId);
  if (!listeners || listeners.size === 0) return;

  for (const listener of Array.from(listeners)) {
    try {
      listener(event);
    } catch {
      listeners.delete(listener);
    }
  }
}

function isNetworkAllowedInCurrentEnv(explicitEnable?: boolean): boolean {
  if (typeof explicitEnable === "boolean") return explicitEnable;
  if (process.env.NEXT_PHASE === "phase-production-build") return false;
  if (process.env.NODE_ENV === "test") {
    return process.env.REALTIME_ENABLE_NETWORK_IN_TEST === "true";
  }
  return true;
}

// ============================================================================
// 1. InMemoryRealtimeBus — Chế độ đơn tiến trình / Unit Test mặc định 0 socket
// ============================================================================
export class InMemoryRealtimeBus implements IRealtimeBus {
  public readonly adapterName = "in-memory" as const;
  public readonly instanceId: string;
  private readonly localListeners = new Map<string, Set<BoardEventListener>>();

  constructor(instanceId = crypto.randomUUID()) {
    this.instanceId = instanceId;
  }

  public subscribe(projectId: string, listener: BoardEventListener): () => void {
    let set = this.localListeners.get(projectId);
    if (!set) {
      set = new Set();
      this.localListeners.set(projectId, set);
    }
    set.add(listener);

    return () => {
      const current = this.localListeners.get(projectId);
      if (!current) return;
      current.delete(listener);
      if (current.size === 0) {
        this.localListeners.delete(projectId);
      }
    };
  }

  public async publish(
    projectId: string,
    partialEvent: Omit<BoardEvent, "at"> & { at?: number }
  ): Promise<void> {
    const full = normalizeBoardEvent(partialEvent);
    dispatchToLocalMap(this.localListeners, projectId, full);
  }

  public async healthCheck(): Promise<{ ok: boolean; adapter: string; connected: boolean }> {
    return { ok: true, adapter: this.adapterName, connected: true };
  }

  public async dispose(): Promise<void> {
    this.localListeners.clear();
  }
}

// ============================================================================
// 2. PostgresListenNotifyBus — Mặc định On-Premise (01 kết nối LISTEN riêng biệt)
// ============================================================================
export interface PgListenClientLike {
  connect(): Promise<unknown>;
  query(sql: string): Promise<unknown>;
  end(): Promise<void>;
  on(
    event: "notification",
    cb: (msg: { channel: string; payload?: string }) => void
  ): unknown;
  on(event: "error", cb: (err: Error) => void): unknown;
  on(event: "end", cb: () => void): unknown;
}

export interface PostgresListenNotifyBusOptions {
  instanceId?: string;
  connectionString?: string;
  channelName?: string;
  enableNetwork?: boolean;
  pgClientFactory?: (connectionString: string) => PgListenClientLike;
  notifyFn?: (channel: string, payload: string) => Promise<void>;
  reconnectScheduleMs?: number[];
}

export class PostgresListenNotifyBus implements IRealtimeBus {
  public readonly adapterName = "pg-listen-notify" as const;
  public readonly instanceId: string;
  private readonly channelName: string;
  private readonly connectionString: string | undefined;
  private readonly networkEnabled: boolean;
  private readonly pgClientFactory: (connectionString: string) => PgListenClientLike;
  private readonly notifyFn: (channel: string, payload: string) => Promise<void>;
  private readonly reconnectScheduleMs: number[];

  private readonly localListeners = new Map<string, Set<BoardEventListener>>();
  private listenClient: PgListenClientLike | null = null;
  private connectingPromise: Promise<void> | null = null;
  private isConnected = false;
  private disposed = false;
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(options: PostgresListenNotifyBusOptions = {}) {
    this.instanceId = options.instanceId ?? crypto.randomUUID();
    this.channelName =
      (options.channelName ?? PG_CHANNEL_NAME).replace(/[^A-Za-z0-9_]/g, "_") ||
      PG_CHANNEL_NAME;
    this.connectionString = options.connectionString ?? process.env.DATABASE_URL;
    const hasInjectedMocks = Boolean(options.pgClientFactory || options.notifyFn);
    this.networkEnabled = isNetworkAllowedInCurrentEnv(
      options.enableNetwork ?? (hasInjectedMocks ? true : undefined)
    );
    this.reconnectScheduleMs = options.reconnectScheduleMs ?? RECONNECT_SCHEDULE_MS;

    this.pgClientFactory =
      options.pgClientFactory ??
      ((connStr: string) =>
        new pg.Client({
          connectionString: connStr,
          application_name: "kztek_realtime_listener",
          keepAlive: true,
        }));

    this.notifyFn =
      options.notifyFn ??
      (async (channel: string, payload: string) => {
        const { prisma } = await import("@/lib/prisma");
        await prisma.$executeRaw(Prisma.sql`SELECT pg_notify(${channel}, ${payload})`);
      });
  }

  private hasAnyLocalSubscribers(): boolean {
    for (const set of this.localListeners.values()) {
      if (set.size > 0) return true;
    }
    return false;
  }

  public subscribe(projectId: string, listener: BoardEventListener): () => void {
    let set = this.localListeners.get(projectId);
    if (!set) {
      set = new Set();
      this.localListeners.set(projectId, set);
    }
    set.add(listener);

    if (this.networkEnabled && !this.disposed) {
      void this.ensureListenConnection();
    }

    return () => {
      const current = this.localListeners.get(projectId);
      if (current) {
        current.delete(listener);
        if (current.size === 0) {
          this.localListeners.delete(projectId);
        }
      }
    };
  }

  public async publish(
    projectId: string,
    partialEvent: Omit<BoardEvent, "at"> & { at?: number }
  ): Promise<void> {
    const full = normalizeBoardEvent(partialEvent);
    // Bước A: Phát nội bộ 0ms cho các luồng SSE trên cùng tiến trình
    dispatchToLocalMap(this.localListeners, projectId, full);

    if (!this.networkEnabled || this.disposed) {
      return;
    }

    // Bước B: Phát liên tiến trình qua PostgreSQL pg_notify
    const envelope = serializeRealtimeEnvelope({
      originInstanceId: this.instanceId,
      projectId,
      event: full,
    });

    try {
      await this.notifyFn(this.channelName, envelope);
    } catch (err) {
      if (process.env.NODE_ENV !== "test") {
        console.error("[PostgresListenNotifyBus] pg_notify error:", err);
      }
    }
  }

  public handleRawNotification(channel: string, rawPayload?: string): void {
    if (channel !== this.channelName || !rawPayload) return;
    try {
      const parsed = JSON.parse(rawPayload) as RealtimeEnvelope;
      if (!parsed || typeof parsed !== "object") return;
      // Khử lặp 100%: bỏ qua bản tin phát ra từ chính instance này
      if (parsed.originInstanceId === this.instanceId) return;
      if (!parsed.projectId || !parsed.event) return;
      dispatchToLocalMap(this.localListeners, parsed.projectId, parsed.event);
    } catch {
      // Bỏ qua payload JSON không hợp lệ
    }
  }

  private async ensureListenConnection(): Promise<void> {
    if (this.disposed || this.isConnected || !this.networkEnabled) return;
    if (this.connectingPromise) return this.connectingPromise;

    const connStr = this.connectionString ?? "postgresql://localhost:5432/WorkingManager";
    const connectTask = (async () => {
      try {
        const client = this.pgClientFactory(connStr);
        this.listenClient = client;

        client.on("notification", (msg) => {
          this.handleRawNotification(msg.channel, msg.payload);
        });
        client.on("error", () => {
          this.handleDisconnect();
        });
        client.on("end", () => {
          this.handleDisconnect();
        });

        await client.connect();
        await client.query(`LISTEN "${this.channelName}"`);
        this.isConnected = true;
        this.reconnectAttempts = 0;
      } catch {
        this.isConnected = false;
        this.listenClient = null;
        this.scheduleReconnect();
      } finally {
        this.connectingPromise = null;
      }
    })();

    this.connectingPromise = connectTask;
    return connectTask;
  }

  private handleDisconnect(): void {
    if (!this.isConnected && !this.listenClient) return;
    this.isConnected = false;
    const stale = this.listenClient;
    this.listenClient = null;
    if (stale) {
      void stale.end().catch(() => undefined);
    }
    if (!this.disposed && this.hasAnyLocalSubscribers()) {
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (this.disposed || this.reconnectTimer || !this.networkEnabled) return;
    const idx = Math.min(this.reconnectAttempts, this.reconnectScheduleMs.length - 1);
    const baseMs = this.reconnectScheduleMs[idx] ?? 5000;
    const jitter = Math.floor(baseMs * 0.1 * Math.random());
    this.reconnectAttempts += 1;

    const timer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.disposed && this.hasAnyLocalSubscribers()) {
        void this.ensureListenConnection();
      }
    }, baseMs + jitter);
    timer.unref?.();
    this.reconnectTimer = timer;
  }

  public async healthCheck(): Promise<{ ok: boolean; adapter: string; connected: boolean }> {
    return {
      ok: true,
      adapter: this.adapterName,
      connected: this.isConnected || !this.hasAnyLocalSubscribers(),
    };
  }

  public async dispose(): Promise<void> {
    this.disposed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.localListeners.clear();
    this.isConnected = false;
    const client = this.listenClient;
    this.listenClient = null;
    if (client) {
      await client.end().catch(() => undefined);
    }
  }
}

// ============================================================================
// 3. RedisPubSubBus — Giao thức RESP2/RESP3 thuần node:net / node:tls (Cluster HA)
// ============================================================================
export type RespValue = string | number | null | RespValue[] | { error: string };

export function encodeRespCommand(args: Array<string | number>): Buffer {
  const parts: Buffer[] = [Buffer.from(`*${args.length}\r\n`, "utf8")];
  for (const arg of args) {
    const str = String(arg);
    const bytes = Buffer.from(str, "utf8");
    parts.push(Buffer.from(`$${bytes.length}\r\n`, "utf8"), bytes, Buffer.from("\r\n", "utf8"));
  }
  return Buffer.concat(parts);
}

const MAX_RESP_BUFFER_BYTES = 8 * 1024 * 1024; // 8 MB trần chống OOM DoS
const MAX_RESP_ARRAY_ITEMS = 1024;

export class RespStreamParser {
  private buffer: Buffer = Buffer.alloc(0);

  public push(chunk: Buffer | Uint8Array): RespValue[] {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    if (this.buffer.length + buf.length > MAX_RESP_BUFFER_BYTES) {
      this.buffer = Buffer.alloc(0);
      throw new Error("RESP stream buffer exceeded maximum allowed ceiling (8MB)");
    }
    this.buffer = this.buffer.length === 0 ? buf : Buffer.concat([this.buffer, buf]);
    const frames: RespValue[] = [];

    while (this.buffer.length > 0) {
      const parsed = this.parseAt(0);
      if (!parsed) break;
      frames.push(parsed.value);
      this.buffer = this.buffer.subarray(parsed.nextOffset);
    }

    return frames;
  }

  private readLine(offset: number): { line: string; nextOffset: number } | null {
    const crlfIndex = this.buffer.indexOf("\r\n", offset, "utf8");
    if (crlfIndex === -1) return null;
    return {
      line: this.buffer.subarray(offset, crlfIndex).toString("utf8"),
      nextOffset: crlfIndex + 2,
    };
  }

  private parseAt(offset: number): { value: RespValue; nextOffset: number } | null {
    if (offset >= this.buffer.length) return null;
    const prefix = String.fromCharCode(this.buffer[offset]);

    if (prefix === "+" || prefix === "-" || prefix === ":") {
      const lineInfo = this.readLine(offset + 1);
      if (!lineInfo) return null;
      if (prefix === "+") return { value: lineInfo.line, nextOffset: lineInfo.nextOffset };
      if (prefix === "-") return { value: { error: lineInfo.line }, nextOffset: lineInfo.nextOffset };
      return { value: Number(lineInfo.line), nextOffset: lineInfo.nextOffset };
    }

    if (prefix === "$") {
      const lenLine = this.readLine(offset + 1);
      if (!lenLine) return null;
      const byteLength = Number(lenLine.line);
      if (!Number.isFinite(byteLength) || byteLength > MAX_RESP_BUFFER_BYTES) {
        this.buffer = Buffer.alloc(0);
        throw new Error("Invalid or oversized RESP bulk string frame");
      }
      if (byteLength < 0) {
        return { value: null, nextOffset: lenLine.nextOffset };
      }
      const endPayload = lenLine.nextOffset + byteLength;
      if (this.buffer.length < endPayload + 2) return null;
      const str = this.buffer.subarray(lenLine.nextOffset, endPayload).toString("utf8");
      return { value: str, nextOffset: endPayload + 2 };
    }

    if (prefix === "*" || prefix === ">") {
      const countLine = this.readLine(offset + 1);
      if (!countLine) return null;
      const count = Number(countLine.line);
      if (!Number.isFinite(count) || count > MAX_RESP_ARRAY_ITEMS) {
        this.buffer = Buffer.alloc(0);
        throw new Error("Invalid or oversized RESP array frame");
      }
      if (count < 0) {
        return { value: null, nextOffset: countLine.nextOffset };
      }
      const items: RespValue[] = [];
      let cursor = countLine.nextOffset;
      for (let i = 0; i < count; i += 1) {
        const elem = this.parseAt(cursor);
        if (!elem) return null;
        items.push(elem.value);
        cursor = elem.nextOffset;
      }
      return { value: items, nextOffset: cursor };
    }

    // Dòng không chuẩn: bỏ qua đến CRLF tiếp theo
    const fallback = this.readLine(offset);
    if (!fallback) return null;
    return { value: fallback.line, nextOffset: fallback.nextOffset };
  }
}

export interface IRedisWireTransport {
  connect(): Promise<void>;
  write(data: Buffer): Promise<void>;
  close(): Promise<void>;
  onData(cb: (chunk: Buffer) => void): void;
  onClose(cb: () => void): void;
  onError(cb: (err: Error) => void): void;
}

class NodeSocketRedisWireTransport implements IRedisWireTransport {
  private socket: net.Socket | tls.TLSSocket | null = null;
  private dataListeners: Array<(chunk: Buffer) => void> = [];
  private closeListeners: Array<() => void> = [];
  private errorListeners: Array<(err: Error) => void> = [];

  constructor(private readonly parsedUrl: URL) {}

  public onData(cb: (chunk: Buffer) => void): void {
    this.dataListeners.push(cb);
  }

  public onClose(cb: () => void): void {
    this.closeListeners.push(cb);
  }

  public onError(cb: (err: Error) => void): void {
    this.errorListeners.push(cb);
  }

  public async connect(): Promise<void> {
    const isTls = this.parsedUrl.protocol === "rediss:";
    const host = this.parsedUrl.hostname || "127.0.0.1";
    const port = Number(this.parsedUrl.port || (isTls ? 6380 : 6379));

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const sock = isTls
        ? tls.connect({ host, port, servername: host })
        : net.createConnection({ host, port });

      this.socket = sock;
      sock.setNoDelay(true);

      const onConnect = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };

      sock.once(isTls ? "secureConnect" : "connect", onConnect);
      sock.on("data", (chunk: Buffer) => {
        for (const fn of this.dataListeners) fn(chunk);
      });
      sock.on("error", (err: Error) => {
        if (!settled) {
          settled = true;
          reject(err);
        }
        for (const fn of this.errorListeners) fn(err);
      });
      sock.on("close", () => {
        for (const fn of this.closeListeners) fn();
      });
    });
  }

  public async write(data: Buffer): Promise<void> {
    const sock = this.socket;
    if (!sock || sock.destroyed) {
      throw new Error("Redis wire socket is not connected");
    }
    await new Promise<void>((resolve, reject) => {
      sock.write(data, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  public async close(): Promise<void> {
    const sock = this.socket;
    this.socket = null;
    if (!sock || sock.destroyed) return;
    await new Promise<void>((resolve) => {
      sock.once("close", () => resolve());
      sock.end();
      const killTimer = setTimeout(() => {
        sock.destroy();
        resolve();
      }, 250);
      killTimer.unref?.();
    });
  }
}

export interface RedisPubSubBusOptions {
  instanceId?: string;
  redisUrl?: string;
  channelName?: string;
  enableNetwork?: boolean;
  transportFactory?: (role: "pub" | "sub") => IRedisWireTransport;
  heartbeatIntervalMs?: number;
  reconnectScheduleMs?: number[];
}

export class RedisPubSubBus implements IRealtimeBus {
  public readonly adapterName = "redis-pubsub" as const;
  public readonly instanceId: string;
  private readonly redisUrl: URL;
  private readonly channelName: string;
  private readonly networkEnabled: boolean;
  private readonly transportFactory: (role: "pub" | "sub") => IRedisWireTransport;
  private readonly heartbeatIntervalMs: number;
  private readonly reconnectScheduleMs: number[];

  private readonly localListeners = new Map<string, Set<BoardEventListener>>();
  private subTransport: IRedisWireTransport | null = null;
  private pubTransport: IRedisWireTransport | null = null;
  private subConnected = false;
  private pubConnected = false;
  private subConnecting: Promise<void> | null = null;
  private pubConnecting: Promise<void> | null = null;
  private disposed = false;
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;

  constructor(options: RedisPubSubBusOptions = {}) {
    this.instanceId = options.instanceId ?? crypto.randomUUID();
    this.redisUrl = new URL(options.redisUrl ?? process.env.REDIS_URL ?? "redis://127.0.0.1:6379");
    this.channelName = options.channelName ?? REDIS_CHANNEL_NAME;
    this.networkEnabled = isNetworkAllowedInCurrentEnv(
      options.enableNetwork ?? (options.transportFactory ? true : undefined)
    );
    this.transportFactory =
      options.transportFactory ?? (() => new NodeSocketRedisWireTransport(this.redisUrl));
    this.heartbeatIntervalMs = options.heartbeatIntervalMs ?? 25_000;
    this.reconnectScheduleMs = options.reconnectScheduleMs ?? RECONNECT_SCHEDULE_MS;
  }

  private hasAnyLocalSubscribers(): boolean {
    for (const set of this.localListeners.values()) {
      if (set.size > 0) return true;
    }
    return false;
  }

  private async sendHandshakeCommands(transport: IRedisWireTransport): Promise<void> {
    const username = decodeURIComponent(this.redisUrl.username || "");
    const password = decodeURIComponent(this.redisUrl.password || "");
    if (password) {
      if (username && username !== "default") {
        await transport.write(encodeRespCommand(["AUTH", username, password]));
      } else {
        await transport.write(encodeRespCommand(["AUTH", password]));
      }
    }

    const dbSegment = this.redisUrl.pathname.replace(/^\//, "").trim();
    if (dbSegment && /^\d+$/.test(dbSegment) && Number(dbSegment) > 0) {
      await transport.write(encodeRespCommand(["SELECT", Number(dbSegment)]));
    }
  }

  public subscribe(projectId: string, listener: BoardEventListener): () => void {
    let set = this.localListeners.get(projectId);
    if (!set) {
      set = new Set();
      this.localListeners.set(projectId, set);
    }
    set.add(listener);

    if (this.networkEnabled && !this.disposed) {
      void this.ensureSubscriberConnected();
    }

    return () => {
      const current = this.localListeners.get(projectId);
      if (current) {
        current.delete(listener);
        if (current.size === 0) {
          this.localListeners.delete(projectId);
        }
      }
    };
  }

  public async publish(
    projectId: string,
    partialEvent: Omit<BoardEvent, "at"> & { at?: number }
  ): Promise<void> {
    const full = normalizeBoardEvent(partialEvent);
    dispatchToLocalMap(this.localListeners, projectId, full);

    if (!this.networkEnabled || this.disposed) return;

    const envelope = serializeRealtimeEnvelope({
      originInstanceId: this.instanceId,
      projectId,
      event: full,
    });

    try {
      await this.ensurePublisherConnected();
      if (this.pubTransport && this.pubConnected) {
        await this.pubTransport.write(
          encodeRespCommand(["PUBLISH", this.channelName, envelope])
        );
      }
    } catch (err) {
      this.pubConnected = false;
      if (process.env.NODE_ENV !== "test") {
        console.error("[RedisPubSubBus] PUBLISH error:", err);
      }
    }
  }

  private handleSubscriberFrame(frame: RespValue): void {
    if (!Array.isArray(frame) || frame.length < 3) return;
    const kind = typeof frame[0] === "string" ? frame[0].toLowerCase() : "";
    if (kind !== "message") return;

    const channel = frame[1];
    const rawPayload = frame[2];
    if (channel !== this.channelName || typeof rawPayload !== "string") return;

    try {
      const parsed = JSON.parse(rawPayload) as RealtimeEnvelope;
      if (!parsed || parsed.originInstanceId === this.instanceId) return;
      if (!parsed.projectId || !parsed.event) return;
      dispatchToLocalMap(this.localListeners, parsed.projectId, parsed.event);
    } catch {
      // Bỏ qua bản tin lỗi định dạng
    }
  }

  private async ensureSubscriberConnected(): Promise<void> {
    if (this.disposed || this.subConnected || !this.networkEnabled) return;
    if (this.subConnecting) return this.subConnecting;

    const task = (async () => {
      try {
        const transport = this.transportFactory("sub");
        const parser = new RespStreamParser();
        this.subTransport = transport;

        transport.onData((chunk) => {
          const frames = parser.push(chunk);
          for (const frame of frames) {
            this.handleSubscriberFrame(frame);
          }
        });
        transport.onError(() => {
          this.handleSubscriberDisconnect();
        });
        transport.onClose(() => {
          this.handleSubscriberDisconnect();
        });

        await transport.connect();
        await this.sendHandshakeCommands(transport);
        await transport.write(encodeRespCommand(["SUBSCRIBE", this.channelName]));
        this.subConnected = true;
        this.reconnectAttempts = 0;
        this.startHeartbeat();
      } catch {
        this.subConnected = false;
        this.subTransport = null;
        this.scheduleReconnect();
      } finally {
        this.subConnecting = null;
      }
    })();

    this.subConnecting = task;
    return task;
  }

  private async ensurePublisherConnected(): Promise<void> {
    if (this.disposed || this.pubConnected || !this.networkEnabled) return;
    if (this.pubConnecting) return this.pubConnecting;

    const task = (async () => {
      try {
        const transport = this.transportFactory("pub");
        this.pubTransport = transport;
        transport.onError(() => {
          this.pubConnected = false;
        });
        transport.onClose(() => {
          this.pubConnected = false;
        });

        await transport.connect();
        await this.sendHandshakeCommands(transport);
        this.pubConnected = true;
      } finally {
        this.pubConnecting = null;
      }
    })();

    this.pubConnecting = task;
    return task;
  }

  private startHeartbeat(): void {
    if (this.heartbeatTimer || !this.networkEnabled || this.disposed) return;
    const timer = setInterval(() => {
      if (this.subTransport && this.subConnected) {
        void this.subTransport.write(encodeRespCommand(["PING"])).catch(() => {
          this.handleSubscriberDisconnect();
        });
      }
    }, this.heartbeatIntervalMs);
    timer.unref?.();
    this.heartbeatTimer = timer;
  }

  private handleSubscriberDisconnect(): void {
    if (!this.subConnected && !this.subTransport) return;
    this.subConnected = false;
    const stale = this.subTransport;
    this.subTransport = null;
    if (stale) {
      void stale.close().catch(() => undefined);
    }
    if (!this.disposed && this.hasAnyLocalSubscribers()) {
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (this.disposed || this.reconnectTimer || !this.networkEnabled) return;
    const idx = Math.min(this.reconnectAttempts, this.reconnectScheduleMs.length - 1);
    const baseMs = this.reconnectScheduleMs[idx] ?? 5000;
    this.reconnectAttempts += 1;

    const timer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.disposed && this.hasAnyLocalSubscribers()) {
        void this.ensureSubscriberConnected();
      }
    }, baseMs);
    timer.unref?.();
    this.reconnectTimer = timer;
  }

  public async healthCheck(): Promise<{ ok: boolean; adapter: string; connected: boolean }> {
    return {
      ok: true,
      adapter: this.adapterName,
      connected: this.subConnected || !this.hasAnyLocalSubscribers(),
    };
  }

  public async dispose(): Promise<void> {
    this.disposed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    this.localListeners.clear();
    this.subConnected = false;
    this.pubConnected = false;

    const sub = this.subTransport;
    const pub = this.pubTransport;
    this.subTransport = null;
    this.pubTransport = null;

    await Promise.all([
      sub ? sub.close().catch(() => undefined) : Promise.resolve(),
      pub ? pub.close().catch(() => undefined) : Promise.resolve(),
    ]);
  }
}

// ============================================================================
// 4. Nhà máy lựa chọn Adapter theo Biến môi trường & Singleton toàn cục
// ============================================================================
export function resolveRealtimeAdapterKind(
  env: Record<string, string | undefined> = process.env
): "postgres" | "redis" | "memory" {
  const explicit = (env.REALTIME_ADAPTER ?? "").trim().toLowerCase();
  if (explicit === "redis") return "redis";
  if (explicit === "memory" || explicit === "in-memory") return "memory";
  if (explicit === "postgres" || explicit === "pg") return "postgres";

  if ((env.INFRA_PROFILE ?? "").trim().toUpperCase() === "CLUSTER" && env.REDIS_URL) {
    return "redis";
  }

  return "postgres";
}

export function createRealtimeBusFromEnv(
  env: Record<string, string | undefined> = process.env
): IRealtimeBus {
  const kind = resolveRealtimeAdapterKind(env);
  if (kind === "memory") {
    return new InMemoryRealtimeBus();
  }
  if (kind === "redis") {
    return new RedisPubSubBus({ redisUrl: env.REDIS_URL });
  }
  return new PostgresListenNotifyBus({ connectionString: env.DATABASE_URL });
}

const globalForRealtimeBus = globalThis as unknown as {
  __kztekRealtimeBus?: IRealtimeBus;
};

export function getRealtimeBus(): IRealtimeBus {
  if (!globalForRealtimeBus.__kztekRealtimeBus) {
    globalForRealtimeBus.__kztekRealtimeBus = createRealtimeBusFromEnv();
  }
  return globalForRealtimeBus.__kztekRealtimeBus;
}

export async function resetRealtimeBusForTests(nextBus?: IRealtimeBus): Promise<void> {
  if (globalForRealtimeBus.__kztekRealtimeBus) {
    await globalForRealtimeBus.__kztekRealtimeBus.dispose();
  }
  globalForRealtimeBus.__kztekRealtimeBus = nextBus;
}
