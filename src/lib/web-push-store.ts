import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { encryptSecret } from "@/lib/crypto-secrets";
import {
  buildNotificationCoalesceKey,
  getDurableJobQueue,
  type IDurableJobQueue,
} from "@/lib/durable-queue";
import type { WebPushSubscribeRequest } from "@/contracts/web-push";

export interface StoredWebPushSubscription {
  id: string;
  userId: string;
  endpoint: string;
  p256dh: string;
  authEnc: string;
  expirationTime: number | null;
  userAgent: string | null;
  createdAt: string;
  updatedAt: string;
}

const STORE_DIR = path.join(process.cwd(), "data");
const STORE_FILE = path.join(STORE_DIR, "web-push-subscriptions.json");

const memoryStore = new Map<string, StoredWebPushSubscription>();
let diskLoaded = false;

function hashEndpointId(endpoint: string): string {
  return `wps_${crypto.createHash("sha256").update(endpoint).digest("hex").slice(0, 20)}`;
}

function loadFromDiskOnce(): void {
  if (diskLoaded) return;
  diskLoaded = true;
  try {
    if (!fs.existsSync(STORE_FILE)) return;
    const raw = fs.readFileSync(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw) as StoredWebPushSubscription[];
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (item?.endpoint && item?.userId) {
          memoryStore.set(item.endpoint, item);
        }
      }
    }
  } catch {
    // Bỏ qua lỗi đọc đĩa trong môi trường read-only hoặc test
  }
}

function persistToDiskBestEffort(): void {
  try {
    if (!fs.existsSync(STORE_DIR)) {
      fs.mkdirSync(STORE_DIR, { recursive: true });
    }
    const items = Array.from(memoryStore.values());
    fs.writeFileSync(STORE_FILE, JSON.stringify(items, null, 2), "utf8");
  } catch {
    // Không làm fail request nếu filesystem bị khóa ở container read-only
  }
}

export function upsertWebPushSubscription(
  userId: string,
  input: WebPushSubscribeRequest,
  options: { persistToDisk?: boolean } = {}
): StoredWebPushSubscription {
  loadFromDiskOnce();
  const now = new Date().toISOString();
  const existing = memoryStore.get(input.endpoint);

  const record: StoredWebPushSubscription = {
    id: existing?.id ?? hashEndpointId(input.endpoint),
    userId,
    endpoint: input.endpoint,
    p256dh: input.keys.p256dh,
    authEnc: encryptSecret(input.keys.auth),
    expirationTime: input.expirationTime ?? null,
    userAgent: input.userAgent ?? null,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  memoryStore.set(input.endpoint, record);
  if (options.persistToDisk !== false) {
    persistToDiskBestEffort();
  }
  return record;
}

export function removeWebPushSubscription(
  userId: string,
  endpoint: string,
  options: { persistToDisk?: boolean } = {}
): boolean {
  loadFromDiskOnce();
  const existing = memoryStore.get(endpoint);
  if (!existing || existing.userId !== userId) {
    return false;
  }
  memoryStore.delete(endpoint);
  if (options.persistToDisk !== false) {
    persistToDiskBestEffort();
  }
  return true;
}

export function listUserWebPushSubscriptions(userId: string): StoredWebPushSubscription[] {
  loadFromDiskOnce();
  return Array.from(memoryStore.values()).filter((s) => s.userId === userId);
}

export function resetWebPushStoreForTests(): void {
  memoryStore.clear();
  diskLoaded = true;
}

export async function enqueueWebPushOutboxEvent(
  params: {
    userId: string;
    action: "SUBSCRIBE" | "UNSUBSCRIBE" | "DISPATCH";
    subscriptionId: string;
    endpointHost: string;
    title?: string;
    body?: string;
    url?: string;
  },
  queue: IDurableJobQueue = getDurableJobQueue()
): Promise<string | null> {
  try {
    const coalesceKey = buildNotificationCoalesceKey({
      recipientKey: `webpush:${params.userId}`,
      entityType: "TASK",
      entityId: params.subscriptionId,
      eventKind: `WEB_PUSH_${params.action}`,
    });

    const result = await queue.enqueue({
      topic: "NOTIFICATION_DISPATCH",
      aggregateType: "PROJECT",
      aggregateId: params.userId,
      coalesceKey,
      payload: {
        channel: "WEB_PUSH",
        action: params.action,
        userId: params.userId,
        subscriptionId: params.subscriptionId,
        endpointHost: params.endpointHost,
        title: params.title ?? "KZTEK Work",
        body: params.body ?? "Thiết bị đã cập nhật trạng thái Web Push.",
        url: params.url ?? "/my-work",
      },
    });

    return result.id;
  } catch {
    return null;
  }
}
