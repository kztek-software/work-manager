/**
 * Trình di trú dữ liệu từ Jira, Trello, Asana sang chuẩn Project/Task KZTEK.
 * Chống Formula Injection (=, +, -, @ ở đầu ô) và chuẩn hóa trạng thái/ưu tiên an toàn.
 */

export type ExternalMigrationSource = "JIRA" | "TRELLO" | "ASANA";

export interface NormalizedExternalTask {
  externalId: string | null;
  title: string;
  description: string | null;
  status: "BACKLOG" | "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  type: "TASK" | "BUG" | "STORY" | "EPIC";
  dueDate: Date | null;
  estimatedHours: number | null;
}

export function sanitizeFormulaCell(value: string): string {
  const trimmed = value.trim();
  if (/^[=+\-@\t\r]/.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}

function mapExternalStatus(raw: string | undefined | null): NormalizedExternalTask["status"] {
  const s = (raw ?? "").trim().toLowerCase();
  if (["done", "closed", "resolved", "completed", "hoàn thành"].some((k) => s.includes(k))) {
    return "DONE";
  }
  if (["review", "qa", "testing", "verify"].some((k) => s.includes(k))) {
    return "IN_REVIEW";
  }
  if (["progress", "doing", "active", "đang làm"].some((k) => s.includes(k))) {
    return "IN_PROGRESS";
  }
  if (["backlog", "icebox"].some((k) => s.includes(k))) {
    return "BACKLOG";
  }
  return "TODO";
}

function mapExternalPriority(raw: string | undefined | null): NormalizedExternalTask["priority"] {
  const p = (raw ?? "").trim().toLowerCase();
  if (["highest", "urgent", "critical", "blocker", "p0"].some((k) => p.includes(k))) {
    return "URGENT";
  }
  if (["high", "major", "p1"].some((k) => p.includes(k))) {
    return "HIGH";
  }
  if (["low", "lowest", "minor", "trivial", "p3"].some((k) => p.includes(k))) {
    return "LOW";
  }
  return "MEDIUM";
}

function mapExternalType(raw: string | undefined | null): NormalizedExternalTask["type"] {
  const t = (raw ?? "").trim().toLowerCase();
  if (t.includes("epic")) return "EPIC";
  if (t.includes("story")) return "STORY";
  if (t.includes("bug") || t.includes("defect") || t.includes("incident")) return "BUG";
  return "TASK";
}

function parseOptionalDate(raw: unknown): Date | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function parseSimpleCsv(csv: string): Array<Record<string, string>> {
  const lines = csv.replace(/\r\n/g, "\n").split("\n").filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
  return lines.slice(1).map((line) => {
    const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = cols[idx] ?? "";
    });
    return row;
  });
}

/**
 * Chuẩn hóa payload JSON (hoặc CSV string) từ Jira, Trello, Asana thành mảng Task KZTEK.
 */
export function parseExternalMigrationPayload(
  source: ExternalMigrationSource,
  payload: unknown
): NormalizedExternalTask[] {
  const items: Array<Record<string, unknown>> = [];

  if (typeof payload === "string") {
    items.push(...parseSimpleCsv(payload));
  } else if (Array.isArray(payload)) {
    for (const entry of payload) {
      if (entry && typeof entry === "object") {
        items.push(entry as Record<string, unknown>);
      }
    }
  } else if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    // Trello JSON export: { cards: [...], lists: [...] }
    if (source === "TRELLO" && Array.isArray(obj.cards)) {
      const listNames = new Map<string, string>();
      if (Array.isArray(obj.lists)) {
        for (const l of obj.lists as Array<Record<string, unknown>>) {
          if (typeof l.id === "string" && typeof l.name === "string") {
            listNames.set(l.id, l.name);
          }
        }
      }
      for (const card of obj.cards as Array<Record<string, unknown>>) {
        items.push({
          ...card,
          _listName: typeof card.idList === "string" ? listNames.get(card.idList) : undefined,
        });
      }
    } else if (source === "JIRA" && Array.isArray(obj.issues)) {
      for (const issue of obj.issues as Array<Record<string, unknown>>) {
        items.push(issue);
      }
    } else if (source === "ASANA" && Array.isArray(obj.data)) {
      for (const row of obj.data as Array<Record<string, unknown>>) {
        items.push(row);
      }
    }
  }

  const normalized: NormalizedExternalTask[] = [];
  for (const item of items.slice(0, 5000)) {
    if (source === "JIRA") {
      const fields = (item.fields && typeof item.fields === "object"
        ? (item.fields as Record<string, unknown>)
        : item) as Record<string, unknown>;
      const rawTitle = String(fields.summary ?? fields.Summary ?? fields.title ?? "").trim();
      if (!rawTitle) continue;
      const statusObj = fields.status as Record<string, unknown> | string | undefined;
      const priorityObj = fields.priority as Record<string, unknown> | string | undefined;
      const typeObj = fields.issuetype as Record<string, unknown> | string | undefined;
      const seconds = Number(fields.timeoriginalestimate ?? 0);

      normalized.push({
        externalId: typeof item.key === "string" ? item.key : null,
        title: sanitizeFormulaCell(rawTitle).slice(0, 200),
        description: fields.description ? sanitizeFormulaCell(String(fields.description)).slice(0, 5000) : null,
        status: mapExternalStatus(typeof statusObj === "string" ? statusObj : String(statusObj?.name ?? fields.Status ?? "")),
        priority: mapExternalPriority(typeof priorityObj === "string" ? priorityObj : String(priorityObj?.name ?? fields.Priority ?? "")),
        type: mapExternalType(typeof typeObj === "string" ? typeObj : String(typeObj?.name ?? fields["Issue Type"] ?? "")),
        dueDate: parseOptionalDate(fields.duedate ?? fields["Due Date"]),
        estimatedHours: seconds > 0 ? Math.round((seconds / 3600) * 100) / 100 : null,
      });
    } else if (source === "TRELLO") {
      const rawTitle = String(item.name ?? item.title ?? "").trim();
      if (!rawTitle) continue;
      normalized.push({
        externalId: typeof item.id === "string" ? item.id : null,
        title: sanitizeFormulaCell(rawTitle).slice(0, 200),
        description: item.desc ? sanitizeFormulaCell(String(item.desc)).slice(0, 5000) : null,
        status: item.closed === true ? "DONE" : mapExternalStatus(String(item._listName ?? item.listName ?? "")),
        priority: "MEDIUM",
        type: "TASK",
        dueDate: parseOptionalDate(item.due),
        estimatedHours: null,
      });
    } else {
      // ASANA
      const rawTitle = String(item.name ?? item.Name ?? item.title ?? "").trim();
      if (!rawTitle) continue;
      const completed = item.completed === true || String(item.Completed ?? "").toLowerCase() === "true";
      normalized.push({
        externalId: typeof item.gid === "string" ? item.gid : null,
        title: sanitizeFormulaCell(rawTitle).slice(0, 200),
        description: item.notes || item.Notes ? sanitizeFormulaCell(String(item.notes ?? item.Notes)).slice(0, 5000) : null,
        status: completed ? "DONE" : mapExternalStatus(String(item.section ?? item.Section ?? "")),
        priority: mapExternalPriority(String(item.priority ?? item.Priority ?? "")),
        type: "TASK",
        dueDate: parseOptionalDate(item.due_on ?? item["Due Date"]),
        estimatedHours: null,
      });
    }
  }

  return normalized;
}
