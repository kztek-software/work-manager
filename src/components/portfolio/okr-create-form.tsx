"use client";

import { useState } from "react";

interface OkrCreateFormProps {
  onCancel: () => void;
  onCreated: () => void;
}

export function OkrCreateForm({ onCancel, onCreated }: OkrCreateFormProps) {
  const [title, setTitle] = useState("");
  const [quarter, setQuarter] = useState<"Q1" | "Q2" | "Q3" | "Q4">("Q4");
  const [krTitle, setKrTitle] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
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
        onCreated();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-line bg-surface-2/60 p-3 space-y-2.5">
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
          onClick={onCancel}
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
  );
}
