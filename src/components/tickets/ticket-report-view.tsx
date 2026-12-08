"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FolderKanban,
  Loader2,
  RefreshCw,
  Star,
  Ticket,
  Users,
} from "lucide-react";
import { Dropdown } from "primereact/dropdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, initials } from "@/components/ui/avatar";

type TicketReportPayload = {
  range: string;
  summary: {
    total: number;
    open: number;
    closed: number;
    cancelled: number;
    resolutionRate: number;
    avgFirstResponseHours: number | null;
    avgResolutionHours: number | null;
    avgCsatRating: number | null;
    csatCount: number;
    slaBreachedCount: number;
  };
  trend: Array<{ date: string; label: string; created: number; closed: number }>;
  byStatus: Array<{ key: string; label: string; count: number }>;
  byType: Array<{ key: string; label: string; count: number }>;
  byPriority: Array<{ key: string; label: string; count: number }>;
  byProject: Array<{
    projectId: string;
    projectKey: string;
    projectName: string;
    total: number;
    open: number;
    closed: number;
    cancelled: number;
    resolutionRate: number;
  }>;
  byAssignee: Array<{
    userId: string;
    name: string;
    avatarColor: string;
    total: number;
    open: number;
    closed: number;
    avgResolutionHours: number | null;
  }>;
  rows: Array<{
    trackingCode: string;
    title: string;
    status: string;
    type: string;
    priority: string;
    projectName: string;
    customerName: string;
    customerCompany: string;
    customerEmail: string;
    assigneeName: string;
    createdAt: string;
    resolvedAt: string | null;
    csatRating: number | null;
  }>;
};

const RANGE_OPTIONS = [
  { label: "7 ngày qua", value: "7D" },
  { label: "30 ngày qua", value: "30D" },
  { label: "90 ngày qua", value: "90D" },
  { label: "Tháng này", value: "THIS_MONTH" },
  { label: "Toàn bộ thời gian", value: "ALL" },
  { label: "Tùy chọn ngày...", value: "CUSTOM" },
];

function fmtHours(h: number | null): string {
  if (h === null) return "—";
  if (h < 1) return `${Math.round(h * 60)} phút`;
  if (h < 24) return `${h} giờ`;
  return `${Math.round((h / 24) * 10) / 10} ngày`;
}

