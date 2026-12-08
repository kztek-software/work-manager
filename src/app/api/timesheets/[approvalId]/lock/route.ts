import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { checkUserPermission } from "@/lib/permissions-server";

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

    const perm = await checkUserPermission(
      user.id,
      "timesheet.approve",
      approval.projectId,
      user.role
    );
    if (!perm.allowed) {
      return NextResponse.json(
        {
          error: "Bạn không có quyền phê duyệt và khóa sổ bảng giờ công (Yêu cầu: timesheet.approve)",
          code: "FORBIDDEN_PERMISSION",
        },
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
