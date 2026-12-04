import { z } from "zod";
import { MERGEABLE_TASK_FIELDS } from "@/lib/field-merge";
import { PatchTaskWbsRequestSchema, TaskWbsDtoSchema } from "./task-wbs";
import { TaskDependencyDtoSchema } from "./dependency";

export const MergeableFieldNameSchema = z.enum(MERGEABLE_TASK_FIELDS);

export const FieldMergePatchSchema = PatchTaskWbsRequestSchema;

export const FieldConflictErrorSchema = z.object({
  error: z.string(),
  code: z.literal("FIELD_CONFLICT"),
  conflictingFields: z.array(MergeableFieldNameSchema),
  serverVersion: z.number().int().min(1),
  clientBaseVersion: z.number().int().min(0),
  serverState: z.record(z.string(), z.unknown()),
  clientPatch: z.record(z.string(), z.unknown()),
});

/** Alias chuẩn OpenAPI 3.1 */
export const FieldConflictResponseSchema = FieldConflictErrorSchema;

export const SyncDeltaQuerySchema = z.object({
  projectId: z.string().min(1).optional(),
  projects: z.string().optional(),
  since: z.string().min(1),
  cursor: z.string().max(512).optional(),
  limit: z.coerce.number().int().min(1).max(500).default(200),
});

export const SyncDeltaResponseSchema = z.object({
  tasks: z.array(TaskWbsDtoSchema),
  upsertedTasks: z.array(TaskWbsDtoSchema).optional(),
  dependencies: z.array(TaskDependencyDtoSchema),
  upsertedDependencies: z.array(TaskDependencyDtoSchema).optional(),
  deletedTaskIds: z.array(z.string()),
  deletedDependencyIds: z.array(z.string()),
  nextCursor: z.string().nullable(),
  hasMore: z.boolean(),
  serverTimestamp: z.string(),
  serverTime: z.string().optional(),
});

export type FieldMergePatch = z.infer<typeof FieldMergePatchSchema>;
export type FieldConflictResponse = z.infer<typeof FieldConflictErrorSchema>;
export type SyncDeltaQuery = z.infer<typeof SyncDeltaQuerySchema>;
export type SyncDeltaResponse = z.infer<typeof SyncDeltaResponseSchema>;
