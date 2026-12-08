import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { publish } from "@/lib/bus";
import { ImportTasksRequestSchema } from "@/contracts/bulk-and-io";
import {
  MAX_IMPORT_BYTES,
  parseAndValidateImportCsv,
} from "@/lib/excel-csv-io";

const INSERT_CHUNK_SIZE = 250;

export const POST = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;

    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: user.id } },
    });
    if (!member && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Không có quyền truy cập dự án", code: "FORBIDDEN" }, { status: 403 });
    }
    const effectiveRole = member?.role ?? (user.role === "ADMIN" ? "OWNER" : "MEMBER");
    if (effectiveRole === "VIEWER") {
      return NextResponse.json(
        { error: "Người xem (Viewer) không có quyền nhập dữ liệu công việc", code: "FORBIDDEN_VIEWER" },
        { status: 403 }
      );
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, key: true },
    });
    if (!project) {
      return NextResponse.json({ error: "Không tìm thấy dự án", code: "NOT_FOUND" }, { status: 404 });
    }

    let csvText = "";
    let dryRun = true;
    const contentType = req.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      const dryRunField = formData.get("dryRun");
      dryRun = dryRunField === null ? true : String(dryRunField) !== "false";

      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Vui lòng chọn tệp CSV hợp lệ", code: "MISSING_FILE" }, { status: 400 });
      }
      if (file.size > MAX_IMPORT_BYTES) {
        return NextResponse.json({ error: "Kích thước tệp vượt quá giới hạn 5 MB", code: "FILE_TOO_LARGE" }, { status: 413 });
      }
      csvText = await file.text();
    } else {
      const rawText = await req.text();
      if (Buffer.byteLength(rawText, "utf8") > MAX_IMPORT_BYTES) {
        return NextResponse.json({ error: "Kích thước dữ liệu vượt quá giới hạn 5 MB", code: "FILE_TOO_LARGE" }, { status: 413 });
      }
      let jsonBody: unknown;
      try {
        jsonBody = JSON.parse(rawText);
      } catch {
        return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ", code: "INVALID_JSON" }, { status: 400 });
      }
      const parsed = ImportTasksRequestSchema.safeParse(jsonBody);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Dữ liệu nhập không hợp lệ", code: "VALIDATION_ERROR" },
          { status: 400 }
        );
      }
      csvText = parsed.data.csvText;
      dryRun = parsed.data.dryRun;
    }

    const { totalRows, validRows, errors } = parseAndValidateImportCsv(csvText);

    if (dryRun) {
      return NextResponse.json({
        ok: true,
        dryRun: true,
        totalRows,
        validCount: validRows.length,
        errorCount: errors.length,
        preview: validRows.slice(0, 50),
        errors: errors.slice(0, 100),
      });
    }

    if (validRows.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          dryRun: false,
          totalRows,
          validCount: 0,
          errorCount: errors.length,
          errors: errors.slice(0, 100),
          error: "Không có dòng hợp lệ nào để nhập",
        },
        { status: 400 }
      );
    }

    const importedCount = await prisma.$transaction(async (tx) => {
      const agg = await tx.task.aggregate({
        where: { projectId },
        _max: { number: true, position: true },
      });
      let nextNumber = (agg._max.number ?? 0) + 1;
      let nextPosition = (agg._max.position ?? 0) + 1000;
      const now = new Date();
      let inserted = 0;

      for (let i = 0; i < validRows.length; i += INSERT_CHUNK_SIZE) {
        const chunk = validRows.slice(i, i + INSERT_CHUNK_SIZE);
        const rowsToInsert = chunk.map((row) => {
          const num = nextNumber++;
          const pos = nextPosition;
          nextPosition += 1000;
          const level = row.type === "EPIC" ? 1 : row.type === "STORY" ? 2 : 3;
          return {
            projectId,
            number: num,
            title: row.title,
            description: row.description || null,
            status: row.status,
            priority: row.priority,
            type: row.type,
            hierarchyLevel: level,
            hierarchyPath: `t_${num}`,
            storyPoints: row.storyPoints ?? null,
            estimatedHours: row.estimatedHours ?? null,
            dueDate: row.dueDate ? new Date(row.dueDate) : null,
            startedAt: row.status === "IN_PROGRESS" ? now : null,
            completedAt: row.status === "DONE" ? now : null,
            contactName: row.contactName ?? null,
            contactPhone: row.contactPhone ?? null,
            position: pos,
            creatorId: user.id,
          };
        });

        await tx.task.createMany({ data: rowsToInsert });
        inserted += rowsToInsert.length;
      }

      return inserted;
    });

    publish(projectId, { type: "TASK_CREATED", actorId: user.id });

    return NextResponse.json(
      {
        ok: true,
        dryRun: false,
        totalRows,
        validCount: validRows.length,
        errorCount: errors.length,
        importedCount,
        errors: errors.slice(0, 100),
      },
      { status: 201 }
    );
  }
);
