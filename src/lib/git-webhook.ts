import crypto from "node:crypto";

export type GitProvider = "github" | "gitlab";

export interface ExtractedTaskKey {
  projectKey: string;
  taskNumber: number;
  fullKey: string;
}

export interface ParsedGitPrMergedEvent {
  isMergedPr: boolean;
  prNumber?: number;
  prTitle?: string;
  prUrl?: string;
  author?: string;
  closingTasks: ExtractedTaskKey[];
}

const CLOSING_TASK_REGEX = /(?:Closes|Fixes|Resolves)\s+#?([A-Z][A-Z0-9]+)-(\d+)/gi;
const GIT_DELIVERY_REPLAY_TTL_MS = 24 * 60 * 60 * 1000;
const GIT_DELIVERY_REPLAY_MAX_ENTRIES = 10_000;
const gitDeliveryReplayCache = new Map<string, number>();

/**
 * TL-FIX-G2-03: Chống Replay Attack cho Git PR Webhook theo delivery ID (`X-GitHub-Delivery` / `X-Gitlab-Event-UUID`).
 * Phải gọi SAU khi xác thực HMAC/Token để chống đầu độc bộ đệm từ request chưa xác thực.
 */
export function checkGitWebhookDeliveryReplay(
  provider: GitProvider,
  deliveryId: string | null | undefined,
  nowMs = Date.now()
): { ok: true } | { ok: false; code: "REPLAY_DUPLICATE"; error: string } {
  const normalized = deliveryId?.trim();
  if (!normalized) return { ok: true };

  // Dọn các bản ghi hết hạn trước khi kiểm tra
  for (const [key, exp] of gitDeliveryReplayCache.entries()) {
    if (exp <= nowMs) gitDeliveryReplayCache.delete(key);
  }

  const cacheKey = `${provider}:${normalized}`;
  const existingExp = gitDeliveryReplayCache.get(cacheKey);
  if (existingExp && existingExp > nowMs) {
    return {
      ok: false,
      code: "REPLAY_DUPLICATE",
      error: "Sự kiện Git Webhook này đã được xử lý trước đó (Replay bị chặn)",
    };
  }

  if (gitDeliveryReplayCache.size >= GIT_DELIVERY_REPLAY_MAX_ENTRIES) {
    const oldestKey = gitDeliveryReplayCache.keys().next().value;
    if (oldestKey) gitDeliveryReplayCache.delete(oldestKey);
  }

  gitDeliveryReplayCache.set(cacheKey, nowMs + GIT_DELIVERY_REPLAY_TTL_MS);
  return { ok: true };
}

export function clearGitWebhookDeliveryReplayCache(): void {
  gitDeliveryReplayCache.clear();
}

/**
 * Phân giải GIT_WEBHOOK_SECRET theo nguyên tắc Fail-Closed ở môi trường Production (HTTP 403).
 */
export function resolveGitWebhookSecret(
  env: Record<string, string | undefined> = process.env
):
  | { ok: true; secret: string }
  | { ok: false; status: 403; code: "WEBHOOK_SECRET_NOT_CONFIGURED"; error: string } {
  const secret = env.GIT_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return {
      ok: false,
      status: 403,
      code: "WEBHOOK_SECRET_NOT_CONFIGURED",
      error: "GIT_WEBHOOK_SECRET chưa được cấu hình (Fail-Closed 403)",
    };
  }
  return { ok: true, secret };
}

/**
 * Xác thực chữ ký HMAC-SHA256 của GitHub (`X-Hub-Signature-256: sha256=...`) bằng `crypto.timingSafeEqual`.
 */
