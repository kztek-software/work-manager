/**
 * Nhận diện mã task `{Project.key}-{Task.number}` (vd IPK-123) trong tên branch, message commit, tiêu đề/mô tả PR.
 * Hàm thuần, không truy vấn DB — để test độc lập.
 *
 * - Không phân biệt hoa thường (`ipk-123` trong tên branch vẫn nhận).
 * - Chỉ nhận key nằm trong `allowedKeys` (key của các project đã gắn repo) → tránh bắt nhầm "UTF-8", "SHA-256".
 * - Từ khóa đóng việc (như GitHub): close(s/d), fix(es/ed), resolve(s/d) đứng ngay trước 1 hoặc nhiều mã:
 *   "fixes IPK-1", "Closes: IPK-1, IPK-2 and IPK-3".
 */

export type TaskRef = { key: string; number: number; closing: boolean };

// Project.key: 2-6 ký tự, bắt đầu bằng chữ (src/app/api/projects/route.ts). Chấp nhận rộng hơn 1 chút để không phụ thuộc chặt.
const REF_SOURCE = String.raw`(?<![A-Za-z0-9])([A-Za-z][A-Za-z0-9]{1,9})-(\d{1,7})(?![0-9])`;
const CLOSING_SOURCE = String.raw`\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\b\s*:?\s*`;
// Chuỗi các mã liền nhau sau từ khóa đóng, ngăn cách bởi dấu phẩy / "and" / "&" / "và" / khoảng trắng
const REF_LIST_SOURCE = String.raw`${REF_SOURCE}(?:\s*(?:,|&|\band\b|và)?\s*${REF_SOURCE})*`;

export function extractTaskRefs(texts: (string | null | undefined)[], allowedKeys: Iterable<string>): TaskRef[] {
  const allowed = new Set(Array.from(allowedKeys, (k) => k.toUpperCase()));
  if (allowed.size === 0) return [];
  const found = new Map<string, TaskRef>();

  for (const text of texts) {
    if (!text) continue;

    for (const m of text.matchAll(new RegExp(REF_SOURCE, "g"))) {
      add(found, allowed, m[1], m[2], false);
    }
    // Mã đứng sau từ khóa đóng việc
    for (const m of text.matchAll(new RegExp(CLOSING_SOURCE + `(${REF_LIST_SOURCE})`, "gi"))) {
      for (const r of m[1].matchAll(new RegExp(REF_SOURCE, "g"))) {
        add(found, allowed, r[1], r[2], true);
      }
    }
  }
  return [...found.values()];
}

function add(found: Map<string, TaskRef>, allowed: Set<string>, rawKey: string, rawNum: string, closing: boolean) {
  const key = rawKey.toUpperCase();
  const number = Number(rawNum);
  if (!allowed.has(key) || !Number.isSafeInteger(number) || number <= 0) return;
  const id = `${key}-${number}`;
  const prev = found.get(id);
  if (prev) prev.closing ||= closing;
  else found.set(id, { key, number, closing });
}

/** Bỏ dấu tiếng Việt, chỉ giữ a-z0-9, nối bằng "-", tối đa `max` ký tự (không cắt giữa từ nếu được). */
export function slugify(input: string, max = 40): string {
  const s = input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const lastDash = cut.lastIndexOf("-");
  return (lastDash > max / 2 ? cut.slice(0, lastDash) : cut).replace(/-+$/, "");
}

/** Tên branch chuẩn cho task: fix/ cho BUG, feature/ cho loại khác. Vd `feature/IPK-123-dang-nhap-bang-zalo`. */
export function buildBranchName(task: { type: string; number: number; title: string }, projectKey: string): string {
  const prefix = task.type === "BUG" ? "fix" : "feature";
  const slug = slugify(task.title);
  return `${prefix}/${projectKey.toUpperCase()}-${task.number}${slug ? `-${slug}` : ""}`;
}
