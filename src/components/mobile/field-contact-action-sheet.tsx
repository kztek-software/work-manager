"use client";

import * as React from "react";
import { Check, Copy, MessageCircle, Phone, User } from "lucide-react";
import { KzDrawer } from "@/components/ui/kz-drawer";

export interface FieldContactActionSheetProps {
  open: boolean;
  onClose: () => void;
  contactName?: string | null;
  contactPhone?: string | null;
  taskCode?: string;
}

function sanitizePhoneForTel(phone: string): string {
  return phone.replace(/[^0-9+]/g, "");
}

function sanitizePhoneForZalo(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, "");
  if (digits.startsWith("84") && digits.length >= 10) return `0${digits.slice(2)}`;
  return digits;
}

export function FieldContactActionSheet({
  open,
  onClose,
  contactName,
  contactPhone,
  taskCode,
}: FieldContactActionSheetProps) {
  const [copied, setCopied] = React.useState(false);

  const rawPhone = (contactPhone ?? "").trim();
  const telHref = rawPhone ? `tel:${sanitizePhoneForTel(rawPhone)}` : undefined;
  const zaloHref = rawPhone ? `https://zalo.me/${sanitizePhoneForZalo(rawPhone)}` : undefined;

  const handleCopy = async () => {
    if (!rawPhone) return;
    try {
      await navigator.clipboard.writeText(rawPhone);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <KzDrawer
      open={open}
      onClose={onClose}
      variant="sheet"
      title={
        <span className="inline-flex items-center gap-2">
          <User className="h-4 w-4 text-accent shrink-0" />
          <span>{contactName || "Liên hệ hiện trường"}</span>
        </span>
      }
      subtitle={taskCode ? `Công việc ${taskCode} • ${rawPhone || "Chưa có SĐT"}` : rawPhone || "Chưa có SĐT"}
    >
      <div className="space-y-3 pb-3">
        {!rawPhone ? (
          <p className="rounded-xl border border-line bg-surface-2/60 p-4 text-center text-xs text-muted">
            Chưa cập nhật số điện thoại người liên hệ cho đầu việc này.
          </p>
        ) : (
          <>
            <a
              href={telHref}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.99] transition-all"
            >
              <Phone className="h-4 w-4 shrink-0" />
              <span>Gọi điện ngay ({rawPhone})</span>
            </a>

            <a
              href={zaloHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-sky-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-sky-700 active:scale-[0.99] transition-all"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>Nhắn tin / Gọi Zalo</span>
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm font-semibold text-foreground hover:bg-surface-3 active:scale-[0.99] transition-all cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                  <span>Đã sao chép số điện thoại</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 shrink-0 text-muted" />
                  <span>Sao chép số</span>
                </>
              )}
            </button>
          </>
        )}
      </div>
    </KzDrawer>
  );
}
