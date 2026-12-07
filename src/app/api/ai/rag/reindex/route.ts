import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { prisma } from "@/lib/prisma";
import { RagReindexRequestSchema } from "@/contracts/wave3-plan09-ai";
import { indexDocumentChunk } from "@/lib/ai/hybrid-rag";

export const POST = withApiAuth(
  async (req, _ctx, user) => {
    const body = await req.json().catch(() => ({}));
    const parsed = RagReindexRequestSchema.safeParse(body ?? {});
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Tham số lập chỉ mục RAG không hợp lệ", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const { projectId, includePublicKb } = parsed.data;
    if (projectId && user.role !== "ADMIN") {
      const member = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId, userId: user.id } },
        select: { role: true },
      });
      if (!member || (member.role !== "OWNER" && member.role !== "ADMIN")) {
        return NextResponse.json(
          { error: "Chỉ ADMIN hoặc OWNER dự án mới được lập chỉ mục lại" },
          { status: 403 }
        );
      }
    }

    let indexedChunks = 0;
    let sourcesProcessed = 0;

    if (projectId) {
      const [tasks, docs] = await Promise.all([
        prisma.task.findMany({
          where: { projectId, status: { not: "CANCELLED" } },
          select: { id: true, title: true, description: true },
          take: 100,
        }),
        prisma.projectDoc.findMany({
          where: { projectId, isArchived: false },
          select: { id: true, title: true, contentMarkdown: true, isPublicKb: true },
          take: 100,
        }),
      ]);

      for (const task of tasks) {
        if (!task.title && !task.description) continue;
        indexedChunks += await indexDocumentChunk({
          projectId,
          sourceType: "TASK",
          sourceId: task.id,
          title: task.title,
          content: task.description || task.title,
          visibilityScope: "PROJECT",
          isInternalOnly: false,
        });
        sourcesProcessed += 1;
      }

      for (const doc of docs) {
        indexedChunks += await indexDocumentChunk({
          projectId,
          sourceType: "PROJECT_DOC",
          sourceId: doc.id,
          title: doc.title,
          content: doc.contentMarkdown || doc.title,
          visibilityScope: doc.isPublicKb ? "PUBLIC_KB" : "PROJECT",
          isInternalOnly: false,
        });
        sourcesProcessed += 1;
      }
    }

    if (includePublicKb) {
      const articles = await prisma.publicKbArticle.findMany({
        where: { isPublished: true },
        select: { id: true, title: true, summary: true, contentMarkdown: true },
        take: 100,
      });

      for (const article of articles) {
        indexedChunks += await indexDocumentChunk({
          projectId: null,
          sourceType: "PUBLIC_KB",
          sourceId: article.id,
          title: article.title,
          content: `${article.summary ?? ""}\n${article.contentMarkdown}`,
          visibilityScope: "PUBLIC_KB",
          isInternalOnly: false,
        });
        sourcesProcessed += 1;
      }
    }

    return NextResponse.json({ indexedChunks, sourcesProcessed });
  },
  { requiredRole: ["ADMIN", "MEMBER"] }
);
