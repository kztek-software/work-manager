export const MERGEABLE_TASK_FIELDS = [
  "title",
  "description",
  "type",
  "status",
  "priority",
  "storyPoints",
  "estimatedHours",
  "parentId",
  "hierarchyLevel",
  "assigneeId",
  "sprintId",
  "contactName",
  "contactPhone",
  "dueDate",
  "startedAt",
  "cancelReason",
  "position",
  "labelIds",
] as const;

export type MergeableTaskField = (typeof MERGEABLE_TASK_FIELDS)[number];
export type FieldUpdatedMap = Partial<Record<MergeableTaskField, number>>;

export interface DbTaskMergeTarget {
  id: string;
  version: number;
  fieldUpdatedMap?: unknown;
  title: string;
  description?: string | null;
  type: string;
  status: string;
  priority: string;
  storyPoints?: number | null;
  estimatedHours?: number | null;
  parentId?: string | null;
  hierarchyLevel?: number | null;
  assigneeId?: string | null;
  sprintId?: string | null;
  contactName?: string | null;
  contactPhone?: string | null;
  dueDate?: Date | string | null;
  startedAt?: Date | string | null;
  cancelReason?: string | null;
  position?: number | null;
}

export type FieldMergeResolution<TPatch extends Record<string, unknown>> =
  | {
      ok: true;
      autoMerged: boolean;
      nextVersion: number;
      nextFieldUpdatedMap: FieldUpdatedMap;
      changedFields: MergeableTaskField[];
    }
  | {
      ok: false;
      status: 409;
      code: "FIELD_CONFLICT";
      conflictingFields: MergeableTaskField[];
      serverVersion: number;
      clientBaseVersion: number;
      serverState: Record<string, unknown>;
      clientPatch: TPatch;
    };

function normalizeDateKey(val: unknown): string | null {
  if (val === undefined || val === null) return null;
  if (typeof val === "string" && val.trim() === "") return null;
  const date = val instanceof Date ? val : new Date(String(val));
  if (Number.isNaN(date.getTime())) return String(val);
  return date.toISOString().slice(0, 10);
}

function normalizeDateTimeKey(val: unknown): string | null {
  if (val === undefined || val === null) return null;
  if (typeof val === "string" && val.trim() === "") return null;
  const date = val instanceof Date ? val : new Date(String(val));
  if (Number.isNaN(date.getTime())) return String(val);
  return date.toISOString().slice(0, 19);
}

function normalizeNullableTrimmed(val: unknown): string | null {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeFieldValue(field: MergeableTaskField, raw: unknown): unknown {
  switch (field) {
    case "title":
      return typeof raw === "string" ? raw.trim() : raw ?? "";
    case "description":
    case "contactName":
    case "contactPhone":
    case "cancelReason":
    case "parentId":
    case "assigneeId":
    case "sprintId":
      return normalizeNullableTrimmed(raw);
    case "dueDate":
      return normalizeDateKey(raw);
    case "startedAt":
      return normalizeDateTimeKey(raw);
    case "storyPoints":
    case "estimatedHours":
    case "hierarchyLevel":
    case "position":
      if (raw === undefined || raw === null || raw === "") return null;
      return Number(raw);
    case "labelIds": {
      if (!Array.isArray(raw)) return [];
      return Array.from(new Set(raw.map((x) => String(x)))).sort();
    }
    default:
      return raw ?? null;
  }
}

function valuesEqual(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }
  return a === b;
}

export function sanitizeFieldUpdatedMap(raw: unknown): FieldUpdatedMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  const source = raw as Record<string, unknown>;
  const clean: FieldUpdatedMap = {};
  for (const field of MERGEABLE_TASK_FIELDS) {
    const val = source[field];
    if (typeof val === "number" && Number.isFinite(val) && val >= 1) {
      clean[field] = Math.trunc(val);
    }
  }
  return clean;
}

export function buildServerTaskMergeSnapshot(
  dbTask: DbTaskMergeTarget,
  currentLabelIds: readonly string[] = []
): Record<string, unknown> {
  return {
    id: dbTask.id,
    version: dbTask.version,
    title: dbTask.title,
    description: dbTask.description ?? null,
    type: dbTask.type,
    status: dbTask.status,
    priority: dbTask.priority,
    storyPoints: dbTask.storyPoints ?? null,
    estimatedHours: dbTask.estimatedHours ?? null,
    parentId: dbTask.parentId ?? null,
    hierarchyLevel: dbTask.hierarchyLevel ?? 3,
    assigneeId: dbTask.assigneeId ?? null,
    sprintId: dbTask.sprintId ?? null,
    contactName: dbTask.contactName ?? null,
    contactPhone: dbTask.contactPhone ?? null,
    dueDate: dbTask.dueDate instanceof Date ? dbTask.dueDate.toISOString() : dbTask.dueDate ?? null,
    startedAt:
      dbTask.startedAt instanceof Date ? dbTask.startedAt.toISOString() : dbTask.startedAt ?? null,
    cancelReason: dbTask.cancelReason ?? null,
    position: dbTask.position ?? 0,
    labelIds: Array.from(new Set(currentLabelIds)).sort(),
  };
}

