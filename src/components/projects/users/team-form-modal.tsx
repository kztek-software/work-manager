"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Save } from "lucide-react";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { Avatar, AvatarFallback, initials } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AVATAR_COLORS, type TeamItem, type UserItem } from "./users-types";

export interface TeamFormValues {
  name: string;
  code: string;
  description: string;
  color: string;
  leaderId: string | null;
  memberIds: string[];
}

export function TeamFormModal({
  open,
  editingTeam,
  users,
  saving,
  onClose,
  onSubmit,
}: {
  open: boolean;
  editingTeam: TeamItem | null;
  users: UserItem[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: TeamFormValues) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#F05922");
  const [leaderId, setLeaderId] = useState<string | null>(null);
  const [memberIds, setMemberIds] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    if (editingTeam) {
      setName(editingTeam.name);
      setCode(editingTeam.code);
      setDescription(editingTeam.description || "");
      setColor(editingTeam.color);
      setLeaderId(editingTeam.leaderId);
      setMemberIds(editingTeam.members.map((m) => m.id));
    } else {
      setName("");
      setCode("");
      setDescription("");
      setColor("#F05922");
      setLeaderId(null);
      setMemberIds([]);
    }
  }, [open, editingTeam]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;
    await onSubmit({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      description: description.trim(),
      color,
      leaderId,
      memberIds,
    });
  };

  return (
    <Dialog
      dismissableMask
      closeOnEscape
      header={editingTeam ? `Chỉnh sửa Nhóm: ${editingTeam.name}` : "Tạo Nhóm / Phòng Ban Mới"}
      visible={open}
      onHide={onClose}
      className="w-full max-w-lg border border-line bg-surface rounded-2xl shadow-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-2">
        <div className="space-y-1">
          <Label className="text-xs font-semibold">Tên phòng ban / nhóm *</Label>
          <Input placeholder="VD: Phòng Kỹ thuật Phần cứng & Bo mạch" value={name} onChange={(e) => setName(e.target.value)} className="text-xs h-9 bg-surface-2" required />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Mã nhóm (Viết tắt in hoa) *</Label>
            <Input placeholder="VD: HARDWARE, QA_QC" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="text-xs h-9 bg-surface-2 font-mono uppercase" required />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Trưởng nhóm (Leader)</Label>
            <Dropdown
              value={leaderId || ""}
              options={[{ label: "Chưa chỉ định trưởng nhóm", value: "" }, ...users.map((u) => ({ label: `${u.name} (${u.title || u.role})`, value: u.id }))]}
              onChange={(e) => setLeaderId(e.value || null)}
              className="h-9 w-full text-xs bg-surface-2 border border-line rounded-lg"
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold">Mô tả chức năng nhiệm vụ</Label>
          <Textarea placeholder="Nhiệm vụ cốt lõi của phòng ban/nhóm..." value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="text-xs bg-surface-2" />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Phân bổ nhân sự vào nhóm ({memberIds.length} đã chọn)</Label>
          <div className="max-h-40 overflow-y-auto rounded-xl border border-line bg-surface-2/40 p-2 space-y-1">
            {users.map((u) => {
              const isMember = memberIds.includes(u.id);
              return (
                <label key={u.id} className="flex items-center justify-between p-1.5 rounded-lg hover:bg-surface-2 transition-colors cursor-pointer text-xs">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={isMember}
                      onChange={(e) => setMemberIds((prev) => (e.target.checked ? [...prev, u.id] : prev.filter((id) => id !== u.id)))}
                      className="h-3.5 w-3.5 accent-accent cursor-pointer"
                    />
                    <Avatar className="h-5 w-5"><AvatarFallback color={u.avatarColor} className="text-[8px]">{initials(u.name)}</AvatarFallback></Avatar>
                    <span className="font-medium text-foreground">{u.name}</span>
                  </div>
                  <span className="text-[10px] text-muted">{u.title || u.role}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold">Màu đại diện nhóm</Label>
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
          <Button type="submit" size="sm" disabled={saving} className="font-bold bg-accent hover:bg-accent/90 text-white">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Save className="h-3.5 w-3.5 mr-1" />}
            {editingTeam ? "Lưu cập nhật" : "Tạo nhóm mới"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
