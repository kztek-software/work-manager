"use client";

import * as React from "react";
import { Archive, Filter, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CustomFieldDefDto {
  id: string;
  key: string;
  label: string;
  fieldType: "TEXT" | "NUMBER" | "DATE" | "SELECT" | "MULTI_SELECT" | "BOOLEAN" | "USER";
  optionsJson?: Array<string | { value: string; label: string }> | null;
  isRequired: boolean;
  isArchived: boolean;
}

export interface CustomFieldsRendererProps {
  projectId: string;
  values: Record<string, unknown>;
  onChangeValue: (key: string, value: unknown) => void;
  canArchive?: boolean;
  filterMode?: boolean;
}

function normalizeOptions(
  raw: CustomFieldDefDto["optionsJson"]
): Array<{ value: string; label: string }> {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) =>
    typeof item === "string" ? { value: item, label: item } : item
  );
}

export function CustomFieldsRenderer({
  projectId,
  values,
  onChangeValue,
  canArchive = false,
  filterMode = false,
}: CustomFieldsRendererProps) {
  const [fields, setFields] = React.useState<CustomFieldDefDto[]>([]);
  const [loading, setLoading] = React.useState(false);

  const loadFields = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/custom-fields`);
      if (!res.ok) return;
      const json = await res.json();
      setFields(json.fields ?? []);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  React.useEffect(() => {
    void loadFields();
  }, [loadFields]);

  const handleArchiveField = async (fieldId: string) => {
    const res = await fetch(`/api/projects/${projectId}/custom-fields/${fieldId}`, {
      method: "DELETE",
    });
    if (res.ok) await loadFields();
  };

  if (loading) {
    return <p className="text-xs text-muted">Đang tải trường dữ liệu động...</p>;
  }

  if (fields.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-dashed border-line bg-surface-2/40 px-3 py-2 text-xs text-muted">
        <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
        <span>Chưa định nghĩa Custom Field nào cho dự án này.</span>
      </div>
    );
  }

  return (
    <div className={cn(filterMode ? "flex flex-wrap items-center gap-2" : "grid grid-cols-1 sm:grid-cols-2 gap-3")}>
      {filterMode && (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-muted">
          <Filter className="h-3.5 w-3.5 text-accent" />
          <span>Trường động:</span>
        </span>
      )}

      {fields.map((field) => {
        const val = values[field.key];
        const opts = normalizeOptions(field.optionsJson);

        return (
          <div
            key={field.id}
            className={cn(
              filterMode
                ? "inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2 py-1"
                : "flex flex-col gap-1 rounded-xl border border-line bg-surface-2/40 p-2.5"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-semibold text-foreground">
                {field.label}
                {field.isRequired && !filterMode && <span className="ml-0.5 text-[#DC2626]">*</span>}
              </label>
              {canArchive && !filterMode && (
                <button
                  type="button"
                  onClick={() => void handleArchiveField(field.id)}
                  title="Lưu trữ trường động (EC-12 — bảo toàn dữ liệu lịch sử)"
                  className="inline-flex h-6 w-6 items-center justify-center rounded text-muted hover:text-amber-600 cursor-pointer"
                >
                  <Archive className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {field.fieldType === "SELECT" ? (
              <select
                value={String(val ?? "")}
                onChange={(e) => onChangeValue(field.key, e.target.value || null)}
                className="h-8 rounded-lg border border-line bg-surface px-2 text-xs text-foreground focus:border-accent focus:outline-none"
              >
                <option value="">{filterMode ? "Tất cả" : "-- Chọn --"}</option>
                {opts.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : field.fieldType === "BOOLEAN" ? (
              <label className="inline-flex items-center gap-2 text-xs text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(val)}
                  onChange={(e) => onChangeValue(field.key, e.target.checked)}
                  className="h-4 w-4 accent-[#D94814]"
                />
                <span>{Boolean(val) ? "Có" : "Không"}</span>
              </label>
            ) : (
              <input
                type={field.fieldType === "NUMBER" ? "number" : field.fieldType === "DATE" ? "date" : "text"}
                value={String(val ?? "")}
                onChange={(e) =>
                  onChangeValue(
                    field.key,
                    field.fieldType === "NUMBER" && e.target.value !== ""
                      ? Number(e.target.value)
                      : e.target.value
                  )
                }
                placeholder={`Nhập ${field.label.toLowerCase()}...`}
                className="h-8 rounded-lg border border-line bg-surface px-2.5 text-xs tabular-nums text-foreground focus:border-accent focus:outline-none"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
