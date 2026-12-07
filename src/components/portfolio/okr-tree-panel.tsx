"use client";

import { useState } from "react";
import { Target, Plus, ChevronDown, ChevronRight, Link2 } from "lucide-react";

export interface OkrKeyResultRow {
  id: string;
  title: string;
  metricType: string;
  currentValue: number;
  targetValue: number;
  unit: string;
  weight: number;
  projectLinks?: Array<{ project: { id: string; key: string; name: string } }>;
}

export interface CompanyOkrRow {
  id: string;
  title: string;
  description: string | null;
  quarter: string;
  year: number;
  progressPercent: number;
  status: string;
  keyResults: OkrKeyResultRow[];
}

interface OkrTreePanelProps {
  okrs: CompanyOkrRow[];
  onCreated: () => void;
}

export function OkrTreePanel({ okrs, onCreated }: OkrTreePanelProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [quarter, setQuarter] = useState<"Q1" | "Q2" | "Q3" | "Q4">("Q4");
  const [krTitle, setKrTitle] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleCreateOkr(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < 3 || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/okrs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          quarter,
          year: new Date().getFullYear(),
          keyResults: krTitle.trim()
            ? [{ title: krTitle.trim(), metricType: "PERCENT", targetValue: 100, currentValue: 0, unit: "%", weight: 1 }]
            : [],
        }),
      });
      if (res.ok) {
        setTitle("");
        setKrTitle("");
        setShowForm(false);
        onCreated();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-line bg-surface p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2">
          <Target className="h-4 w-4 text-accent shrink-0" />
          <h2 className="text-sm font-bold text-foreground">Cây mục tiêu chiến lược (Company OKRs)</h2>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface-2 px-3 py-1.5 text-xs font-semibold text-foreground hover:border-accent cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Thêm OKR</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreateOkr} className="rounded-xl border border-line bg-surface-2/60 p-3 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_100px] gap-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Mục tiêu công ty (VD: Đạt 98% cam kết SLA toàn quốc)"
              className="h-9 rounded-lg border border-line bg-surface px-3 text-xs text-foreground"
              required
            />
            <select
              value={quarter}
              onChange={(e) => setQuarter(e.target.value as typeof quarter)}
              className="h-9 rounded-lg border border-line bg-surface px-2 text-xs font-semibold text-foreground"
            >
              <option value="Q1">Q1</option>
              <option value="Q2">Q2</option>
              <option value="Q3">Q3</option>
              <option value="Q4">Q4</option>
            </select>
          </div>
          <input
            type="text"
            value={krTitle}
            onChange={(e) => setKrTitle(e.target.value)}
            placeholder="Key Result đầu tiên (tùy chọn)"
            className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-xs text-foreground"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="inline-flex items-center rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-muted cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
            >
              {saving ? "Đang lưu..." : "Tạo OKR"}
            </button>
          </div>
        </form>
      )}

      {okrs.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted">
          Chưa có Company OKR nào. Nhấn &quot;Thêm OKR&quot; để liên kết chiến lược với danh mục dự án.
        </p>
      ) : (
        <div className="space-y-2.5">
          {okrs.map((okr) => {
            const isOpen = expanded[okr.id] ?? true;
            const pct = Math.min(100, Math.max(0, Math.round(okr.progressPercent)));
            return (
              <div key={okr.id} className="rounded-xl border border-line bg-surface-2/40 p-3 space-y-2">
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => ({ ...prev, [okr.id]: !isOpen }))}
                  className="flex w-full items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 text-muted shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted shrink-0" />
                    )}
                    <span className="inline-flex items-center rounded-md border border-accent/30 bg-accent/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-accent shrink-0">
                      {okr.quarter}/{okr.year}
                    </span>
                    <span className="text-xs font-bold text-foreground truncate">{okr.title}</span>
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums text-foreground shrink-0">
                    {pct}%
                  </span>
                </button>

                <div className="h-1.5 w-full rounded-full bg-surface-3 overflow-hidden">
                  <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
                </div>

                {isOpen && okr.keyResults.length > 0 && (
                  <div className="pl-6 pt-1 space-y-1.5">
                    {okr.keyResults.map((kr) => {
                      const ratio =
                        kr.targetValue > 0 ? Math.min(100, Math.round((kr.currentValue / kr.targetValue) * 100)) : 0;
                      return (
                        <div key={kr.id} className="rounded-lg border border-line/70 bg-surface px-3 py-2 space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-foreground truncate">{kr.title}</span>
                            <span className="font-mono text-[11px] tabular-nums text-muted shrink-0">
                              {kr.currentValue}/{kr.targetValue} {kr.unit} ({ratio}%)
                            </span>
                          </div>
                          {kr.projectLinks && kr.projectLinks.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1 pt-0.5">
                              {kr.projectLinks.map((link) => (
                                <span
                                  key={link.project.id}
                                  className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-muted"
                                >
                                  <Link2 className="h-2.5 w-2.5" />
                                  {link.project.key}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
