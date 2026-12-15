import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { listQuickStartBranches, QuickStartError } from "@/lib/github/quick-start";

const bodySchema = z.object({
  token: z.string().min(20).max(64),
  repositoryId: z.string().min(1).max(50),
});

/**
 * POST: danh sách nhánh của repository để chọn nhánh gốc trên trang /quick-start/[token].
 * Dùng POST để token không nằm trên URL / log. Chỉ người đang dùng được link mới gọi được.
 */
export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const rl = checkRateLimit(`quick-start-branches:${user.id}`, { maxRequests: 30, windowMs: 60_000 });
  if (!rl.success) return NextResponse.json({ error: "Thao tác quá nhanh, thử lại sau ít phút" }, { status: 429 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });

  try {
    return NextResponse.json(await listQuickStartBranches(parsed.data.token, user.id, parsed.data.repositoryId));
  } catch (e) {
    if (e instanceof QuickStartError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error("[GitHub] Lấy danh sách nhánh lỗi:", e);
    return NextResponse.json({ error: "Không lấy được danh sách nhánh" }, { status: 500 });
  }
}
