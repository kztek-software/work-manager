/**
 * Phần chỉ chạy ở runtime Node — được nạp từ instrumentation.ts khi NEXT_RUNTIME === "nodejs".
 * Tách file riêng để webpack không gói prisma/pg (cần fs, net…) vào bundle edge.
 */
export function registerNodeTimers() {
  const g = globalThis as unknown as { __overdueTimer?: NodeJS.Timeout };
  if (g.__overdueTimer) return;

  const tick = async () => {
    try {
      const { runOverdueReminders } = await import("@/lib/messtie/overdue");
      await runOverdueReminders();
    } catch (err) {
      console.error("[Messtie] Lỗi nhắc việc quá hạn:", err);
    }
  };
  g.__overdueTimer = setInterval(tick, 10 * 60_000); // kiểm tra mỗi 10 phút; chỉ chạy khi tới giờ cấu hình và chưa chạy hôm nay
  g.__overdueTimer.unref?.();
  setTimeout(tick, 60_000).unref?.();

  // GitHub: xử lý webhook tồn / thử lại, đồng bộ bù 15 phút, dọn nhật ký cũ. Tự bỏ qua khi tích hợp đang tắt.
  const gh = globalThis as unknown as { __githubTimer?: NodeJS.Timeout };
  if (!gh.__githubTimer) {
    const githubTick = async () => {
      const { runGithubJobs } = await import("@/lib/github/worker");
      await runGithubJobs();
    };
    gh.__githubTimer = setInterval(githubTick, 60_000);
    gh.__githubTimer.unref?.();
  }
}
