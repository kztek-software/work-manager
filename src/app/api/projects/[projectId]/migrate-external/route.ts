import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { requireProjectMember } from "@/lib/project-guard";
import { parseExternalMigrationPayload } from "@/lib/external-migrator";
import { publish } from "@/lib/bus";

const migrateExternalSchema = z.object({
  source: z.enum(["JIRA", "TRELLO", "ASANA"]),
  payload: z.unknown(),
  dryRun: z.boolean().optional().default(false),
});

export const POST = withApiAuth<{ projectId: string }>(
  async (req: NextRequest, { params }, user) => {
    const { projectId } = await params;
    const access = await requireProjectMember(user, projectId, { requireEdit: true });
    if (!access.ok) return access.response;

    const body = await req.json().catch(() => null);
    const parsed = migrateExternalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu di trú ngoài không hợp lệ", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const normalized = parseExternalMigrationPayload(parsed.data.source, parsed.data.payload);
    if (normalized.length === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy công việc hợp lệ trong dữ liệu nguồn" },
        { status: 400 }
      );
    }

    if (parsed.data.dryRun) {
      return NextResponse.json({
        dryRun: true,
        source: parsed.data.source,
        previewCount: normalized.length,
        preview: normalized.slice(0, 20),
      });
    }

    const createdTasks = await prisma.$transaction(async (tx) => {
      const agg = await tx.task.aggregate({
        where: { projectId },
        _max: { number: true },
      });
      let nextNum = (agg._max.number ?? 0) + 1;
      const inserted: Array<{ id: string; number: number; title: string }> = [];

      for (const item of normalized) {
        const task = await tx.task.create({
          data: {
            projectId,
            number: nextNum,
            title: item.title,
            description: item.description,
            status: item.status,
            priority: item.priority,
            type: item.type,
            dueDate: item.dueDate,
            estimatedHours: item.estimatedHours,
            hierarchyLevel: item.type === "EPIC" ? 1 : item.type === "STORY" ? 2 : 3,
            progressPercent: item.status === "DONE" ? 100 : 0,
            creatorId: user.id,
            customFields: item.externalId
              ? { migratedFrom: parsed.data.source, externalId: item.externalId }
              : { migratedFrom: parsed.data.source },
          },
          select: { id: true, number: true, title: true },
        });
        inserted.push(task);
        nextNum += 1;
      }

      return inserted;
    });

    publish(projectId, { type: "TASK_CREATED", actorId: user.id });

    return NextResponse.json(
      {
        source: parsed.data.source,
        importedCount: createdTasks.length,
        tasks: createdTasks,
      },
      { status: 201 }
    );
  }
);
