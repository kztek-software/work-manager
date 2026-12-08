import { z } from "zod";
import { TASK_STATUS_VALUES } from "@/lib/task-lifecycle";

export const BULK_PRIORITY_VALUES = ["URGENT", "HIGH", "MEDIUM", "LOW"] as const;
export const BULK_TYPE_VALUES = ["TASK", "STORY", "BUG", "EPIC"] as const;

export const BulkTaskPatchSchema = z.object({
  status: z.enum(TASK_STATUS_VALUES).optional(),
  priority: z.enum(BULK_PRIORITY_VALUES).optional(),
  assigneeId: z.string().nullable().optional(),
  sprintId: z.string().nullable().optional(),
  cancelReason: z.string().trim().min(3).max(1000).optional(),
});

export const BulkRestoreSnapshotSchema = z.object({
  id: z.string().min(1),
  status: z.enum(TASK_STATUS_VALUES).optional(),
  priority: z.enum(BULK_PRIORITY_VALUES).optional(),
  assigneeId: z.string().nullable().optional(),
  sprintId: z.string().nullable().optional(),
  startedAt: z.string().nullable().optional(),
  completedAt: z.string().nullable().optional(),
  cancelledAt: z.string().nullable().optional(),
  cancelReason: z.string().nullable().optional(),
});

export const BulkTaskRequestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("UPDATE"),
    taskIds: z.array(z.string().min(1)).min(1).max(500),
    patch: BulkTaskPatchSchema,
  }),
  z.object({
    action: z.literal("DELETE"),
    taskIds: z.array(z.string().min(1)).min(1).max(500),
  }),
  z.object({
    action: z.literal("RESTORE"),
    snapshots: z.array(BulkRestoreSnapshotSchema).min(1).max(500),
  }),
]);

export const BulkTaskResponseSchema = z.object({
  ok: z.boolean(),
  action: z.enum(["UPDATE", "DELETE", "RESTORE"]),
  affectedCount: z.number().int().nonnegative(),
  previousSnapshots: z.array(BulkRestoreSnapshotSchema),
  updatedIds: z.array(z.string()),
});

export const CsvTaskRowSchema = z.object({
  title: z.string().trim().min(1, "Tiêu đề không được để trống").max(250, "Tiêu đề tối đa 250 ký tự"),
  description: z.string().max(10000).optional().default(""),
  status: z.enum(TASK_STATUS_VALUES).optional().default("TODO"),
  priority: z.enum(BULK_PRIORITY_VALUES).optional().default("MEDIUM"),
  type: z.enum(BULK_TYPE_VALUES).optional().default("TASK"),
  storyPoints: z.number().int().min(0).max(100).nullable().optional().default(null),
  estimatedHours: z.number().min(0).max(2000).nullable().optional().default(null),
  dueDate: z.string().nullable().optional().default(null),
  contactName: z.string().max(120).nullable().optional().default(null),
  contactPhone: z.string().max(40).nullable().optional().default(null),
});

export const ImportTasksRequestSchema = z.object({
  csvText: z.string().min(1),
  dryRun: z.boolean().optional().default(true),
});

export const ImportRowErrorSchema = z.object({
  row: z.number().int().positive(),
  field: z.string(),
  message: z.string(),
});

export const ImportTasksResponseSchema = z.object({
  ok: z.boolean(),
  dryRun: z.boolean(),
  totalRows: z.number().int().nonnegative(),
  validCount: z.number().int().nonnegative(),
  errorCount: z.number().int().nonnegative(),
  importedCount: z.number().int().nonnegative().optional(),
  preview: z.array(CsvTaskRowSchema).optional(),
  errors: z.array(ImportRowErrorSchema),
});

export const ExportTasksQuerySchema = z.object({
  format: z.enum(["csv", "xlsx"]).optional().default("csv"),
  status: z.enum(TASK_STATUS_VALUES).optional(),
});

export type BulkTaskRequest = z.infer<typeof BulkTaskRequestSchema>;
export type BulkRestoreSnapshot = z.infer<typeof BulkRestoreSnapshotSchema>;
export type CsvTaskRow = z.infer<typeof CsvTaskRowSchema>;
export type ImportRowError = z.infer<typeof ImportRowErrorSchema>;
