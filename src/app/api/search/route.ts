import { NextRequest, NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { VietnameseSearchQuerySchema } from "@/contracts/search-outbox";
import { executeVietnameseUnifiedSearch } from "@/lib/vietnamese-fts";

/**
 * GET /api/search?q=<keyword>&projectId=<id>&types=ALL|TASK|TICKET&includeCancelled=false&limit=20
 * Tìm kiếm toàn văn tiếng Việt không dấu kết hợp `unaccent + tsvector + pg_trgm` (P95 <= 15ms).
 * Bọc `withApiAuth` (KS-02) và tiền lọc chặt theo quyền dự án của người dùng (OWASP A01).
 */
export const GET = withApiAuth(async (req: NextRequest, _ctx, user) => {
  const sp = req.nextUrl.searchParams;
  const parsed = VietnameseSearchQuerySchema.safeParse({
    q: sp.get("q") ?? "",
    projectId: sp.get("projectId") ?? undefined,
    projects: sp.get("projects") ?? undefined,
    types: sp.get("types") ?? undefined,
    includeCancelled: sp.get("includeCancelled") ?? undefined,
    limit: sp.get("limit") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Tham số truy vấn tìm kiếm không hợp lệ",
        code: "INVALID_SEARCH_QUERY",
        details: parsed.error.issues.map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const outcome = await executeVietnameseUnifiedSearch(user, parsed.data);
  if (!outcome.ok) {
    return NextResponse.json(
      { error: outcome.error, code: outcome.code },
      { status: outcome.status }
    );
  }

  return NextResponse.json(outcome.data);
});
