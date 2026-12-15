import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { performQuickStart, QuickStartError } from "@/lib/github/quick-start";

const bodySchema = z.object({
  token: z.string().min(20).max(64),
  repositoryId: z.string().min(1).max(50),
  branchName: z.string().min(1).max(200),
  baseBranch: z.string().max(200).optional().nullable(),
});

/**
 * POST: "Bắt đầu làm & tạo branch" — chỉ chạy khi người dùng bấm nút trên trang /quick-start/[token].
 * Bắt buộc đăng nhập, đúng người được giao, token còn hạn và chưa dùng (kiểm tra trong performQuickStart).
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ taskId: string }> }) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const rl = checkRateLimit(`quick-start:${user.id}`, { maxRequests: 10, windowMs: 60_000 });
  if (!rl.success) return NextResponse.json({ error: "Thao tác quá nhanh, thử lại sau ít phút" }, { status: 429 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });

  const { taskId } = await params;
  try {
    const result = await performQuickStart({
      rawToken: parsed.data.token,
      taskId,
      userId: user.id,
      repositoryId: parsed.data.repositoryId,
      branchName: parsed.data.branchName,
      baseBranch: parsed.data.baseBranch,
    });
    return NextResponse.json({ success: true, result });
  } catch (e) {
    if (e instanceof QuickStartError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error("[GitHub] quick-start lỗi:", e);
    return NextResponse.json({ error: "Lỗi không xác định khi bắt đầu công việc" }, { status: 500 });
  }
}
