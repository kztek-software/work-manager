import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { checkUserPermission } from "@/lib/permissions-server";
import { getProjectGitActivity } from "@/lib/github/project-activity";

/**
 * GET: hoạt động code 30 ngày + PR mở lâu của dự án (chỉ tính commit/PR đã liên kết task).
 * Quyền xem: thành viên dự án hoặc người có quyền xem tất cả dự án.
 * Query: staleDays (1–90, mặc định 7).
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ projectId: string }> }) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  const { projectId } = await params;
  const project = await prisma.project.findUnique({ where: { id: projectId }, select: { id: true } });
  if (!project) return NextResponse.json({ error: "Không tìm thấy dự án" }, { status: 404 });

  const member = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: user.id } },
    select: { id: true },
  });
  if (!member) {
    const perm = await checkUserPermission(user.id, "projects.view_all", projectId, user.role);
    if (!perm.allowed) return NextResponse.json({ error: "Không có quyền truy cập dự án này" }, { status: 403 });
  }

  const raw = Number(req.nextUrl.searchParams.get("staleDays"));
  const staleDays = Number.isInteger(raw) && raw >= 1 && raw <= 90 ? raw : 7;
  return NextResponse.json(await getProjectGitActivity(projectId, { staleDays }));
}
