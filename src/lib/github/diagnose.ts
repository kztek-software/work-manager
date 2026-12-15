import type { GithubConfig } from "@/lib/github/config";
import type { InstallationInfo } from "@/lib/github/auth";

export type CheckLevel = "ok" | "warn" | "error";
export type ConnectionCheck = { key: string; level: CheckLevel; label: string; detail: string };

const RANK: Record<string, number> = { none: 0, read: 1, write: 2, admin: 3 };
const has = (perms: Record<string, string>, name: string, need: "read" | "write") => (RANK[perms[name] ?? "none"] ?? 0) >= RANK[need];

const REQUIRED_EVENTS: { event: string; label: string; impact: string }[] = [
  { event: "push", label: "Push", impact: "branch/commit mới chỉ được nhận qua đồng bộ 15 phút, không có thông báo tức thì" },
  { event: "pull_request", label: "Pull request", impact: "PR mở/merge chỉ được nhận qua đồng bộ" },
  { event: "pull_request_review", label: "Pull request review", impact: "không ghi nhận trạng thái review của PR" },
];

/**
 * Đánh giá cấu hình GitHub App — hàm thuần (không gọi mạng/DB) để dễ test.
 * error = tính năng lõi không chạy; warn = chạy được nhưng thiếu một phần.
 */
export function evaluateGithubSetup(
  cfg: Pick<GithubConfig, "webhookSecret" | "clientId" | "clientSecret" | "org">,
  info: InstallationInfo,
  extra: { repoCount: number; linkedRepos: number },
): ConnectionCheck[] {
  const checks: ConnectionCheck[] = [];
  const pendingApproval = (name: string, need: "read" | "write") =>
    !has(info.permissions, name, need) && has(info.appPermissions, name, need);
  const approveHint = " — App đã khai báo nhưng Owner của organization CHƯA DUYỆT: Organization → Settings → GitHub Apps → App → Review request.";

  checks.push({
    key: "installation",
    level: extra.repoCount > 0 ? "ok" : "error",
    label: "Cài App cho organization",
    detail: extra.repoCount > 0
      ? `Đã cài cho ${cfg.org}, được cấp quyền ${extra.repoCount} repository${info.repositorySelection === "all" ? " (tất cả)" : ""}`
      : "App chưa được cấp quyền repository nào — vào cấu hình installation và chọn repository.",
  });

  // Contents: read để đọc branch/commit, write để tạo branch từ link "Bắt đầu làm"
  const cWrite = has(info.permissions, "contents", "write");
  const cRead = has(info.permissions, "contents", "read");
  checks.push({
    key: "contents",
    level: cWrite ? "ok" : cRead ? "warn" : "error",
    label: "Quyền Contents: Read & write",
    detail: cWrite
      ? "Đọc được branch/commit và tạo được branch từ link \"Bắt đầu làm\""
      : (cRead
          ? "Chỉ có quyền đọc — đồng bộ chạy được nhưng nút \"Bắt đầu làm & tạo branch\" sẽ lỗi"
          : "Thiếu quyền — không đọc được branch/commit, không tạo được branch")
        + (pendingApproval("contents", "write") ? approveHint : ""),
  });

  const pr = has(info.permissions, "pull_requests", "read");
  checks.push({
    key: "pull_requests",
    level: pr ? "ok" : "error",
    label: "Quyền Pull requests: Read",
    detail: pr ? "Đọc được PR và review" : "Thiếu quyền — không theo dõi được PR" + (pendingApproval("pull_requests", "read") ? approveHint : ""),
  });

  for (const e of REQUIRED_EVENTS) {
    const on = info.events.includes(e.event);
    const declaredOnly = !on && info.appEvents.includes(e.event);
    checks.push({
      key: `event:${e.event}`,
      level: on ? "ok" : "warn",
      label: `Sự kiện ${e.label}`,
      detail: on ? "Đã đăng ký" : `Chưa đăng ký — ${e.impact}` + (declaredOnly ? approveHint : ". Bật trong GitHub App → Permissions & events → Subscribe to events."),
    });
  }

  checks.push({
    key: "webhook_secret",
    level: cfg.webhookSecret ? "ok" : "warn",
    label: "Webhook secret",
    detail: cfg.webhookSecret ? "Đã nhập" : "Chưa nhập — webhook từ GitHub sẽ bị từ chối, chỉ còn đồng bộ định kỳ",
  });

  checks.push({
    key: "oauth",
    level: cfg.clientId && cfg.clientSecret ? "ok" : "warn",
    label: "Client ID / Client secret (liên kết tài khoản)",
    detail: cfg.clientId && cfg.clientSecret
      ? "Người dùng tự liên kết được tài khoản GitHub"
      : "Chưa nhập — người dùng không tự liên kết được, quản trị phải nhập GitHub username trong trang Người dùng",
  });

  checks.push({
    key: "linked_repos",
    level: extra.linkedRepos > 0 ? "ok" : "warn",
    label: "Repository đã gắn dự án",
    detail: extra.linkedRepos > 0
      ? `${extra.linkedRepos} repository đang được theo dõi`
      : "Chưa gắn repository nào — vào Tất cả dự án → icon branch của dự án để gắn",
  });

  return checks;
}

export function summarizeChecks(checks: ConnectionCheck[]): { ok: boolean; message: string } {
  const errors = checks.filter((c) => c.level === "error").length;
  const warns = checks.filter((c) => c.level === "warn").length;
  if (errors) return { ok: false, message: `Có ${errors} lỗi cần xử lý${warns ? ` và ${warns} cảnh báo` : ""}` };
  if (warns) return { ok: true, message: `Đã kết nối — còn ${warns} cảnh báo` };
  return { ok: true, message: "Đã kết nối, cấu hình đầy đủ" };
}
