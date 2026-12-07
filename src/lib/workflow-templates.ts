import type { prisma as appPrisma } from "@/lib/prisma";

export type AppPrismaClient = typeof appPrisma;

export const IMMUTABLE_STATUS_CATEGORIES = [
  "BACKLOG",
  "TODO",
  "IN_PROGRESS",
  "IN_REVIEW",
  "DONE",
] as const;

export type StatusCategory = (typeof IMMUTABLE_STATUS_CATEGORIES)[number];

export interface WorkflowTemplateSeed {
  key: string;
  name: string;
  industry: "SOFTWARE_AGILE" | "FIELD_DEPLOYMENT" | "SECURITY_SYSTEM" | "CUSTOMER_SUPPORT";
  description: string;
  isDefault?: boolean;
  statuses: Array<{
    key: string;
    name: string;
    color: string;
    statusCategory: StatusCategory;
    position: number;
    isDefault?: boolean;
  }>;
}

/**
 * 4 Mẫu Quy Trình Ngành Chuẩn KZTEK (BR-18):
 * Mọi trạng thái tùy biến đều ánh xạ cứng vào đúng 5 `statusCategory` bất biến
 * (`BACKLOG | TODO | IN_PROGRESS | IN_REVIEW | DONE`) để giữ nguyên 100% KPI & Rollup.
 */
export const DEFAULT_WORKFLOW_TEMPLATES: WorkflowTemplateSeed[] = [
  {
    key: "SOFTWARE_AGILE",
    name: "Phát triển Phần mềm Agile",
    industry: "SOFTWARE_AGILE",
    description: "Quy trình chuẩn cho đội phát triển phần mềm Web, Desktop, Mobile & Backend",
    isDefault: true,
    statuses: [
      { key: "BACKLOG", name: "Backlog", color: "#64748b", statusCategory: "BACKLOG", position: 1 },
      { key: "TODO", name: "Cần làm", color: "#3b82f6", statusCategory: "TODO", position: 2, isDefault: true },
      { key: "IN_PROGRESS", name: "Đang phát triển", color: "#f59e0b", statusCategory: "IN_PROGRESS", position: 3 },
      { key: "CODE_REVIEW", name: "Review & QA", color: "#8b5cf6", statusCategory: "IN_REVIEW", position: 4 },
      { key: "DONE", name: "Hoàn thành", color: "#10b981", statusCategory: "DONE", position: 5 },
    ],
  },
  {
    key: "FIELD_DEPLOYMENT",
    name: "Triển khai Hiện trường & Thi công",
    industry: "FIELD_DEPLOYMENT",
    description: "Quy trình triển khai thiết bị bãi xe, kiểm soát vào ra, kéo cáp & nghiệm thu hiện trường",
    statuses: [
      { key: "SURVEY_BACKLOG", name: "Chờ khảo sát", color: "#64748b", statusCategory: "BACKLOG", position: 1 },
      { key: "READY_DISPATCH", name: "Sẵn sàng xuất vật tư", color: "#3b82f6", statusCategory: "TODO", position: 2, isDefault: true },
      { key: "ON_SITE_INSTALL", name: "Đang thi công hiện trường", color: "#f59e0b", statusCategory: "IN_PROGRESS", position: 3 },
      { key: "CLIENT_ACCEPTANCE", name: "Chờ nghiệm thu khách hàng", color: "#8b5cf6", statusCategory: "IN_REVIEW", position: 4 },
      { key: "HANDED_OVER", name: "Đã bàn giao", color: "#10b981", statusCategory: "DONE", position: 5 },
    ],
  },
  {
    key: "SECURITY_SYSTEM",
    name: "Hệ thống An ninh & Camera AI",
    industry: "SECURITY_SYSTEM",
    description: "Quy trình tích hợp Camera LPR, Barrier, Kiểm soát an ninh & tinh chỉnh AI",
    statuses: [
      { key: "SPEC_BACKLOG", name: "Hồ sơ kỹ thuật", color: "#64748b", statusCategory: "BACKLOG", position: 1 },
      { key: "HARDWARE_PREP", name: "Cấu hình thiết bị Lab", color: "#3b82f6", statusCategory: "TODO", position: 2, isDefault: true },
      { key: "INTEGRATION", name: "Tích hợp & Tinh chỉnh AI", color: "#f59e0b", statusCategory: "IN_PROGRESS", position: 3 },
      { key: "SECURITY_AUDIT", name: "Kiểm định vận hành 24h", color: "#8b5cf6", statusCategory: "IN_REVIEW", position: 4 },
      { key: "PRODUCTION_LIVE", name: "Vận hành chính thức", color: "#10b981", statusCategory: "DONE", position: 5 },
    ],
  },
  {
    key: "CUSTOMER_SUPPORT",
    name: "Hỗ trợ Khách hàng & Bảo hành SLA",
    industry: "CUSTOMER_SUPPORT",
    description: "Quy trình tiếp nhận sự cố, phân tuyến kỹ thuật, bảo hành & đóng phiếu SLA",
    statuses: [
      { key: "INTAKE", name: "Tiếp nhận mới", color: "#64748b", statusCategory: "BACKLOG", position: 1 },
      { key: "TRIAGED", name: "Đã phân loại SLA", color: "#3b82f6", statusCategory: "TODO", position: 2, isDefault: true },
      { key: "TROUBLESHOOTING", name: "Đang xử lý sự cố", color: "#f59e0b", statusCategory: "IN_PROGRESS", position: 3 },
      { key: "VERIFY_CUSTOMER", name: "Chờ khách xác nhận", color: "#8b5cf6", statusCategory: "IN_REVIEW", position: 4 },
      { key: "RESOLVED", name: "Đã giải quyết", color: "#10b981", statusCategory: "DONE", position: 5 },
    ],
  },
];

