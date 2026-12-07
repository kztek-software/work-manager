import type { Prisma } from "@/generated/prisma/client";
import {
  AutomationActionSchema,
  AutomationConditionSchema,
  type AutomationAction,
  type AutomationCondition,
  type AutomationExecutionStatus,
  type AutomationTriggerType,
} from "@/contracts/wave3-plan10";

async function getPrismaClient() {
  const mod = await import("@/lib/prisma");
  return mod.prisma;
}

export const MAX_AUTOMATION_HOPS = 3;

export interface AutomationRuleDefinition {
  id: string;
  projectId?: string | null;
  name: string;
  triggerType: AutomationTriggerType | string;
  triggerConfig?: Record<string, unknown>;
  conditions: AutomationCondition[];
  actions: AutomationAction[];
  isActive: boolean;
  maxHops?: number;
}

export interface AutomationEventContext {
  projectId?: string | null;
  triggerEvent: AutomationTriggerType | string;
  entityType: "TASK" | "TICKET" | "COMMENT" | "SPRINT" | string;
  entityId: string;
  payload: Record<string, unknown>;
  hopCount?: number;
  actorUserId?: string;
  dryRun?: boolean;
}

export interface AutomationRuleEvaluationResult {
  ruleId: string;
  ruleName: string;
  status: AutomationExecutionStatus;
  hopCount: number;
  nextHopCount: number;
  matchedConditions: boolean;
  actionsToRun: AutomationAction[];
  errorMessage: string | null;
  durationMs: number;
}

export interface AutomationExecutedActionSummary {
  type: AutomationAction["type"];
  applied: boolean;
  detail: string;
}

export interface AutomationExecutionSummary {
  ruleId: string;
  ruleName: string;
  logId: string | null;
  status: AutomationExecutionStatus;
  hopCount: number;
  nextHopCount: number;
  actionsRun: AutomationExecutedActionSummary[];
  errorMessage: string | null;
  durationMs: number;
}

/**
 * Truy xuất giá trị lồng nhau theo đường dẫn dấu chấm (VD: "customFields.customerTier").
 */
