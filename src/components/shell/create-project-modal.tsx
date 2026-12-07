"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Check, Loader2, Plus, UserCheck } from "lucide-react";
import { Dialog } from "primereact/dialog";
import { cn } from "@/lib/utils";
import { PROJECT_STATUSES } from "@/lib/constants";
import { Avatar, AvatarFallback, initials } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { WysiwygEditor } from "@/components/ui/wysiwyg-editor";
import { SubsystemInput } from "@/components/project/subsystem-input";
import { FileUploadZone, type UploadedFileItem } from "@/components/ui/file-upload-zone";
import type { UserLite } from "@/lib/types";
import type { TeamData, UserData } from "./shell-types";

export function CreateProjectModal({ open, user, onClose }: { open: boolean; user: UserLite; onClose: () => void }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [subsystem, setSubsystem] = useState("");
  const [desc, setDesc] = useState("");
  const [chatNote, setChatNote] = useState("");
  const [status, setStatus] = useState("PLANNING");
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [attachments, setAttachments] = useState<UploadedFileItem[]>([]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [availableTeams, setAvailableTeams] = useState<TeamData[]>([]);
  const [availableUsers, setAvailableUsers] = useState<UserData[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    if (!open || availableTeams.length > 0) return;
    setLoadingData(true);
    Promise.all([fetch("/api/teams").then((r) => r.json()), fetch("/api/users").then((r) => r.json())])
      .then(([t, u]) => { if (t.teams) setAvailableTeams(t.teams); if (u.users) setAvailableUsers(u.users); })
      .catch(() => {})
      .finally(() => setLoadingData(false));
  }, [open, availableTeams.length]);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!key || key.length <= 4) {
      const gen = val.trim().split(/\s+/).map((w) => w[0]?.toUpperCase() || "").join("").slice(0, 4);
      if (gen) setKey(gen);
    }
  };

  const toggleTeam = (teamId: string) => {
    const isSel = selectedTeamIds.includes(teamId);
    const teamIds = availableTeams.find((t) => t.id === teamId)?.members.map((m) => m.id) ?? [];
    if (isSel) {
      setSelectedTeamIds((prev) => prev.filter((id) => id !== teamId));
      setSelectedMemberIds((prev) => {
        const keep = new Set(availableTeams.filter((t) => selectedTeamIds.includes(t.id) && t.id !== teamId).flatMap((t) => t.members.map((m) => m.id)));
        return prev.filter((uid) => keep.has(uid) || !teamIds.includes(uid));
      });
    } else {
      setSelectedTeamIds((prev) => [...prev, teamId]);
      setSelectedMemberIds((prev) => Array.from(new Set([...prev, ...teamIds])));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setCreating(true);
    try {
      const combinedDescription = [desc.trim(), chatNote.trim() ? `💬 Trao đổi / Kênh chat: ${chatNote.trim()}` : ""]
        .filter(Boolean)
        .join("\n\n");
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          key: key.trim().toUpperCase(),
          subsystem: subsystem.trim() || null,
          description: combinedDescription || undefined,
          status,
          teamIds: selectedTeamIds,
          memberIds: selectedMemberIds,
          attachments: attachments.map(({ fileName, fileUrl, fileType, fileSize, mimeType }) => ({ fileName, fileUrl, fileType, fileSize, mimeType })),
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Không tạo được dự án"); return; }
      onClose(); setName(""); setKey(""); setSubsystem(""); setDesc(""); setChatNote(""); setStatus("PLANNING"); setSelectedTeamIds([]); setSelectedMemberIds([]); setAttachments([]);
      document.cookie = `flowboard_active_project=${data.project.id}; path=/; max-age=2592000; SameSite=Lax`;
      router.push(`/dashboard?projectId=${data.project.id}`);
      router.refresh();
    } catch { setError("Lỗi kết nối máy chủ"); } finally { setCreating(false); }
  };

  return (
    <Dialog dismissableMask closeOnEscape header="Khởi Tạo Dự Án Mới" visible={open} onHide={onClose} className="w-full max-w-5xl border border-line bg-surface rounded-2xl shadow-2xl overflow-hidden" contentClassName="p-4 sm:p-5 max-h-[82vh] overflow-y-auto">
      <form onSubmit={handleSubmit} onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); void handleSubmit(e); } }} className="space-y-4">
        {error && <div className="rounded-xl bg-accent-subtle border border-accent/30 p-2.5 text-xs text-accent font-medium">{error}</div>}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="space-y-1"><Label className="text-xs font-semibold">Tên dự án *</Label><Input placeholder="VD: Hệ Thống Bãi Xe Thông Minh" value={name} onChange={(e) => handleNameChange(e.target.value)} className="text-xs h-9 bg-surface-2" required minLength={2} /></div>
              <div className="space-y-1">
                <div className="flex items-center justify-between"><Label className="text-xs font-semibold">Mã dự án *</Label><span className="text-[10px] font-mono text-muted">VD: KZ, PARK_2026</span></div>
                <Input placeholder="VD: KZ_PARKING" value={key} onChange={(e) => setKey(e.target.value.toUpperCase())} className="text-xs h-9 bg-surface-2 font-mono uppercase" required minLength={2} />
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between"><Label className="text-xs font-semibold">Phân hệ (Tùy chọn)</Label><span className="text-[10px] text-muted">VD: Bãi xe thông minh, AI Camera, ERP...</span></div>
              <SubsystemInput placeholder="Nhập phân hệ để gom nhóm & lọc dự án (có thể bỏ trống)" value={subsystem} onChange={setSubsystem} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Trạng thái khởi tạo dự án</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                {PROJECT_STATUSES.map((st) => {
                  const isSelected = status === st.id;
                  return (
                    <button key={st.id} type="button" onClick={() => setStatus(st.id)} className={cn("flex flex-col items-center justify-center p-2 rounded-xl border text-center transition-all cursor-pointer font-bold", isSelected ? "border-2 shadow-sm scale-[1.02]" : "border-line bg-surface-2/60 hover:bg-surface-2 opacity-80 hover:opacity-100")} style={{ borderColor: isSelected ? st.color : undefined, backgroundColor: isSelected ? `${st.color}18` : undefined }}>
                      <span className="text-xs font-bold" style={{ color: isSelected ? st.color : "inherit" }}>{st.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-1"><Label className="text-xs font-semibold">Mô tả mục tiêu dự án (Tùy chọn)</Label><WysiwygEditor value={desc} onChange={setDesc} minHeight="110px" placeholder="Mô tả phạm vi, kế hoạch triển khai của dự án..." /></div>
            <div className="space-y-1"><Label className="text-xs font-semibold">Ô chat / Ghi chú trao đổi ban đầu (Tùy chọn)</Label><Textarea value={chatNote} onChange={(e) => setChatNote(e.target.value)} rows={2} placeholder="Nhập nội dung trao đổi, link nhóm chat Zalo/Discord hoặc lưu ý cho team..." className="text-xs bg-surface-2" /></div>
            <div className="space-y-2.5 rounded-xl border border-line bg-surface-2/40 p-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-accent" /><span className="text-xs font-bold text-foreground">Chọn phòng ban / Team tham gia</span></div>
            <span className="text-[10px] text-muted">(Tự động chọn nhân sự của team)</span>
          </div>
          {loadingData ? (
            <div className="flex items-center justify-center py-4 text-xs text-muted"><Loader2 className="h-4 w-4 animate-spin mr-2" /> Đang tải phòng ban...</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {availableTeams.map((team) => {
                const isChecked = selectedTeamIds.includes(team.id);
                return (
                  <button key={team.id} type="button" onClick={() => toggleTeam(team.id)} className={cn("flex items-center justify-between p-2.5 rounded-xl border text-left transition-all cursor-pointer", isChecked ? "bg-accent/15 border-accent shadow-sm" : "bg-surface border-line hover:bg-surface-2")}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: team.color }} />
                      <div className="min-w-0"><div className="text-xs font-bold truncate text-foreground">{team.name}</div><div className="text-[10px] text-muted">{team.members.length} thành viên ({team.code})</div></div>
                    </div>
                    <div className={cn("h-5 w-5 rounded-md border flex items-center justify-center shrink-0", isChecked ? "bg-accent border-accent text-white" : "border-line bg-surface-2 text-transparent")}><Check className="h-3 w-3 stroke-[3]" /></div>
                  </button>
                );
              })}
            </div>
          )}
          <div className="pt-2 border-t border-line/60">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5"><UserCheck className="h-3.5 w-3.5 text-emerald-400" />Nhân sự ({new Set([...selectedMemberIds, user.id]).size})</span>
              <span className="text-[10px] text-muted italic">* Bạn ({user.name}) là Chủ dự án</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5 max-h-40 overflow-y-auto p-1 bg-surface rounded-xl border border-line">
              {availableUsers.map((u) => {
                const isChecked = selectedMemberIds.includes(u.id) || u.id === user.id;
                const isCreator = u.id === user.id;
                return (
                  <div key={u.id} onClick={() => !isCreator && setSelectedMemberIds((p) => (p.includes(u.id) ? p.filter((x) => x !== u.id) : [...p, u.id]))} className={cn("flex items-center justify-between p-1.5 rounded-lg text-xs select-none", isCreator ? "bg-accent/15 border border-accent/30" : isChecked ? "bg-surface-2 cursor-pointer border border-line" : "opacity-60 hover:opacity-100 cursor-pointer")}>
                    <div className="flex items-center gap-1.5 min-w-0"><Avatar className="h-5 w-5 text-[9px] shrink-0"><AvatarFallback color={u.avatarColor}>{initials(u.name)}</AvatarFallback></Avatar><span className="truncate font-medium text-[11px]">{u.name}</span></div>
                    <Check className={cn("h-3 w-3 stroke-[3] shrink-0", isChecked ? "text-emerald-400" : "text-transparent")} />
                  </div>
                );
              })}
            </div>
          </div>
          </div>
          </div>
          <div className="lg:col-span-5 space-y-2 rounded-xl border border-line bg-surface-2/40 p-3.5">
            <FileUploadZone files={attachments} onChange={setAttachments} label="Import tài liệu, hình ảnh & video dự án" maxFiles={10} />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-3 border-t border-line">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>Hủy <kbd className="text-[10px] text-muted ml-1 font-mono">Esc</kbd></Button>
          <Button type="submit" size="sm" disabled={creating} className="font-bold bg-accent hover:bg-accent/90 text-white px-4 gap-1.5">
            {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5 stroke-[2.5]" />}
            <span>Tạo dự án ngay</span>
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
