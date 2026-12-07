"use client";

import { Check, Eye, FileText, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RichMarkdown } from "@/components/ui/rich-markdown";
import { WysiwygEditor } from "@/components/ui/wysiwyg-editor";
import type { MemberDto } from "@/lib/types";

export function TaskDescriptionSection({
  descriptionValue,
  originalDescription,
  isEditing,
  members,
  onChange,
  onToggleEdit,
  onDoneEdit,
  onCancelEdit,
}: {
  descriptionValue: string;
  originalDescription: string;
  isEditing: boolean;
  members: MemberDto[];
  onChange: (val: string) => void;
  onToggleEdit: () => void;
  onDoneEdit: () => void;
  onCancelEdit: () => void;
}) {
  return (
    <div className="space-y-1 rounded-xl border border-line bg-surface p-2.5 sm:p-3 shadow-xs">
      <div className="flex items-center justify-between">
        <Label className="text-[11.5px] font-bold text-foreground flex items-center gap-1.5">
          <FileText className="h-3.5 w-3.5 text-accent" />
          Mô tả chi tiết
        </Label>
        <button
          type="button"
          onClick={onToggleEdit}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline cursor-pointer"
        >
          {isEditing ? (
            <>
              <Eye className="h-3 w-3" />
              <span>Xem trước</span>
            </>
          ) : (
            <>
              <Pencil className="h-3 w-3" />
              <span>Chỉnh sửa</span>
            </>
          )}
        </button>
      </div>

      {isEditing ? (
        <div className="space-y-1.5 animate-fade-in-up">
          <WysiwygEditor
            value={descriptionValue}
            onChange={onChange}
            placeholder="Thêm mô tả..."
            minHeight="90px"
            autoFocus
            borderless
            onSave={onDoneEdit}
            onCancel={() => {
              onChange(originalDescription);
              onCancelEdit();
            }}
          />
          <div className="flex items-center justify-end pt-1">
            <Button
              type="button"
              onClick={onDoneEdit}
              className="h-9 px-4 text-xs sm:text-sm font-bold bg-accent hover:bg-accent/90 text-white shadow-md shadow-accent/20 cursor-pointer gap-1.5 rounded-xl"
            >
              <Check className="h-4.5 w-4.5 mr-0.5" />
              <span>Xong</span>
            </Button>
          </div>
        </div>
      ) : (
        <div
          onClick={onToggleEdit}
          className="p-2.5 sm:p-3 rounded-xl bg-surface-2/70 border border-line hover:border-line-strong transition-all min-h-[64px] max-h-[220px] overflow-y-auto cursor-pointer group relative text-xs"
        >
          {descriptionValue?.trim() ? (
            <RichMarkdown content={descriptionValue} members={members} />
          ) : (
            <p className="text-xs text-muted italic">Chưa có mô tả chi tiết. Nhấp vào đây để thêm nội dung...</p>
          )}
        </div>
      )}
    </div>
  );
}
