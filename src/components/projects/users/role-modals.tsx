"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Check, Loader2, Plus, Save, Trash2, Users } from "lucide-react";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AVATAR_COLORS, type RoleItem } from "./users-types";

export function CreateRoleModal({
  open,
  roles,
  creating,
  onClose,
  onSubmit,
}: {
  open: boolean;
  roles: RoleItem[];
  creating: boolean;
  onClose: () => void;
  onSubmit: (v: { name: string; key: string; description: string; color: string; presetKey: string }) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#6366f1");
  const [presetKey, setPresetKey] = useState("MEMBER");

  useEffect(() => {
    if (!open) return;
    setName(""); setKey(""); setDescription(""); setColor("#6366f1"); setPresetKey("MEMBER");
  }, [open]);

  return (
    <Dialog dismissableMask closeOnEscape header="Tạo Vai Trò & Phân Quyền Tùy Ý" visible={open} onHide={onClose} className="w-full max-w-lg border border-line bg-surface rounded-2xl shadow-2xl">
      <form onSubmit={(e) => { e.preventDefault(); void onSubmit({ name, key, description, color, presetKey }); }} className="space-y-4 pt-2">
        <div className="space-y-1">
          <Label className="text-xs font-semibold">Tên vai trò mới *</Label>
          <Input
            placeholder="VD: Trưởng nhóm R&D, UI/UX Designer..."
            value={name}
            onChange={(e) => {
              const val = e.target.value;
              setName(val);
              if (!key || key === name.trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_")) {
                setKey(val.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "_").replace(/_+/g, "_"));
              }
            }}
            className="text-xs h-9 bg-surface-2"
            required
          />
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-semibold">Mã Key vai trò (In hoa &amp; gạch dưới) *</Label>
            <span className="text-[10px] text-muted">Dùng định danh trong phân quyền</span>
          </div>
          <Input placeholder="VD: RD_LEAD, DESIGNER" value={key} onChange={(e) => setKey(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, "_"))} className="text-xs h-9 bg-surface-2 font-mono uppercase" required />
        </div>
        <div className="space-y-1">
          <Label className="text-xs font-semibold">Mô tả chức năng &amp; quyền hạn</Label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="text-xs bg-surface-2" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs font-semibold">Sao chép mẫu quyền hạn ban đầu từ</Label>
          <Dropdown value={presetKey} options={roles.map((r) => ({ label: `${r.name} (${r.permissions.length} quyền)`, value: r.key }))} onChange={(e) => setPresetKey(e.value)} className="h-9 w-full text-xs bg-surface-2 border border-line rounded-lg" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs font-semibold">Màu sắc nhận diện vai trò</Label>
          <div className="flex items-center gap-2 pt-1">
            {AVATAR_COLORS.map((c) => (
              <button key={c} type="button" onClick={() => setColor(c)} className="h-6 w-6 rounded-full cursor-pointer transition-transform flex items-center justify-center" style={{ backgroundColor: c, transform: color === c ? "scale(1.2)" : "scale(1)", border: color === c ? "2px solid white" : "none" }}>
                {color === c && <Check className="h-3 w-3 text-white" />}
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-3 border-t border-line">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>Hủy</Button>
          <Button type="submit" size="sm" disabled={creating} className="font-bold bg-accent hover:bg-accent/90 text-white">
            {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Plus className="h-3.5 w-3.5 mr-1" />}
            Tạo vai trò
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function EditRoleModal({
  open,
  role,
  updating,
  onClose,
  onDeleteRequest,
  onSubmit,
}: {
  open: boolean;
  role: RoleItem | null;
  updating: boolean;
  onClose: () => void;
  onDeleteRequest: (r: RoleItem) => void;
  onSubmit: (v: { name: string; description: string; color: string }) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#6366f1");

  useEffect(() => {
    if (!open || !role) return;
    setName(role.name); setDescription(role.description || ""); setColor(role.color);
  }, [open, role]);

  return (
    <Dialog dismissableMask closeOnEscape header={`Chỉnh sửa vai trò: ${role?.name}`} visible={open} onHide={onClose} className="w-full max-w-md border border-line bg-surface rounded-2xl shadow-2xl">
      <form onSubmit={(e) => { e.preventDefault(); void onSubmit({ name, description, color }); }} className="space-y-4 pt-2">
        <div className="space-y-1">
          <Label className="text-xs font-semibold">Tên vai trò *</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} className="text-xs h-9 bg-surface-2" required />
        </div>
        <div className="space-y-1">
          <Label className="text-xs font-semibold">Mã Key vai trò (Không thay đổi)</Label>
          <Input value={role?.key || ""} readOnly disabled className="text-xs h-9 bg-surface-2 font-mono opacity-70 cursor-not-allowed" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs font-semibold">Mô tả vai trò</Label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="text-xs bg-surface-2" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs font-semibold">Màu sắc nhận diện vai trò</Label>
          <div className="flex items-center gap-2 pt-1">
            {AVATAR_COLORS.map((c) => (
              <button key={c} type="button" onClick={() => setColor(c)} className="h-6 w-6 rounded-full cursor-pointer transition-transform flex items-center justify-center" style={{ backgroundColor: c, transform: color === c ? "scale(1.2)" : "scale(1)", border: color === c ? "2px solid white" : "none" }}>
                {color === c && <Check className="h-3 w-3 text-white" />}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-line">
          {role && !role.isSystem ? (
            <Button type="button" variant="outline" size="sm" onClick={() => { onClose(); onDeleteRequest(role); }} className="text-xs font-bold text-red-500 border-red-500/30 hover:bg-red-500/10 cursor-pointer mr-auto">
              <Trash2 className="h-3.5 w-3.5 mr-1" /> Xóa vai trò
            </Button>
          ) : <div />}
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>Hủy</Button>
            <Button type="submit" size="sm" disabled={updating} className="font-bold bg-accent hover:bg-accent/90 text-white cursor-pointer">
              {updating ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Save className="h-3.5 w-3.5 mr-1" />}
              Lưu thay đổi
            </Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

export function DeleteRoleConfirmModal({
  open,
  role,
  deleting,
  onClose,
  onConfirm,
}: {
  open: boolean;
  role: RoleItem | null;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  return (
    <Dialog dismissableMask closeOnEscape header="Xác Nhận Xóa Vai Trò" visible={open} onHide={onClose} className="w-full max-w-md border border-red-500/30 bg-surface rounded-2xl shadow-2xl">
      <div className="space-y-4 pt-2">
        <div className="flex items-start gap-3 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <div className="font-bold">Hành động này sẽ xóa vĩnh viễn cấu hình vai trò!</div>
            <div className="text-muted leading-relaxed">
              Bạn đang chuẩn bị xóa vai trò <strong className="text-foreground">{role?.name}</strong> (<code className="font-mono text-[11px] bg-surface-2 px-1 py-0.5 rounded">{role?.key}</code>).
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-line bg-surface-2/60 p-3.5 space-y-2 text-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted">Tác động nhân sự:</div>
          <div className="font-semibold text-foreground flex items-center gap-2"><Users className="h-4 w-4 text-accent" /><span>{role?.userCount || 0} tài khoản đang được gán vai trò này</span></div>
          <p className="text-[11px] text-muted leading-relaxed">Các tài khoản đang giữ vai trò này sẽ tự động chuyển về <strong>&quot;Thành viên (Member)&quot;</strong>.</p>
        </div>
        <div className="flex justify-end gap-2 pt-3 border-t border-line">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>Hủy bỏ</Button>
          <Button type="button" size="sm" disabled={deleting} onClick={onConfirm} className="font-bold bg-red-600 hover:bg-red-700 text-white shadow-md shadow-red-600/25 cursor-pointer">
            {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Trash2 className="h-3.5 w-3.5 mr-1" />}
            Xác nhận xóa vai trò
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
