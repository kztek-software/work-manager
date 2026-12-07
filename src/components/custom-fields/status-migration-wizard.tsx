"use client";

import * as React from "react";
import { ArrowRight, CheckCircle2, Workflow } from "lucide-react";
import { KzModal } from "@/components/ui/kz-modal";

interface WorkflowStatusDto {
  id: string;
  key: string;
  name: string;
  color: string;
  statusCategory: string;
}

interface WorkflowTemplateDto {
  id: string;
  key: string;
  name: string;
  industry: string;
  statuses: WorkflowStatusDto[];
}

export interface StatusMigrationWizardProps {
  open: boolean;
  projectId: string;
  currentStatuses: Array<{ key: string; label: string; count: number }>;
  onClose: () => void;
  onMigrated: () => void;
}

export function StatusMigrationWizard({
  open,
  projectId,
  currentStatuses,
  onClose,
  onMigrated,
}: StatusMigrationWizardProps) {
  const [templates, setTemplates] = React.useState<WorkflowTemplateDto[]>([]);
  const [targetId, setTargetId] = React.useState<string>("");
  const [mapping, setMapping] = React.useState<Record<string, string>>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    fetch(`/api/projects/${projectId}/workflows`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!json?.templates) return;
        setTemplates(json.templates);
        if (json.templates.length > 0) setTargetId(json.templates[0].id);
      })
      .catch(() => {});
  }, [open, projectId]);

  const targetTemplate = templates.find((t) => t.id === targetId) ?? null;
  const allMapped =
    Boolean(targetTemplate) &&
    currentStatuses.every((s) => Boolean(mapping[s.key]));

  const handleMigrate = async () => {
    if (!targetTemplate || !allMapped) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/workflows/migrate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetTemplateId: targetTemplate.id, statusMapping: mapping }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.error || "Không thể chuyển đổi quy trình");
        return;
      }
      onMigrated();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KzModal
      open={open}
      onClose={onClose}
      size="lg"
      title={
        <span className="inline-flex items-center gap-2">
          <Workflow className="h-4 w-4 text-accent" />
          <span>Chuyển đổi Quy trình Trạng thái (EC-12)</span>
        </span>
      }
      description="Bắt buộc ánh xạ 100% trạng thái công việc hiện tại sang trạng thái mới trong mẫu quy trình đích."
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-foreground hover:bg-surface-2 cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            disabled={!allMapped || submitting}
            onClick={handleMigrate}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#D94814] px-4 text-xs font-semibold text-white hover:bg-[#B83B0E] disabled:opacity-45 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{submitting ? "Đang chuyển đổi..." : "Xác nhận chuyển quy trình"}</span>
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-foreground">Chọn mẫu quy trình đích (4 mẫu ngành BR-18)</label>
          <select
            value={targetId}
            onChange={(e) => {
              setTargetId(e.target.value);
              setMapping({});
            }}
            className="h-9 w-full rounded-xl border border-line bg-surface px-3 text-xs font-medium text-foreground focus:border-accent focus:outline-none"
          >
            {templates.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.name} ({tpl.industry})
              </option>
            ))}
          </select>
        </div>

        {errorMsg && (
          <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-2.5 text-xs font-semibold text-[#DC2626] dark:text-red-300">
            {errorMsg}
          </p>
        )}

        <div className="space-y-2">
          <p className="text-xs font-bold text-muted uppercase">Ánh xạ trạng thái cũ → mới (100% bắt buộc)</p>
          {currentStatuses.map((st) => (
            <div
              key={st.key}
              className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl border border-line bg-surface-2/40 px-3 py-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">{st.label}</span>
                <span className="font-mono text-[11px] tabular-nums text-muted">{st.count} việc</span>
              </div>
              <ArrowRight className="h-4 w-4 text-accent" />
              <select
                value={mapping[st.key] ?? ""}
                onChange={(e) => setMapping((prev) => ({ ...prev, [st.key]: e.target.value }))}
                className="h-8 rounded-lg border border-line bg-surface px-2 text-xs text-foreground focus:border-accent focus:outline-none"
              >
                <option value="">-- Chọn trạng thái đích --</option>
                {(targetTemplate?.statuses ?? []).map((dst) => (
                  <option key={dst.id} value={dst.id}>
                    {dst.name} ({dst.statusCategory})
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>
    </KzModal>
  );
}
