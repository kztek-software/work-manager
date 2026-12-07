import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";

const lockDecisionSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED"]).default("APPROVED"),
  note: z.string().max(1000).nullable().optional(),
});

export const POST = withApiAuth<{ approvalId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { approvalId } = await params;

    const approval = await prisma.timesheetApproval.findUnique({
      where: { id: approvalId },
    });
    if (!approval) {
      return NextResponse.json({ error: "Không tìm thấy bảng chấm công" }, { status: 404 });
    }

    const isSystemAdmin = (user.role || "").toUpperCase() === "ADMIN";
    let isProjectAdmin = false;
    if (!isSystemAdmin && approval.projectId) {
      const membership = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId: approval.projectId, userId: user.id } },
      });
      isProjectAdmin = membership?.role === "OWNER" || membership?.role === "ADMIN";
    }

    if (!isSystemAdmin && !isProjectAdmin) {
      return NextResponse.json(
        { error: "Chỉ Quản trị viên hoặc Quản lý dự án mới được phê duyệt và khóa sổ", code: "FORBIDDEN_ROLE" },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const parsed = lockDecisionSchema.safeParse(body ?? {});
    if (!parsed.success) {
      return NextResponse.json({ error: "Dữ liệu phê duyệt không hợp lệ" }, { status: 400 });
    }

    const isApproved = parsed.data.decision === "APPROVED";
    const updated = await prisma.timesheetApproval.update({
      where: { id: approvalId },
      data: {
        status: parsed.data.decision,
        isLocked: isApproved,
        approvedById: user.id,
        approvedAt: new Date(),
        note: parsed.data.note ?? approval.note,
      },
    });

    return NextResponse.json({ timesheet: updated });
  }
);
