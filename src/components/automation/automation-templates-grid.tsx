"use client";

import { useState } from "react";
import { Sparkles, Check, Plus, Loader2 } from "lucide-react";

export interface AutomationTemplateItem {
  key: string;
  name: string;
  description: string;
  category: string;
  triggerType: string;
  maxHops: number;
}

interface AutomationTemplatesGridProps {
  templates: AutomationTemplateItem[];
  activeTemplateKeys: Set<string>;
  onActivated: () => void;
}

export function AutomationTemplatesGrid({
  templates,
  activeTemplateKeys,
  onActivated,
}: AutomationTemplatesGridProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");

  const categories = ["ALL", ...Array.from(new Set(templates.map((t) => t.category)))];
  const visible =
    categoryFilter === "ALL"
      ? templates
      : templates.filter((t) => t.category === categoryFilter);

  async function activateTemplate(tpl: AutomationTemplateItem) {
    if (busyKey) return;
    setBusyKey(tpl.key);
    try {
      const res = await fetch("/api/automations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateKey: tpl.key,
          isActive: true,
        }),
      });
      if (res.ok) onActivated();
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-accent shrink-0" />
          <h2 className="text-base font-bold text-foreground">
            Thư viện {templates.length} mẫu tự động hóa 1 chạm
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-surface-2 text-muted hover:text-foreground"
              }`}
            >
              {cat === "ALL" ? "Tất cả" : cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {visible.map((tpl) => {
          const isEnabled = activeTemplateKeys.has(tpl.key);
          const isBusy = busyKey === tpl.key;
          return (
            <div
              key={tpl.key}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-surface p-4 hover:border-accent/40 transition-colors"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-md border border-line bg-surface-2 px-2 py-0.5 text-[10px] font-bold uppercase text-muted">
                    {tpl.category}
                  </span>
                  <span className="text-[10px] font-mono text-muted">≤ {tpl.maxHops} bước nhảy</span>
                </div>
                <h3 className="text-sm font-bold text-foreground leading-snug">{tpl.name}</h3>
                <p className="text-xs text-muted leading-relaxed">{tpl.description}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-line/60">
                <span className="text-[10px] font-mono text-muted truncate max-w-[140px]">
                  {tpl.triggerType}
                </span>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void activateTemplate(tpl)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    isEnabled
                      ? "border border-emerald-500/40 bg-emerald-500/12 text-emerald-800 dark:text-emerald-300"
                      : "bg-accent hover:bg-accent-hover text-white"
                  }`}
                >
                  {isBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : isEnabled ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  <span>{isEnabled ? "Đã bật" : "Bật 1 chạm"}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
