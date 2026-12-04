import { z } from "zod";
import { DEPENDENCY_TYPES } from "@/lib/dag-cycle-checker";

export const DependencyTypeSchema = z.enum(DEPENDENCY_TYPES);

export const CreateDependencyRequestSchema = z.object({
  direction: z.enum(["BLOCKS", "BLOCKED_BY"]).optional(),
  targetTaskId: z.string().min(1).optional(),
  blockerTaskId: z.string().min(1).optional(),
  blockedTaskId: z.string().min(1).optional(),
  type: DependencyTypeSchema.default("FINISH_TO_START"),
  lagDays: z.number().int().min(-365).max(365).default(0),
});

export const TaskDependencyDtoSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  blockerTaskId: z.string().min(1),
  blockedTaskId: z.string().min(1),
  type: DependencyTypeSchema,
  lagDays: z.number().int().default(0),
  createdById: z.string().min(1),
  createdAt: z.string(),
});

/** Alias chuẩn OpenAPI 3.1 */
export const TaskDependencySchema = TaskDependencyDtoSchema;

export const CycleDetectedErrorSchema = z.object({
  error: z.string(),
  code: z.literal("CYCLE_DETECTED"),
  cycleCodes: z.array(z.string()),
  cycleTaskIds: z.array(z.string()),
});

export const CriticalPathNodeMetricSchema = z.object({
  taskId: z.string(),
  code: z.string(),
  durationDays: z.number(),
  earliestStart: z.number(),
  earliestFinish: z.number(),
  latestStart: z.number(),
  latestFinish: z.number(),
  totalFloat: z.number(),
  isCritical: z.boolean(),
});

export const CriticalPathResponseSchema = z.object({
  projectDurationDays: z.number().min(0),
  criticalTaskIds: z.array(z.string()),
  criticalCodes: z.array(z.string()),
  metricsByTaskId: z.record(z.string(), CriticalPathNodeMetricSchema),
  blockedTaskIds: z.array(z.string()),
});

export type TaskDependencyDto = z.infer<typeof TaskDependencyDtoSchema>;
export type CreateDependencyRequest = z.infer<typeof CreateDependencyRequestSchema>;
export type CycleDetectedError = z.infer<typeof CycleDetectedErrorSchema>;
export type CriticalPathResponse = z.infer<typeof CriticalPathResponseSchema>;
