import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { requireProjectMember } from "@/lib/project-guard";
import { mapSafeDocTaskLinks } from "@/lib/doc-sync-engine";
import { publish } from "@/lib/bus";

const patchDocSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  parentDocId: z.string().trim().min(1).nullable().optional(),
  contentMarkdown: z.string().max(200_000).optional(),
  isSop: z.boolean().optional(),
  isPublicKb: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  changeSummary: z.string().max(500).optional(),
});

export const GET = withApiAuth<{ projectId: string; docId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId, docId } = await params;
    const access = await requireProjectMember(user, projectId);
    if (!access.ok) return access.response;

    const doc = await prisma.projectDoc.findFirst({
      where: { id: docId, projectId },
      include: {
        revisions: { orderBy: { version: "desc" }, take: 20 },
        taskLinks: {
          include: {
            doc: { select: { title: true, isArchived: true } },
            task: { select: { number: true, title: true, status: true } },
          },
        },
      },
    });

    if (!doc) {
      return NextResponse.json({ error: "Không tìm thấy tài liệu" }, { status: 404 });
    }

    return NextResponse.json({
      doc,
      linkedTasks: mapSafeDocTaskLinks(doc.taskLinks, access.project.key),
    });
  }
);

export const PATCH = withApiAuth<{ projectId: string; docId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId, docId } = await params;
    const access = await requireProjectMember(user, projectId, { requireEdit: true });
    if (!access.ok) return access.response;

    const existing = await prisma.projectDoc.findFirst({ where: { id: docId, projectId } });
    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy tài liệu" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = patchDocSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dữ liệu cập nhật không hợp lệ", issues: parsed.error.issues }, { status: 400 });
    }

    const nextVersion = existing.version + 1;
    const nextMarkdown = parsed.data.contentMarkdown ?? existing.contentMarkdown;

    const updated = await prisma.projectDoc.update({
      where: { id: docId },
      data: {
        title: parsed.data.title ?? undefined,
        parentDocId: parsed.data.parentDocId !== undefined ? parsed.data.parentDocId : undefined,
        contentMarkdown: parsed.data.contentMarkdown ?? undefined,
        isSop: parsed.data.isSop ?? undefined,
        isPublicKb: parsed.data.isPublicKb ?? undefined,
        isArchived: parsed.data.isArchived ?? undefined,
        version: nextVersion,
        updatedById: user.id,
        revisions: {
          create: {
            version: nextVersion,
            contentMarkdown: nextMarkdown,
            changeSummary: parsed.data.changeSummary ?? "Cập nhật nội dung",
            editedById: user.id,
          },
        },
      },
    });

    publish(projectId, { type: "DOC_UPDATED", docId: updated.id, actorId: user.id });
    return NextResponse.json({ doc: updated });
  }
);

export const DELETE = withApiAuth<{ projectId: string; docId: string }>(
  async (_req: NextRequest, { params }, user) => {
    const { projectId, docId } = await params;
    const access = await requireProjectMember(user, projectId, { requireEdit: true });
    if (!access.ok) return access.response;

    const existing = await prisma.projectDoc.findFirst({ where: { id: docId, projectId } });
    if (!existing) {
      return NextResponse.json({ error: "Không tìm thấy tài liệu" }, { status: 404 });
    }

    // BR-10: Lưu trữ mềm (isArchived = true) để các thẻ liên kết @Doc không bao giờ gãy 404
    const archived = await prisma.projectDoc.update({
      where: { id: docId },
      data: { isArchived: true, updatedById: user.id },
    });

    publish(projectId, { type: "DOC_UPDATED", docId: archived.id, actorId: user.id });
    return NextResponse.json({ doc: archived, archived: true });
  }
);
