import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { requireProjectMember } from "@/lib/project-guard";
import { generateKztekDocxBuffer } from "@/lib/docx-generator";
import { generateKztekPdfBuffer } from "@/lib/pdf-generator";

export const GET = withApiAuth<{ projectId: string; docId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId, docId } = await params;
    const access = await requireProjectMember(user, projectId);
    if (!access.ok) return access.response;

    const doc = await prisma.projectDoc.findFirst({
      where: { id: docId, projectId },
      include: {
        updatedBy: { select: { name: true } },
      },
    });
    if (!doc) {
      return NextResponse.json({ error: "Không tìm thấy tài liệu" }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const format = (searchParams.get("format") || "docx").toLowerCase();
    const safeFileName = doc.slug.replace(/[^a-zA-Z0-9_-]/g, "_") || "project-doc";

    if (format === "pdf") {
      const pdfBuf = generateKztekPdfBuffer({
        title: doc.title,
        subtitle: `Du an: ${access.project.name} (${access.project.key})`,
        metadataLines: [
          `Phien ban: v${doc.version} | Tac gia: ${doc.updatedBy?.name ?? user.name}`,
          `Ngay xuat: ${new Date().toISOString()}`,
        ],
        bodyLines: doc.contentMarkdown.replace(/\r\n/g, "\n").split("\n"),
        footer: "Xuat tu KZTEK Work Management - Tai lieu noi bo",
      });

      return new NextResponse(new Uint8Array(pdfBuf), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${safeFileName}.pdf"`,
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const docxBuf = generateKztekDocxBuffer({
      title: doc.title,
      projectName: `${access.project.name} (${access.project.key})`,
      authorName: doc.updatedBy?.name ?? user.name,
      markdown: doc.contentMarkdown,
    });

    return new NextResponse(new Uint8Array(docxBuf), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${safeFileName}.docx"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
);
