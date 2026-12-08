"use client";

import { useState } from "react";
import { Target, Plus, ChevronDown, ChevronRight, Link2, Pencil, Trash2, X } from "lucide-react";
import { useKzConfirm } from "@/components/ui/kz-confirm-popover";
import { OkrCreateForm } from "./okr-create-form";
import { OkrEditInline } from "./okr-edit-inline";
import { OkrLinkProjectPicker } from "./okr-link-project-picker";

export interface PortfolioProjectOption {
  id: string;
  key: string;
  name: string;
  avgProgress?: number;
}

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
  projects?: PortfolioProjectOption[];
  onCreated: () => void;
}

export function OkrTreePanel({ okrs, projects = [], onCreated }: OkrTreePanelProps) {
  const confirmAction = useKzConfirm();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [linkingId, setLinkingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  async function handleUnlinkProject(okrId: string, keyResultId: string, projectId: string) {
    const res = await fetch(
      `/api/okrs/${okrId}/link-project?keyResultId=${encodeURIComponent(keyResultId)}&projectId=${encodeURIComponent(projectId)}`,
      { method: "DELETE" }
    );
    if (res.ok) onCreated();
  }

  async function handleDeleteOkr(okr: CompanyOkrRow) {
    const ok = await confirmAction({
      title: "Xóa mục tiêu (OKR)",
      message: `Xóa vĩnh viễn mục tiêu "${okr.title}" và toàn bộ Key Results trực thuộc? Hành động không thể hoàn tác.`,
      confirmLabel: "Xóa mục tiêu",
      tone: "danger",
    });
    if (!ok) return;
    setDeletingId(okr.id);
    try {
      const res = await fetch(`/api/okrs/${okr.id}`, { method: "DELETE" });
      if (res.ok) {
        if (editingId === okr.id) setEditingId(null);
        onCreated();
      }
    } finally {
      setDeletingId(null);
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
        <OkrCreateForm
          onCancel={() => setShowForm(false)}
          onCreated={() => {
            setShowForm(false);
            onCreated();
          }}
        />
      )}

      {okrs.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted">
          Chưa có Company OKR nào. Nhấn &quot;Thêm OKR&quot; để liên kết chiến lược với danh mục dự án.
        </p>
      ) : (
        <div className="space-y-2.5">
          {okrs.map((okr) => {
            const isOpen = expanded[okr.id] ?? true;
            const isEditing = editingId === okr.id;
            const isLinking = linkingId === okr.id;
            const pct = Math.min(100, Math.max(0, Math.round(okr.progressPercent)));
            return (
              <div key={okr.id} className="rounded-xl border border-line bg-surface-2/40 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setExpanded((prev) => ({ ...prev, [okr.id]: !isOpen }))}
                    className="flex flex-1 min-w-0 items-center gap-2 text-left cursor-pointer"
                  >
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 text-muted shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted shrink-0" />
                    )}
                    <span className="inline-flex items-center rounded-md border border-accent/30 bg-accent/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-accent shrink-0">
                      {okr.quarter}/{okr.year}
                    </span>
                    <span className="text-xs font-bold text-foreground truncate">{okr.title}</span>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="font-mono text-xs font-bold tabular-nums text-foreground mr-0.5">{pct}%</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setLinkingId(isLinking ? null : okr.id);
                      }}
                      title="Gắn dự án vào mục tiêu để cuộn tiến độ tự động"
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-line bg-surface px-2 text-[11px] font-semibold text-foreground hover:border-accent hover:text-accent cursor-pointer"
                    >
                      <Link2 className="h-3 w-3" />
                      <span>+ Gắn Dự án</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLinkingId(null);
                        setEditingId(isEditing ? null : okr.id);
                      }}
                      title="Sửa mục tiêu & cập nhật tiến độ"
                      aria-label={`Sửa ${okr.title}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:text-foreground hover:border-accent cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === okr.id}
                      onClick={() => void handleDeleteOkr(okr)}
                      title="Xóa mục tiêu"
                      aria-label={`Xóa ${okr.title}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:text-red-600 dark:hover:text-red-400 hover:border-red-500/40 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="h-1.5 w-full rounded-full bg-surface-3 overflow-hidden">
                  <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
                </div>

                {isLinking && (
                  <OkrLinkProjectPicker
                    okr={okr}
                    projects={projects}
                    onClose={() => setLinkingId(null)}
                    onLinked={() => {
                      setLinkingId(null);
                      onCreated();
                    }}
                  />
                )}

                {isEditing ? (
                  <OkrEditInline
                    okr={okr}
                    onCancel={() => setEditingId(null)}
                    onSaved={() => {
                      setEditingId(null);
                      onCreated();
                    }}
                  />
                ) : (
                  isOpen && okr.keyResults.length > 0 && (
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
                                {kr.projectLinks.map((link) => {
                                  const matched = projectMap.get(link.project.id);
                                  return (
                                    <span
                                      key={link.project.id}
                                      className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[10px] font-semibold text-foreground"
                                    >
                                      <Link2 className="h-2.5 w-2.5 text-accent" />
                                      <span>{link.project.key}</span>
                                      {typeof matched?.avgProgress === "number" && (
                                        <span className="font-mono tabular-nums text-accent">
                                          {Math.round(matched.avgProgress)}%
                                        </span>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => void handleUnlinkProject(okr.id, kr.id, link.project.id)}
                                        title={`Gỡ liên kết ${link.project.key}`}
                                        aria-label={`Gỡ liên kết ${link.project.key}`}
                                        className="ml-0.5 inline-flex h-3.5 w-3.5 items-center justify-center rounded-full text-muted hover:text-red-600 cursor-pointer"
                                      >
                                        <X className="h-2.5 w-2.5" />
                                      </button>
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
