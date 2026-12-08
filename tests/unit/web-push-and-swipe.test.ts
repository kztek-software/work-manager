import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import {
  validateWebPushEndpoint,
  WebPushSubscribeRequestSchema,
} from "@/contracts/web-push";
import {
  enqueueWebPushOutboxEvent,
  listUserWebPushSubscriptions,
  removeWebPushSubscription,
  resetWebPushStoreForTests,
  upsertWebPushSubscription,
} from "@/lib/web-push-store";
import { isEncrypted } from "@/lib/crypto-secrets";
import {
  clampSwipeOffset,
  computeSwipeAngleDeg,
  resolveSwipeAxisLock,
  resolveSwipeRelease,
  SWIPE_LEFT_ACTIONS_THRESHOLD_PX,
  SWIPE_RIGHT_COMPLETE_THRESHOLD_PX,
} from "@/lib/mobile-swipe";
import type { IDurableJobQueue } from "@/lib/durable-queue";

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
  },
  transactionalOutbox: {
    findFirst: vi.fn().mockResolvedValue(null),
    count: vi.fn().mockResolvedValue(0),
    create: vi.fn().mockResolvedValue({
      id: "outbox-webpush-1",
      topic: "NOTIFICATION_DISPATCH",
      aggregateType: "PROJECT",
      aggregateId: "u-1",
      payload: {},
      status: "PENDING",
      attempts: 0,
      maxAttempts: 5,
      nextRunAt: new Date(),
      lockedAt: null,
      lockedBy: null,
      coalesceKey: null,
      lastError: null,
      createdAt: new Date(),
      processedAt: null,
    }),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: prismaMock,
}));

import { createJwtToken } from "@/lib/auth";
import {
  DELETE as deleteWebSubscribe,
  POST as postWebSubscribe,
} from "@/app/api/push/web-subscribe/route";

const VALID_FCM_ENDPOINT = "https://fcm.googleapis.com/fcm/send/eXampleToken1234567890";
const VALID_MOZ_ENDPOINT = "https://updates.push.services.mozilla.com/wpush/v2/abc1234567890";
const VALID_APPLE_ENDPOINT = "https://web.push.apple.com/QAz1234567890abcdef";
const VALID_WNS_ENDPOINT = "https://wns2-sg2p.notify.windows.com/w/?token=abc1234567890";

describe("A2-FEAT-02 Web Push VAPID — Zod Validation, Anti-SSRF & Encryption", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetWebPushStoreForTests();
  });

  it("accepts trusted HTTPS Push Service endpoints (FCM, Mozilla, Apple, WNS)", () => {
    for (const url of [
      VALID_FCM_ENDPOINT,
      VALID_MOZ_ENDPOINT,
      VALID_APPLE_ENDPOINT,
      VALID_WNS_ENDPOINT,
    ]) {
      expect(validateWebPushEndpoint(url).ok).toBe(true);
    }

    const parsed = WebPushSubscribeRequestSchema.safeParse({
      endpoint: VALID_FCM_ENDPOINT,
      keys: {
        p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM",
        auth: "tBHItJI5svbpez7KI4CCXg",
      },
    });
    expect(parsed.success).toBe(true);
  });

  it("blocks non-HTTPS and SSRF targets (localhost, metadata IP, private RFC1918, untrusted hosts)", () => {
    const blockedUrls = [
      "http://fcm.googleapis.com/fcm/send/insecure-http",
      "javascript:alert(1)",
      "file:///etc/passwd",
      "https://127.0.0.1/push",
      "https://localhost:3000/api/admin",
      "https://169.254.169.254/latest/meta-data/",
      "https://10.0.0.5/internal-hook",
      "https://192.168.1.10/webhook",
      "https://172.16.0.9/webhook",
      "https://user:pass@fcm.googleapis.com/fcm/send/abc1234567890",
      "https://evil-ssrf.example.com/steal",
    ];

    for (const bad of blockedUrls) {
      const check = validateWebPushEndpoint(bad);
      expect(check.ok, `Expected ${bad} to be rejected`).toBe(false);
    }
  });

  it("encrypts auth secret with AES-256-GCM and enforces owner isolation on unsubscribe", async () => {
    const saved = upsertWebPushSubscription(
      "user-a",
      {
        endpoint: VALID_FCM_ENDPOINT,
        keys: {
          p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM",
          auth: "super-secret-auth-key",
        },
      },
      { persistToDisk: false }
    );

    expect(isEncrypted(saved.authEnc)).toBe(true);
    expect(saved.authEnc).not.toContain("super-secret-auth-key");
    expect(listUserWebPushSubscriptions("user-a")).toHaveLength(1);

    // Người dùng khác không thể xóa subscription của user-a
    expect(removeWebPushSubscription("user-b", VALID_FCM_ENDPOINT, { persistToDisk: false })).toBe(false);
    expect(removeWebPushSubscription("user-a", VALID_FCM_ENDPOINT, { persistToDisk: false })).toBe(true);
    expect(listUserWebPushSubscriptions("user-a")).toHaveLength(0);

    const mockQueue: Pick<IDurableJobQueue, "enqueue"> = {
      enqueue: vi.fn().mockResolvedValue({ id: "job-1", coalesced: false, coalescedCount: 1 }),
    };
    const outboxId = await enqueueWebPushOutboxEvent(
      {
        userId: "user-a",
        action: "SUBSCRIBE",
        subscriptionId: saved.id,
        endpointHost: "fcm.googleapis.com",
      },
      mockQueue as IDurableJobQueue
    );
    expect(outboxId).toBe("job-1");
    expect(mockQueue.enqueue).toHaveBeenCalledWith(
      expect.objectContaining({
        topic: "NOTIFICATION_DISPATCH",
        payload: expect.objectContaining({ channel: "WEB_PUSH", action: "SUBSCRIBE" }),
      })
    );
  });

  it("enforces withApiAuth and validates SSRF on POST/DELETE /api/push/web-subscribe", async () => {
    const unauthReq = new NextRequest("http://localhost:3000/api/push/web-subscribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    const unauthRes = await postWebSubscribe(unauthReq);
    expect(unauthRes.status).toBe(401);

    const token = await createJwtToken("u-1", {
      role: "MEMBER",
      tokenVersion: 1,
      mustChangePassword: false,
    });
    prismaMock.user.findUnique.mockResolvedValue({
      id: "u-1",
      email: "member@kztek.net",
      name: "Member",
      role: "MEMBER",
      isActive: true,
      tokenVersion: 1,
      mustChangePassword: false,
    });

    const ssrfReq = new NextRequest("http://localhost:3000/api/push/web-subscribe", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        endpoint: "http://169.254.169.254/latest/meta-data/",
        keys: { p256dh: "12345678901234567890", auth: "1234567890" },
      }),
    });
    const ssrfRes = await postWebSubscribe(ssrfReq);
    expect(ssrfRes.status).toBe(400);

    const validReq = new NextRequest("http://localhost:3000/api/push/web-subscribe", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        endpoint: VALID_MOZ_ENDPOINT,
        keys: {
          p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM",
          auth: "tBHItJI5svbpez7KI4CCXg",
        },
      }),
    });
    const validRes = await postWebSubscribe(validReq);
    expect(validRes.status).toBe(201);
    const validJson = await validRes.json();
    expect(validJson.ok).toBe(true);
    expect(validJson.subscribed).toBe(true);

    const delReq = new NextRequest("http://localhost:3000/api/push/web-subscribe", {
      method: "DELETE",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ endpoint: VALID_MOZ_ENDPOINT }),
    });
    const delRes = await deleteWebSubscribe(delReq);
    expect(delRes.status).toBe(200);
    const delJson = await delRes.json();
    expect(delJson.subscribed).toBe(false);
    expect(delJson.removed).toBe(true);
  });
});

