import { z } from "zod";

const ALLOWED_PUSH_EXACT_HOSTS = new Set([
  "fcm.googleapis.com",
  "android.googleapis.com",
  "updates.push.services.mozilla.com",
  "push.services.mozilla.com",
  "web.push.apple.com",
]);

const ALLOWED_PUSH_HOST_SUFFIXES = [
  ".push.services.mozilla.com",
  ".push.apple.com",
  ".notify.windows.com",
];

function isPrivateOrLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }

  // IPv4 private / link-local / metadata ranges
  if (/^(10\.|127\.|169\.254\.|192\.168\.|0\.)/.test(host)) return true;
  const match172 = host.match(/^172\.(\d+)\./);
  if (match172) {
    const secondOctet = Number(match172[1]);
    if (secondOctet >= 16 && secondOctet <= 31) return true;
  }

  // Raw IPv4 or IPv6 literal are never valid Web Push service endpoints
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.includes(":")) return true;
  return false;
}

/**
 * Kiểm định chống SSRF cho Web Push endpoint (OWASP A10):
 * - Bắt buộc giao thức `https:` (chặn http:, file:, javascript:, data:)
 * - Chặn mọi địa chỉ loopback / private / link-local / cloud metadata (169.254.169.254)
 * - Chỉ cho phép tên miền Push Service chuẩn (FCM, Mozilla, Apple, WNS).
 */
export function validateWebPushEndpoint(endpoint: string): { ok: boolean; reason?: string } {
  let parsed: URL;
  try {
    parsed = new URL(endpoint);
  } catch {
    return { ok: false, reason: "Endpoint không phải URL hợp lệ." };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, reason: "Chỉ chấp nhận endpoint Web Push sử dụng giao thức https://." };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: "Endpoint không được chứa thông tin xác thực trong URL." };
  }

  const host = parsed.hostname.toLowerCase();
  if (isPrivateOrLocalHost(host)) {
    return { ok: false, reason: "Chặn SSRF: không chấp nhận địa chỉ nội bộ hoặc IP trực tiếp." };
  }

  const allowed =
    ALLOWED_PUSH_EXACT_HOSTS.has(host) ||
    ALLOWED_PUSH_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));

  if (!allowed) {
    return {
      ok: false,
      reason: "Tên miền Push Service không nằm trong danh sách cho phép (FCM/Mozilla/Apple/WNS).",
    };
  }

  return { ok: true };
}

const PushEndpointSchema = z
  .string()
  .trim()
  .min(16, "Endpoint quá ngắn")
  .max(2048, "Endpoint vượt quá độ dài tối đa")
  .superRefine((val, ctx) => {
    const check = validateWebPushEndpoint(val);
    if (!check.ok) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: check.reason ?? "Endpoint Web Push không hợp lệ.",
      });
    }
  });

export const WebPushSubscribeRequestSchema = z.object({
  endpoint: PushEndpointSchema,
  expirationTime: z.number().nullable().optional(),
  keys: z.object({
    p256dh: z.string().trim().min(16, "Khóa p256dh không hợp lệ").max(512),
    auth: z.string().trim().min(8, "Khóa auth không hợp lệ").max(256),
  }),
  userAgent: z.string().trim().max(500).optional(),
});

export const WebPushUnsubscribeRequestSchema = z.object({
  endpoint: PushEndpointSchema,
});

export const WebPushSubscribeResponseSchema = z.object({
  ok: z.boolean(),
  subscribed: z.boolean(),
  subscriptionId: z.string().optional(),
  outboxId: z.string().nullable().optional(),
  vapidPublicKeyConfigured: z.boolean().optional(),
});

export type WebPushSubscribeRequest = z.infer<typeof WebPushSubscribeRequestSchema>;
export type WebPushUnsubscribeRequest = z.infer<typeof WebPushUnsubscribeRequestSchema>;
