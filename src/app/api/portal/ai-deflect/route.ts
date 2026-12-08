import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  checkRateLimit,
  createRateLimitResponse,
  getClientIp,
} from "@/lib/rate-limit";
import { PortalDeflectRequestSchema } from "@/contracts/wave3-plan09-ai";
import { scorePublicDeflectionArticles } from "@/lib/ai/skills";

/**
 * Public Portal AI Smart Deflection (BR-16):
 * - Rate-limit 15 requests/phút/IP.
 * - Khóa cứng CHỈ đọc PublicKbArticle có isPublished = true (0% rò rỉ dữ liệu nội bộ / isInternalOnly).
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`portal-ai-deflect:${ip}`, {
    windowMs: 60_000,
    maxRequests: 15,
  });
  if (!rl.success) {
    return createRateLimitResponse(
      "Bạn thao tác quá nhanh trên cổng hỗ trợ, vui lòng thử lại sau ít giây.",
      rl
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = PortalDeflectRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Nội dung tìm kiếm hướng dẫn không hợp lệ", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  // Chỉ truy vấn bảng PublicKbArticle với isPublished = true — tuyệt đối không chạm CustomerTicket/ProjectDoc nội bộ
  const articles = await prisma.publicKbArticle.findMany({
    where: { isPublished: true },
    orderBy: [{ helpfulCount: "desc" }, { viewCount: "desc" }],
    take: 80,
    select: {
      id: true,
      slug: true,
      title: true,
      summary: true,
      contentMarkdown: true,
      category: true,
      isPublished: true,
    },
  });

  const result = scorePublicDeflectionArticles(
    articles,
    parsed.data.title,
    parsed.data.description ?? "",
    parsed.data.limit
  );

  return NextResponse.json(result);
}
