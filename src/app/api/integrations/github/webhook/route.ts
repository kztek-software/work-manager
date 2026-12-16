import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { getGithubConfig, isGithubWebhookReady } from "@/lib/github/config";
import { HANDLED_EVENTS } from "@/lib/github/events";
import { verifyGithubSignature } from "@/lib/github/webhook-signature";
import { processPendingDeliveries } from "@/lib/github/worker";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const MAX_BODY_BYTES = 5 * 1024 * 1024;

/**
 * Webhook GitHub App (URL public, không cần đăng nhập — xác thực bằng chữ ký HMAC X-Hub-Signature-256).
 * Lưu sự kiện rồi trả 202 ngay (GitHub chỉ chờ 10 giây); xử lý ở worker sau khi trả response.
 * Chống trùng theo X-GitHub-Delivery (GitHub có thể gửi lại cùng một delivery).
 */
export async function POST(req: NextRequest) {
  // Chặn sớm (trước khi đọc DB / giải mã secret): request không mang đủ header GitHub hoặc gửi dồn dập
  const signature = req.headers.get("x-hub-signature-256");
  if (!signature || !req.headers.get("x-github-event") || !req.headers.get("x-github-delivery")) {
    return NextResponse.json({ error: "Thiếu header GitHub" }, { status: 400 });
  }
  if (!checkRateLimit(`github-webhook:${getClientIp(req)}`, { maxRequests: 300 }).success) {
    return NextResponse.json({ error: "Quá nhiều request" }, { status: 429 });
  }
  if (Number(req.headers.get("content-length") || 0) > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload quá lớn" }, { status: 413 });
  }

  const cfg = await getGithubConfig();
  if (!isGithubWebhookReady(cfg)) {
    return NextResponse.json({ error: "Tích hợp GitHub chưa được bật" }, { status: 403 });
  }

  // Đọc body theo stream, dừng khi vượt giới hạn (request chunked không có content-length)
  const raw = await readBodyLimited(req, MAX_BODY_BYTES);
  if (raw === null) {
    return NextResponse.json({ error: "Payload quá lớn" }, { status: 413 });
  }
  if (!verifyGithubSignature(raw, signature, cfg.webhookSecret)) {
    return NextResponse.json({ error: "Chữ ký không hợp lệ" }, { status: 401 });
  }

  const event = req.headers.get("x-github-event") || "";
  const deliveryId = req.headers.get("x-github-delivery") || "";
  if (!event || !deliveryId) return NextResponse.json({ error: "Thiếu header GitHub" }, { status: 400 });
  if (event === "ping") return NextResponse.json({ ok: true });
  if (!HANDLED_EVENTS.has(event)) return NextResponse.json({ ignored: event }, { status: 202 });

  let payload: { action?: string; repository?: { full_name?: string } };
  try {
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "JSON không hợp lệ" }, { status: 400 });
  }

  try {
    await prisma.githubWebhookDelivery.create({
      data: {
        deliveryId: deliveryId.slice(0, 100),
        event,
        action: payload.action?.slice(0, 50) ?? null,
        repoFullName: payload.repository?.full_name?.slice(0, 200) ?? null,
        payload: raw,
      },
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") return NextResponse.json({ duplicate: true });
    throw err;
  }

  after(() =>
    processPendingDeliveries().catch((err) => console.error("[GitHub] Lỗi xử lý webhook:", err)),
  );
  return NextResponse.json({ accepted: true }, { status: 202 });
}

/** Đọc body tối đa `limit` byte; vượt → hủy stream và trả null. */
async function readBodyLimited(req: NextRequest, limit: number): Promise<string | null> {
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}
