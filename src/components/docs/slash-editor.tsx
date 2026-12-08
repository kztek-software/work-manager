"use client";

import * as React from "react";
import { CheckSquare, Code, FileText, Heading2, Plus, Sparkles, Table } from "lucide-react";
import { detectSlashCommand, parseTaskMentions } from "@/lib/plan06-ui-logic";
import { DocTaskMentionPill } from "./doc-task-mention-pill";

export interface DocTaskSummary {
  id: string;
  number: number;
  title: string;
  status: string;
}

export interface SlashEditorProps {
  projectId: string;
  projectKey: string;
  docId: string;
  value: string;
  tasks: DocTaskSummary[];
  onChange: (nextMarkdown: string) => void;
  onTaskCreatedAndLinked?: (task: DocTaskSummary) => void;
}

const SLASH_SNIPPETS = [
  { key: "task", label: "Nhúng thẻ @Task sống", icon: Sparkles, snippet: "" },
  { key: "heading", label: "Tiêu đề mục (H2)", icon: Heading2, snippet: "\n## Tiêu đề mới\n" },
  { key: "checklist", label: "Danh sách kiểm tra", icon: CheckSquare, snippet: "\n- [ ] Mục kiểm tra 1\n- [ ] Mục kiểm tra 2\n" },
  { key: "callout", label: "Khối lưu ý (Callout)", icon: FileText, snippet: "\n> **Lưu ý:** Nội dung quan trọng...\n" },
  { key: "table", label: "Bảng dữ liệu", icon: Table, snippet: "\n| Hạng mục | Trạng thái | Ghi chú |\n|---|---|---|\n| Mục 1 | Đang làm | |\n" },
  { key: "code", label: "Khối mã nguồn", icon: Code, snippet: "\n```ts\n// code\n```\n" },
];

export function SlashEditor({
  projectId,
  projectKey,
  docId,
  value,
  tasks,
  onChange,
  onTaskCreatedAndLinked,
}: SlashEditorProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const [slashState, setSlashState] = React.useState<{ active: boolean; query: string; startIndex: number }>({
    active: false,
    query: "",
    startIndex: -1,
  });
  const [showTaskPicker, setShowTaskPicker] = React.useState(false);
  const [selectedText, setSelectedText] = React.useState<{ text: string; start: number; end: number } | null>(null);
  const [creatingTask, setCreatingTask] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  const mentions = React.useMemo(() => parseTaskMentions(value), [value]);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const next = e.target.value;
    onChange(next);
    const pos = e.target.selectionStart ?? next.length;
    const detected = detectSlashCommand(next.slice(0, pos));
    setSlashState(detected);
    if (!detected.active) setShowTaskPicker(false);
  };

  const handleSelectText = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const text = value.slice(start, end).trim();
    if (text.length >= 3 && text.length <= 180) {
      setSelectedText({ text, start, end });
    } else {
      setSelectedText(null);
    }
  };

  const insertAtSlash = (replacement: string) => {
    const el = textareaRef.current;
    const cursor = el?.selectionStart ?? value.length;
    const start = slashState.active && slashState.startIndex >= 0 ? slashState.startIndex : cursor;
    const next = `${value.slice(0, start)}${replacement}${value.slice(cursor)}`;
    onChange(next);
    setSlashState({ active: false, query: "", startIndex: -1 });
    setShowTaskPicker(false);
    requestAnimationFrame(() => el?.focus());
  };

  const linkTaskMention = async (task: DocTaskSummary) => {
    const code = `${projectKey}-${task.number}`;
    insertAtSlash(`@[${code}] `);
    await fetch(`/api/projects/${projectId}/docs/${docId}/links`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId: task.id, anchorKey: code }),
    }).catch(() => {});
  };

  const handleCreateTaskFromSelection = async () => {
    if (!selectedText) return;
    setCreatingTask(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: selectedText.text,
          status: "TODO",
          priority: "MEDIUM",
          type: "TASK",
        }),
      });
      if (!res.ok) {
        setNotice("Không thể tạo nhanh Task từ dòng đã chọn");
        return;
      }
      const created = await res.json();
      const task: DocTaskSummary = created.task ?? created;
      const code = `${projectKey}-${task.number}`;
      await fetch(`/api/projects/${projectId}/docs/${docId}/links`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId: task.id, anchorKey: code }),
      });

      const next = `${value.slice(0, selectedText.end)} @[${code}]${value.slice(selectedText.end)}`;
      onChange(next);
      setSelectedText(null);
      setNotice(`Đã tạo nhanh ${code} & gắn DocTaskLink 2 chiều`);
      onTaskCreatedAndLinked?.(task);
    } finally {
      setCreatingTask(false);
    }
  };

  const filteredSnippets = SLASH_SNIPPETS.filter(
    (s) => !slashState.query || s.key.includes(slashState.query) || s.label.toLowerCase().includes(slashState.query)
  );

  return (
    <div className="relative flex flex-1 min-h-0 min-w-0 flex-col gap-2">
      {selectedText && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-accent/40 bg-accent/10 px-3 py-1.5 text-xs">
          <span className="truncate text-foreground">
            Đã bôi đen: <strong>&ldquo;{selectedText.text}&rdquo;</strong>
          </span>
          <button
            type="button"
            disabled={creatingTask}
            onClick={() => void handleCreateTaskFromSelection()}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg bg-[#D94814] px-2.5 text-xs font-semibold text-white hover:bg-[#B83B0E] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{creatingTask ? "Đang tạo..." : "+ Tạo Task từ dòng này"}</span>
          </button>
        </div>
      )}

      {notice && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleTextChange}
        onSelect={handleSelectText}
        placeholder="Gõ nội dung tài liệu... Nhấn / để mở Slash Command (/task, /checklist, /table) hoặc bôi đen câu văn để tạo nhanh Task."
        className="flex-1 min-h-[260px] w-full resize-none rounded-xl border border-line bg-surface p-4 font-mono text-xs leading-relaxed text-foreground focus:border-accent focus:outline-none"
      />

      {slashState.active && (
        <div className="absolute left-4 top-14 z-30 w-72 rounded-xl border border-line bg-surface p-2 shadow-2xl">
          {!showTaskPicker ? (
            <div className="space-y-1">
              <p className="px-2 py-1 text-[10px] font-bold uppercase text-muted">Lệnh nhanh Slash (/)</p>
              {filteredSnippets.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      if (item.key === "task") setShowTaskPicker(true);
                      else insertAtSlash(item.snippet);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-foreground hover:bg-surface-2 cursor-pointer"
                  >
                    <Icon className="h-3.5 w-3.5 text-accent shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-1 max-h-56 overflow-y-auto">
              <p className="px-2 py-1 text-[10px] font-bold uppercase text-muted">Chọn Task nhúng @Code</p>
              {tasks.slice(0, 15).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => void linkTaskMention(t)}
                  className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-surface-2 cursor-pointer"
                >
                  <span className="font-mono font-bold text-accent shrink-0">
                    {projectKey}-{t.number}
                  </span>
                  <span className="truncate text-foreground">{t.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {mentions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-surface-2/50 px-3 py-2">
          <span className="text-[11px] font-bold text-muted">Thẻ @Task sống ({mentions.length}):</span>
          {mentions.map((m, idx) => {
            const num = Number(m.code.split("-").pop() ?? 0);
            const matched = tasks.find((t) => t.number === num);
            return (
              <DocTaskMentionPill
                key={`${m.code}-${idx}`}
                code={m.code}
                fallbackTitle={matched?.title}
                fallbackStatus={matched?.status}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