/**
 * Bảo đảm 4 WorkflowTemplate mặc định của hệ thống đã tồn tại trong CSDL (idempotent).
 */
export async function ensureDefaultWorkflowTemplates(prisma: AppPrismaClient) {
  for (const tpl of DEFAULT_WORKFLOW_TEMPLATES) {
    const existing = await prisma.workflowTemplate.findUnique({
      where: { key: tpl.key },
      select: { id: true },
    });

    if (!existing) {
      await prisma.workflowTemplate.create({
        data: {
          key: tpl.key,
          name: tpl.name,
          industry: tpl.industry,
          description: tpl.description,
          isSystem: true,
          isDefault: Boolean(tpl.isDefault),
          statuses: {
            create: tpl.statuses.map((s) => ({
              key: s.key,
              name: s.name,
              color: s.color,
              statusCategory: s.statusCategory,
              position: s.position,
              isDefault: Boolean(s.isDefault),
            })),
          },
        },
      });
    }
  }
}

export interface WorkflowMigrationInput {
  projectId: string;
  targetTemplateId: string;
  /** Ánh xạ `oldStatusOrWorkflowStatusId -> targetWorkflowStatusId` */
  statusMapping: Record<string, string>;
}

/**
 * Chuyển đổi quy trình dự án nguyên tử (`Status Migration Wizard` — BR-18):
 * Mọi task hiện hữu (trừ CANCELLED) đều được ánh xạ sang một `WorkflowStatus` thuộc template đích
 * và đồng bộ `Task.status = targetStatus.statusCategory` — tuyệt đối không để lại task mồ côi.
 */
export async function migrateProjectWorkflowStatuses(
  prisma: AppPrismaClient,
  input: WorkflowMigrationInput
) {
  const targetTemplate = await prisma.workflowTemplate.findUnique({
    where: { id: input.targetTemplateId },
    include: { statuses: { where: { isArchived: false }, orderBy: { position: "asc" } } },
  });

  if (!targetTemplate || targetTemplate.statuses.length === 0) {
    throw new Error("WORKFLOW_TEMPLATE_NOT_FOUND");
  }

  const targetById = new Map(targetTemplate.statuses.map((s) => [s.id, s]));
  const targetByCategory = new Map<string, (typeof targetTemplate.statuses)[number]>();
  for (const s of targetTemplate.statuses) {
    if (!targetByCategory.has(s.statusCategory)) {
      targetByCategory.set(s.statusCategory, s);
    }
  }
  const fallbackStatus =
    targetTemplate.statuses.find((s) => s.isDefault) ?? targetTemplate.statuses[0];

  return prisma.$transaction(async (tx) => {
    const tasks = await tx.task.findMany({
      where: { projectId: input.projectId },
      select: { id: true, status: true, workflowStatusId: true },
    });

    let migratedCount = 0;
    for (const task of tasks) {
      if (task.status === "CANCELLED") {
        continue;
      }

      const mappedId =
        (task.workflowStatusId ? input.statusMapping[task.workflowStatusId] : undefined) ??
        input.statusMapping[task.status];

      const chosen =
        (mappedId ? targetById.get(mappedId) : undefined) ??
        targetByCategory.get(task.status) ??
        fallbackStatus;

      await tx.task.update({
        where: { id: task.id },
        data: {
          workflowStatusId: chosen.id,
          status: chosen.statusCategory,
        },
      });
      migratedCount += 1;
    }

    await tx.project.update({
      where: { id: input.projectId },
      data: { workflowTemplateId: targetTemplate.id },
    });

    return {
      projectId: input.projectId,
      workflowTemplateId: targetTemplate.id,
      migratedCount,
      orphanCount: 0,
    };
  });
}
