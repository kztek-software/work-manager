import { z } from "zod";

export const AutomationTriggerTypeSchema = z.enum([
  "TASK_CREATED",
  "TASK_STATUS_CHANGED",
  "TASK_ASSIGNED",
  "TASK_PRIORITY_CHANGED",
  "TICKET_CREATED",
  "SLA_WARNING",
  "COMMENT_ADDED",
  "MANUAL_TRIGGER",
]);
export type AutomationTriggerType = z.infer<typeof AutomationTriggerTypeSchema>;

export const AutomationConditionOperatorSchema = z.enum([
  "EQUALS",
  "NOT_EQUALS",
  "IN",
  "CONTAINS",
  "GT",
  "LT",
]);
export type AutomationConditionOperator = z.infer<typeof AutomationConditionOperatorSchema>;

export const AutomationConditionSchema = z.object({
  field: z.string().trim().min(1).max(80),
  operator: AutomationConditionOperatorSchema,
  value: z.union([z.string(), z.number(), z.boolean(), z.array(z.string())]),
});
export type AutomationCondition = z.infer<typeof AutomationConditionSchema>;

export const AutomationActionTypeSchema = z.enum([
  "UPDATE_STATUS",
  "UPDATE_PRIORITY",
  "ASSIGN_USER",
  "ADD_COMMENT",
  "SEND_NOTIFICATION",
  "CREATE_SUBTASK",
  "EMIT_WEBHOOK",
]);
export type AutomationActionType = z.infer<typeof AutomationActionTypeSchema>;

export const AutomationActionSchema = z.object({
  type: AutomationActionTypeSchema,
  config: z.record(z.string(), z.unknown()).default({}),
});
export type AutomationAction = z.infer<typeof AutomationActionSchema>;

export const AutomationExecutionStatusSchema = z.enum([
  "SUCCESS",
  "SKIPPED",
  "LOOP_ABORTED",
  "FAILED",
]);
export type AutomationExecutionStatus = z.infer<typeof AutomationExecutionStatusSchema>;

export const CreateAutomationRuleSchema = z.object({
  projectId: z.string().min(1).nullable().optional(),
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).nullable().optional(),
  templateKey: z.string().trim().max(64).nullable().optional(),
  triggerType: AutomationTriggerTypeSchema,
  triggerConfig: z.record(z.string(), z.unknown()).default({}),
  conditions: z.array(AutomationConditionSchema).max(20).default([]),
  actions: z.array(AutomationActionSchema).min(1).max(15),
  isActive: z.boolean().default(true),
  maxHops: z.number().int().min(1).max(3).default(3),
});
export type CreateAutomationRuleInput = z.infer<typeof CreateAutomationRuleSchema>;

export const UpdateAutomationRuleSchema = z
  .object({
    name: z.string().trim().min(2).max(160).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    triggerType: AutomationTriggerTypeSchema.optional(),
    triggerConfig: z.record(z.string(), z.unknown()).optional(),
    conditions: z.array(AutomationConditionSchema).max(20).optional(),
    actions: z.array(AutomationActionSchema).min(1).max(15).optional(),
    isActive: z.boolean().optional(),
    maxHops: z.number().int().min(1).max(3).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Cần ít nhất 1 trường để cập nhật quy tắc tự động hóa",
  });
export type UpdateAutomationRuleInput = z.infer<typeof UpdateAutomationRuleSchema>;

export const ExecuteAutomationSchema = z.object({
  triggerEvent: AutomationTriggerTypeSchema,
  entityType: z.enum(["TASK", "TICKET", "COMMENT", "SPRINT"]).default("TASK"),
  entityId: z.string().trim().min(1).max(120),
  payload: z.record(z.string(), z.unknown()).default({}),
  hopCount: z.number().int().min(0).max(20).default(0),
  dryRun: z.boolean().default(false),
  ruleId: z.string().min(1).optional(),
});
export type ExecuteAutomationInput = z.infer<typeof ExecuteAutomationSchema>;

export const CreateRuleFromTemplateSchema = z.object({
  templateKey: z.string().trim().min(1).max(64),
  projectId: z.string().min(1).nullable().optional(),
  name: z.string().trim().min(2).max(160).optional(),
  isActive: z.boolean().default(true),
});
export type CreateRuleFromTemplateInput = z.infer<typeof CreateRuleFromTemplateSchema>;
