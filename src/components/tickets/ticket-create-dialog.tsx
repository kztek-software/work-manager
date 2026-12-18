"use client";

import { useState } from "react";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { AlertTriangle, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  TICKET_PRIORITY_LABELS,
  TICKET_SELF_SOURCES,
  TICKET_SOURCE_LABELS,
  TICKET_SOURCES,
  TICKET_TYPE_META,
  TICKET_TYPES,
  type TicketSource,
  type TicketType,
} from "@/lib/ticket-status";
import type { CustomerTicketDto } from "@/lib/types";

// ---------------------------------------------------------------------------
// Dialog tạo ticket nội bộ (POST /api/tickets), dùng chung cho /tickets và /my-tickets.
// - "Chính tôi": người yêu cầu = tài khoản đang đăng nhập (mọi user đều dùng được),
//   nguồn Nội bộ / Cấp trên.
// - "Người khác": ghi nhận hộ khách hàng / đối tác... — cần tickets.create (canCreateForOthers).
// Nhãn tiêu đề / mô tả / trường môi trường đổi theo loại ticket (TICKET_TYPE_META).
// ---------------------------------------------------------------------------

type ProjectOption = { id: string; name: string; key: string };

export function TicketCreateDialog({
  visible,
  onHide,
  onCreated,
  canCreateForOthers,
  canAssign = false,
  projectOptions = [],
  defaultMode,
}: {
  visible: boolean;
  onHide: () => void;
  onCreated: (ticket: CustomerTicketDto) => void | Promise<void>;
  // Có tickets.create -> được ghi nhận hộ người khác, chọn mọi nguồn
  canCreateForOthers: boolean;
  // Có tickets.assign -> chọn được dự án phụ trách ngay khi tạo
  canAssign?: boolean;
  projectOptions?: ProjectOption[];
  // Chế độ mở mặc định (mặc định: có tickets.create -> ghi nhận hộ, không -> chính tôi)
  defaultMode?: "self" | "other";
}) {
  const initialMode = canCreateForOthers ? defaultMode ?? "other" : "self";
  const [mode, setMode] = useState<"self" | "other">(initialMode);
  const [type, setType] = useState<TicketType>("BUG");
  const [source, setSource] = useState<TicketSource>(initialMode === "self" ? "INTERNAL" : "CUSTOMER");
  const [priority, setPriority] = useState("MEDIUM");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerCompany, setCustomerCompany] = useState("");
  const [environment, setEnvironment] = useState("");
  const [projectId, setProjectId] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const isSelf = mode === "self" || !canCreateForOthers;
  const typeMeta = TICKET_TYPE_META[type];
  const allowedSources: readonly TicketSource[] = isSelf ? TICKET_SELF_SOURCES : TICKET_SOURCES;

  function switchMode(next: "self" | "other") {
    setMode(next);
    setSource(next === "self" ? "INTERNAL" : "CUSTOMER");
  }

  function reset() {
    setTitle("");
    setDescription("");
    setCustomerName("");
    setCustomerEmail("");
    setCustomerPhone("");
    setCustomerCompany("");
    setEnvironment("");
    setProjectId("");
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!title.trim() || !description.trim() || (!isSelf && (!customerName.trim() || !customerEmail.trim()))) {
      setError("Vui lòng điền đầy đủ các thông tin bắt buộc (*)");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          asSelf: isSelf,
          projectId: canAssign && projectId ? projectId : null,
          title: title.trim(),
          description: description.trim(),
          type,
          source,
          priority,
          customerName: isSelf ? null : customerName.trim(),
          customerEmail: isSelf ? null : customerEmail.trim(),
          customerPhone: customerPhone.trim() || null,
          customerCompany: customerCompany.trim() || null,
          environment: typeMeta.askEnvironment ? environment.trim() || null : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Không thể tạo ticket");
        return;
      }
      reset();
      await onCreated(data.ticket);
    } catch (err) {
      console.error("Lỗi tạo ticket:", err);
      setError("Lỗi kết nối máy chủ");
    } finally {
      setCreating(false);
    }
  }

  const fieldClass = "w-full h-8 text-xs font-medium bg-surface-2 border border-line rounded-lg";

  return (
    <Dialog
      dismissableMask={true}
      closeOnEscape={true}
      header={canCreateForOthers ? "Tạo Ticket Mới" : "Gửi Yêu Cầu"}
      visible={visible}
      onHide={onHide}
      className="w-full max-w-lg border border-line bg-surface rounded-2xl shadow-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-2 text-xs">
        {error && (
          <div className="p-3 rounded-xl bg-[#F05922]/10 border border-[#F05922]/30 text-accent">{error}</div>
        )}

        {/* Loại ticket */}
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Loại yêu cầu *</Label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {TICKET_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                  type === t
                    ? "border-[#F05922] bg-[#F05922]/15 text-accent"
                    : "border-line bg-surface-2 text-muted hover:text-foreground"
                }`}
              >
                {TICKET_TYPE_META[t].label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-muted">{typeMeta.hint}</p>
        </div>

        {/* Người yêu cầu */}
        {canCreateForOthers && (
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Người yêu cầu</Label>
            <div className="inline-flex rounded-lg border border-line bg-surface-2 p-0.5">
              {(
                [
                  ["other", "Ghi nhận hộ người khác"],
                  ["self", "Chính tôi"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => switchMode(value)}
                  className={`px-3 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                    mode === value ? "bg-[#251C53] text-white" : "text-muted hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Nguồn gửi</Label>
            <Dropdown
              value={source}
              options={allowedSources.map((s) => ({ label: TICKET_SOURCE_LABELS[s], value: s }))}
              onChange={(e) => setSource(e.value)}
              className={fieldClass}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Mức độ ưu tiên</Label>
            <Dropdown
              value={priority}
              options={Object.entries(TICKET_PRIORITY_LABELS).map(([value, label]) => ({ label, value }))}
              onChange={(e) => setPriority(e.value)}
              className={fieldClass}
            />
          </div>
        </div>

        {!isSelf && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Tên người yêu cầu *</Label>
                <Input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nguyễn Văn A..."
                  className="h-8 bg-surface-2 text-xs"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Email nhận kết quả *</Label>
                <Input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="email@domain.com..."
                  className="h-8 bg-surface-2 text-xs"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Số điện thoại (Zalo)</Label>
                <Input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="0912..."
                  className="h-8 bg-surface-2 text-xs"
                />
                <p className="text-[10px] text-muted leading-snug">Nhận thông báo tiến độ hỗ trợ qua Zalo</p>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Đơn vị / Công ty / Phòng ban</Label>
                <Input
                  value={customerCompany}
                  onChange={(e) => setCustomerCompany(e.target.value)}
                  placeholder="KZTEK..."
                  className="h-8 bg-surface-2 text-xs"
                />
              </div>
            </div>
          </>
        )}
        {isSelf && (
          <p className="text-[11px] text-muted">
            Người yêu cầu là tài khoản của bạn — kết quả xử lý được gửi về email tài khoản, thông báo tiến độ gửi qua
            Zalo theo số điện thoại trong hồ sơ.
          </p>
        )}

        {/* Chỉ người có quyền điều phối mới gán được dự án khi tạo */}
        {canAssign ? (
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Dự án phụ trách</Label>
            <Dropdown
              value={projectId}
              options={[
                { label: "-- Chưa gán (chờ điều phối) --", value: "" },
                ...projectOptions.map((p) => ({ label: `${p.name} (${p.key})`, value: p.id })),
              ]}
              onChange={(e) => setProjectId(e.value)}
              filter
              filterPlaceholder="Tìm dự án..."
              className={fieldClass}
            />
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-surface-2 border border-line text-muted flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-[#F05922] shrink-0" />
            <span>Ticket sẽ vào hàng chờ điều phối. Người có quyền điều phối sẽ gán dự án phụ trách.</span>
          </div>
        )}

        <div className="space-y-1">
          <Label className="text-xs font-semibold">{typeMeta.titleLabel} *</Label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={typeMeta.titlePlaceholder}
            className="h-8 bg-surface-2 text-xs font-semibold"
            required
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold">{typeMeta.descriptionLabel} *</Label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={typeMeta.descriptionPlaceholder}
            rows={4}
            className="bg-surface-2 text-xs"
            required
          />
        </div>

        {typeMeta.askEnvironment && (
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Môi trường / Thiết bị</Label>
            <Input
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
              placeholder="VD: App mobile v2.1, iOS 17..."
              className="h-8 bg-surface-2 text-xs"
            />
          </div>
        )}

        <div className="pt-3 border-t border-line flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onHide}>
            Hủy
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={creating}
            className="bg-accent hover:bg-accent-hover text-white font-bold cursor-pointer"
          >
            {creating ? <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1" /> : <Plus className="w-3.5 h-3.5 mr-1" />}
            <span>Gửi & Sinh Mã Tra Cứu</span>
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