describe("A2-UX-02 Mobile Swipe Gesture Math (< 25° Anti-Scroll-Conflict Lock)", () => {
  it("computes swipe angle accurately and locks horizontal only when angle < 25°", () => {
    expect(computeSwipeAngleDeg(100, 0)).toBe(0);
    expect(computeSwipeAngleDeg(0, 100)).toBe(90);
    expect(Math.round(computeSwipeAngleDeg(50, 50))).toBe(45);

    // Chưa đủ khoảng cách tối thiểu 10px -> undecided
    expect(resolveSwipeAxisLock(5, 1)).toBe("undecided");

    // Góc lệch ~11.3° (< 25°) -> horizontal
    expect(resolveSwipeAxisLock(50, 10)).toBe("horizontal");
    expect(resolveSwipeAxisLock(-50, -10)).toBe("horizontal");

    // Góc lệch ~26.6° (>= 25°) -> vertical (nhường cuộn dọc trang)
    expect(resolveSwipeAxisLock(40, 20)).toBe("vertical");
    expect(resolveSwipeAxisLock(10, 60)).toBe("vertical");
  });

  it("clamps drag offset and resolves Swipe Right Complete / Swipe Left Actions thresholds", () => {
    expect(clampSwipeOffset(250, { allowRight: true, allowLeft: true })).toBe(120);
    expect(clampSwipeOffset(-300, { allowRight: true, allowLeft: true })).toBe(-168);
    expect(clampSwipeOffset(80, { allowRight: false, allowLeft: true })).toBe(0);
    expect(clampSwipeOffset(-80, { allowRight: true, allowLeft: false })).toBe(0);

    expect(resolveSwipeRelease(SWIPE_RIGHT_COMPLETE_THRESHOLD_PX)).toBe("COMPLETE_RIGHT");
    expect(resolveSwipeRelease(SWIPE_RIGHT_COMPLETE_THRESHOLD_PX - 1)).toBe("RESET");
    expect(resolveSwipeRelease(SWIPE_LEFT_ACTIONS_THRESHOLD_PX)).toBe("OPEN_LEFT_ACTIONS");
    expect(resolveSwipeRelease(SWIPE_LEFT_ACTIONS_THRESHOLD_PX + 1)).toBe("RESET");
    expect(resolveSwipeRelease(90, { allowRight: false })).toBe("RESET");
  });
});
