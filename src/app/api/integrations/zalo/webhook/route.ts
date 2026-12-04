import { NextRequest, NextResponse } from "next/server";
import { verifyZaloWebhookSignature } from "@/lib/zalo/client";
import { consumeZaloLinkCode } from "@/lib/zalo/link";
import { getEffectiveZaloConfig } from "@/lib/system-config";
import crypto from "node:crypto";

const MAX_WEBHOOK_DRIFT_MS = 5 * 60 * 1000; // ±300s chống Replay Attack

export async function POST(req: NextRequest) {
  const cfg = getEffectiveZaloConfig();
  const configuredSecret = cfg.oaSecretKey || process.env.ZALO_WEBHOOK_SECRET;

  if (!configuredSecret) {
    console.warn("[Zalo Webhook] Webhook bị gọi nhưng hệ thống chưa cấu hình oaSecretKey hoặc ZALO_WEBHOOK_SECRET");
    return NextResponse.json(
      { error: "Zalo Webhook chưa được kích hoạt hoặc chưa cấu hình secret key" },
      { status: 403 }
    );
  }

  const rawBody = await req.text();

  let body: {
    app_id?: string;
    oa_id?: string;
    event_name?: string;
    timestamp?: string;
    sender?: { id?: string };
    follower?: { id?: string };
    message?: { text?: string; msg_id?: string };
  };

  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Payload không hợp lệ" }, { status: 400 });
  }

  // Chống Replay Attack nếu payload có đính kèm timestamp hợp lệ (ms hoặc s)
  if (body.timestamp) {
    const rawTs = Number(body.timestamp);
    if (Number.isFinite(rawTs) && rawTs > 0) {
      const tsMs = rawTs < 1e12 ? rawTs * 1000 : rawTs;
      if (Math.abs(Date.now() - tsMs) > MAX_WEBHOOK_DRIFT_MS) {
        return NextResponse.json(
          { error: "Timestamp sự kiện nằm ngoài cửa sổ thời gian cho phép (±300s)", code: "REPLAY_REJECTED" },
          { status: 401 }
        );
      }
    }
  }

  let isAuthorized = false;

  const customSecret =
    req.headers.get("x-webhook-secret") ||
    req.nextUrl.searchParams.get("secret") ||
    req.nextUrl.searchParams.get("token");

  if (customSecret) {
    try {
      const matchEnv =
        process.env.ZALO_WEBHOOK_SECRET &&
        crypto.timingSafeEqual(
          Buffer.from(customSecret),
          Buffer.from(process.env.ZALO_WEBHOOK_SECRET)
        );
      const matchOa =
        cfg.oaSecretKey &&
        crypto.timingSafeEqual(Buffer.from(customSecret), Buffer.from(cfg.oaSecretKey));
      if (matchEnv || matchOa) {
        isAuthorized = true;
      }
    } catch {
      isAuthorized = false;
    }
  }

  if (!isAuthorized && cfg.oaSecretKey) {
    const signatureHeader = req.headers.get("x-zevent-signature");
    if (signatureHeader) {
      isAuthorized = verifyZaloWebhookSignature({
        rawBody,
        appId: body.app_id || cfg.appId,
        timestamp: body.timestamp || "",
        oaSecretKey: cfg.oaSecretKey,
        signatureHeader,
      });
    }
  }

  if (!isAuthorized) {
    console.warn("[Zalo Webhook] Chữ ký hoặc mã bí mật không hợp lệ — từ chối xử lý");
    return NextResponse.json({ error: "Invalid signature or secret key" }, { status: 401 });
  }

  const senderId = body.sender?.id || body.follower?.id;

  try {
    switch (body.event_name) {
      case "user_send_text": {
        const text = body.message?.text;
        if (text && senderId) {
          const linkedUserId = await consumeZaloLinkCode(text, senderId);
          if (linkedUserId) {
            console.log(`[Zalo Webhook] Đã liên kết Zalo ${senderId} với user ${linkedUserId} qua mã xác nhận`);
          }
        }
        break;
      }
      case "follow":
        console.log(`[Zalo Webhook] User ${senderId} vừa follow OA`);
        break;
      case "unfollow":
        console.log(`[Zalo Webhook] User ${senderId} vừa unfollow OA`);
        break;
      default:
        console.log(`[Zalo Webhook] Nhận event chưa xử lý: ${body.event_name}`);
    }
  } catch (error) {
    console.error("[Zalo Webhook] Lỗi khi xử lý event:", error);
  }

  return NextResponse.json({ ok: true });
}
