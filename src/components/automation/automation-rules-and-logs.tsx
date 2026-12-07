"use client";

import { Play, Trash2, Activity, Power } from "lucide-react";

export interface AutomationRuleRow {
  id: string;
  name: string;
  description: string | null;
  templateKey: string | null;
  triggerType: string;
  isActive: boolean;
  maxHops: number;
  executionCount: number;
  lastExecutedAt: string | null;
}

export interface ExecutionLogRow {
  id: string;
  triggerEvent: string;
  entityType: string;
  entityId: string;
  hopCount: number;
  status: string;
  durationMs: number;
  executedAt: string;
  rule?: { name: string };
}

export function AutomationRulesTable({
  rules,
  onToggle,
  onDryRun,
  onDelete,
}: {
  rules: AutomationRuleRow[];
  onToggle: (rule: AutomationRuleRow) => void;
  onDryRun: (rule: AutomationRuleRow) => void;
  onDelete: (rule: AutomationRuleRow) => void;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface overflow-x-auto">
      <table className="w-full text-xs" style={{ tableLayout: "fixed" }}>
        <thead className="border-b border-line bg-surface-2/70 text-left text-[11px] uppercase text-muted">
          <tr>
            <th className="px-4 py-3">Quy tắc</th>
            <th className="w-[170px] px-3 py-3">Sự kiện</th>
            <th className="w-[110px] px-3 py-3">Chống lặp</th>
            <th className="w-[90px] px-3 py-3 text-right">Số lần</th>
            <th className="w-[150px] px-3 py-3 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rules.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-4 py-8 text-center text-muted">
                Chưa có quy tắc nào. Hãy bật nhanh từ thư viện 12 mẫu!
              </td>
            </tr>
          ) : (
            rules.map((r) => (
              <tr key={r.id} className="hover:bg-surface-2/50">
                <td className="px-4 py-3">
                  <div className="font-bold text-foreground truncate">{r.name}</div>
                  {r.description && <div className="text-[11px] text-muted truncate">{r.description}</div>}
                </td>
                <td className="px-3 py-3 font-mono text-[11px] text-muted truncate">{r.triggerType}</td>
                <td className="px-3 py-3">
                  <span className="inline-flex items-center rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                    ≤ {r.maxHops} hop
                  </span>
                </td>
                <td className="px-3 py-3 text-right font-mono tabular-nums">{r.executionCount}</td>
                <td className="px-3 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggle(r)}
                      title={r.isActive ? "Tạm dừng" : "Kích hoạt"}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer ${
                        r.isActive
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "border-line bg-surface-2 text-muted"
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDryRun(r)}
                      title="Chạy thử (Dry-run)"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-2 text-foreground hover:border-accent cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(r)}
                      title="Xóa quy tắc"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-2 text-muted hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function AutomationLogsTable({ logs }: { logs: ExecutionLogRow[] }) {
  return (
    <div className="rounded-2xl border border-line bg-surface overflow-x-auto">
      <table className="w-full text-xs" style={{ tableLayout: "fixed" }}>
        <thead className="border-b border-line bg-surface-2/70 text-left text-[11px] uppercase text-muted">
          <tr>
            <th className="px-4 py-3">Quy tắc / Đối tượng</th>
            <th className="w-[160px] px-3 py-3">Sự kiện</th>
            <th className="w-[90px] px-3 py-3">Hop</th>
            <th className="w-[120px] px-3 py-3">Kết quả</th>
            <th className="w-[90px] px-3 py-3 text-right">Độ trễ</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {logs.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-4 py-8 text-center text-muted">
                <Activity className="h-5 w-5 mx-auto mb-1 opacity-50" />
                Chưa có lịch sử thực thi nào.
              </td>
            </tr>
          ) : (
            logs.map((log) => (
              <tr key={log.id} className="hover:bg-surface-2/50">
                <td className="px-4 py-2.5 truncate">
                  <span className="font-semibold text-foreground">{log.rule?.name ?? log.entityType}</span>
                  <span className="ml-2 font-mono text-[10px] text-muted">{log.entityId}</span>
                </td>
                <td className="px-3 py-2.5 font-mono text-[11px] text-muted truncate">{log.triggerEvent}</td>
                <td className="px-3 py-2.5 font-mono tabular-nums">{log.hopCount}/3</td>
                <td className="px-3 py-2.5">
                  <span className="inline-flex items-center rounded-full border border-line bg-surface-2 px-2 py-0.5 text-[10px] font-bold">
                    {log.status}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums">{log.durationMs}ms</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
