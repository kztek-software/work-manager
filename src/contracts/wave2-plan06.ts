import { z } from "zod";

export const TimeLogSourceSchema = z.enum(["WEB", "DESKTOP_PILL", "MOBILE_OFFLINE", "MANUAL"]);

export const TimeLogSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  taskId: z.string(),
  userId: z.string(),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime().nullable(),
  durationSec: z.number().int().min(0),
  note: z.string().nullable().optional(),
  source: TimeLogSourceSchema,
  isBillable: z.boolean(),
  costRateSnapshot: z.number().nullable().optional(),
  timesheetApprovalId: z.string().nullable().optional(),
});

export const StartTimerRequestSchema = z.object({
  projectId: z.string().min(1),
  taskId: z.string().min(1),
  note: z.string().max(1000).nullable().optional(),
  source: TimeLogSourceSchema.default("WEB"),
  isBillable: z.boolean().default(true),
  costRateSnapshot: z.number().min(0).nullable().optional(),
});

export const TimesheetApprovalSchema = z.object({
  id: z.string(),
  userId: z.string(),
  projectId: z.string().nullable().optional(),
  weekStartDate: z.string(),
  totalMinutes: z.number().int().min(0),
  billableMinutes: z.number().int().min(0),
  costRateSnapshot: z.number().nullable().optional(),
  status: z.enum(["DRAFT", "SUBMITTED", "APPROVED", "REJECTED"]),
  isLocked: z.boolean(),
  approvedById: z.string().nullable().optional(),
  approvedAt: z.string().datetime().nullable().optional(),
  note: z.string().nullable().optional(),
});

export const ProjectDocSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  parentDocId: z.string().nullable().optional(),
  title: z.string(),
  slug: z.string(),
  contentMarkdown: z.string(),
  isSop: z.boolean(),
  isPublicKb: z.boolean(),
  isArchived: z.boolean(),
  version: z.number().int().min(1),
  createdById: z.string(),
  updatedById: z.string(),
});

export const CustomFieldDefinitionSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  key: z.string(),
  label: z.string(),
  fieldType: z.enum(["TEXT", "NUMBER", "DATE", "SELECT", "MULTI_SELECT", "BOOLEAN", "USER"]),
  optionsJson: z.unknown().nullable().optional(),
  isRequired: z.boolean(),
  isArchived: z.boolean(),
  position: z.number(),
});

export const WorkflowTemplateSchema = z.object({
  id: z.string(),
  projectId: z.string().nullable().optional(),
  key: z.string(),
  name: z.string(),
  industry: z.string(),
  isSystem: z.boolean(),
  isDefault: z.boolean(),
});

export const RecurringRuleSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  title: z.string(),
  cronExpr: z.string(),
  timezone: z.string(),
  skipVnHolidays: z.boolean(),
  isActive: z.boolean(),
  nextRunAt: z.string().datetime(),
});

export const ExternalMigrationRequestSchema = z.object({
  source: z.enum(["JIRA", "TRELLO", "ASANA"]),
  payload: z.unknown(),
  dryRun: z.boolean().default(false),
});