export function verifyGitHubHmacSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  secret: string
): boolean {
  if (!signatureHeader || !secret) return false;
  const trimmed = signatureHeader.trim();
  if (!trimmed.startsWith("sha256=")) return false;

  const providedHex = trimmed.slice("sha256=".length);
  if (!/^[a-fA-F0-9]{64}$/.test(providedHex)) return false;

  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  const providedBuf = Buffer.from(providedHex, "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (providedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

/**
 * Xác thực token của GitLab (`X-Gitlab-Token`) bằng `crypto.timingSafeEqual`.
 */
export function verifyGitLabWebhookToken(
  tokenHeader: string | null | undefined,
  secret: string
): boolean {
  if (!tokenHeader || !secret) return false;
  const a = Buffer.from(tokenHeader.trim(), "utf8");
  const b = Buffer.from(secret.trim(), "utf8");
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Quét cú pháp `[Closes KZ-101]`, `Fixes PROJ-42`, `Resolves APP-9` từ tiêu đề & mô tả PR/MR.
 */
export function extractClosingTaskKeys(text: string): ExtractedTaskKey[] {
  if (!text) return [];
  const seen = new Set<string>();
  const results: ExtractedTaskKey[] = [];

  for (const match of text.matchAll(CLOSING_TASK_REGEX)) {
    const projectKey = (match[1] || "").toUpperCase();
    const taskNumber = Number.parseInt(match[2] || "", 10);
    if (!projectKey || !Number.isInteger(taskNumber) || taskNumber <= 0) continue;

    const fullKey = `${projectKey}-${taskNumber}`;
    if (seen.has(fullKey)) continue;
    seen.add(fullKey);
    results.push({ projectKey, taskNumber, fullKey });
  }

  return results;
}

/**
 * Phân tích payload Webhook GitHub Pull Request hoặc GitLab Merge Request đã `merged`.
 */
export function parseGitPrMergedPayload(
  provider: GitProvider,
  payload: unknown
): ParsedGitPrMergedEvent {
  if (!payload || typeof payload !== "object") {
    return { isMergedPr: false, closingTasks: [] };
  }

  const record = payload as Record<string, unknown>;

  if (provider === "github") {
    const action = String(record.action ?? "").toLowerCase();
    const pr = record.pull_request as Record<string, unknown> | undefined;
    if (action !== "closed" || !pr || pr.merged !== true) {
      return { isMergedPr: false, closingTasks: [] };
    }

    const title = String(pr.title ?? "");
    const body = String(pr.body ?? "");
    const combined = `${title}\n${body}`;
    const mergedBy = pr.merged_by as Record<string, unknown> | undefined;
    const user = pr.user as Record<string, unknown> | undefined;

    return {
      isMergedPr: true,
      prNumber: typeof pr.number === "number" ? pr.number : undefined,
      prTitle: title,
      prUrl: typeof pr.html_url === "string" ? pr.html_url : undefined,
      author: String(mergedBy?.login ?? user?.login ?? "github-bot"),
      closingTasks: extractClosingTaskKeys(combined),
    };
  }

  // GitLab Merge Request Hook
  const objectKind = String(record.object_kind ?? "").toLowerCase();
  const attrs = record.object_attributes as Record<string, unknown> | undefined;
  const state = String(attrs?.state ?? "").toLowerCase();
  const action = String(attrs?.action ?? "").toLowerCase();

  if (objectKind !== "merge_request" || (state !== "merged" && action !== "merge")) {
    return { isMergedPr: false, closingTasks: [] };
  }

  const title = String(attrs?.title ?? "");
  const description = String(attrs?.description ?? "");
  const combined = `${title}\n${description}`;
  const user = record.user as Record<string, unknown> | undefined;

  return {
    isMergedPr: true,
    prNumber: typeof attrs?.iid === "number" ? attrs.iid : undefined,
    prTitle: title,
    prUrl: typeof attrs?.url === "string" ? attrs.url : undefined,
    author: String(user?.username ?? user?.name ?? "gitlab-bot"),
    closingTasks: extractClosingTaskKeys(combined),
  };
}

export interface ProcessGitWebhookResult {
  processed: boolean;
  provider: GitProvider;
  prNumber?: number;
  closedTaskKeys: string[];
  syncedTicketIds: string[];
  elapsedMs: number;
}

/**
 * Thực thi đóng tự động các Task khớp `[Closes KEY-NUM]` trên PR merged (< 3s, US-011),
 * kích hoạt đồng bộ `Ticket ↔ Task` (PLAN-05) và phát sự kiện SSE.
 */
export async function processGitPrMergedEvent(
  provider: GitProvider,
  payload: unknown
): Promise<ProcessGitWebhookResult> {
  const startedAt = Date.now();
  const parsed = parseGitPrMergedPayload(provider, payload);

  if (!parsed.isMergedPr || parsed.closingTasks.length === 0) {
    return {
      processed: false,
      provider,
      prNumber: parsed.prNumber,
      closedTaskKeys: [],
      syncedTicketIds: [],
      elapsedMs: Date.now() - startedAt,
    };
  }

  const [{ prisma }, { publish }, { syncTicketFromTaskChange }] = await Promise.all([
    import("@/lib/prisma"),
    import("@/lib/bus"),
    import("@/lib/ticket-task-sync"),
  ]);

  const closedTaskKeys: string[] = [];
  const syncedTicketIds: string[] = [];
  const now = new Date();

  for (const ref of parsed.closingTasks) {
    const project = await prisma.project.findFirst({
      where: { key: ref.projectKey },
      select: { id: true, key: true },
    });
    if (!project) continue;

    const task = await prisma.task.findFirst({
      where: { projectId: project.id, number: ref.taskNumber },
      select: { id: true, status: true, creatorId: true, projectId: true },
    });
    if (!task) continue;
    if (task.status === "DONE" || task.status === "CANCELLED") continue;

    await prisma.$transaction(async (tx) => {
      await tx.task.update({
        where: { id: task.id },
        data: {
          status: "DONE",
          completedAt: now,
        },
      });

      await tx.activity.create({
        data: {
          taskId: task.id,
          actorId: task.creatorId,
          action: "STATUS_CHANGED",
          detail: `[Git ${provider.toUpperCase()} PR #${parsed.prNumber ?? "?"} merged bởi ${parsed.author}] Tự động đóng công việc ${ref.fullKey} → DONE${parsed.prUrl ? ` (${parsed.prUrl})` : ""}.`,
        },
      });
    });

    closedTaskKeys.push(ref.fullKey);

    publish(project.id, {
      type: "TASK_CHANGED",
      taskId: task.id,
      actorId: task.creatorId,
    });

    const syncRes = await syncTicketFromTaskChange({
      taskId: task.id,
      projectId: project.id,
      nextStatus: "DONE",
      actorId: task.creatorId,
      actorName: `Git ${provider.toUpperCase()} Bot`,
      syncOrigin: "TASK",
    });

    if (syncRes.synced && syncRes.ticketId) {
      syncedTicketIds.push(syncRes.ticketId);
    }
  }

  return {
    processed: true,
    provider,
    prNumber: parsed.prNumber,
    closedTaskKeys,
    syncedTicketIds,
    elapsedMs: Date.now() - startedAt,
  };
}
