"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Upload } from "lucide-react";
import { KzModal } from "@/components/ui/kz-modal";
import { useKzToast } from "@/components/ui/kz-toast";
import type { CsvTaskRow, ImportRowError } from "@/contracts/bulk-and-io";

interface DryRunResult {
  totalRows: number;
  validCount: number;
  errorCount: number;
  preview: CsvTaskRow[];
  errors: ImportRowError[];
}

export interface ExcelIoModalProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  projectKey: string;
  canImport: boolean;
  onImported: () => void;
}

export function ExcelIoModal({
  open,
  onClose,
  projectId,
  projectKey,
  canImport,
  onImported,
}: ExcelIoModalProps) {
  const { pushToast } = useKzToast();
  const [tab, setTab] = React.useState<"export" | "import">("export");
  const [csvText, setCsvText] = React.useState("");
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [dryRun, setDryRun] = React.useState<DryRunResult | null>(null);
  const [busy, setBusy] = React.useState(false);

  const handleExport = (format: "csv" | "xlsx") => {
    window.open(
      `/api/projects/${encodeURIComponent(projectId)}/tasks/export?format=${format}`,
      "_blank",
      "noopener,noreferrer"
    );
    pushToast({
      title: `Đang tải xuống tệp ${format.toUpperCase()} (${projectKey})`,
      variant: "info",
    });
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      pushToast({ title: "Tệp vượt quá giới hạn 5 MB", variant: "error" });
      return;
    }
    const text = await file.text();
    setFileName(file.name);
    setCsvText(text);
    setDryRun(null);
  };

  const runImportRequest = async (isDryRun: boolean) => {
    if (!csvText.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/tasks/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ csvText, dryRun: isDryRun }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast({ title: data.error ?? "Lỗi nhập dữ liệu", variant: "error" });
        return;
      }
      if (isDryRun) {
        setDryRun({
          totalRows: data.totalRows ?? 0,
          validCount: data.validCount ?? 0,
          errorCount: data.errorCount ?? 0,
          preview: data.preview ?? [],
          errors: data.errors ?? [],
        });
      } else {
        pushToast({
          title: `Đã nhập thành công ${data.importedCount ?? 0} công việc`,
          variant: "success",
        });
        setCsvText("");
        setFileName(null);
        setDryRun(null);
        onImported();
        onClose();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <KzModal
      open={open}
      onClose={onClose}
      size="lg"
      title={
        <span className="inline-flex items-center gap-2">
          <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
          <span>Nhập / Xuất Excel & CSV — Dự án {projectKey}</span>
        </span>
      }
      description="Xuất streaming UTF-8 BOM / Excel .xlsx chống CSV Formula Injection và nhập dữ liệu kiểm định Zod (tối đa 5.000 dòng / 5 MB)."
    >
      <div className="space-y-4 text-xs">
        <div className="inline-flex rounded-xl border border-line bg-surface-2/60 p-0.5 gap-1">
          <button
            type="button"
            onClick={() => setTab("export")}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 font-semibold cursor-pointer ${
              tab === "export" ? "bg-[#D94814] text-white" : "text-muted hover:text-foreground"
            }`}
          >
            <Download className="h-3.5 w-3.5" />
            <span>Xuất dữ liệu</span>
          </button>
          <button
            type="button"
            disabled={!canImport}
            onClick={() => setTab("import")}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 font-semibold cursor-pointer disabled:opacity-40 ${
              tab === "import" ? "bg-[#D94814] text-white" : "text-muted hover:text-foreground"
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Nhập CSV</span>
          </button>
        </div>

        {tab === "export" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-line bg-surface-2/40 p-4 space-y-2.5">
              <div className="font-semibold text-foreground">Xuất CSV (UTF-8 BOM Streaming)</div>
              <p className="text-[11px] text-muted">
                Tối ưu cho dữ liệu lớn tới 5.000+ dòng không tràn RAM, mở chuẩn tiếng Việt trên Microsoft Excel và tự động chặn công thức độc hại.
              </p>
              <button
                type="button"
                onClick={() => handleExport("csv")}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#D94814] px-3.5 font-semibold text-white hover:bg-[#B83B0E] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Tải xuống .CSV</span>
              </button>
            </div>

            <div className="rounded-xl border border-line bg-surface-2/40 p-4 space-y-2.5">
              <div className="font-semibold text-foreground">Xuất Excel (.XLSX OpenXML)</div>
              <p className="text-[11px] text-muted">
                Định dạng bảng tính Microsoft Excel chuẩn OpenXML nén nhẹ, sẵn sàng chia sẻ báo cáo tiến độ dự án.
              </p>
              <button
                type="button"
                onClick={() => handleExport("xlsx")}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 font-semibold text-foreground hover:bg-surface-2 cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" />
                <span>Tải xuống .XLSX</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-dashed border-line-strong bg-surface-2/50 px-3 font-semibold text-foreground hover:border-accent cursor-pointer">
                <Upload className="h-3.5 w-3.5 text-accent" />
                <span>{fileName ?? "Chọn tệp .csv (≤ 5 MB)"}</span>
                <input type="file" accept=".csv,text/csv" onChange={handleFilePick} className="hidden" />
              </label>
              <button
                type="button"
                disabled={!csvText.trim() || busy}
                onClick={() => void runImportRequest(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 font-semibold text-foreground hover:bg-surface-2 disabled:opacity-40 cursor-pointer"
              >
                <span>Kiểm định (Dry-Run)</span>
              </button>
              {dryRun && dryRun.validCount > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void runImportRequest(false)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#D94814] px-3.5 font-semibold text-white hover:bg-[#B83B0E] disabled:opacity-40 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Xác nhận nhập {dryRun.validCount} dòng</span>
                </button>
              )}
            </div>

            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => { setCsvText(e.target.value); setDryRun(null); }}
              placeholder={"Title,Status,Priority,Type,StoryPoints,DueDate\nThiết kế màn hình báo cáo,TODO,HIGH,TASK,5,2026-12-30"}
              className="w-full rounded-xl border border-line bg-surface p-2.5 font-mono text-[11px] text-foreground focus:border-accent focus:outline-none"
            />

            {dryRun && (
              <div className="rounded-xl border border-line bg-surface-2/40 p-3 space-y-2">
                <div className="flex items-center gap-3 text-xs font-semibold tabular-nums">
                  <span>Tổng: {dryRun.totalRows}</span>
                  <span className="text-emerald-600 dark:text-emerald-400">Hợp lệ: {dryRun.validCount}</span>
                  <span className="text-red-500">Lỗi: {dryRun.errorCount}</span>
                </div>
                {dryRun.errors.length > 0 && (
                  <ul className="max-h-28 overflow-y-auto space-y-1 text-[11px] text-red-500">
                    {dryRun.errors.slice(0, 15).map((err, i) => (
                      <li key={i} className="flex items-center gap-1.5">
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        <span>Dòng {err.row} ({err.field}): {err.message}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </KzModal>
  );
}
