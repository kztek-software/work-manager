import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { requireProjectMember } from "@/lib/project-guard";
import { mapSafeDocTaskLinks } from "@/lib/doc-sync-engine";
import { publish } from "@/lib/bus";

const createLinkSchema = z.object({
  taskId: z.string().trim().min(1),
  anchorKey: z.string().max(120).nullable().optional(),
});

const deleteLinkSchema = z.object({
  taskId: z.string().trim().min(1),
});

export const GET = withApiAuth<{ projectId: string; docId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId, docId } = await params;
    const access = await requireProjectMember(user, projectId);
    if (!access.ok) return access.response;

    const links = await prisma.docTaskLink.findMany({
      where: { projectId, docId },
      include: {
        doc: { select: { title: true, isArchived: true } },
        task: { select: { number: true, title: true, status: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ links: mapSafeDocTaskLinks(links, access.project.key) });
  }
);

export const POST = withApiAuth<{ projectId: string; docId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId, docId } = await params;
    const access = await requireProjectMember(user, projectId, { requireEdit: true });
    if (!access.ok) return access.response;

    const body = await req.json().catch(() => null);
    const parsed = createLinkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dữ liệu liên kết không hợp lệ" }, { status: 400 });
    }

    const [doc, task] = await Promise.all([
      prisma.projectDoc.findFirst({ where: { id: docId, projectId }, select: { id: true } }),
      prisma.task.findFirst({ where: { id: parsed.data.taskId, projectId }, select: { id: true } }),
    ]);
    if (!doc || !task) {
      return NextResponse.json({ error: "Không tìm thấy tài liệu hoặc công việc trong dự án" }, { status: 404 });
    }

    const link = await prisma.docTaskLink.upsert({
      where: { docId_taskId: { docId, taskId: parsed.data.taskId } },
      create: {
        docId,
        taskId: parsed.data.taskId,
        projectId,
        anchorKey: parsed.data.anchorKey ?? null,
      },
      update: {
        anchorKey: parsed.data.anchorKey ?? null,
      },
    });

    publish(projectId, { type: "DOC_UPDATED", docId, taskId: parsed.data.taskId, actorId: user.id });
    return NextResponse.json({ link }, { status: 201 });
  }
);

export const DELETE = withApiAuth<{ projectId: string; docId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId, docId } = await params;
    const access = await requireProjectMember(user, projectId, { requireEdit: true });
    if (!access.ok) return access.response;

    const body = await req.json().catch(() => null);
    const parsed = deleteLinkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Thiếu taskId để gỡ liên kết" }, { status: 400 });
    }

    await prisma.docTaskLink.deleteMany({
      where: { docId, taskId: parsed.data.taskId, projectId },
    });

    publish(projectId, { type: "DOC_UPDATED", docId, taskId: parsed.data.taskId, actorId: user.id });
    return NextResponse.json({ ok: true });
  }
);
