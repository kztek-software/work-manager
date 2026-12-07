import { prisma } from "./prisma";
import type {
  CreateCompanyOkrSchema,
  UpdateCompanyOkrSchema,
} from "@/contracts/wave3-plan11-enterprise";
import type { z } from "zod";

export interface RollupKeyResultInput {
  metricType: string;
  startValue: number;
  targetValue: number;
  currentValue: number;
  weight: number;
  linkedProjects?: Array<{ progressPercent: number; weight: number }>;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

/**
 * Tính % tiến độ 1 Key Result. Nếu metricType === PROJECT_ROLLUP và có dự án liên kết,
 * tự động cuộn tiến độ trung bình có trọng số từ các Project.
 */
export function calculateKeyResultProgress(kr: RollupKeyResultInput): number {
  if (
    kr.metricType === "PROJECT_ROLLUP" &&
    kr.linkedProjects &&
    kr.linkedProjects.length > 0
  ) {
    let weightedSum = 0;
    let totalWeight = 0;
    for (const lp of kr.linkedProjects) {
      const w = lp.weight > 0 ? lp.weight : 1;
      weightedSum += clamp(lp.progressPercent, 0, 100) * w;
      totalWeight += w;
    }
    return totalWeight > 0 ? round1(weightedSum / totalWeight) : 0;
  }

  const range = kr.targetValue - kr.startValue;
  if (range === 0) {
    return kr.currentValue >= kr.targetValue ? 100 : 0;
  }
  const ratio = ((kr.currentValue - kr.startValue) / range) * 100;
  return round1(clamp(ratio, 0, 100));
}

/**
 * Cuộn tiến độ toàn cây CompanyOkr từ các OkrKeyResult có trọng số.
 */
export function calculateOkrRollup(keyResults: RollupKeyResultInput[]): {
  progressPercent: number;
  status: "ON_TRACK" | "AT_RISK" | "BEHIND" | "COMPLETED";
} {
  if (keyResults.length === 0) {
    return { progressPercent: 0, status: "ON_TRACK" };
  }

  let weightedSum = 0;
  let totalWeight = 0;
  for (const kr of keyResults) {
    const w = kr.weight > 0 ? kr.weight : 1;
    weightedSum += calculateKeyResultProgress(kr) * w;
    totalWeight += w;
  }

  const progressPercent = totalWeight > 0 ? round1(weightedSum / totalWeight) : 0;
  let status: "ON_TRACK" | "AT_RISK" | "BEHIND" | "COMPLETED" = "ON_TRACK";
  if (progressPercent >= 100) status = "COMPLETED";
  else if (progressPercent >= 70) status = "ON_TRACK";
  else if (progressPercent >= 40) status = "AT_RISK";
  else status = "BEHIND";

  return { progressPercent, status };
}

/**
 * Tính tiến độ trung bình các dự án được liên kết và cuộn cập nhật lên DB cho 1 CompanyOkr.
 */
export async function recalculateOkrRollup(okrId: string) {
  const okr = await prisma.companyOkr.findUnique({
    where: { id: okrId },
    include: {
      keyResults: {
        include: {
          projectLinks: true,
        },
      },
    },
  });
  if (!okr) return null;

  const linkedProjectIds = Array.from(
    new Set(
      okr.keyResults.flatMap((kr) => kr.projectLinks.map((link) => link.projectId))
    )
  );

  const projectProgressMap = new Map<string, number>();
  if (linkedProjectIds.length > 0) {
    const rows = await prisma.$queryRaw<
      Array<{ projectId: string; avgProgress: number | null }>
    >`
      SELECT
        "projectId",
        COALESCE(AVG("progressPercent") FILTER (WHERE "status" <> 'CANCELLED'), 0)::float AS "avgProgress"
      FROM "Task"
      WHERE "projectId" = ANY(${linkedProjectIds}::text[])
      GROUP BY "projectId"
    `;
    for (const r of rows) {
      projectProgressMap.set(r.projectId, Number(r.avgProgress ?? 0));
    }
  }

  const rollupInputs: RollupKeyResultInput[] = [];
  const krUpdates: Array<Promise<unknown>> = [];

  for (const kr of okr.keyResults) {
    const linkedProjects = kr.projectLinks.map((l) => ({
      progressPercent: projectProgressMap.get(l.projectId) ?? 0,
      weight: l.weight,
    }));

    const krInput: RollupKeyResultInput = {
      metricType: kr.metricType,
      startValue: kr.startValue,
      targetValue: kr.targetValue,
      currentValue: kr.currentValue,
      weight: kr.weight,
      linkedProjects,
    };
    rollupInputs.push(krInput);

    if (kr.metricType === "PROJECT_ROLLUP" && linkedProjects.length > 0) {
      const rolledVal = calculateKeyResultProgress(krInput);
      krUpdates.push(
        prisma.okrKeyResult.update({
          where: { id: kr.id },
          data: { currentValue: rolledVal },
        })
      );
    }
  }

  if (krUpdates.length > 0) {
    await Promise.all(krUpdates);
  }

  const rolled = calculateOkrRollup(rollupInputs);
  return prisma.companyOkr.update({
    where: { id: okrId },
    data: {
      progressPercent: rolled.progressPercent,
      status: rolled.status,
    },
    include: {
      owner: { select: { id: true, name: true, email: true, avatarColor: true } },
      keyResults: {
        include: {
          projectLinks: {
            include: {
              project: { select: { id: true, key: true, name: true, status: true } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

export async function listCompanyOkrs(filters?: { quarter?: string; year?: number }) {
  return prisma.companyOkr.findMany({
    where: {
      ...(filters?.quarter ? { quarter: filters.quarter } : {}),
      ...(filters?.year ? { year: filters.year } : {}),
    },
    include: {
      owner: { select: { id: true, name: true, email: true, avatarColor: true } },
      keyResults: {
        include: {
          projectLinks: {
            include: {
              project: { select: { id: true, key: true, name: true, status: true } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: [{ year: "desc" }, { quarter: "desc" }, { createdAt: "desc" }],
  });
}

export async function createCompanyOkr(
  data: z.infer<typeof CreateCompanyOkrSchema>,
  actorUserId: string
) {
  const keyResultsData = data.keyResults ?? [];
  const rolled = calculateOkrRollup(
    keyResultsData.map((kr) => ({
      metricType: kr.metricType,
      startValue: kr.startValue,
      targetValue: kr.targetValue,
      currentValue: kr.currentValue,
      weight: kr.weight,
    }))
  );

  return prisma.companyOkr.create({
    data: {
      title: data.title,
      description: data.description ?? null,
      quarter: data.quarter,
      year: data.year,
      ownerId: data.ownerId ?? actorUserId,
      progressPercent: rolled.progressPercent,
      status: rolled.status,
      keyResults: {
        create: keyResultsData.map((kr) => ({
          title: kr.title,
          metricType: kr.metricType,
          startValue: kr.startValue,
          targetValue: kr.targetValue,
          currentValue: kr.currentValue,
          unit: kr.unit,
          weight: kr.weight,
        })),
      },
    },
    include: {
      owner: { select: { id: true, name: true, email: true, avatarColor: true } },
      keyResults: {
        include: { projectLinks: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

export async function updateCompanyOkr(
  okrId: string,
  data: z.infer<typeof UpdateCompanyOkrSchema>
) {
  if (data.keyResultUpdate) {
    await prisma.okrKeyResult.update({
      where: { id: data.keyResultUpdate.id },
      data: {
        ...(data.keyResultUpdate.title !== undefined
          ? { title: data.keyResultUpdate.title }
          : {}),
        ...(data.keyResultUpdate.currentValue !== undefined
          ? { currentValue: data.keyResultUpdate.currentValue }
          : {}),
        ...(data.keyResultUpdate.targetValue !== undefined
          ? { targetValue: data.keyResultUpdate.targetValue }
          : {}),
        ...(data.keyResultUpdate.weight !== undefined
          ? { weight: data.keyResultUpdate.weight }
          : {}),
      },
    });
  }

  await prisma.companyOkr.update({
    where: { id: okrId },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.quarter !== undefined ? { quarter: data.quarter } : {}),
      ...(data.year !== undefined ? { year: data.year } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
    },
  });

  return recalculateOkrRollup(okrId);
}

export async function linkProjectToKeyResult(input: {
  okrId: string;
  keyResultId: string;
  projectId: string;
  weight?: number;
}) {
  const kr = await prisma.okrKeyResult.findFirst({
    where: { id: input.keyResultId, okrId: input.okrId },
  });
  if (!kr) {
    throw new Error("KEY_RESULT_NOT_FOUND");
  }

  await prisma.okrProjectLink.upsert({
    where: {
      keyResultId_projectId: {
        keyResultId: input.keyResultId,
        projectId: input.projectId,
      },
    },
    create: {
      keyResultId: input.keyResultId,
      projectId: input.projectId,
      weight: input.weight ?? 1,
    },
    update: {
      weight: input.weight ?? 1,
    },
  });

  // Đảm bảo KeyResult chuyển sang chế độ PROJECT_ROLLUP nếu chưa đặt
  if (kr.metricType !== "PROJECT_ROLLUP") {
    await prisma.okrKeyResult.update({
      where: { id: kr.id },
      data: { metricType: "PROJECT_ROLLUP" },
    });
  }

  return recalculateOkrRollup(input.okrId);
}
