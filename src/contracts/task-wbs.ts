import { z } from "zod";

export const HierarchyLevelSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);

export const TaskStatusSchema = z.enum([
  "BACKLOG",
  "TODO",
  "IN_PROGRESS",
  "IN_REVIEW",
  "DONE",
  "CANCELLED",
]);

export const TaskPrioritySchema = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);

export const TaskTypeSchema = z.enum(["EPIC", "STORY", "TASK", "BUG"]);

export const SubtaskTier4Schema = z.object({
  id: z.string().min(1),
  taskId: z.string().min(1),
  title: z.string().min(1).max(500),
  done: z.boolean().default(false),
  assigneeId: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
  estimatedHours: z.number().min(0).max(10000).nullable().optional(),
  position: z.number().default(0),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const TaskWbsDtoSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  sprintId: z.string().nullable().optional(),
  parentId: z.string().nullable().optional(),
  hierarchyLevel: HierarchyLevelSchema.default(3),
  hierarchyPath: z.string().default(""),
  number: z.number().int().min(1),
  title: z.string().min(1).max(500),
  description: z.string().nullable().optional(),
  type: TaskTypeSchema.default("TASK"),
  status: TaskStatusSchema.default("TODO"),
  priority: TaskPrioritySchema.default("MEDIUM"),
  storyPoints: z.number().int().min(0).max(1000).nullable().optional(),
  estimatedHours: z.number().min(0).max(100000).nullable().optional(),
  progressPercent: z.number().min(0).max(100).default(0),
  version: z.number().int().min(1).default(1),
  fieldUpdatedMap: z.record(z.string(), z.number().int().min(1)).nullable().optional(),
  position: z.number().default(0),
  assigneeId: z.string().nullable().optional(),
  creatorId: z.string().min(1),
  contactName: z.string().max(120).nullable().optional(),
  contactPhone: z.string().max(50).nullable().optional(),
  dueDate: z.string().nullable().optional(),
  startedAt: z.string().nullable().optional(),
  completedAt: z.string().nullable().optional(),
  cancelledAt: z.string().nullable().optional(),
  cancelReason: z.string().min(3).max(1000).nullable().optional(),
  subtasks: z.array(SubtaskTier4Schema).optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** Alias chuẩn phục vụ OpenAPI 3.1 & sinh mã DTO đa bề mặt */
export const TaskWbsSchema = TaskWbsDtoSchema;

export const CreateTaskWbsRequestSchema = z.object({
  title: z.string().trim().min(1).max(500),
  description: z.string().nullable().optional(),
  type: TaskTypeSchema.optional(),
  status: TaskStatusSchema.optional(),
  priority: TaskPrioritySchema.optional(),
  parentId: z.string().nullable().optional(),
  hierarchyLevel: HierarchyLevelSchema.optional(),
  sprintId: z.string().nullable().optional(),
  assigneeId: z.string().nullable().optional(),
  storyPoints: z.number().int().min(0).max(1000).nullable().optional(),
  estimatedHours: z.number().min(0).max(100000).nullable().optional(),
  contactName: z.string().max(120).nullable().optional(),
  contactPhone: z.string().max(50).nullable().optional(),
  dueDate: z.string().nullable().optional(),
  startedAt: z.string().nullable().optional(),
  cancelReason: z.string().min(3).max(1000).nullable().optional(),
  labelIds: z.array(z.string()).optional(),
  subtasks: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(500),
        done: z.boolean().optional(),
        assigneeId: z.string().nullable().optional(),
        dueDate: z.string().nullable().optional(),
        estimatedHours: z.number().min(0).max(10000).nullable().optional(),
      })
    )
    .optional(),
});

export const PatchTaskWbsRequestSchema = CreateTaskWbsRequestSchema.partial().extend({
  version: z.number().int().min(1).optional(),
  baseVersion: z.number().int().min(1).optional(),
  overrideBlocked: z.boolean().optional(),
  position: z.number().optional(),
});

export type HierarchyLevel = z.infer<typeof HierarchyLevelSchema>;
export type SubtaskTier4Dto = z.infer<typeof SubtaskTier4Schema>;
export type TaskWbsDto = z.infer<typeof TaskWbsDtoSchema>;
export type CreateTaskWbsRequest = z.infer<typeof CreateTaskWbsRequestSchema>;
export type PatchTaskWbsRequest = z.infer<typeof PatchTaskWbsRequestSchema>;
