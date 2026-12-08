import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { SessionUser } from "@/lib/auth";
import { canEditTask } from "@/lib/permissions";

export async function requireProjectMember(
  user: SessionUser,
  projectId: string,
  opts?: { requireEdit?: boolean; requireAdmin?: boolean }
) {
  const isSystemAdmin = (user.role || "").toUpperCase() === "ADMIN";
  const isSystemViewer = (user.role || "").toUpperCase() === "VIEWER";

  if ((opts?.requireEdit || opts?.requireAdmin) && isSystemViewer) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Tài khoản Người xem (VIEWER) không có quyền chỉnh sửa", code: "FORBIDDEN_VIEWER" },
        { status: 403 }
      ),
    };
  }

  const [project, member] = await Promise.all([
    prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, key: true, name: true, ownerId: true, workflowTemplateId: true },
    }),
    prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: user.id } },
    }),
  ]);

  if (!project) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Không tìm thấy dự án", code: "PROJECT_NOT_FOUND" }, { status: 404 }),
    };
  }

  if (!member && !isSystemAdmin) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Không có quyền truy cập dự án", code: "FORBIDDEN_PROJECT" }, { status: 403 }),
    };
  }

  if (opts?.requireAdmin && !isSystemAdmin) {
    const mRole = (member?.role ?? "").toUpperCase();
    if (mRole !== "OWNER" && mRole !== "ADMIN") {
      return {
        ok: false as const,
        response: NextResponse.json(
          { error: "Chỉ Quản trị viên hoặc Chủ dự án mới có quyền thao tác này", code: "FORBIDDEN_ROLE" },
          { status: 403 }
        ),
      };
    }
  }

  if (opts?.requireEdit && !isSystemAdmin && member && !canEditTask(member.role)) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Người xem (Viewer) không có quyền chỉnh sửa", code: "FORBIDDEN_VIEWER" },
        { status: 403 }
      ),
    };
  }

  return { ok: true as const, project, member, isSystemAdmin };
}
