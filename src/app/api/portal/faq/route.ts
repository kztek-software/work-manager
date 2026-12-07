import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { checkRateLimit, createRateLimitResponse, getClientIp } from "@/lib/rate-limit";

const createFaqSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/),
  category: z.string().trim().min(1).max(64),
  title: z.string().trim().min(3).max(200),
  summary: z.string().trim().max(500).nullable().optional(),
  contentMarkdown: z.string().trim().min(1),
  tagsJson: z.array(z.string().trim().min(1).max(40)).default([]),
  isPublished: z.boolean().default(true),
});

function foldVietnamese(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

/**
 * GET /api/portal/faq (Public Allowlist #12)
 * Kho tri thức công khai FAQ: chỉ trả bài viết `isPublished = true`, hỗ trợ lọc category & tìm kiếm tiếng Việt không dấu.
 */
export async function GET(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    const rl = checkRateLimit(`portal_faq:${clientIp}`, {
      maxRequests: 60,
      windowMs: 60 * 1000,
    });
    if (!rl.success) {
      return createRateLimitResponse("Quá nhiều lượt tra cứu FAQ. Vui lòng thử lại sau.", rl);
    }

    const q = req.nextUrl.searchParams.get("q")?.trim() || "";
    const category = req.nextUrl.searchParams.get("category")?.trim() || undefined;

    const rows = await prisma.publicKbArticle.findMany({
      where: {
        isPublished: true,
        ...(category ? { category } : {}),
      },
      orderBy: [{ helpfulCount: "desc" }, { updatedAt: "desc" }],
      select: {
        id: true,
        slug: true,
        category: true,
        title: true,
        summary: true,
        contentMarkdown: true,
        tagsJson: true,
        viewCount: true,
        helpfulCount: true,
        isPublished: true,
        updatedAt: true,
      },
    });

    const filtered = q
      ? rows.filter((a) => {
          const needle = foldVietnamese(q);
          const haystack = foldVietnamese(
            `${a.title} ${a.summary ?? ""} ${a.contentMarkdown} ${a.category}`
          );
          return haystack.includes(needle);
        })
      : rows;

    return NextResponse.json({
      articles: filtered,
      total: filtered.length,
    });
  } catch (err) {
    console.error("GET /api/portal/faq error:", err);
    return NextResponse.json({ error: "Lỗi máy chủ khi tải kho tri thức FAQ" }, { status: 500 });
  }
}

/**
 * POST /api/portal/faq — Chỉ ADMIN nội bộ được tạo bài viết FAQ công khai.
 */
export const POST = withApiAuth(
  async (req: NextRequest, _ctx, user) => {
    const body = await req.json().catch(() => null);
    const parsed = createFaqSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu bài viết FAQ không hợp lệ", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const article = await prisma.publicKbArticle.create({
      data: {
        slug: d.slug,
        category: d.category,
        title: d.title,
        summary: d.summary ?? null,
        contentMarkdown: d.contentMarkdown,
        tagsJson: d.tagsJson as unknown as Prisma.InputJsonValue,
        isPublished: d.isPublished,
        authorId: user.id,
      },
    });

    return NextResponse.json({ article }, { status: 201 });
  },
  { requiredRole: "ADMIN" }
);
