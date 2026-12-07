import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { requireProjectMember } from "@/lib/project-guard";
import { migrateProjectWorkflowStatuses } from "@/lib/workflow-templates";
import { publish } from "@/lib/bus";

const migrateWorkflowSchema = z.object({
  targetTemplateId: z.string().trim().min(1),
  statusMapping: z.record(z.string(), z.string()).default({}),
});

export const POST = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;
    const access = await requireProjectMember(user, projectId, { requireAdmin: true });
    if (!access.ok) return access.response;

    const body = await req.json().catch(() => null);
    const parsed = migrateWorkflowSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu ánh xạ trạng thái không hợp lệ", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    try {
      const result = await migrateProjectWorkflowStatuses(prisma, {
        projectId,
        targetTemplateId: parsed.data.targetTemplateId,
        statusMapping: parsed.data.statusMapping,
      });

      publish(projectId, { type: "TASK_CHANGED", actorId: user.id });
      return NextResponse.json({ migration: result });
    } catch (err) {
      if (err instanceof Error && err.message === "WORKFLOW_TEMPLATE_NOT_FOUND") {
        return NextResponse.json({ error: "Không tìm thấy mẫu quy trình đích" }, { status: 404 });
      }
      throw err;
    }
  }
);
