import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { ExportTasksQuerySchema } from "@/contracts/bulk-and-io";
import {
  EXPORT_CSV_HEADERS,
  UTF8_BOM,
  serializeCsvRow,
  taskRecordToRowValues,
} from "@/lib/excel-csv-io";
import { buildSimpleXlsxBuffer } from "@/lib/xlsx-mini";

const BATCH_SIZE = 500;
const MAX_XLSX_EXPORT_ROWS = 10_000; // TL-FIX-G1-04: Trần chống OOM DoS cho xuất XLSX trên RAM

export const GET = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;

    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: user.id } },
    });
    if (!member && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Không có quyền truy cập dự án", code: "FORBIDDEN" }, { status: 403 });
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, key: true, name: true },
    });
    if (!project) {
      return NextResponse.json({ error: "Không tìm thấy dự án", code: "NOT_FOUND" }, { status: 404 });
    }

    const rawFormat = req.nextUrl.searchParams.get("format") ?? "csv";
    const rawStatus = req.nextUrl.searchParams.get("status") ?? undefined;
    const query = ExportTasksQuerySchema.safeParse({ format: rawFormat, status: rawStatus });
    if (!query.success) {
      return NextResponse.json({ error: "Tham số xuất không hợp lệ", code: "INVALID_QUERY" }, { status: 400 });
    }

    const { format, status } = query.data;
    const whereClause = {
      projectId,
      ...(status ? { status } : {}),
    };

    const safeFilePrefix = project.key.replace(/[^a-zA-Z0-9_-]/g, "_");
    const dateStamp = new Date().toISOString().slice(0, 10);

    if (format === "xlsx") {
      const allRows: string[][] = [[...EXPORT_CSV_HEADERS]];
      let cursorId: string | undefined;

      while (true) {
        const batch = await prisma.task.findMany({
          where: whereClause,
          select: {
            id: true,
            number: true,
            title: true,
            description: true,
            status: true,
            priority: true,
            type: true,
            storyPoints: true,
            estimatedHours: true,
            progressPercent: true,
            dueDate: true,
            contactName: true,
            contactPhone: true,
            hierarchyPath: true,
            assignee: { select: { name: true } },
            sprint: { select: { name: true } },
          },
          orderBy: { id: "asc" },
          take: BATCH_SIZE,
          ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        });

        for (const task of batch) {
          allRows.push(taskRecordToRowValues(task, project.key));
          if (allRows.length - 1 > MAX_XLSX_EXPORT_ROWS) {
            return NextResponse.json(
              {
                error: `Số lượng công việc vượt quá giới hạn ${MAX_XLSX_EXPORT_ROWS} dòng cho định dạng XLSX. Vui lòng xuất định dạng CSV (streaming).`,
                code: "XLSX_ROW_LIMIT_EXCEEDED",
              },
              { status: 413 }
            );
          }
        }
        if (batch.length < BATCH_SIZE) break;
        cursorId = batch[batch.length - 1].id;
      }

      const xlsxBuffer = buildSimpleXlsxBuffer(`${project.key} Tasks`, allRows);
      return new NextResponse(new Uint8Array(xlsxBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="${safeFilePrefix}-tasks-${dateStamp}.xlsx"`,
          "Cache-Control": "no-store",
        },
      });
    }

    // Streaming CSV UTF-8 BOM phân lô 500 dòng giữ RAM O(500)
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          controller.enqueue(encoder.encode(UTF8_BOM + serializeCsvRow([...EXPORT_CSV_HEADERS])));
          let cursorId: string | undefined;

          while (true) {
            const batch = await prisma.task.findMany({
              where: whereClause,
              select: {
                id: true,
                number: true,
                title: true,
                description: true,
                status: true,
                priority: true,
                type: true,
                storyPoints: true,
                estimatedHours: true,
                progressPercent: true,
                dueDate: true,
                contactName: true,
                contactPhone: true,
                hierarchyPath: true,
                assignee: { select: { name: true } },
                sprint: { select: { name: true } },
              },
              orderBy: { id: "asc" },
              take: BATCH_SIZE,
              ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
            });

            if (batch.length === 0) break;
            let chunk = "";
            for (const task of batch) {
              chunk += serializeCsvRow(taskRecordToRowValues(task, project.key));
            }
            controller.enqueue(encoder.encode(chunk));

            if (batch.length < BATCH_SIZE) break;
            cursorId = batch[batch.length - 1].id;
          }

          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${safeFilePrefix}-tasks-${dateStamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }
);
