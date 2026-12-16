import { prisma } from "@/lib/prisma";
import { getGithubConfig, isGithubApiReady } from "@/lib/github/config";
import { dispatchGithubEvent } from "@/lib/github/events";
import { syncAllRepositories } from "@/lib/github/sync";
import { cleanupQuickStartTokens } from "@/lib/github/quick-start";

/**
 * Worker GitHub (chạy trong tiến trình Next, đặt hẹn giờ ở src/instrumentation.ts):
 *  - Xử lý webhook đã lưu (PENDING / FAILED tới hạn thử lại), tối đa MAX_ATTEMPTS lần, backoff 2^n phút.
 *  - Đồng bộ bù qua REST API mỗi SYNC_INTERVAL.
 *  - Xóa nhật ký webhook cũ hơn RETENTION_DAYS.
 * Giả định chạy 1 instance (như nhắc việc quá hạn KZ-Messtie); claim bằng updateMany có điều kiện nên chạy chồng vẫn an toàn.
 */

const MAX_ATTEMPTS = 5;
const BATCH = 20;
const STUCK_MS = 10 * 60_000;
const SYNC_INTERVAL_MS = 15 * 60_000;
const CLEANUP_INTERVAL_MS = 24 * 3_600_000;
const RETENTION_DAYS = 30;

const g = globalThis as unknown as {
  __githubWorkerRunning?: boolean;
  __githubLastSync?: number;
  __githubLastCleanup?: number;
};

export async function processPendingDeliveries(): Promise<number> {
  if (g.__githubWorkerRunning) return 0;
  g.__githubWorkerRunning = true;
  let processed = 0;
  try {
    // Bản ghi kẹt PROCESSING (server tắt giữa chừng) → trả về hàng chờ
    await prisma.githubWebhookDelivery.updateMany({
      where: { status: "PROCESSING", nextAttemptAt: { lt: new Date(Date.now() - STUCK_MS) } },
      data: { status: "FAILED", error: "Bị gián đoạn khi đang xử lý" },
    });

    for (;;) {
      const batch = await prisma.githubWebhookDelivery.findMany({
        where: { status: { in: ["PENDING", "FAILED"] }, attempts: { lt: MAX_ATTEMPTS }, nextAttemptAt: { lte: new Date() } },
        orderBy: { receivedAt: "asc" },
        take: BATCH,
        select: { id: true, event: true, attempts: true },
      });
      if (batch.length === 0) break;

      for (const d of batch) {
        const claimed = await prisma.githubWebhookDelivery.updateMany({
          where: { id: d.id, status: { in: ["PENDING", "FAILED"] } },
          data: { status: "PROCESSING", attempts: { increment: 1 }, nextAttemptAt: new Date() },
        });
        if (claimed.count === 0) continue;
        await processOne(d.id, d.event, d.attempts + 1);
        processed++;
      }
    }
  } finally {
    g.__githubWorkerRunning = false;
  }
  return processed;
}

async function processOne(id: string, event: string, attempt: number) {
  try {
    const row = await prisma.githubWebhookDelivery.findUnique({ where: { id }, select: { payload: true } });
    if (!row?.payload) throw new Error("Thiếu payload");
    const status = await dispatchGithubEvent(event, JSON.parse(row.payload));
    await prisma.githubWebhookDelivery.update({
      where: { id },
      data: { status, error: null, processedAt: new Date() },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[GitHub] Xử lý webhook ${event} (${id}) lỗi lần ${attempt}:`, message);
    await prisma.githubWebhookDelivery.update({
      where: { id },
      data: {
        status: "FAILED",
        error: message.slice(0, 2000),
        nextAttemptAt: new Date(Date.now() + 2 ** attempt * 60_000),
      },
    });
  }
}

export async function cleanupOldDeliveries() {
  await prisma.githubWebhookDelivery.deleteMany({
    where: { receivedAt: { lt: new Date(Date.now() - RETENTION_DAYS * 86_400_000) } },
  });
}

/** Gọi mỗi phút từ instrumentation.ts. Không throw. */
export async function runGithubJobs() {
  try {
    const cfg = await getGithubConfig();
    if (!cfg.enabled) return;
    await processPendingDeliveries();

    const now = Date.now();
    if (isGithubApiReady(cfg) && now - (g.__githubLastSync ?? 0) >= SYNC_INTERVAL_MS) {
      g.__githubLastSync = now;
      const r = await syncAllRepositories();
      if (r.failed) console.warn(`[GitHub] Đồng bộ bù: ${r.ok} repo OK, ${r.failed} repo lỗi`);
    }
    if (now - (g.__githubLastCleanup ?? 0) >= CLEANUP_INTERVAL_MS) {
      g.__githubLastCleanup = now;
      await cleanupOldDeliveries();
      await cleanupQuickStartTokens();
    }
  } catch (err) {
    console.error("[GitHub] Lỗi job nền:", err);
  }
}
