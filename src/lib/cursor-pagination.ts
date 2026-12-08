export interface TaskPositionCursor {
  p: number;
  id: string;
}

export interface SyncUpdatedCursor {
  t: string; // ISO-8601 timestamp
  id: string;
}

export interface PageInfoDto {
  nextCursor: string | null;
  hasMore: boolean;
  limit: number;
}

export function encodeTaskCursor(cursor: TaskPositionCursor): string {
  return Buffer.from(JSON.stringify({ p: cursor.p, id: cursor.id }), "utf8").toString("base64url");
}

export function decodeTaskCursor(raw: string): TaskPositionCursor | null {
  try {
    const json = Buffer.from(raw.trim(), "base64url").toString("utf8");
    const parsed = JSON.parse(json) as Partial<TaskPositionCursor>;
    if (
      typeof parsed?.p !== "number" ||
      !Number.isFinite(parsed.p) ||
      typeof parsed?.id !== "string" ||
      parsed.id.trim().length === 0
    ) {
      return null;
    }
    return { p: parsed.p, id: parsed.id.trim() };
  } catch {
    return null;
  }
}

export function encodeSyncCursor(cursor: SyncUpdatedCursor): string {
  return Buffer.from(JSON.stringify({ t: cursor.t, id: cursor.id }), "utf8").toString("base64url");
}

export function decodeSyncCursor(raw: string): { updatedAt: Date; iso: string; id: string } | null {
  try {
    const json = Buffer.from(raw.trim(), "base64url").toString("utf8");
    const parsed = JSON.parse(json) as Partial<SyncUpdatedCursor>;
    if (typeof parsed?.t !== "string" || typeof parsed?.id !== "string" || !parsed.id.trim()) {
      return null;
    }
    const dt = new Date(parsed.t);
    if (Number.isNaN(dt.getTime())) return null;
    return { updatedAt: dt, iso: dt.toISOString(), id: parsed.id.trim() };
  } catch {
    return null;
  }
}

export type OptionalCursorPaginationParseResult =
  | { ok: true; paginated: false }
  | { ok: true; paginated: true; limit: number; cursor: TaskPositionCursor | null }
  | { ok: false; error: string };

/**
 * Phân tích tham số phân trang con trỏ tùy chọn (`cursor`, `limit`) cho GET /api/board
 * và GET /api/projects/[projectId]/tasks.
 * Khi KHÔNG truyền cả `cursor` lẫn `limit`, trả về `paginated: false` để bảo toàn 100% JSON gốc.
 */
export function parseOptionalTaskPagination(
  searchParams: URLSearchParams,
  defaultLimit = 100
): OptionalCursorPaginationParseResult {
  const rawCursor = searchParams.get("cursor");
  const rawLimit = searchParams.get("limit");

  if (rawCursor === null && rawLimit === null) {
    return { ok: true, paginated: false };
  }

  let limit = defaultLimit;
  if (rawLimit !== null && rawLimit.trim() !== "") {
    const parsedLimit = Number(rawLimit);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 500) {
      return { ok: false, error: "Tham số limit phải là số nguyên từ 1 đến 500" };
    }
    limit = parsedLimit;
  }

  let cursor: TaskPositionCursor | null = null;
  if (rawCursor !== null && rawCursor.trim() !== "") {
    cursor = decodeTaskCursor(rawCursor);
    if (!cursor) {
      return { ok: false, error: "Tham số cursor phân trang không hợp lệ" };
    }
  }

  return { ok: true, paginated: true, limit, cursor };
}
