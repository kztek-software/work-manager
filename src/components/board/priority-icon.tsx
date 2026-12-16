// Icon độ ưu tiên kiểu Jira (SVG tự vẽ cho nét ở cỡ nhỏ):
// Khẩn cấp = 2 mũi tên lên, Cao = 1 mũi tên lên, Trung bình = 2 gạch, Thấp = mũi tên xuống.
const PRIORITY_COLOR: Record<string, string> = {
  URGENT: "#F05922",
  HIGH: "#F97316",
  MEDIUM: "#EAB308",
  LOW: "#3B82F6",
};

const PATHS: Record<string, string> = {
  URGENT: "M4 8.5 8 5l4 3.5M4 12.5 8 9l4 3.5",
  HIGH: "M4 10.5 8 6.5l4 4",
  MEDIUM: "M3.5 6.5h9M3.5 10h9",
  LOW: "M4 6l4 4 4-4",
};

export function PriorityIcon({ priority, className }: { priority: string; className?: string }) {
  const d = PATHS[priority];
  if (!d) return null;
  // className chỉ đổi kích thước; màu luôn theo mức ưu tiên để thống nhất mọi nơi
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke={PRIORITY_COLOR[priority]}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className ?? "h-4 w-4"}`}
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}