export function resolveFieldValue(
  payload: Record<string, unknown>,
  fieldPath: string
): unknown {
  const parts = fieldPath.split(".").filter(Boolean);
  let current: unknown = payload;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== "object") {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

/**
 * Đánh giá 1 điều kiện IF (EQUALS, NOT_EQUALS, IN, CONTAINS, GT, LT).
 */
export function evaluateCondition(
  condition: AutomationCondition,
  payload: Record<string, unknown>
): boolean {
  const actual = resolveFieldValue(payload, condition.field);
  const expected = condition.value;

  switch (condition.operator) {
    case "EQUALS":
      if (typeof actual === "string" && typeof expected === "string") {
        return actual.trim().toLowerCase() === expected.trim().toLowerCase();
      }
      return actual === expected;

    case "NOT_EQUALS":
      if (typeof actual === "string" && typeof expected === "string") {
        return actual.trim().toLowerCase() !== expected.trim().toLowerCase();
      }
      return actual !== expected;

    case "IN": {
      const list = Array.isArray(expected) ? expected : [String(expected)];
      const normalizedActual = String(actual ?? "").trim().toLowerCase();
      return list.some((item) => item.trim().toLowerCase() === normalizedActual);
    }

    case "CONTAINS": {
      if (Array.isArray(actual)) {
        const needle = String(expected).trim().toLowerCase();
        return actual.some((item) => String(item).trim().toLowerCase().includes(needle));
      }
      if (typeof actual === "string") {
        return actual.toLowerCase().includes(String(expected).toLowerCase());
      }
      return false;
    }

    case "GT": {
      const a = Number(actual);
      const b = Number(expected);
      return Number.isFinite(a) && Number.isFinite(b) && a > b;
    }

    case "LT": {
      const a = Number(actual);
      const b = Number(expected);
      return Number.isFinite(a) && Number.isFinite(b) && a < b;
    }

    default:
      return false;
  }
}

/**
 * Đánh giá toàn bộ mảng điều kiện AND (rỗng → mặc định khớp).
 */
export function evaluateAllConditions(
  conditions: readonly AutomationCondition[],
  payload: Record<string, unknown>
): boolean {
  if (!conditions || conditions.length === 0) return true;
  return conditions.every((cond) => evaluateCondition(cond, payload));
}

/**
 * Đánh giá thuần 1 quy tắc theo luồng 3 bước:
 * WHEN (triggerType) → LOOP GUARD (hopCount ≤ 3) → IF (conditions) → THEN (actions).
 * Chặn cứng tuyệt đối tại hopCount > effectiveMaxHops (tối đa 3).
 */
export function evaluateRulePure(
  rule: AutomationRuleDefinition,
  event: AutomationEventContext
): AutomationRuleEvaluationResult {
  const startedAt = Date.now();
  const hopCount = Math.max(0, Math.floor(Number(event.hopCount ?? 0)));
  const effectiveMaxHops = Math.min(
    Math.max(1, Math.floor(Number(rule.maxHops ?? MAX_AUTOMATION_HOPS))),
    MAX_AUTOMATION_HOPS
  );

  if (!rule.isActive) {
    return {
      ruleId: rule.id,
      ruleName: rule.name,
      status: "SKIPPED",
      hopCount,
      nextHopCount: hopCount,
      matchedConditions: false,
      actionsToRun: [],
      errorMessage: "Quy tắc đang tắt",
      durationMs: Math.max(0, Date.now() - startedAt),
    };
  }

  if (rule.triggerType !== event.triggerEvent) {
    return {
      ruleId: rule.id,
      ruleName: rule.name,
      status: "SKIPPED",
      hopCount,
      nextHopCount: hopCount,
      matchedConditions: false,
      actionsToRun: [],
      errorMessage: null,
      durationMs: Math.max(0, Date.now() - startedAt),
    };
  }

  // Chốt chặn chống vòng lặp vô hạn: chỉ cho phép hopCount ≤ 3, chặn cứng khi hopCount > 3
  if (hopCount > effectiveMaxHops) {
    return {
      ruleId: rule.id,
      ruleName: rule.name,
      status: "LOOP_ABORTED",
      hopCount,
      nextHopCount: hopCount,
      matchedConditions: false,
      actionsToRun: [],
      errorMessage: `Chặn vòng lặp tự động hóa: hopCount (${hopCount}) vượt ngưỡng tối đa (${effectiveMaxHops})`,
      durationMs: Math.max(0, Date.now() - startedAt),
    };
  }

  const matched = evaluateAllConditions(rule.conditions, event.payload);
  if (!matched) {
    return {
      ruleId: rule.id,
      ruleName: rule.name,
      status: "SKIPPED",
      hopCount,
      nextHopCount: hopCount,
      matchedConditions: false,
      actionsToRun: [],
      errorMessage: null,
      durationMs: Math.max(0, Date.now() - startedAt),
    };
  }

  return {
    ruleId: rule.id,
    ruleName: rule.name,
    status: "SUCCESS",
    hopCount,
    nextHopCount: hopCount + 1,
    matchedConditions: true,
    actionsToRun: rule.actions,
    errorMessage: null,
    durationMs: Math.max(0, Date.now() - startedAt),
  };
}

function parseStoredConditions(raw: unknown): AutomationCondition[] {
  if (!Array.isArray(raw)) return [];
  const parsed: AutomationCondition[] = [];
  for (const item of raw) {
    const res = AutomationConditionSchema.safeParse(item);
    if (res.success) parsed.push(res.data);
  }
  return parsed;
}

function parseStoredActions(raw: unknown): AutomationAction[] {
  if (!Array.isArray(raw)) return [];
  const parsed: AutomationAction[] = [];
  for (const item of raw) {
    const res = AutomationActionSchema.safeParse(item);
    if (res.success) parsed.push(res.data);
  }
  return parsed;
}

async function applySingleAction(
  action: AutomationAction,
  event: AutomationEventContext
): Promise<AutomationExecutedActionSummary> {
  const cfg = action.config ?? {};
  const isTask = event.entityType === "TASK";

  if (event.dryRun) {
    return {
      type: action.type,
      applied: false,
      detail: `[Dry-Run] Sẽ thực thi ${action.type}`,
    };
  }

  const prisma = await getPrismaClient();

  switch (action.type) {
    case "UPDATE_STATUS": {
      const status = typeof cfg.status === "string" ? cfg.status.trim() : "";
      if (isTask && status) {
        await prisma.task.updateMany({
          where: { id: event.entityId },
          data: { status },
        });
        return { type: action.type, applied: true, detail: `Cập nhật trạng thái → ${status}` };
      }
      return { type: action.type, applied: false, detail: "Bỏ qua: thiếu status hoặc không phải TASK" };
    }

    case "UPDATE_PRIORITY": {
      const priority = typeof cfg.priority === "string" ? cfg.priority.trim() : "";
      if (isTask && priority) {
        await prisma.task.updateMany({
          where: { id: event.entityId },
          data: { priority },
        });
        return { type: action.type, applied: true, detail: `Cập nhật độ ưu tiên → ${priority}` };
      }
      return { type: action.type, applied: false, detail: "Bỏ qua: thiếu priority hoặc không phải TASK" };
    }

    case "ASSIGN_USER": {
      const assigneeId = typeof cfg.assigneeId === "string" ? cfg.assigneeId.trim() : "";
      if (isTask && assigneeId) {
        await prisma.task.updateMany({
          where: { id: event.entityId },
          data: { assigneeId },
        });
        return { type: action.type, applied: true, detail: `Gán người xử lý → ${assigneeId}` };
      }
      return { type: action.type, applied: false, detail: "Bỏ qua: thiếu assigneeId" };
    }

    case "ADD_COMMENT": {
      const body = typeof cfg.body === "string" ? cfg.body.trim() : "";
      if (isTask && body && event.actorUserId) {
        const taskExists = await prisma.task.findUnique({
          where: { id: event.entityId },
          select: { id: true },
        });
        if (taskExists) {
          await prisma.comment.create({
            data: {
              taskId: event.entityId,
              authorId: event.actorUserId,
              body,
            },
          });
          return { type: action.type, applied: true, detail: "Đã thêm bình luận tự động" };
        }
      }
      return { type: action.type, applied: false, detail: "Bỏ qua: không tìm thấy task hoặc actorUserId" };
    }

    case "CREATE_SUBTASK": {
      const title = typeof cfg.title === "string" ? cfg.title.trim() : "";
      if (isTask && title) {
        const taskExists = await prisma.task.findUnique({
          where: { id: event.entityId },
          select: { id: true },
        });
        if (taskExists) {
          await prisma.subtask.create({
            data: {
              taskId: event.entityId,
              title,
            },
          });
          return { type: action.type, applied: true, detail: `Đã tạo subtask: ${title}` };
        }
      }
      return { type: action.type, applied: false, detail: "Bỏ qua: không tìm thấy task hoặc thiếu tiêu đề" };
    }

    case "SEND_NOTIFICATION": {
      const title =
        typeof cfg.title === "string" && cfg.title.trim()
          ? cfg.title.trim()
          : "Thông báo tự động hóa KZTEK";
      const message =
        typeof cfg.message === "string" && cfg.message.trim()
          ? cfg.message.trim()
          : `Quy tắc tự động hóa vừa kích hoạt trên ${event.entityType} #${event.entityId}`;
      const targetUserId =
        typeof cfg.userId === "string" && cfg.userId.trim()
          ? cfg.userId.trim()
          : event.actorUserId;
      if (targetUserId) {
        await prisma.notification.create({
          data: {
            userId: targetUserId,
            actorId: event.actorUserId ?? null,
            type: "STATUS_CHANGED",
            title,
            message,
          },
        });
        return { type: action.type, applied: true, detail: `Đã gửi thông báo tới ${targetUserId}` };
      }
      return { type: action.type, applied: false, detail: "Bỏ qua: thiếu người nhận thông báo" };
    }

    case "EMIT_WEBHOOK": {
      const channel = typeof cfg.channel === "string" ? cfg.channel : "internal";
      const evt = typeof cfg.event === "string" ? cfg.event : event.triggerEvent;
      return {
        type: action.type,
        applied: true,
        detail: `Đã ghi nhận phát sự kiện webhook ${channel}:${evt} (hop=${(event.hopCount ?? 0) + 1})`,
      };
    }

    default:
      return { type: action.type, applied: false, detail: "Hành động không được hỗ trợ" };
  }
}

/**
 * Thực thi các AutomationRule phù hợp trong CSDL và ghi vết đầy đủ vào AutomationExecutionLog.
 */
export async function executeAutomationRulesForEvent(
  event: AutomationEventContext & { ruleId?: string }
): Promise<AutomationExecutionSummary[]> {
  const prisma = await getPrismaClient();
  const whereClause: Prisma.AutomationRuleWhereInput = {
    triggerType: event.triggerEvent,
    ...(event.ruleId
      ? { id: event.ruleId }
      : {
          isActive: true,
          ...(event.projectId
            ? { OR: [{ projectId: event.projectId }, { projectId: null }] }
            : {}),
        }),
  };

  const rules = await prisma.automationRule.findMany({
    where: whereClause,
    orderBy: { createdAt: "asc" },
  });

  const summaries: AutomationExecutionSummary[] = [];

  for (const dbRule of rules) {
    const startedAt = Date.now();
    const def: AutomationRuleDefinition = {
      id: dbRule.id,
      projectId: dbRule.projectId,
      name: dbRule.name,
      triggerType: dbRule.triggerType,
      conditions: parseStoredConditions(dbRule.conditionsJson),
      actions: parseStoredActions(dbRule.actionsJson),
      isActive: dbRule.isActive,
      maxHops: dbRule.maxHops,
    };

    const evalResult = evaluateRulePure(def, event);
    let finalStatus: AutomationExecutionStatus = evalResult.status;
    let errorMessage = evalResult.errorMessage;
    const actionsRun: AutomationExecutedActionSummary[] = [];

    if (evalResult.status === "SUCCESS") {
      try {
        for (const action of evalResult.actionsToRun) {
          const outcome = await applySingleAction(action, event);
          actionsRun.push(outcome);
        }
      } catch (err) {
        finalStatus = "FAILED";
        errorMessage =
          err instanceof Error ? err.message : "Lỗi thực thi hành động tự động hóa";
      }
    }

    const durationMs = Math.max(0, Date.now() - startedAt);
    const createdLog = await prisma.automationExecutionLog.create({
      data: {
        ruleId: dbRule.id,
        projectId: event.projectId ?? dbRule.projectId ?? null,
        triggerEvent: event.triggerEvent,
        entityType: event.entityType,
        entityId: event.entityId,
        hopCount: evalResult.hopCount,
        status: finalStatus,
        actionsRun: actionsRun as unknown as Prisma.InputJsonValue,
        errorMessage,
        durationMs,
      },
      select: { id: true },
    });

    if (finalStatus === "SUCCESS" && !event.dryRun) {
      await prisma.automationRule.update({
        where: { id: dbRule.id },
        data: {
          executionCount: { increment: 1 },
          lastExecutedAt: new Date(),
        },
      });
    }

    summaries.push({
      ruleId: dbRule.id,
      ruleName: dbRule.name,
      logId: createdLog.id,
      status: finalStatus,
      hopCount: evalResult.hopCount,
      nextHopCount: evalResult.nextHopCount,
      actionsRun,
      errorMessage,
      durationMs,
    });
  }

  return summaries;
}
