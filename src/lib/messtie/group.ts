import { prisma } from "@/lib/prisma";
import { getAppBaseUrl } from "@/lib/system-config";
import { priorityMeta, projectStatusMeta, statusMeta } from "@/lib/constants";
import { getMesstieConfig, isMesstieReady, type AdminGroupEventKey } from "@/lib/messtie/config";
import { messtieSend, MesstieError } from "@/lib/messtie/client";
import type { MesstieDirectResult } from "@/lib/messtie/notify";

/**
 * Gửi tin vào NHÓM Zalo quản trị (tên nhóm cấu hình trong Cài đặt → KZ-Messtie), INTEGRATION.md §7.3.
 * - Lần đầu gửi theo `groupName`, thành công thì cache threadId nhóm; các lần sau gửi theo threadId (không phụ thuộc tên).
 * - Lỗi 403/404/409 (cấu hình sai) bị KZ-Messtie tính vào ngưỡng tự khóa client → tạm ngừng gửi tự động
 *   cho tới khi admin lưu lại tên nhóm hoặc gửi thử thành công, tránh mỗi task mới lại thêm một lỗi.
 */

export type AdminGroupEvent =
  | { kind: "TASK_CREATED"; taskId: string; actorId: string }
  | { kind: "TASK_STATUS"; changes: { taskId: string; oldStatus: string; newStatus: string }[]; actorId: string }
  | { kind: "PROJECT_CREATED"; projectId: string; actorId: string }
  | { kind: "PROJECT_STATUS"; projectId: string; oldStatus: string; newStatus: string; actorId: string }
  | { kind: "SPRINT_CREATED"; sprintId: string; actorId: string };

const EVENT_FLAG: Record<AdminGroupEvent["kind"], AdminGroupEventKey> = {
  TASK_CREATED: "onTaskCreate",
  TASK_STATUS: "onTaskStatus",
  PROJECT_CREATED: "onProjectCreate",
  PROJECT_STATUS: "onProjectStatus",
  SPRINT_CREATED: "onSprintCreate",
};

const MAX_LINES = 10;
const g = globalThis as unknown as { __messtieGroupBlocked?: { name: string; reason: string } };

/** Gọi khi admin lưu cấu hình nhóm: cho phép gửi tự động lại. */
export function resetAdminGroupBlock() {
  g.__messtieGroupBlocked = undefined;
}

export function getAdminGroupBlock() {
  return g.__messtieGroupBlocked ?? null;
}

/** Bộ lọc nhanh (không truy vấn chi tiết) để bên gọi bỏ qua sớm khi loại sự kiện đang tắt. */
export async function isAdminGroupEventEnabled(kind: AdminGroupEvent["kind"]): Promise<boolean> {
  const cfg = await getMesstieConfig();
  return isMesstieReady(cfg) && !!cfg.adminGroup.name && cfg.adminGroup[EVENT_FLAG[kind]];
}

/** Xử lý một sự kiện: kiểm tra công tắc → dựng nội dung → gửi vào nhóm. Không throw. */
export async function notifyAdminGroup(ev: AdminGroupEvent): Promise<void> {
  try {
    if (!(await isAdminGroupEventEnabled(ev.kind))) return;
    const blocked = getAdminGroupBlock();
    const cfg = await getMesstieConfig();
    if (blocked && blocked.name === cfg.adminGroup.name) {
      console.log(`[Messtie] Bỏ qua tin nhóm ${ev.kind}: lần gửi trước bị từ chối (${blocked.reason}). Lưu lại cấu hình nhóm để thử lại.`);
      return;
    }
    const text = await buildText(ev);
    if (!text) return;
    await sendToAdminGroup(`GROUP_${ev.kind}`, text);
  } catch (err) {
    console.error("[Messtie] Lỗi không mong đợi trong notifyAdminGroup:", err);
  }
}

