import crypto from "node:crypto";

export const ZALO_REPLAY_WINDOW_MS = 5 * 60 * 1000; // ±300s
export const MAX_ZALO_NONCE_ENTRIES = 10_000; // TL-FIX-G1-03: Trần chống OOM DoS cho Replay Nonce Cache

export type ZaloReplayCheckResult =
  | { ok: true; timestampMs: number; nonceKey: string }
  | {
      ok: false;
      code: "REPLAY_EXPIRED" | "REPLAY_DUPLICATE";
      error: string;
    };

const seenNonces = new Map<string, number>();

function pruneExpiredNonces(nowMs: number): void {
  if (seenNonces.size < 512) {
    for (const [key, expiresAt] of seenNonces.entries()) {
      if (expiresAt <= nowMs) {
        seenNonces.delete(key);
      }
    }
    return;
  }
  // Dọn nhanh khi bộ đệm lớn
  for (const [key, expiresAt] of seenNonces.entries()) {
    if (expiresAt <= nowMs) {
      seenNonces.delete(key);
    }
  }
}

/**
 * Kiểm tra chống tấn công phát lại (Replay Attack) trên Zalo Webhook:
 * 1. Bắt buộc có `timestamp` hợp lệ nằm trong cửa sổ ±300s (hỗ trợ cả epoch giây & mili-giây).
 * 2. Chống phát lại cùng gói tin trong cửa sổ 300s qua Replay Nonce Cache (`msgId` hoặc `SHA-256(timestamp:rawBody)`).
 */
export function verifyZaloReplayWindow(params: {
  timestamp?: string | number | null;
  rawBody: string;
  msgId?: string | null;
  nowMs?: number;
}): ZaloReplayCheckResult {
  const nowMs = params.nowMs ?? Date.now();
  pruneExpiredNonces(nowMs);

  const rawStr = params.timestamp !== undefined && params.timestamp !== null
    ? String(params.timestamp).trim()
    : "";

  if (!rawStr) {
    return {
      ok: false,
      code: "REPLAY_EXPIRED",
      error: "Thiếu timestamp sự kiện Zalo Webhook (bắt buộc trong cửa sổ ±300s)",
    };
  }

  const rawNum = Number(rawStr);
  if (!Number.isFinite(rawNum) || rawNum <= 0) {
    return {
      ok: false,
      code: "REPLAY_EXPIRED",
      error: "Timestamp sự kiện Zalo Webhook không hợp lệ",
    };
  }

  const timestampMs = rawNum < 1e12 ? rawNum * 1000 : rawNum;
  if (Math.abs(nowMs - timestampMs) > ZALO_REPLAY_WINDOW_MS) {
    return {
      ok: false,
      code: "REPLAY_EXPIRED",
      error: "Timestamp sự kiện nằm ngoài cửa sổ thời gian cho phép (±300s)",
    };
  }

  const nonceKey = params.msgId?.trim()
    ? `msg:${params.msgId.trim()}`
    : `hash:${crypto.createHash("sha256").update(`${rawStr}:${params.rawBody}`).digest("hex")}`;

  const existingExpiry = seenNonces.get(nonceKey);
  if (existingExpiry && existingExpiry > nowMs) {
    return {
      ok: false,
      code: "REPLAY_DUPLICATE",
      error: "Phát hiện gói tin Zalo Webhook bị phát lại (duplicate replay nonce)",
    };
  }

  // TL-FIX-G1-03: Giữ kích thước bộ đệm dưới trần MAX_ZALO_NONCE_ENTRIES (FIFO eviction)
  if (seenNonces.size >= MAX_ZALO_NONCE_ENTRIES) {
    const oldestKey = seenNonces.keys().next().value;
    if (oldestKey !== undefined) {
      seenNonces.delete(oldestKey);
    }
  }

  seenNonces.set(nonceKey, nowMs + ZALO_REPLAY_WINDOW_MS);
  return { ok: true, timestampMs, nonceKey };
}

/**
 * Xóa bộ nhớ đệm nonce — chỉ dùng trong Unit Tests.
 */
export function resetZaloReplayCache(): void {
  seenNonces.clear();
}
