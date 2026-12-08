import {
  CsvTaskRowSchema,
  type CsvTaskRow,
  type ImportRowError,
} from "@/contracts/bulk-and-io";

export const UTF8_BOM = "\uFEFF";
export const MAX_IMPORT_ROWS = 5000;
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB

export const EXPORT_CSV_HEADERS = [
  "Code", "Title", "Description", "Status", "Priority", "Type",
  "Assignee", "Sprint", "StoryPoints", "EstimatedHours",
  "ProgressPercent", "DueDate", "ContactName", "ContactPhone", "HierarchyPath",
] as const;

const FORMULA_INJECTION_PREFIX = /^[=+\-@\t\r]/;

/**
 * Chặn tuyệt đối CSV/Excel Formula Injection (OWASP A03).
 * Mọi ô bắt đầu bằng `=`, `+`, `-`, `@`, `\t`, `\r` đều được tiền tố bằng `'`.
 */
export function sanitizeSpreadsheetCell(raw: unknown): string {
  if (raw === null || raw === undefined) return "";
  const str = String(raw);
  return str.length > 0 && FORMULA_INJECTION_PREFIX.test(str) ? `'${str}` : str;
}

export function escapeCsvCell(raw: unknown): string {
  const safe = sanitizeSpreadsheetCell(raw);
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function serializeCsvRow(cells: unknown[]): string {
  return `${cells.map(escapeCsvCell).join(",")}\r\n`;
}

export interface ExportableTaskRecord {
  number: number;
  title: string;
  description?: string | null;
  status: string;
  priority: string;
  type: string;
  assignee?: { name: string } | null;
  sprint?: { name: string } | null;
  storyPoints?: number | null;
  estimatedHours?: number | null;
  progressPercent?: number | null;
  dueDate?: Date | string | null;
  contactName?: string | null;
  contactPhone?: string | null;
  hierarchyPath?: string | null;
}

export function taskRecordToRowValues(
  task: ExportableTaskRecord,
  projectKey: string
): string[] {
  const dueStr = task.dueDate
    ? typeof task.dueDate === "string"
      ? task.dueDate.slice(0, 10)
      : task.dueDate.toISOString().slice(0, 10)
    : "";

  return [
    sanitizeSpreadsheetCell(`${projectKey}-${task.number}`),
    sanitizeSpreadsheetCell(task.title),
    sanitizeSpreadsheetCell(task.description ?? ""),
    sanitizeSpreadsheetCell(task.status),
    sanitizeSpreadsheetCell(task.priority),
    sanitizeSpreadsheetCell(task.type),
    sanitizeSpreadsheetCell(task.assignee?.name ?? ""),
    sanitizeSpreadsheetCell(task.sprint?.name ?? ""),
    task.storyPoints !== null && task.storyPoints !== undefined ? String(task.storyPoints) : "",
    task.estimatedHours !== null && task.estimatedHours !== undefined ? String(task.estimatedHours) : "",
    task.progressPercent !== null && task.progressPercent !== undefined ? String(task.progressPercent) : "0",
    sanitizeSpreadsheetCell(dueStr),
    sanitizeSpreadsheetCell(task.contactName ?? ""),
    sanitizeSpreadsheetCell(task.contactPhone ?? ""),
    sanitizeSpreadsheetCell(task.hierarchyPath ?? ""),
  ];
}

export function serializeTasksToCsv(
  tasks: ExportableTaskRecord[],
  projectKey: string
): string {
  const chunks: string[] = [UTF8_BOM, serializeCsvRow([...EXPORT_CSV_HEADERS])];
  for (const task of tasks) {
    chunks.push(serializeCsvRow(taskRecordToRowValues(task, projectKey)));
  }
  return chunks.join("");
}

/**
 * Parser CSV chuẩn RFC 4180 hỗ trợ chuỗi có dấu ngoặc kép, escape `""`,
 * xuống dòng trong ô và tự loại bỏ UTF-8 BOM.
 */
export function parseCsvMatrix(rawInput: string): string[][] {
  const input = rawInput.startsWith(UTF8_BOM) ? rawInput.slice(1) : rawInput;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r") {
      if (input[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim().length > 0));
}

function normalizeHeaderKey(header: string): string {
  const h = header.trim().toLowerCase().replace(/[\s_-]+/g, "");
  if (["title", "tieude", "ten", "name", "congviec"].includes(h)) return "title";
  if (["description", "mota", "desc"].includes(h)) return "description";
  if (["status", "trangthai"].includes(h)) return "status";
  if (["priority", "douutien", "uutien"].includes(h)) return "priority";
  if (["type", "loai", "loaicongviec"].includes(h)) return "type";
  if (["storypoints", "points", "sp"].includes(h)) return "storyPoints";
  if (["estimatedhours", "hours", "gio"].includes(h)) return "estimatedHours";
  if (["duedate", "hanchot", "deadline"].includes(h)) return "dueDate";
  if (["contactname", "nguoilienhe"].includes(h)) return "contactName";
  if (["contactphone", "sodienthoai", "phone"].includes(h)) return "contactPhone";
  return h;
}

function parseNullableNumber(raw: string | undefined): number | null | "INVALID" {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : "INVALID";
}

function stripLeadingApostrophe(raw: string): string {
  if (raw.startsWith("'") && raw.length > 1 && FORMULA_INJECTION_PREFIX.test(raw.slice(1))) {
    return raw.slice(1);
  }
  return raw;
}

export function parseAndValidateImportCsv(csvText: string): {
  totalRows: number;
  validRows: CsvTaskRow[];
  errors: ImportRowError[];
} {
  const matrix = parseCsvMatrix(csvText);
  if (matrix.length <= 1) {
    return { totalRows: 0, validRows: [], errors: [] };
  }

  const headers = matrix[0].map(normalizeHeaderKey);
  const dataRows = matrix.slice(1);
  if (dataRows.length > MAX_IMPORT_ROWS) {
    return {
      totalRows: dataRows.length,
      validRows: [],
      errors: [
        {
          row: 1,
          field: "file",
          message: `Vượt quá giới hạn tối đa ${MAX_IMPORT_ROWS} dòng mỗi lần nhập`,
        },
      ],
    };
  }

  const validRows: CsvTaskRow[] = [];
  const errors: ImportRowError[] = [];

  for (let idx = 0; idx < dataRows.length; idx++) {
    const lineNo = idx + 2;
    const cols = dataRows[idx];
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = stripLeadingApostrophe((cols[c] ?? "").trim());
    }

    const sp = parseNullableNumber(obj.storyPoints);
    if (sp === "INVALID") {
      errors.push({ row: lineNo, field: "storyPoints", message: "StoryPoints phải là số hợp lệ" });
      continue;
    }
    const eh = parseNullableNumber(obj.estimatedHours);
    if (eh === "INVALID") {
      errors.push({ row: lineNo, field: "estimatedHours", message: "EstimatedHours phải là số hợp lệ" });
      continue;
    }

    const dueRaw = obj.dueDate?.trim() || null;
    if (dueRaw && Number.isNaN(Date.parse(dueRaw))) {
      errors.push({ row: lineNo, field: "dueDate", message: "Ngày hạn chót không hợp lệ (ISO YYYY-MM-DD)" });
      continue;
    }

    const candidate = {
      title: obj.title ?? "",
      description: obj.description ?? "",
      status: obj.status ? obj.status.toUpperCase() : undefined,
      priority: obj.priority ? obj.priority.toUpperCase() : undefined,
      type: obj.type ? obj.type.toUpperCase() : undefined,
      storyPoints: sp !== null ? Math.round(sp) : null,
      estimatedHours: eh,
      dueDate: dueRaw,
      contactName: obj.contactName || null,
      contactPhone: obj.contactPhone || null,
    };

    const parsed = CsvTaskRowSchema.safeParse(candidate);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      errors.push({
        row: lineNo,
        field: firstIssue?.path?.join(".") || "row",
        message: firstIssue?.message || "Dữ liệu dòng không hợp lệ",
      });
      continue;
    }

    validRows.push(parsed.data);
  }

  return { totalRows: dataRows.length, validRows, errors };
}