/** Gửi một tin vào nhóm quản trị (dùng cho cả gửi thử). Ghi ZaloMessageLog, không throw. */
export async function sendToAdminGroup(type: string, text: string): Promise<MesstieDirectResult & { groupName?: string }> {
  try {
    const cfg = await getMesstieConfig();
    if (!isMesstieReady(cfg)) return { ok: false, error: "Chưa bật/cấu hình đủ KZ-Messtie" };
    const name = cfg.adminGroup.name;
    if (!name) return { ok: false, error: "Chưa nhập tên nhóm quản trị" };

    const s = await prisma.systemSetting.findUnique({
      where: { id: "default" },
      select: { messtieAdminGroupThreadId: true, messtieAdminGroupThreadName: true },
    });
    const cachedThreadId = s?.messtieAdminGroupThreadName === name ? s.messtieAdminGroupThreadId : null;

    const log = await prisma.zaloMessageLog.create({
      data: { userId: null, zaloUserId: cachedThreadId, channel: "MESSTIE", notificationType: type, content: text, status: "PENDING" },
    });

    try {
      const res = await messtieSend(cachedThreadId ? { groupThreadId: cachedThreadId } : { groupName: name }, text);
      const threadId = res.threadId ?? cachedThreadId;
      await prisma.zaloMessageLog.update({
        where: { id: log.id },
        data: { zaloUserId: threadId, providerMsgId: res.id != null ? String(res.id) : null },
      });
      if (threadId && threadId !== cachedThreadId) {
        await prisma.systemSetting.update({
          where: { id: "default" },
          data: { messtieAdminGroupThreadId: threadId, messtieAdminGroupThreadName: name },
        }).catch((e) => console.error("[Messtie] Không cache được threadId nhóm:", e));
      }
      resetAdminGroupBlock();
      return { ok: true, groupName: res.groupName ?? name };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[Messtie] Gửi vào nhóm "${name}" thất bại:`, message);
      await prisma.zaloMessageLog.update({ where: { id: log.id }, data: { status: "FAILED", errorMessage: message } });
      const status = err instanceof MesstieError ? err.status : undefined;
      if (status === 403 || status === 404 || status === 409) {
        // threadId cũ không còn dùng được (bot rời nhóm / mất quyền) → lần sau tra lại theo tên
        if (cachedThreadId) {
          await prisma.systemSetting.update({
            where: { id: "default" },
            data: { messtieAdminGroupThreadId: null, messtieAdminGroupThreadName: null },
          }).catch(() => {});
        }
        g.__messtieGroupBlocked = { name, reason: `HTTP ${status}` };
      }
      return { ok: false, error: message };
    }
  } catch (err) {
    console.error("[Messtie] Lỗi không mong đợi trong sendToAdminGroup:", err);
    return { ok: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}

// ==========================================
// Dựng nội dung tin (văn bản thuần cho Zalo)
// ==========================================

// Hạn chót / ngày sprint lưu 00:00 UTC (chỉ có ngày) → đọc theo UTC để không lệch ngày
const fmtDate = (d: Date | null | undefined) =>
  d ? d.toLocaleDateString("vi-VN", { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric" }) : null;

async function actorName(id: string) {
  return (await prisma.user.findUnique({ where: { id }, select: { name: true } }))?.name ?? "Hệ thống";
}

async function buildText(ev: AdminGroupEvent): Promise<string | null> {
  const base = getAppBaseUrl();
  const lines = (...xs: (string | null | false | undefined)[]) => xs.filter(Boolean).join("\n");

  switch (ev.kind) {
    case "TASK_CREATED": {
      const t = await prisma.task.findUnique({
        where: { id: ev.taskId },
        select: {
          number: true, title: true, priority: true, dueDate: true, status: true,
          project: { select: { id: true, key: true, name: true } },
          assignee: { select: { name: true } },
          creator: { select: { name: true } },
        },
      });
      if (!t) return null;
      return lines(
        `🆕 TASK MỚI: ${t.project.key}-${t.number} ${t.title}`,
        `Dự án: ${t.project.name} (${t.project.key})`,
        `Người tạo: ${t.creator?.name ?? (await actorName(ev.actorId))}`,
        `Giao cho: ${t.assignee?.name ?? "Chưa giao"}`,
        `Ưu tiên: ${priorityMeta(t.priority).label} · Trạng thái: ${statusMeta(t.status).label}`,
        fmtDate(t.dueDate) && `Hạn chót: ${fmtDate(t.dueDate)}`,
        `${base}/board?projects=${t.project.id}&taskId=${ev.taskId}`
      );
    }

    case "TASK_STATUS": {
      if (ev.changes.length === 0) return null;
      const tasks = await prisma.task.findMany({
        where: { id: { in: ev.changes.map((c) => c.taskId) } },
        select: { id: true, number: true, title: true, project: { select: { id: true, key: true, name: true } } },
        orderBy: [{ projectId: "asc" }, { number: "asc" }],
      });
      if (tasks.length === 0) return null;
      const byId = new Map(ev.changes.map((c) => [c.taskId, c]));
      const actor = await actorName(ev.actorId);
      const arrow = (c: { oldStatus: string; newStatus: string }) => `${statusMeta(c.oldStatus).label} → ${statusMeta(c.newStatus).label}`;

      if (tasks.length === 1) {
        const t = tasks[0];
        return lines(
          `🔄 ĐỔI TRẠNG THÁI TASK: ${t.project.key}-${t.number} ${t.title}`,
          `Dự án: ${t.project.name} (${t.project.key})`,
          `Trạng thái: ${arrow(byId.get(t.id)!)}`,
          `Người thực hiện: ${actor}`,
          `${base}/board?projects=${t.project.id}&taskId=${t.id}`
        );
      }
      const projectIds = [...new Set(tasks.map((t) => t.project.id))];
      const shown = tasks.slice(0, MAX_LINES).map((t) => `• ${t.project.key}-${t.number} ${t.title} (${arrow(byId.get(t.id)!)})`);
      return lines(
        `🔄 ĐỔI TRẠNG THÁI ${tasks.length} TASK`,
        `Người thực hiện: ${actor}`,
        ...shown,
        tasks.length > MAX_LINES && `… và ${tasks.length - MAX_LINES} task khác`,
        `${base}/board?projects=${projectIds.join(",")}&view=list`
      );
    }

    case "PROJECT_CREATED": {
      const p = await prisma.project.findUnique({
        where: { id: ev.projectId },
        select: { id: true, key: true, name: true, status: true, description: true, owner: { select: { name: true } }, _count: { select: { members: true } } },
      });
      if (!p) return null;
      const desc = p.description?.trim();
      return lines(
        `📁 DỰ ÁN MỚI: ${p.name} (${p.key})`,
        `Chủ dự án: ${p.owner?.name ?? (await actorName(ev.actorId))}`,
        `Trạng thái: ${projectStatusMeta(p.status).label} · Thành viên: ${p._count.members}`,
        desc && `Mô tả: ${desc.length > 200 ? `${desc.slice(0, 200)}…` : desc}`,
        `${base}/dashboard?projectId=${p.id}`
      );
    }

    case "PROJECT_STATUS": {
      const p = await prisma.project.findUnique({ where: { id: ev.projectId }, select: { id: true, key: true, name: true } });
      if (!p) return null;
      return lines(
        `📊 ĐỔI TRẠNG THÁI DỰ ÁN: ${p.name} (${p.key})`,
        `Trạng thái: ${projectStatusMeta(ev.oldStatus).label} → ${projectStatusMeta(ev.newStatus).label}`,
        `Người thực hiện: ${await actorName(ev.actorId)}`,
        `${base}/dashboard?projectId=${p.id}`
      );
    }

    case "SPRINT_CREATED": {
      const s = await prisma.sprint.findUnique({
        where: { id: ev.sprintId },
        select: { name: true, goal: true, startDate: true, endDate: true, project: { select: { id: true, key: true, name: true } } },
      });
      if (!s) return null;
      const range = s.startDate || s.endDate ? `Thời gian: ${fmtDate(s.startDate) ?? "?"} – ${fmtDate(s.endDate) ?? "?"}` : null;
      return lines(
        `🏃 SPRINT MỚI: ${s.name}`,
        `Dự án: ${s.project.name} (${s.project.key})`,
        range,
        s.goal?.trim() && `Mục tiêu: ${s.goal.trim()}`,
        `Người tạo: ${await actorName(ev.actorId)}`,
        `${base}/sprints?projectId=${s.project.id}`
      );
    }
  }
}
