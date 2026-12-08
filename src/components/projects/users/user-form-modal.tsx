"use client";

import { useEffect, useState } from "react";
import { Check, Hash, Loader2, MessageCircle } from "lucide-react";
import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AVATAR_COLORS, type RoleItem, type TeamItem, type UserItem } from "./users-types";

export interface UserFormValues {
  name: string;
  email: string;
  password: string;
  title: string;
  role: string;
  teamId: string | null;
  avatarColor: string;
  phone: string;
  discordUserId: string;
}

export function UserFormModal({
  open,
  editingUser,
  roles,
  teams,
  saving,
  onClose,
  onSubmit,
}: {
  open: boolean;
  editingUser: UserItem | null;
  roles: RoleItem[];
  teams: TeamItem[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: UserFormValues) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [title, setTitle] = useState("");
  const [role, setRole] = useState("MEMBER");
  const [teamId, setTeamId] = useState<string | null>(null);
  const [avatarColor, setAvatarColor] = useState("#F05922");
  const [phone, setPhone] = useState("");
  const [discordUserId, setDiscordUserId] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editingUser) {
      setName(editingUser.name);
      setEmail(editingUser.email);
      setPassword("");
      setTitle(editingUser.title || "");
      setRole(editingUser.role);
      setTeamId(editingUser.teamId);
      setAvatarColor(editingUser.avatarColor);
      setPhone(editingUser.phone || "");
      setDiscordUserId(editingUser.discordUserId || "");
    } else {
      setName("");
      setEmail("");
      setPassword("");
      setTitle("");
      setRole("MEMBER");
      setTeamId(null);
      setAvatarColor("#F05922");
      setPhone("");
      setDiscordUserId("");
    }
  }, [open, editingUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({
      name: name.trim(),
      email: email.trim(),
      password: password.trim(),
      title: title.trim(),
      role,
      teamId,
      avatarColor,
      phone: phone.trim(),
      discordUserId: discordUserId.trim(),
    });
  };

  return (
    <Dialog
      dismissableMask
      closeOnEscape
      header={editingUser ? `Cập nhật tài khoản: ${editingUser.name}` : "Thêm Nhân Sự Mới"}
      visible={open}
      onHide={onClose}
      className="w-full max-w-md border border-line bg-surface rounded-2xl shadow-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 pt-2">
        <div className="space-y-1">
          <Label className="text-xs font-semibold">Họ và tên *</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} className="text-xs h-9 bg-surface-2" required />
        </div>
        <div className="space-y-1">
          <Label className="text-xs font-semibold">Email công ty *</Label>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="text-xs h-9 bg-surface-2 font-mono" required />
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-semibold">{editingUser ? "Mật khẩu mới (Tùy chọn)" : "Mật khẩu khởi tạo *"}</Label>
            {editingUser && <span className="text-[10px] text-muted">Để trống nếu giữ nguyên</span>}
          </div>
          <Input type="password" placeholder={editingUser ? "••••••••" : "Tối thiểu 6 ký tự..."} value={password} onChange={(e) => setPassword(e.target.value)} className="text-xs h-9 bg-surface-2 font-mono" required={!editingUser} minLength={6} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Chức danh</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="VD: Senior Hardware" className="text-xs h-9 bg-surface-2" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Vai trò hệ thống</Label>
            <Dropdown value={role} options={roles.map((r) => ({ label: r.name, value: r.key }))} onChange={(e) => setRole(e.value)} className="h-9 w-full text-xs bg-surface-2 border border-line rounded-lg" />
          </div>
        </div>
        <div className="space-y-1">
          <Label className="text-xs font-semibold flex items-center gap-1">
            Số điện thoại <span className="text-[10px] text-muted font-normal normal-case">(dùng gửi thông báo Zalo ZNS)</span>
          </Label>
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="VD: 0983090189" className="text-xs h-9 bg-surface-2 font-mono" />
          {editingUser?.zaloUserId && (
            <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 pt-0.5">
              <MessageCircle className="h-3 w-3" /> User đã tự liên kết Zalo (nhận thông báo qua OA miễn phí)
            </p>
          )}
        </div>
        <div className="space-y-1">
          <Label className="text-xs font-semibold flex items-center gap-1">
            Discord User ID <span className="text-[10px] text-muted font-normal normal-case">(dùng gửi DM Discord)</span>
          </Label>
          <Input value={discordUserId} onChange={(e) => setDiscordUserId(e.target.value)} placeholder="VD: 123456789012345678" className="text-xs h-9 bg-surface-2 font-mono" />
          {editingUser?.discordUserId && (
            <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 pt-0.5">
              <Hash className="h-3 w-3" />
              {editingUser.discordUsername ? `Đã liên kết Discord: ${editingUser.discordUsername}` : "Đã gắn Discord User ID (nhập tay)"}
            </p>
          )}
        </div>
        <div className="space-y-1">
          <Label className="text-xs font-semibold">Thuộc Nhóm / Phòng ban</Label>
          <Dropdown value={teamId || ""} options={[{ label: "Chưa phân nhóm", value: "" }, ...teams.map((t) => ({ label: `${t.name} (${t.code})`, value: t.id }))]} onChange={(e) => setTeamId(e.value || null)} className="h-9 w-full text-xs bg-surface-2 border border-line rounded-lg" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs font-semibold">Màu Avatar</Label>
          <div className="flex items-center gap-2 pt-1">
            {AVATAR_COLORS.map((c) => (
              <button key={c} type="button" onClick={() => setAvatarColor(c)} className="h-6 w-6 rounded-full cursor-pointer transition-transform flex items-center justify-center" style={{ backgroundColor: c, transform: avatarColor === c ? "scale(1.2)" : "scale(1)", border: avatarColor === c ? "2px solid white" : "none" }}>
                {avatarColor === c && <Check className="h-3 w-3 text-white" />}
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-3 border-t border-line">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>Hủy</Button>
          <Button type="submit" size="sm" disabled={saving} className="font-bold bg-accent hover:bg-accent/90 text-white">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Check className="h-3.5 w-3.5 mr-1" />}
            {editingUser ? "Lưu cập nhật" : "Tạo tài khoản"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
