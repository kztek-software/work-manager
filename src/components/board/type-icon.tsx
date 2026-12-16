import { Check, Bookmark, Bug, Zap } from "lucide-react";

// Ô vuông màu + biểu tượng trắng (kiểu icon loại issue của Jira). Bug dùng cam KZTEK, không dùng đỏ tươi.
const TYPE_ICON = {
  TASK: { Icon: Check, bg: "#3B82F6", fill: false, label: "Công việc" },
  STORY: { Icon: Bookmark, bg: "#10B981", fill: true, label: "Tính năng" },
  BUG: { Icon: Bug, bg: "#F05922", fill: false, label: "Lỗi phát sinh" },
  EPIC: { Icon: Zap, bg: "#8B5CF6", fill: true, label: "Epic" },
} as const;

/**
 * Icon loại công việc dùng chung toàn hệ thống.
 * size: "sm" = 14px (bảng, menu), "md" = 16px (thẻ Board, tiêu đề popup).
 */
export function TypeIcon({ type, size = "sm" }: { type: string; size?: "sm" | "md" }) {
  const meta = TYPE_ICON[type as keyof typeof TYPE_ICON] ?? TYPE_ICON.TASK;
  const box = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
  const glyph = size === "md" ? "h-2.5 w-2.5" : "h-[9px] w-[9px]";
  return (
    <span
      className={`inline-flex ${box} shrink-0 items-center justify-center rounded-[3px]`}
      style={{ backgroundColor: meta.bg }}
      title={meta.label}
      aria-label={meta.label}
    >
      <meta.Icon className={`${glyph} text-white`} strokeWidth={3} fill={meta.fill ? "currentColor" : "none"} />
    </span>
  );
}