export function TicketReportView({
  projects,
  canAssign,
  initialProjectId = "ALL",
}: {
  projects: Array<{ id: string; name: string; key: string }>;
  canAssign: boolean;
  initialProjectId?: string;
}) {
  const [projectId, setProjectId] = useState(initialProjectId || "ALL");
  const [range, setRange] = useState("30D");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [data, setData] = useState<TicketReportPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      qs.set("projectId", projectId);
      qs.set("range", range);
      if (range === "CUSTOM") {
        if (dateFrom) qs.set("from", dateFrom);
        if (dateTo) qs.set("to", dateTo);
      }
      const res = await fetch(`/api/tickets/report?${qs.toString()}`, {
        credentials: "same-origin",
      });
      if (res.ok) {
        setData(await res.json());
      }
    } catch (err) {
      console.error("Lỗi tải báo cáo ticket:", err);
    } finally {
      setLoading(false);
    }
  }, [projectId, range, dateFrom, dateTo]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  async function handleExportExcel() {
    if (!data) return;
    setExporting(true);
    try {
      const ExcelJS = (await import("exceljs")).default;
      const wb = new ExcelJS.Workbook();
      wb.creator = "KZTEK Work Management";
      wb.created = new Date();

      const wsSummary = wb.addWorksheet("Tổng quan Ticket");
      wsSummary.columns = [
        { header: "Chỉ số", key: "metric", width: 34 },
        { header: "Giá trị", key: "value", width: 22 },
      ];
      wsSummary.addRows([
        { metric: "Tổng số ticket tiếp nhận", value: data.summary.total },
        { metric: "Đang mở / đang xử lý", value: data.summary.open },
        { metric: "Đã đóng (hoàn thành)", value: data.summary.closed },
        { metric: "Đã hủy", value: data.summary.cancelled },
        { metric: "Tỷ lệ đóng thành công (%)", value: `${data.summary.resolutionRate}%` },
        { metric: "Thời gian phản hồi đầu tiên TB", value: fmtHours(data.summary.avgFirstResponseHours) },
        { metric: "Thời gian xử lý hoàn tất TB", value: fmtHours(data.summary.avgResolutionHours) },
        { metric: "Điểm hài lòng khách hàng (CSAT)", value: data.summary.avgCsatRating ? `${data.summary.avgCsatRating}/5 (${data.summary.csatCount} đánh giá)` : "Chưa có" },
        { metric: "Ticket vi phạm SLA", value: data.summary.slaBreachedCount },
      ]);
      wsSummary.getRow(1).font = { bold: true };

      const wsRows = wb.addWorksheet("Chi tiết Ticket");
      wsRows.columns = [
        { header: "Mã tra cứu", key: "trackingCode", width: 14 },
        { header: "Tiêu đề", key: "title", width: 38 },
        { header: "Trạng thái", key: "status", width: 16 },
        { header: "Phân loại", key: "type", width: 20 },
        { header: "Ưu tiên", key: "priority", width: 14 },
        { header: "Dự án", key: "projectName", width: 26 },
        { header: "Khách hàng", key: "customerName", width: 22 },
        { header: "Đơn vị", key: "customerCompany", width: 22 },
        { header: "Người xử lý", key: "assigneeName", width: 20 },
        { header: "Ngày tạo", key: "createdAt", width: 18 },
        { header: "Ngày đóng", key: "resolvedAt", width: 18 },
        { header: "CSAT", key: "csatRating", width: 10 },
      ];
      for (const r of data.rows) {
        wsRows.addRow({
          ...r,
          createdAt: new Date(r.createdAt).toLocaleString("vi-VN"),
          resolvedAt: r.resolvedAt ? new Date(r.resolvedAt).toLocaleString("vi-VN") : "",
          csatRating: r.csatRating ?? "",
        });
      }
      wsRows.getRow(1).font = { bold: true };

      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bao-cao-ticket-khach-hang-${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Lỗi xuất Excel báo cáo ticket:", err);
    } finally {
      setExporting(false);
    }
  }

  const projectDropdownOptions = [
    { label: "Tất cả dự án", value: "ALL" },
    ...(canAssign ? [{ label: "Chưa gán dự án (chờ điều phối)", value: "UNASSIGNED" }] : []),
    ...projects.map((p) => ({ label: `${p.name} (${p.key})`, value: p.id })),
  ];

  const maxTrendVal = Math.max(
    1,
    ...(data?.trend.map((b) => Math.max(b.created, b.closed)) ?? [1])
  );

  return (
    <div className="p-2.5 space-y-2 w-full">
      {/* Filter & Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface p-2 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Dropdown
            value={projectId}
            options={projectDropdownOptions}
            onChange={(e) => setProjectId(e.value)}
            filter={projects.length > 5}
            filterPlaceholder="Tìm dự án..."
            className="p-inputtext-sm h-8 w-[220px] text-xs font-semibold bg-surface-2 border border-line rounded-xl"
          />
          <Dropdown
            value={range}
            options={RANGE_OPTIONS}
            onChange={(e) => setRange(e.value)}
            className="p-inputtext-sm h-8 w-[150px] text-xs font-semibold bg-surface-2 border border-line rounded-xl"
          />
          {range === "CUSTOM" && (
            <div className="flex items-center gap-1.5">
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="h-8 w-[130px] text-xs bg-surface-2 border border-line rounded-xl px-2"
              />
              <span className="text-xs text-muted">→</span>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="h-8 w-[130px] text-xs bg-surface-2 border border-line rounded-xl px-2"
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadReport()}
            disabled={loading}
            className="h-8 px-2.5 text-xs font-semibold rounded-xl border-line bg-surface-2 hover:bg-surface-3 gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleExportExcel}
            disabled={exporting || !data}
            className="h-8 px-3 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm gap-1.5 cursor-pointer"
          >
            {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            <span>Xuất Excel (.xlsx)</span>
          </Button>
        </div>
      </div>

      {loading && !data ? (
        <div className="flex items-center justify-center py-12 text-xs text-muted gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-accent" />
          <span>Đang tổng hợp báo cáo Ticket khách hàng...</span>
        </div>
      ) : data ? (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5">
            <div className="rounded-xl border border-line bg-surface p-2.5 space-y-0.5 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
                <span>Tổng tiếp nhận</span>
                <Ticket className="h-3.5 w-3.5 text-accent" />
              </div>
              <div className="text-xl font-black text-foreground leading-tight">{data.summary.total}</div>
              <div className="text-[10px] text-muted">Đã hủy: {data.summary.cancelled}</div>
            </div>

            <div className="rounded-xl border border-line bg-surface p-2.5 space-y-0.5 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
                <span>Đã đóng</span>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              </div>
              <div className="text-xl font-black text-emerald-600 leading-tight">{data.summary.closed}</div>
              <div className="text-[10px] font-semibold text-emerald-600">
                Tỷ lệ giải quyết: {data.summary.resolutionRate}%
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface p-2.5 space-y-0.5 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
                <span>Đang mở / xử lý</span>
                <BarChart3 className="h-3.5 w-3.5 text-amber-500" />
              </div>
              <div className="text-xl font-black text-amber-600 leading-tight">{data.summary.open}</div>
              <div className="text-[10px] text-muted">Cần theo dõi xử lý</div>
            </div>

            <div className="rounded-xl border border-line bg-surface p-2.5 space-y-0.5 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
                <span>Phản hồi đầu TB</span>
                <Clock className="h-3.5 w-3.5 text-blue-500" />
              </div>
              <div className="text-xl font-black text-foreground leading-tight">
                {fmtHours(data.summary.avgFirstResponseHours)}
              </div>
              <div className="text-[10px] text-muted">Từ tạo → tiếp nhận</div>
            </div>

            <div className="rounded-xl border border-line bg-surface p-2.5 space-y-0.5 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
                <span>Thời gian đóng TB</span>
                <Clock className="h-3.5 w-3.5 text-purple-500" />
              </div>
              <div className="text-xl font-black text-foreground leading-tight">
                {fmtHours(data.summary.avgResolutionHours)}
              </div>
              <div className="text-[10px] text-muted">Từ tạo → đóng ticket</div>
            </div>

            <div className="rounded-xl border border-line bg-surface p-2.5 space-y-0.5 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
                <span>CSAT & SLA</span>
                {data.summary.slaBreachedCount > 0 ? (
                  <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
                ) : (
                  <Star className="h-3.5 w-3.5 text-amber-500" />
                )}
              </div>
              <div className="text-xl font-black text-foreground leading-tight">
                {data.summary.avgCsatRating ? `${data.summary.avgCsatRating}/5` : "—"}
              </div>
              <div className="text-[10px] text-muted">
                Vi phạm SLA:{" "}
                <strong className={data.summary.slaBreachedCount > 0 ? "text-rose-600" : "text-emerald-600"}>
                  {data.summary.slaBreachedCount}
                </strong>
              </div>
            </div>
          </div>

          {/* Trend Chart: Created vs Closed */}
          <div className="rounded-xl border border-line bg-surface p-2.5 space-y-1.5 shadow-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-baseline gap-2 flex-wrap">
                <h3 className="text-xs font-bold text-foreground">
                  Xu hướng Tiếp nhận &amp; Đóng Ticket theo thời gian
                </h3>
                <span className="text-[11px] text-muted hidden sm:inline">
                  — So sánh lượng yêu cầu mới và lượng ticket đã giải quyết
                </span>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5 text-muted">
                  <span className="h-2.5 w-2.5 rounded-sm bg-accent" /> Tiếp nhận mới
                </span>
                <span className="inline-flex items-center gap-1.5 text-muted">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Đã đóng
                </span>
              </div>
            </div>

            {data.trend.length === 0 ? (
              <div className="py-5 text-center text-xs text-muted">Chưa có dữ liệu trong khoảng thời gian này.</div>
            ) : (
              <div className="overflow-x-auto">
                <div className="flex items-end gap-1.5 h-24 min-w-[480px] pt-2">
                  {data.trend.map((b) => (
                    <div key={b.date} className="flex-1 flex flex-col items-center gap-1 min-w-[20px]">
                      <div className="w-full flex items-end justify-center gap-0.5 h-16">
                        <div
                          title={`${b.label}: ${b.created} tiếp nhận mới`}
                          className="w-2.5 sm:w-3 rounded-t bg-accent/85 hover:bg-accent transition-all"
                          style={{ height: `${Math.max(b.created > 0 ? 10 : 3, (b.created / maxTrendVal) * 100)}%` }}
                        />
                        <div
                          title={`${b.label}: ${b.closed} đã đóng`}
                          className="w-2.5 sm:w-3 rounded-t bg-emerald-500/85 hover:bg-emerald-500 transition-all"
                          style={{ height: `${Math.max(b.closed > 0 ? 10 : 3, (b.closed / maxTrendVal) * 100)}%` }}
                        />
                      </div>
                      <span className="text-[9px] text-muted font-mono whitespace-nowrap">{b.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 3 Breakdown Cards: Status, Type, Priority */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
            {[
              { title: "Phân bổ theo Trạng thái", items: data.byStatus, barColor: "bg-accent" },
              { title: "Phân bổ theo Loại sự cố", items: data.byType, barColor: "bg-blue-500" },
              { title: "Phân bổ theo Mức độ ưu tiên", items: data.byPriority, barColor: "bg-amber-500" },
            ].map((section) => (
              <div key={section.title} className="rounded-xl border border-line bg-surface p-2.5 space-y-2 shadow-xs">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-foreground">
                  {section.title}
                </h3>
                <div className="space-y-1.5 max-h-[124px] overflow-y-auto pr-0.5">
                  {section.items.map((item) => {
                    const pct = data.summary.total > 0 ? Math.round((item.count / data.summary.total) * 100) : 0;
                    return (
                      <div key={item.key} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[11.5px]">
                          <span className="font-medium text-foreground">{item.label}</span>
                          <span className="font-mono text-[11px] text-muted">
                            <strong className="text-foreground">{item.count}</strong> ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
                          <div className={`h-full rounded-full ${section.barColor}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* 2 Detailed Tables: By Project & By Assignee */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-line bg-surface overflow-hidden shadow-xs">
              <div className="flex items-center gap-2 px-3 py-2 border-b border-line bg-surface-2/40">
                <FolderKanban className="h-3.5 w-3.5 text-accent" />
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-foreground">
                  Thống kê theo Dự án ({data.byProject.length})
                </h3>
              </div>
              <div className="overflow-x-auto max-h-[115px] overflow-y-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-surface-2/50 border-b border-line text-[10px] uppercase text-muted sticky top-0">
                    <tr>
                      <th className="px-3 py-1.5">Dự án</th>
                      <th className="px-2.5 py-1.5 text-center">Tổng</th>
                      <th className="px-2.5 py-1.5 text-center">Đang mở</th>
                      <th className="px-2.5 py-1.5 text-center">Đã đóng</th>
                      <th className="px-3 py-1.5 text-right">Tỷ lệ đóng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60">
                    {data.byProject.map((p) => (
                      <tr key={p.projectId} className="hover:bg-surface-2/40">
                        <td className="px-3 py-1.5 font-semibold text-foreground">
                          <span className="font-mono text-[10px] text-accent bg-accent/10 px-1.5 py-0.5 rounded mr-1.5">
                            {p.projectKey}
                          </span>
                          {p.projectName}
                        </td>
                        <td className="px-2.5 py-1.5 text-center font-bold">{p.total}</td>
                        <td className="px-2.5 py-1.5 text-center text-amber-600 font-semibold">{p.open}</td>
                        <td className="px-2.5 py-1.5 text-center text-emerald-600 font-semibold">{p.closed}</td>
                        <td className="px-3 py-1.5 text-right font-mono font-bold text-foreground">
                          {p.resolutionRate}%
                        </td>
                      </tr>
                    ))}
                    {data.byProject.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-3 py-3 text-center text-muted">
                          Chưa có dữ liệu ticket.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface overflow-hidden shadow-xs">
              <div className="flex items-center gap-2 px-3 py-2 border-b border-line bg-surface-2/40">
                <Users className="h-3.5 w-3.5 text-accent" />
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-foreground">
                  Hiệu suất theo Nhân sự xử lý ({data.byAssignee.length})
                </h3>
              </div>
              <div className="overflow-x-auto max-h-[115px] overflow-y-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-surface-2/50 border-b border-line text-[10px] uppercase text-muted sticky top-0">
                    <tr>
                      <th className="px-3 py-1.5">Nhân sự</th>
                      <th className="px-2.5 py-1.5 text-center">Tổng</th>
                      <th className="px-2.5 py-1.5 text-center">Đang xử lý</th>
                      <th className="px-2.5 py-1.5 text-center">Đã đóng</th>
                      <th className="px-3 py-1.5 text-right">TB xử lý</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60">
                    {data.byAssignee.map((a) => (
                      <tr key={a.userId} className="hover:bg-surface-2/40">
                        <td className="px-3 py-1.5 font-semibold text-foreground">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-5 w-5 text-[9px] shrink-0">
                              <AvatarFallback color={a.avatarColor}>{initials(a.name)}</AvatarFallback>
                            </Avatar>
                            <span className="truncate">{a.name}</span>
                          </div>
                        </td>
                        <td className="px-2.5 py-1.5 text-center font-bold">{a.total}</td>
                        <td className="px-2.5 py-1.5 text-center text-amber-600 font-semibold">{a.open}</td>
                        <td className="px-2.5 py-1.5 text-center text-emerald-600 font-semibold">{a.closed}</td>
                        <td className="px-3 py-1.5 text-right font-mono text-muted">
                          {fmtHours(a.avgResolutionHours)}
                        </td>
                      </tr>
                    ))}
                    {data.byAssignee.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-3 py-3 text-center text-muted">
                          Chưa có dữ liệu nhân sự xử lý.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
