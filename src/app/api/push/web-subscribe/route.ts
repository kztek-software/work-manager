import { NextRequest, NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import {
  WebPushSubscribeRequestSchema,
  WebPushUnsubscribeRequestSchema,
} from "@/contracts/web-push";
import {
  enqueueWebPushOutboxEvent,
  removeWebPushSubscription,
  upsertWebPushSubscription,
} from "@/lib/web-push-store";

export const POST = withApiAuth(async (req: NextRequest, _ctx, user) => {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Payload JSON không hợp lệ.", code: "INVALID_JSON" },
      { status: 400 }
    );
  }

  const parsed = WebPushSubscribeRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Dữ liệu đăng ký Web Push không hợp lệ.";
    return NextResponse.json(
      {
        error: firstIssue,
        code: "INVALID_PUSH_SUBSCRIPTION",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const saved = upsertWebPushSubscription(user.id, parsed.data);
  const endpointHost = new URL(saved.endpoint).hostname;

  const outboxId = await enqueueWebPushOutboxEvent({
    userId: user.id,
    action: "SUBSCRIBE",
    subscriptionId: saved.id,
    endpointHost,
    title: "Đã bật thông báo đẩy KZTEK Work",
    body: "Bạn sẽ nhận thông báo tức thì khi có công việc mới hoặc thay đổi hạn chót.",
    url: "/my-work",
  });

  return NextResponse.json(
    {
      ok: true,
      subscribed: true,
      subscriptionId: saved.id,
      outboxId,
      vapidPublicKeyConfigured: Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim()),
    },
    { status: 201 }
  );
});

export const DELETE = withApiAuth(async (req: NextRequest, _ctx, user) => {
  let endpoint: unknown = req.nextUrl.searchParams.get("endpoint");
  if (!endpoint) {
    try {
      const body = (await req.json()) as { endpoint?: unknown };
      endpoint = body?.endpoint;
    } catch {
      return NextResponse.json(
        { error: "Thiếu endpoint cần hủy đăng ký.", code: "INVALID_JSON" },
        { status: 400 }
      );
    }
  }

  const parsed = WebPushUnsubscribeRequestSchema.safeParse({ endpoint });
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Endpoint không hợp lệ.",
        code: "INVALID_PUSH_ENDPOINT",
      },
      { status: 400 }
    );
  }

  const removed = removeWebPushSubscription(user.id, parsed.data.endpoint);
  const endpointHost = new URL(parsed.data.endpoint).hostname;

  const outboxId = removed
    ? await enqueueWebPushOutboxEvent({
        userId: user.id,
        action: "UNSUBSCRIBE",
        subscriptionId: endpointHost,
        endpointHost,
        title: "Đã tắt thông báo đẩy",
        body: "Thiết bị này đã hủy đăng ký nhận Web Push.",
        url: "/my-work",
      })
    : null;

  return NextResponse.json({
    ok: true,
    subscribed: false,
    removed,
    outboxId,
  });
});
