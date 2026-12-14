import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { getGithubConfig, isGithubWebhookReady } from "@/lib/github/config";
import { HANDLED_EVENTS } from "@/lib/github/events";
import { verifyGithubSignature } from "@/lib/github/webhook-signature";
import { processPendingDeliveries } from "@/lib/github/worker";

const MAX_BODY_BYTES = 5 * 1024 * 1024;

/**
 * Webhook GitHub App (URL public, không cần đăng nhập — xác thực bằng chữ ký HMAC X-Hub-Signature-256).
 * Lưu sự kiện rồi trả 202 ngay (GitHub chỉ chờ 10 giây); xử lý ở worker sau khi trả response.
 * Chống trùng theo X-GitHub-Delivery (GitHub có thể gửi lại cùng một delivery).
 */
export async function POST(req: NextRequest) {
  const cfg = await getGithubConfig();
  if (!isGithubWebhookReady(cfg)) {
    return NextResponse.json({ error: "Tích hợp GitHub chưa được bật" }, { status: 403 });
  }

  if (Number(req.headers.get("content-length") || 0) > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload quá lớn" }, { status: 413 });
  }
  const raw = await req.text();
  if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload quá lớn" }, { status: 413 });
  }
  if (!verifyGithubSignature(raw, req.headers.get("x-hub-signature-256"), cfg.webhookSecret)) {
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
