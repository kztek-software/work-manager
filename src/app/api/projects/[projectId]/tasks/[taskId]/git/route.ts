import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { checkUserPermission } from "@/lib/permissions-server";
import { checkRateLimit } from "@/lib/rate-limit";
import { canEditTask } from "@/lib/permissions";
import { addManualLink, getTaskDevInfo, removeManualLink, TaskLinkError } from "@/lib/github/task-links";

/**
 * Khối "Phát triển" của task (branch / PR / commit GitHub).
 *  - Xem: thành viên dự án hoặc người có quyền xem tất cả dự án.
 *  - Gắn / gỡ liên kết tay: thành viên được sửa task (không phải VIEWER) hoặc người có quyền chỉnh sửa dự án.
 */
type Ctx = { params: Promise<{ projectId: string; taskId: string }> };

async function access(req: NextRequest, ctx: Ctx, write: boolean) {
  const user = await getSessionUser(req);
  if (!user) return { error: NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 }) };
  const { projectId, taskId } = await ctx.params;
  const task = await prisma.task.findFirst({ where: { id: taskId, projectId }, select: { id: true } });
  if (!task) return { error: NextResponse.json({ error: "Không tìm thấy công việc" }, { status: 404 }) };

  const member = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: user.id } },
    select: { role: true },
  });
  if (!member || (write && !canEditTask(member.role))) {
    const perm = await checkUserPermission(user.id, write ? "projects.edit" : "projects.view_all", projectId, user.role);
    if (!perm.allowed) return { error: NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 }) };
  }
  return { user, taskId };
}

function fail(e: unknown, what: string) {
  if (e instanceof TaskLinkError) return NextResponse.json({ error: e.message }, { status: e.status });
  console.error(`[GitHub] ${what} lỗi:`, e);
  return NextResponse.json({ error: `Lỗi không xác định khi ${what}` }, { status: 500 });
}

export async function GET(req: NextRequest, ctx: Ctx) {
  const a = await access(req, ctx, false);
  if (a.error) return a.error;
  const info = await getTaskDevInfo(a.taskId);
  if (!info) return NextResponse.json({ error: "Không tìm thấy công việc" }, { status: 404 });
  return NextResponse.json(info);
}

const postSchema = z.object({ url: z.string().trim().min(7).max(500) });

export async function POST(req: NextRequest, ctx: Ctx) {
  const a = await access(req, ctx, true);
  if (a.error) return a.error;
  const rl = checkRateLimit(`task-git-link:${a.user.id}`, { maxRequests: 20, windowMs: 60_000 });
  if (!rl.success) return NextResponse.json({ error: "Thao tác quá nhanh, thử lại sau ít phút" }, { status: 429 });
  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Hãy dán mã commit (SHA) hoặc link pull request / commit / branch" }, { status: 400 });
  try {
    const r = await addManualLink(a.taskId, parsed.data.url, a.user.id);
    return NextResponse.json({ success: true, message: `Đã liên kết ${r.label}` });
  } catch (e) {
    return fail(e, "liên kết GitHub");
  }
}

export async function DELETE(req: NextRequest, ctx: Ctx) {
  const a = await access(req, ctx, true);
  if (a.error) return a.error;
  const linkId = req.nextUrl.searchParams.get("linkId");
  if (!linkId) return NextResponse.json({ error: "Thiếu liên kết cần gỡ" }, { status: 400 });
  try {
    await removeManualLink(a.taskId, linkId, a.user.id);
    return NextResponse.json({ success: true });
  } catch (e) {
    return fail(e, "gỡ liên kết GitHub");
  }
}
