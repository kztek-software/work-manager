"use client";

import { useState } from "react";
import { Link2, X } from "lucide-react";
import type { CompanyOkrRow, PortfolioProjectOption } from "./okr-tree-panel";

interface OkrLinkProjectPickerProps {
  okr: CompanyOkrRow;
  projects: PortfolioProjectOption[];
  onClose: () => void;
  onLinked: () => void;
}

export function OkrLinkProjectPicker({
  okr,
  projects,
  onClose,
  onLinked,
}: OkrLinkProjectPickerProps) {
  const [selectedKrId, setSelectedKrId] = useState(okr.keyResults[0]?.id ?? "");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeKr = okr.keyResults.find((kr) => kr.id === selectedKrId) ?? okr.keyResults[0];
  const linkedIds = new Set((activeKr?.projectLinks ?? []).map((l) => l.project.id));
  const availableProjects = projects.filter((p) => !linkedIds.has(p.id));

  async function handleLink(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedKrId || !selectedProjectId || saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/okrs/${okr.id}/link-project`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keyResultId: selectedKrId,
          projectId: selectedProjectId,
          weight: 1,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setError(err.error || "Không thể gắn dự án vào mục tiêu");
        return;
      }
      onLinked();
    } catch {
      setError("Lỗi kết nối máy chủ");
    } finally {
      setSaving(false);
    }
  }

  if (okr.keyResults.length === 0) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300">
        <span>OKR này chưa có Key Result nào để gắn dự án.</span>
        <button type="button" onClick={onClose} className="inline-flex h-6 w-6 items-center justify-center rounded-md hover:bg-surface-2 cursor-pointer" aria-label="Đóng">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleLink} className="rounded-xl border border-accent/35 bg-surface p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-foreground">
          <Link2 className="h-3.5 w-3.5 text-accent" />
          Gắn dự án để cuộn tiến độ tự động
        </span>
        <button type="button" onClick={onClose} aria-label="Đóng" className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted hover:text-foreground cursor-pointer">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {okr.keyResults.length > 1 && (
        <select
          value={selectedKrId}
          onChange={(e) => {
            setSelectedKrId(e.target.value);
            setSelectedProjectId("");
          }}
          aria-label="Chọn Key Result"
          className="h-8 w-full rounded-lg border border-line bg-surface-2 px-2 text-xs text-foreground"
        >
          {okr.keyResults.map((kr) => (
            <option key={kr.id} value={kr.id}>
              KR: {kr.title}
            </option>
          ))}
        </select>
      )}

      <div className="flex items-center gap-2">
        <select
          value={selectedProjectId}
          onChange={(e) => setSelectedProjectId(e.target.value)}
          aria-label="Chọn dự án cần gắn"
          className="h-8 flex-1 min-w-0 rounded-lg border border-line bg-surface-2 px-2 text-xs text-foreground"
          required
        >
          <option value="">
            {availableProjects.length > 0 ? "-- Chọn dự án từ danh mục --" : "Tất cả dự án đã được gắn"}
          </option>
          {availableProjects.map((p) => (
            <option key={p.id} value={p.id}>
              [{p.key}] {p.name}
              {typeof p.avgProgress === "number" ? ` (${Math.round(p.avgProgress)}%)` : ""}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={!selectedProjectId || saving}
          className="inline-flex h-8 shrink-0 items-center rounded-lg bg-accent hover:bg-accent-hover px-3 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
        >
          {saving ? "Đang gắn..." : "Gắn"}
        </button>
      </div>

      {error && <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">{error}</p>}
    </form>
  );
}
