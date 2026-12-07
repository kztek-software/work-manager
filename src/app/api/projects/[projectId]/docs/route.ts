import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { requireProjectMember } from "@/lib/project-guard";
import { slugifyDocTitle } from "@/lib/doc-sync-engine";
import { publish } from "@/lib/bus";

const createDocSchema = z.object({
  title: z.string().trim().min(1).max(200),
  parentDocId: z.string().trim().min(1).nullable().optional(),
  contentMarkdown: z.string().max(200_000).optional().default(""),
  isSop: z.boolean().optional().default(false),
  isPublicKb: z.boolean().optional().default(false),
});

export const GET = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;
    const access = await requireProjectMember(user, projectId);
    if (!access.ok) return access.response;

    const { searchParams } = new URL(req.url);
    const sopOnly = searchParams.get("sopOnly") === "true";
    const includeArchived = searchParams.get("includeArchived") === "true";

    const docs = await prisma.projectDoc.findMany({
      where: {
        projectId,
        ...(sopOnly ? { isSop: true } : {}),
        ...(includeArchived ? {} : { isArchived: false }),
      },
      include: {
        createdBy: { select: { id: true, name: true } },
        updatedBy: { select: { id: true, name: true } },
        _count: { select: { taskLinks: true, revisions: true } },
      },
      orderBy: [{ updatedAt: "desc" }],
    });

    return NextResponse.json({ docs });
  }
);

export const POST = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;
    const access = await requireProjectMember(user, projectId, { requireEdit: true });
    if (!access.ok) return access.response;

    const body = await req.json().catch(() => null);
    const parsed = createDocSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu tài liệu không hợp lệ", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const baseSlug = slugifyDocTitle(parsed.data.title);
    const existingSlug = await prisma.projectDoc.findUnique({
      where: { projectId_slug: { projectId, slug: baseSlug } },
      select: { id: true },
    });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

    const doc = await prisma.projectDoc.create({
      data: {
        projectId,
        parentDocId: parsed.data.parentDocId ?? null,
        title: parsed.data.title,
        slug,
        contentMarkdown: parsed.data.contentMarkdown,
        isSop: parsed.data.isSop,
        isPublicKb: parsed.data.isPublicKb,
        version: 1,
        createdById: user.id,
        updatedById: user.id,
        revisions: {
          create: {
            version: 1,
            contentMarkdown: parsed.data.contentMarkdown,
            changeSummary: "Khởi tạo tài liệu",
            editedById: user.id,
          },
        },
      },
    });

    publish(projectId, { type: "DOC_UPDATED", docId: doc.id, actorId: user.id });
    return NextResponse.json({ doc }, { status: 201 });
  }
);
