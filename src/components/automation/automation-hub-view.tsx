"use client";

import { useCallback, useEffect, useState } from "react";
import { Workflow, RefreshCw, ShieldCheck } from "lucide-react";
import { useKzConfirm } from "@/components/ui/kz-confirm-popover";
import { AutomationBuilderFlow } from "./automation-builder-flow";
import { AutomationTemplatesGrid, type AutomationTemplateItem } from "./automation-templates-grid";
import {
  AutomationLogsTable,
  AutomationRulesTable,
  type AutomationRuleRow,
  type ExecutionLogRow,
} from "./automation-rules-and-logs";

export function AutomationHubView() {
  const confirmAction = useKzConfirm();
  const [tab, setTab] = useState<"templates" | "builder" | "rules" | "logs">("templates");
  const [rules, setRules] = useState<AutomationRuleRow[]>([]);
  const [templates, setTemplates] = useState<AutomationTemplateItem[]>([]);
  const [logs, setLogs] = useState<ExecutionLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string>("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rulesRes, logsRes] = await Promise.all([
        fetch("/api/automations"),
        fetch("/api/automations/logs?limit=30"),
      ]);
      if (rulesRes.ok) {
        const data = await rulesRes.json();
        setRules(Array.isArray(data.rules) ? data.rules : []);
        setTemplates(Array.isArray(data.templates) ? data.templates : []);
      }
      if (logsRes.ok) {
        const logData = await logsRes.json();
        setLogs(Array.isArray(logData.logs) ? logData.logs : []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function toggleRule(rule: AutomationRuleRow) {
    const res = await fetch(`/api/automations/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !rule.isActive }),
    });
    if (res.ok) {
      setToast(`Đã ${rule.isActive ? "tạm dừng" : "bật"} quy tắc "${rule.name}"`);
      void loadData();
    }
  }

  async function dryRunRule(rule: AutomationRuleRow) {
    const res = await fetch(`/api/automations/${rule.id}/test`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        triggerEvent: rule.triggerType,
        entityType: "TASK",
        entityId: "dry-run-preview",
        payload: { status: "IN_REVIEW", priority: "URGENT" },
        hopCount: 0,
        dryRun: true,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setToast(
      res.ok
        ? `Chạy thử "${rule.name}": ${data.status ?? "SUCCESS"} (hop ${data.hopCount ?? 0}/${rule.maxHops})`
        : data.error || "Chạy thử thất bại"
    );
    void loadData();
  }

  async function deleteRule(rule: AutomationRuleRow) {
    const ok = await confirmAction({
      title: "Xóa quy tắc tự động hóa",
      message: `Xóa vĩnh viễn quy tắc "${rule.name}"? Hành động không thể hoàn tác.`,
      confirmLabel: "Xóa quy tắc",
      tone: "danger",
    });
    if (!ok) return;
    const res = await fetch(`/api/automations/${rule.id}`, { method: "DELETE" });
    if (res.ok) {
      setToast(`Đã xóa quy tắc "${rule.name}"`);
      void loadData();
    }
  }

  const activeTemplateKeys = new Set(
    rules.filter((r) => r.templateKey && r.isActive).map((r) => r.templateKey!)
  );

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-accent/15 text-accent border border-accent/30">
            <Workflow className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-foreground tracking-tight">
              No-Code Visual Automation Hub
            </h1>
            <p className="text-xs text-muted">
              Tự động hóa quy trình KHI → NẾU → THỰC HIỆN với chốt chặn chống lặp ≤ 3 bước nhảy
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface-2 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {toast && (
        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-b border-line pb-2">
        {[
          { id: "templates", label: `12 Mẫu 1 chạm (${templates.length})` },
          { id: "builder", label: "Trình dựng 3 bước" },
          { id: "rules", label: `Quy tắc đang có (${rules.length})` },
          { id: "logs", label: `Nhật ký chạy (${logs.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`inline-flex items-center rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
              tab === item.id ? "bg-accent text-white shadow-sm" : "bg-surface-2 text-muted hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "templates" && (
        <AutomationTemplatesGrid
          templates={templates}
          activeTemplateKeys={activeTemplateKeys}
          onActivated={() => {
            setToast("Đã kích hoạt mẫu tự động hóa 1 chạm");
            void loadData();
          }}
        />
      )}

      {tab === "builder" && (
        <div className="rounded-2xl border border-line bg-surface p-5">
          <AutomationBuilderFlow
            onCreated={() => {
              setToast("Đã tạo và bật quy tắc tự động hóa mới");
              setTab("rules");
              void loadData();
            }}
          />
        </div>
      )}

      {tab === "rules" && (
        <AutomationRulesTable
          rules={rules}
          onToggle={(r) => void toggleRule(r)}
          onDryRun={(r) => void dryRunRule(r)}
          onDelete={(r) => void deleteRule(r)}
        />
      )}

      {tab === "logs" && <AutomationLogsTable logs={logs} />}
    </div>
  );
}
