import { NextRequest, NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { subscribe } from "@/lib/bus";
import { parseBoardProjectsParam, resolveBoardProjects } from "@/lib/board-access";

export const dynamic = "force-dynamic";

export const GET = withApiAuth(async (req: NextRequest, _ctx, user) => {
  const requested = parseBoardProjectsParam(req.nextUrl.searchParams.get("projects"));
  const access = await resolveBoardProjects(user, requested);
  if (access.length === 0) {
    return NextResponse.json(
      { error: "Không có quyền truy cập kênh sự kiện dự án", code: "FORBIDDEN" },
      { status: 403 }
    );
  }

  const encoder = new TextEncoder();
  let unsubscribers: (() => void)[] = [];

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "CONNECTED" })}\n\n`));

      unsubscribers = access.map(({ id: projectId }) =>
        subscribe(projectId, (event) => {
          try {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ ...event, projectId })}\n\n`));
          } catch {
            // stream đã đóng
          }
        })
      );

      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: ping\n\n`));
        } catch {
          clearInterval(heartbeat);
        }
      }, 25000);

      req.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        unsubscribers.forEach((off) => off());
        try {
          controller.close();
        } catch {
          // đã đóng
        }
      });
    },
    cancel() {
      unsubscribers.forEach((off) => off());
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
});
