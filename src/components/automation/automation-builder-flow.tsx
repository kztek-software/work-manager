"use client";

import { useState } from "react";
import { Zap, Filter, PlayCircle, ShieldAlert, Plus, Trash2, ArrowDown, Save } from "lucide-react";
import type {
  AutomationAction,
  AutomationActionType,
  AutomationCondition,
  AutomationConditionOperator,
  AutomationTriggerType,
} from "@/contracts/wave3-plan10-automation";
import {
  AUTOMATION_ACTION_OPTIONS,
  AUTOMATION_MAX_HOPS,
  AUTOMATION_OPERATOR_OPTIONS,
  AUTOMATION_TRIGGER_OPTIONS,
  validateAutomationDraft,
} from "@/lib/wave3-ui-logic";

export function AutomationBuilderFlow({ onCreated }: { onCreated: () => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [triggerType, setTriggerType] = useState<AutomationTriggerType>("TASK_STATUS_CHANGED");
  const [conditions, setConditions] = useState<AutomationCondition[]>([
    { field: "status", operator: "EQUALS", value: "IN_REVIEW" },
  ]);
  const [actions, setActions] = useState<AutomationAction[]>([
    { type: "SEND_NOTIFICATION", config: { message: "Công việc cần kiểm tra ngay" } },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const check = validateAutomationDraft({
      name,
      triggerType,
      conditions,
      actions,
      maxHops: AUTOMATION_MAX_HOPS,
    });
    if (!check.valid) {
      setError(check.errors.join(". "));
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/automations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          triggerType,
          triggerConfig: {},
          conditions,
          actions,
          isActive: true,
          maxHops: check.safeMaxHops,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Không thể lưu quy tắc tự động hóa");
        return;
      }
      setName("");
      setDescription("");
      onCreated();
    } catch {
      setError("Lỗi kết nối máy chủ khi lưu quy tắc");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-foreground">Trình dựng quy tắc 3 bước (No-Code)</h2>
          <p className="text-xs text-muted">Luồng dọc KHI SỰ KIỆN → NẾU ĐIỀU KIỆN → THỰC HIỆN HÀNH ĐỘNG</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
          <span>Giới hạn chống lặp: ≤ 3 bước nhảy</span>
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Tên quy tắc (VD: Cảnh báo việc khẩn cấp)"
          className="h-10 rounded-xl border border-line bg-surface-2 px-3 text-xs font-semibold text-foreground focus:border-accent focus:outline-none"
          required
        />
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Mô tả ngắn mục đích quy tắc (tùy chọn)"
          className="h-10 rounded-xl border border-line bg-surface-2 px-3 text-xs text-foreground focus:border-accent focus:outline-none"
        />
      </div>

      <div className="rounded-2xl border border-blue-500/35 bg-blue-500/6 p-4 space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
          <Zap className="h-4 w-4 shrink-0" />
          <span>1. KHI SỰ KIỆN (WHEN)</span>
        </div>
        <select
          value={triggerType}
          onChange={(e) => setTriggerType(e.target.value as AutomationTriggerType)}
          className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-foreground"
        >
          {AUTOMATION_TRIGGER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      <div className="flex justify-center"><ArrowDown className="h-4 w-4 text-muted" /></div>

      <div className="rounded-2xl border border-amber-500/35 bg-amber-500/6 p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
            <Filter className="h-4 w-4 shrink-0" />
            <span>2. NẾU ĐIỀU KIỆN (IF)</span>
          </span>
          <button
            type="button"
            onClick={() => setConditions((p) => [...p, { field: "priority", operator: "EQUALS", value: "URGENT" }])}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-surface-2 cursor-pointer"
          >
            <Plus className="h-3 w-3" /><span>Thêm điều kiện</span>
          </button>
        </div>
        <div className="space-y-2">
          {conditions.map((cond, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-[1fr_140px_1fr_36px] gap-2 items-center">
              <input
                type="text"
                value={cond.field}
                onChange={(e) => setConditions((p) => p.map((c, i) => (i === idx ? { ...c, field: e.target.value } : c)))}
                placeholder="Trường (status, priority...)"
                className="h-9 rounded-lg border border-line bg-surface px-2.5 text-xs text-foreground"
              />
              <select
                value={cond.operator}
                onChange={(e) => setConditions((p) => p.map((c, i) => (i === idx ? { ...c, operator: e.target.value as AutomationConditionOperator } : c)))}
                className="h-9 rounded-lg border border-line bg-surface px-2 text-xs text-foreground"
              >
                {AUTOMATION_OPERATOR_OPTIONS.map((op) => (
                  <option key={op.value} value={op.value}>{op.label}</option>
                ))}
              </select>
              <input
                type="text"
                value={String(cond.value)}
                onChange={(e) => setConditions((p) => p.map((c, i) => (i === idx ? { ...c, value: e.target.value } : c)))}
                placeholder="Giá trị khớp"
                className="h-9 rounded-lg border border-line bg-surface px-2.5 text-xs text-foreground"
              />
              <button
                type="button"
                aria-label="Xóa điều kiện"
                onClick={() => setConditions((p) => p.filter((_, i) => i !== idx))}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center"><ArrowDown className="h-4 w-4 text-muted" /></div>

      <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/6 p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
            <PlayCircle className="h-4 w-4 shrink-0" />
            <span>3. THỰC HIỆN HÀNH ĐỘNG (THEN)</span>
          </span>
          <button
            type="button"
            onClick={() => setActions((p) => [...p, { type: "ADD_COMMENT", config: { message: "Đã xử lý tự động" } }])}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-surface-2 cursor-pointer"
          >
            <Plus className="h-3 w-3" /><span>Thêm hành động</span>
          </button>
        </div>
        <div className="space-y-2">
          {actions.map((act, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-[220px_1fr_36px] gap-2 items-center">
              <select
                value={act.type}
                onChange={(e) => setActions((p) => p.map((a, i) => (i === idx ? { ...a, type: e.target.value as AutomationActionType } : a)))}
                className="h-9 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-foreground"
              >
                {AUTOMATION_ACTION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <input
                type="text"
                value={String(act.config?.message ?? act.config?.text ?? "")}
                onChange={(e) => setActions((p) => p.map((a, i) => (i === idx ? { ...a, config: { ...a.config, message: e.target.value } } : a)))}
                placeholder="Tham số / Nội dung thông báo hoặc giá trị đích..."
                className="h-9 rounded-lg border border-line bg-surface px-2.5 text-xs text-foreground"
              />
              <button
                type="button"
                aria-label="Xóa hành động"
                onClick={() => setActions((p) => p.filter((_, i) => i !== idx))}
                disabled={actions.length <= 1}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:text-red-600 disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-accent hover:bg-accent-hover px-4 py-2 text-xs font-bold text-white shadow-sm cursor-pointer disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? "Đang lưu quy tắc..." : "Lưu & Kích hoạt quy tắc"}</span>
        </button>
      </div>
    </form>
  );
}