function extractPatchFieldRawValue(
  patch: Record<string, unknown>,
  field: MergeableTaskField
): { present: boolean; value: unknown } {
  if (field === "startedAt") {
    if (patch.startedAt !== undefined) return { present: true, value: patch.startedAt };
    if (patch.startDate !== undefined) return { present: true, value: patch.startDate };
    return { present: false, value: undefined };
  }
  if (Object.prototype.hasOwnProperty.call(patch, field) && patch[field] !== undefined) {
    return { present: true, value: patch[field] };
  }
  return { present: false, value: undefined };
}

function extractDbFieldRawValue(
  dbTask: DbTaskMergeTarget,
  field: MergeableTaskField,
  currentLabelIds: readonly string[]
): unknown {
  if (field === "labelIds") return currentLabelIds;
  return (dbTask as unknown as Record<string, unknown>)[field];
}

/**
 * Hòa giải xung đột lạc quan cấp trường (`Field-Level Merge` — EC-02):
 * - Tự động gộp mượt (`autoMerged: true`) khi `clientBaseVersion < dbTask.version` nhưng sửa khác trường
 *   hoặc hội tụ về cùng một giá trị đích.
 * - Trả về `409 FIELD_CONFLICT` kèm `conflictingFields`, `serverState`, `clientPatch` khi đụng cùng trường
 *   vừa bị người khác sửa sau `clientBaseVersion`.
 */
export function resolveFieldLevelMerge<TPatch extends Record<string, unknown>>(params: {
  dbTask: DbTaskMergeTarget;
  clientPatch: TPatch;
  currentLabelIds?: readonly string[];
}): FieldMergeResolution<TPatch> {
  const { dbTask, clientPatch, currentLabelIds = [] } = params;
  const serverVersion = typeof dbTask.version === "number" && dbTask.version >= 1 ? dbTask.version : 1;
  const serverMap = sanitizeFieldUpdatedMap(dbTask.fieldUpdatedMap);

  const rawBaseVersion =
    typeof clientPatch.baseVersion === "number"
      ? clientPatch.baseVersion
      : typeof clientPatch.version === "number"
        ? clientPatch.version
        : undefined;

  const changedFields: MergeableTaskField[] = [];
  const explicitlySentFields: MergeableTaskField[] = [];

  for (const field of MERGEABLE_TASK_FIELDS) {
    const extracted = extractPatchFieldRawValue(clientPatch, field);
    if (!extracted.present) continue;
    explicitlySentFields.push(field);

    const clientNorm = normalizeFieldValue(field, extracted.value);
    const serverNorm = normalizeFieldValue(
      field,
      extractDbFieldRawValue(dbTask, field, currentLabelIds)
    );

    if (!valuesEqual(clientNorm, serverNorm)) {
      changedFields.push(field);
    }
  }

  // 1. Tương thích ngược tuyệt đối cho UI hiện hành chưa gửi version/baseVersion
  if (rawBaseVersion === undefined) {
    const nextVersion = serverVersion + 1;
    const nextFieldUpdatedMap: FieldUpdatedMap = { ...serverMap };
    for (const f of changedFields) {
      nextFieldUpdatedMap[f] = nextVersion;
    }
    return {
      ok: true,
      autoMerged: false,
      nextVersion,
      nextFieldUpdatedMap,
      changedFields,
    };
  }

  const clientBaseVersion = Math.trunc(rawBaseVersion);

  // 2. Client gửi phiên bản vượt quá serverVersion (phiên bản không hợp lệ)
  if (clientBaseVersion > serverVersion) {
    return {
      ok: false,
      status: 409,
      code: "FIELD_CONFLICT",
      conflictingFields: changedFields.length > 0 ? changedFields : explicitlySentFields,
      serverVersion,
      clientBaseVersion,
      serverState: buildServerTaskMergeSnapshot(dbTask, currentLabelIds),
      clientPatch,
    };
  }

  // 3. Không có ghi đồng thời xen giữa (clientBaseVersion === serverVersion)
  if (clientBaseVersion === serverVersion) {
    const nextVersion = serverVersion + 1;
    const nextFieldUpdatedMap: FieldUpdatedMap = { ...serverMap };
    for (const f of changedFields) {
      nextFieldUpdatedMap[f] = nextVersion;
    }
    return {
      ok: true,
      autoMerged: false,
      nextVersion,
      nextFieldUpdatedMap,
      changedFields,
    };
  }

  // 4. Có cập nhật xen giữa (clientBaseVersion < serverVersion) -> Kiểm tra cấp trường
  const legacyMissingMap = serverVersion > 1 && Object.keys(serverMap).length === 0;
  const conflictingFields: MergeableTaskField[] = [];

  for (const field of changedFields) {
    const fieldLastModVersion = legacyMissingMap ? serverVersion : (serverMap[field] ?? 1);
    if (fieldLastModVersion > clientBaseVersion) {
      conflictingFields.push(field);
    }
  }

  if (conflictingFields.length > 0) {
    return {
      ok: false,
      status: 409,
      code: "FIELD_CONFLICT",
      conflictingFields,
      serverVersion,
      clientBaseVersion,
      serverState: buildServerTaskMergeSnapshot(dbTask, currentLabelIds),
      clientPatch,
    };
  }

  const nextVersion = serverVersion + 1;
  const nextFieldUpdatedMap: FieldUpdatedMap = { ...serverMap };
  for (const f of changedFields) {
    nextFieldUpdatedMap[f] = nextVersion;
  }

  return {
    ok: true,
    autoMerged: true,
    nextVersion,
    nextFieldUpdatedMap,
    changedFields,
  };
}
