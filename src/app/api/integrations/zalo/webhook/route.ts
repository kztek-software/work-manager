import { NextRequest, NextResponse } from "next/server";
import { verifyZaloWebhookSignature } from "@/lib/zalo/client";
import { consumeZaloLinkCode } from "@/lib/zalo/link";
import { verifyZaloReplayWindow } from "@/lib/zalo/replay-guard";
import { getEffectiveZaloConfig } from "@/lib/system-config";
import crypto from "node:crypto";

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

  const signatureHeader = req.headers.get("x-zevent-signature");

  // TL-FIX-G1-03: Xác thực chữ ký HMAC / secret key TRƯỚC khi ghi nhận Replay Nonce Cache (chống Pre-Auth Nonce Pollution DoS)
  const safeEqual = (a: string, b: string): boolean => {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
  };

  let isAuthorized = false;

  const customSecret =
    req.headers.get("x-webhook-secret") ||
    req.nextUrl.searchParams.get("secret") ||
    req.nextUrl.searchParams.get("token");

  if (customSecret) {
    const matchEnv = Boolean(
      process.env.ZALO_WEBHOOK_SECRET && safeEqual(customSecret, process.env.ZALO_WEBHOOK_SECRET)
    );
    const matchOa = Boolean(cfg.oaSecretKey && safeEqual(customSecret, cfg.oaSecretKey));
    if (matchEnv || matchOa) {
      isAuthorized = true;
    }
  }

  if (!isAuthorized && cfg.oaSecretKey && signatureHeader) {
    isAuthorized = verifyZaloWebhookSignature({
      rawBody,
      appId: body.app_id || cfg.appId,
      timestamp: body.timestamp || "",
      oaSecretKey: cfg.oaSecretKey,
      signatureHeader,
    });
  }

  if (!isAuthorized) {
    console.warn("[Zalo Webhook] Chữ ký hoặc mã bí mật không hợp lệ — từ chối xử lý");
    return NextResponse.json({ error: "Invalid signature or secret key" }, { status: 401 });
  }

  // Chống Replay Attack (±300s + Replay Nonce Cache): bắt buộc sau khi xác thực thành công khi có signature hoặc timestamp
  if (signatureHeader || body.timestamp !== undefined) {
    const replayCheck = verifyZaloReplayWindow({
      timestamp: body.timestamp,
      rawBody,
      msgId: body.message?.msg_id ?? null,
    });
    if (!replayCheck.ok) {
      return NextResponse.json(
        { error: replayCheck.error, code: replayCheck.code },
        { status: 401 }
      );
    }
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
