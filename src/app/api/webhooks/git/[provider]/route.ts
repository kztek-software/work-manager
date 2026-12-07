import { NextRequest, NextResponse } from "next/server";
import {
  checkGitWebhookDeliveryReplay,
  type GitProvider,
  processGitPrMergedEvent,
  resolveGitWebhookSecret,
  verifyGitHubHmacSignature,
  verifyGitLabWebhookToken,
} from "@/lib/git-webhook";
import { checkRateLimit, createRateLimitResponse, getClientIp } from "@/lib/rate-limit";

/**
 * POST /api/webhooks/git/[provider] (Public Allowlist #13 — provider: "github" | "gitlab")
 * Chế độ Fail-Closed (HTTP 403 nếu thiếu GIT_WEBHOOK_SECRET hoặc sai chữ ký HMAC-SHA256 / GitLab Token).
 * Tự động đóng Task khớp `[Closes KZ-xxx]` / `[Fixes KZ-xxx]` sang DONE trong < 3s (US-011).
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  try {
    // TL-FIX-G2-03: Rate limit IP chống DoS trên cổng Webhook công khai
    const clientIp = getClientIp(req);
    const rl = checkRateLimit(`git_webhook:${clientIp}`, {
      maxRequests: 60,
      windowMs: 60 * 1000,
    });
    if (!rl.success) {
      return createRateLimitResponse("Quá nhiều yêu cầu Git Webhook. Vui lòng thử lại sau.", rl);
    }

    const { provider: rawProvider } = await params;
    const provider = rawProvider.trim().toLowerCase();
    if (provider !== "github" && provider !== "gitlab") {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ provider github hoặc gitlab", code: "UNSUPPORTED_PROVIDER" },
        { status: 400 }
      );
    }

    const secretResolution = resolveGitWebhookSecret();
    if (!secretResolution.ok) {
      return NextResponse.json(
        { error: secretResolution.error, code: secretResolution.code },
        { status: secretResolution.status }
      );
    }

    const rawBody = await req.text();

    if (provider === "github") {
      const signature = req.headers.get("x-hub-signature-256");
      const valid = verifyGitHubHmacSignature(rawBody, signature, secretResolution.secret);
      if (!valid) {
        return NextResponse.json(
          { error: "Chữ ký HMAC-SHA256 GitHub không hợp lệ", code: "INVALID_SIGNATURE" },
          { status: 403 }
        );
      }
    } else {
      const token = req.headers.get("x-gitlab-token");
      const valid = verifyGitLabWebhookToken(token, secretResolution.secret);
      if (!valid) {
        return NextResponse.json(
          { error: "Mã xác thực X-Gitlab-Token không hợp lệ", code: "INVALID_SIGNATURE" },
          { status: 403 }
        );
      }
    }

    // TL-FIX-G2-03: Chặn Replay theo delivery UUID sau khi chữ ký đã xác thực thành công
    const deliveryId =
      provider === "github"
        ? req.headers.get("x-github-delivery")
        : req.headers.get("x-gitlab-event-uuid");
    const replayCheck = checkGitWebhookDeliveryReplay(provider as GitProvider, deliveryId);
    if (!replayCheck.ok) {
      return NextResponse.json(
        { error: replayCheck.error, code: replayCheck.code },
        { status: 409 }
      );
    }

    let payload: unknown;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { error: "Payload webhook không phải JSON hợp lệ", code: "INVALID_JSON" },
        { status: 400 }
      );
    }

    const result = await processGitPrMergedEvent(provider as GitProvider, payload);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    console.error("POST /api/webhooks/git/[provider] error:", err);
    return NextResponse.json({ error: "Lỗi máy chủ khi xử lý Git PR Webhook" }, { status: 500 });
  }
}
