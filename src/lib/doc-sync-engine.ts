/**
 * Động cơ Kho Tri Thức `ProjectDoc` & Liên Kết 2 Chiều `DocTaskLink` (BR-10):
 * - Sinh slug chuẩn hóa không dấu tiếng Việt.
 * - Trích xuất cú pháp nhúng thẻ `@[KEY-101]` / `@KEY-101` trong Markdown.
 * - Phân giải liên kết sống 2 chiều an toàn: không bao giờ văng 404 khi Task đổi tên/hủy hoặc Doc bị lưu trữ.
 */

export function slugifyDocTitle(title: string): string {
  const ascii = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

  return ascii || `doc-${Date.now()}`;
}

export interface MentionedTaskRef {
  projectKey: string;
  number: number;
  raw: string;
}

/**
 * Tìm tất cả thẻ `@[KZ-101]` hoặc `@KZ-101` trong nội dung Markdown.
 */
export function extractTaskMentionsFromMarkdown(markdown: string): MentionedTaskRef[] {
  const regex = /@\[?([A-Z][A-Z0-9]{1,15})-(\d{1,6})\]?/g;
  const seen = new Set<string>();
  const results: MentionedTaskRef[] = [];

  let match: RegExpExecArray | null;
  while ((match = regex.exec(markdown)) !== null) {
    const projectKey = match[1];
    const number = Number(match[2]);
    const key = `${projectKey}-${number}`;
    if (!seen.has(key) && Number.isFinite(number)) {
      seen.add(key);
      results.push({ projectKey, number, raw: match[0] });
    }
  }
  return results;
}

export interface SafeDocTaskLinkDto {
  id: string;
  docId: string;
  taskId: string;
  anchorKey: string | null;
  docTitle: string;
  docArchived: boolean;
  taskCode: string;
  taskTitle: string;
  taskStatus: string;
  taskCancelled: boolean;
  displayBadge: string;
}

/**
 * Chuẩn hóa danh sách liên kết 2 chiều `DocTaskLink` theo BR-10:
 * Nếu tài liệu bị lưu trữ (`isArchived = true`) hoặc công việc bị hủy (`CANCELLED`),
 * vẫn trả về nhãn `[Đã lưu trữ]` / `[Đã hủy]` thay vì gây lỗi 404.
 */
export function mapSafeDocTaskLinks(
  links: Array<{
    id: string;
    docId: string;
    taskId: string;
    anchorKey: string | null;
    doc?: { title: string; isArchived: boolean } | null;
    task?: { number: number; title: string; status: string } | null;
  }>,
  projectKey: string
): SafeDocTaskLinkDto[] {
  return links.map((link) => {
    const docArchived = link.doc?.isArchived ?? true;
    const taskCancelled = link.task?.status === "CANCELLED";
    const taskCode = link.task ? `${projectKey}-${link.task.number}` : "UNKNOWN";
    const displayBadge = docArchived
      ? "[Tài liệu đã lưu trữ]"
      : !link.task
        ? "[Công việc đã lưu trữ]"
        : taskCancelled
          ? "[Đã hủy]"
          : link.task.status;

    return {
      id: link.id,
      docId: link.docId,
      taskId: link.taskId,
      anchorKey: link.anchorKey,
      docTitle: link.doc?.title ?? "[Tài liệu đã lưu trữ]",
      docArchived,
      taskCode,
      taskTitle: link.task?.title ?? "[Công việc đã lưu trữ]",
      taskStatus: link.task?.status ?? "ARCHIVED",
      taskCancelled,
      displayBadge,
    };
  });
}
