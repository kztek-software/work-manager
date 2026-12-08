"use client";

import { useState } from "react";
import type { CompanyOkrRow } from "./okr-tree-panel";

interface OkrEditInlineProps {
  okr: CompanyOkrRow;
  onCancel: () => void;
  onSaved: () => void;
}

const QUARTERS = ["Q1", "Q2", "Q3", "Q4"] as const;

export function OkrEditInline({ okr, onCancel, onSaved }: OkrEditInlineProps) {
  const [title, setTitle] = useState(okr.title);
  const [quarter, setQuarter] = useState<(typeof QUARTERS)[number]>(
    QUARTERS.includes(okr.quarter as (typeof QUARTERS)[number])
      ? (okr.quarter as (typeof QUARTERS)[number])
      : "Q4"
  );
  const [year, setYear] = useState(okr.year);
  const [krValues, setKrValues] = useState<Record<string, number>>(() =>
    Object.fromEntries(okr.keyResults.map((kr) => [kr.id, kr.currentValue]))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < 3 || saving) return;
    setSaving(true);
    setError(null);
    try {
      const changedKrs = okr.keyResults.filter((kr) => krValues[kr.id] !== kr.currentValue);
      const firstKr = changedKrs[0];
      const baseRes = await fetch(`/api/okrs/${okr.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          quarter,
          year: Number(year),
          ...(firstKr ? { keyResultUpdate: { id: firstKr.id, currentValue: krValues[firstKr.id] } } : {}),
        }),
      });
      if (!baseRes.ok) {
        const err = await baseRes.json().catch(() => ({}));
        setError(err.error || "Không thể cập nhật mục tiêu");
        return;
      }
      for (const kr of changedKrs.slice(1)) {
        await fetch(`/api/okrs/${okr.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ keyResultUpdate: { id: kr.id, currentValue: krValues[kr.id] } }),
        });
      }
      onSaved();
    } catch {
      setError("Lỗi kết nối máy chủ khi lưu mục tiêu");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-accent/40 bg-surface p-3 space-y-2.5">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_76px_84px] gap-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Tiêu đề mục tiêu"
          className="h-8 rounded-lg border border-line bg-surface-2 px-2.5 text-xs font-medium text-foreground"
          required
          minLength={3}
        />
        <select
          value={quarter}
          onChange={(e) => setQuarter(e.target.value as (typeof QUARTERS)[number])}
          aria-label="Quý"
          className="h-8 rounded-lg border border-line bg-surface-2 px-2 text-xs font-semibold text-foreground"
        >
          {QUARTERS.map((q) => <option key={q} value={q}>{q}</option>)}
        </select>
        <input
          type="number" min={2020} max={2100} value={year} aria-label="Năm"
          onChange={(e) => setYear(Number(e.target.value) || okr.year)}
          className="h-8 rounded-lg border border-line bg-surface-2 px-2 font-mono text-xs tabular-nums text-foreground"
        />
      </div>

      {okr.keyResults.length > 0 && (
        <div className="space-y-1.5 pt-0.5">
          <div className="text-[11px] font-semibold text-muted">Cập nhật tiến độ Key Results:</div>
          {okr.keyResults.map((kr) => {
            const val = krValues[kr.id] ?? kr.currentValue;
            const max = kr.targetValue > 0 ? kr.targetValue : 100;
            const pct = Math.min(100, Math.max(0, Math.round((val / max) * 100)));
            return (
              <div key={kr.id} className="rounded-lg border border-line/70 bg-surface-2/60 px-2.5 py-2 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-foreground truncate">{kr.title}</span>
                  <span className="font-mono text-[11px] font-bold tabular-nums text-accent shrink-0">{pct}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={max}
                    step={kr.unit === "%" ? 1 : Math.max(1, Math.round(max / 100))}
                    value={val}
                    onChange={(e) => setKrValues((prev) => ({ ...prev, [kr.id]: Number(e.target.value) }))}
                    aria-label={`Tiến độ ${kr.title}`}
                    className="flex-1 accent-[#D94814] cursor-pointer"
                  />
                  <input
                    type="number"
                    min={0}
                    max={max * 2}
                    value={val}
                    onChange={(e) => setKrValues((prev) => ({ ...prev, [kr.id]: Number(e.target.value) || 0 }))}
                    aria-label={`Giá trị ${kr.title}`}
                    className="h-7 w-16 rounded-md border border-line bg-surface px-1.5 text-right font-mono text-[11px] tabular-nums text-foreground"
                  />
                  <span className="font-mono text-[10px] text-muted shrink-0">/{max} {kr.unit}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {error && <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">{error}</p>}

      <div className="flex items-center justify-end gap-2">
        <button type="button" onClick={onCancel} className="inline-flex h-8 items-center rounded-lg border border-line bg-surface-2 px-3 text-xs font-semibold text-muted hover:text-foreground cursor-pointer">
          Hủy
        </button>
        <button type="submit" disabled={saving} className="inline-flex h-8 items-center rounded-lg bg-accent hover:bg-accent-hover px-3 text-xs font-bold text-white cursor-pointer disabled:opacity-60">
          {saving ? "Đang lưu..." : "Lưu thay đổi"}
        </button>
      </div>
    </form>
  );
}
