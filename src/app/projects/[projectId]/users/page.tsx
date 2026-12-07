"use client";

import { useEffect, useRef, useState } from "react";
import { Building2, Lock, Plus, Shield, UserPlus, Users } from "lucide-react";
import { Toast } from "primereact/toast";
import { getTabCache, setTabCache } from "@/lib/tab-cache";
import { useConfirm } from "@/components/ui/kz-confirm-dialog";
import { Button } from "@/components/ui/button";
import type { PermissionCategory } from "@/lib/permissions";
import { USERS_CACHE_KEY, type RoleItem, type TeamItem, type UserItem, type UsersCacheData } from "@/components/projects/users/users-types";
import { UsersTableTab } from "@/components/projects/users/users-table-tab";
import { TeamsManagementTab } from "@/components/projects/users/teams-management-tab";
import { RolesMatrixTab } from "@/components/projects/users/roles-matrix-tab";
import { TeamFormModal, type TeamFormValues } from "@/components/projects/users/team-form-modal";
import { UserFormModal, type UserFormValues } from "@/components/projects/users/user-form-modal";
import { CreateRoleModal, DeleteRoleConfirmModal, EditRoleModal } from "@/components/projects/users/role-modals";

export default function UsersManagementPage() {
  const toast = useRef<Toast>(null);
  const confirmAction = useConfirm();
  const cached = getTabCache<UsersCacheData>(USERS_CACHE_KEY);

  const [users, setUsers] = useState<UserItem[]>(cached?.users || []);
  const [teams, setTeams] = useState<TeamItem[]>(cached?.teams || []);
  const [roles, setRoles] = useState<RoleItem[]>(cached?.roles || []);
  const [categories, setCategories] = useState<PermissionCategory[]>(cached?.categories || []);
  const [currentUserId, setCurrentUserId] = useState(cached?.currentUserId || "");
  const [activeTab, setActiveTab] = useState<"users" | "teams" | "roles">("users");
  const [globalFilter, setGlobalFilter] = useState("");
  const [teamFilter, setTeamFilter] = useState("ALL");
  const [roleFilter, setRoleFilter] = useState("ALL");

  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<TeamItem | null>(null);
  const [savingTeam, setSavingTeam] = useState(false);

  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [savingUser, setSavingUser] = useState(false);
  const [sendingCredentialsId, setSendingCredentialsId] = useState<string | null>(null);

  const [selectedRoleKey, setSelectedRoleKey] = useState("TECH_LEAD");
  const [activePermissions, setActivePermissions] = useState<string[]>([]);
  const [savingPermissions, setSavingPermissions] = useState(false);
  const [createRoleOpen, setCreateRoleOpen] = useState(false);
  const [creatingRole, setCreatingRole] = useState(false);
  const [editRoleOpen, setEditRoleOpen] = useState(false);
  const [editingRoleItem, setEditingRoleItem] = useState<RoleItem | null>(null);
  const [updatingRole, setUpdatingRole] = useState(false);
  const [deleteRoleOpen, setDeleteRoleOpen] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState<RoleItem | null>(null);
  const [deletingRole, setDeletingRole] = useState(false);

  async function loadAllData() {
    const [resUsers, resTeams, resRoles, resMe] = await Promise.all([
      fetch("/api/users"), fetch("/api/teams"), fetch("/api/roles"), fetch("/api/auth/me"),
    ]);
    let nextUsers = users, nextTeams = teams, nextRoles = roles, nextCats = categories, nextUid = currentUserId, nextRole = "MEMBER";
    if (resUsers.ok) { nextUsers = (await resUsers.json()).users || []; setUsers(nextUsers); }
    if (resTeams.ok) { nextTeams = (await resTeams.json()).teams || []; setTeams(nextTeams); }
    if (resRoles.ok) {
      const d = await resRoles.json();
      nextRoles = d.roles || []; nextCats = d.categories || [];
      setRoles(nextRoles); setCategories(nextCats);
      if (nextRoles.length > 0 && !selectedRoleKey) { setSelectedRoleKey(nextRoles[0].key); setActivePermissions(nextRoles[0].permissions); }
    }
    if (resMe.ok) { const d = await resMe.json(); nextUid = d.user?.id || ""; nextRole = d.user?.role || "MEMBER"; setCurrentUserId(nextUid); }
    setTabCache(USERS_CACHE_KEY, { users: nextUsers, teams: nextTeams, roles: nextRoles, categories: nextCats, currentUserId: nextUid, currentUserRole: nextRole });
  }

  useEffect(() => { void loadAllData(); }, []);

  const [prevRoleSync, setPrevRoleSync] = useState({ key: selectedRoleKey, roles });
  if (prevRoleSync.key !== selectedRoleKey || prevRoleSync.roles !== roles) {
    setPrevRoleSync({ key: selectedRoleKey, roles });
    const r = roles.find((role) => role.key === selectedRoleKey);
    if (r) setActivePermissions(r.permissions);
  }

  async function handleSaveTeam(v: TeamFormValues) {
    setSavingTeam(true);
    try {
      const url = editingTeam ? `/api/teams/${editingTeam.id}` : "/api/teams";
      const res = await fetch(url, { method: editingTeam ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...v, description: v.description || undefined, leaderId: v.leaderId || undefined }) });
      const data = await res.json();
      if (!res.ok) { toast.current?.show({ severity: "error", summary: "Lỗi", detail: data.error ?? "Không lưu được nhóm" }); return; }
      toast.current?.show({ severity: "success", summary: "Thành công", detail: editingTeam ? "Đã cập nhật thông tin nhóm" : `Đã tạo nhóm ${data.team.name}` });
      setTeamModalOpen(false); setEditingTeam(null); void loadAllData();
    } catch { toast.current?.show({ severity: "error", summary: "Lỗi", detail: "Lỗi kết nối máy chủ" }); } finally { setSavingTeam(false); }
  }

  async function handleDeleteTeam(t: TeamItem) {
    if (!(await confirmAction({ title: "Xóa nhóm / phòng ban", message: `Bạn có chắc muốn xóa nhóm "${t.name}"?`, confirmLabel: "Xóa nhóm", tone: "danger" }))) return;
    setTeams((prev) => prev.filter((item) => item.id !== t.id));
    const res = await fetch(`/api/teams/${t.id}`, { method: "DELETE" });
    if (!res.ok) { const d = await res.json().catch(() => ({})); toast.current?.show({ severity: "error", summary: "Lỗi", detail: d.error ?? "Không xóa được nhóm" }); void loadAllData(); }
    else toast.current?.show({ severity: "success", summary: "Thành công", detail: "Đã xóa nhóm thành công" });
  }

  async function handleSaveUser(v: UserFormValues) {
    setSavingUser(true);
    try {
      const url = editingUser ? `/api/users/${editingUser.id}` : "/api/users";
      const payload = editingUser
        ? { ...v, password: v.password || undefined, title: v.title || undefined, phone: v.phone || null, discordUserId: v.discordUserId || null }
        : { ...v, title: v.title || undefined, teamId: v.teamId || undefined, phone: v.phone || undefined, discordUserId: v.discordUserId || undefined };
      const res = await fetch(url, { method: editingUser ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) { toast.current?.show({ severity: "error", summary: "Lỗi", detail: data.error ?? "Không lưu được tài khoản" }); return; }
      toast.current?.show({ severity: "success", summary: "Thành công", detail: editingUser ? "Cập nhật tài khoản thành công" : `Đã tạo tài khoản ${data.user.name}` });
      setUserModalOpen(false); setEditingUser(null); void loadAllData();
    } catch { toast.current?.show({ severity: "error", summary: "Lỗi", detail: "Lỗi kết nối máy chủ" }); } finally { setSavingUser(false); }
  }

  async function handleSendCredentials(u: UserItem) {
    if (!(await confirmAction({ title: "Cấp lại mật khẩu & gửi Email", message: `Gửi email tài khoản + mật khẩu mới đến ${u.email}?`, confirmLabel: "Gửi thông tin", tone: "warning" }))) return;
    setSendingCredentialsId(u.id);
    try {
      const res = await fetch(`/api/users/${u.id}/send-credentials`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) { toast.current?.show({ severity: "error", summary: "Lỗi", detail: data.error ?? "Không gửi được email" }); return; }
      toast.current?.show(data.status === "SIMULATED" ? { severity: "warn", summary: "Chưa cấu hình SMTP", detail: `Mật khẩu tạm của ${u.name}: ${data.password}`, sticky: true } : { severity: "success", summary: "Thành công", detail: `Đã gửi thông tin tài khoản đến ${u.email}` });
    } catch { toast.current?.show({ severity: "error", summary: "Lỗi", detail: "Lỗi kết nối máy chủ" }); } finally { setSendingCredentialsId(null); }
  }

  async function handleDeleteUser(u: UserItem) {
    if (u.id === currentUserId) { toast.current?.show({ severity: "warn", summary: "Cảnh báo", detail: "Không thể tự xóa tài khoản của chính bạn!" }); return; }
    if (!(await confirmAction({ title: "Xóa tài khoản người dùng", message: `Bạn có chắc muốn xóa tài khoản "${u.name}"?`, confirmLabel: "Xóa tài khoản", tone: "danger" }))) return;
    setUsers((prev) => prev.filter((item) => item.id !== u.id));
    const res = await fetch(`/api/users/${u.id}`, { method: "DELETE" });
    if (!res.ok) { const d = await res.json().catch(() => ({})); toast.current?.show({ severity: "error", summary: "Lỗi", detail: d.error ?? "Không xóa được tài khoản" }); void loadAllData(); }
    else toast.current?.show({ severity: "success", summary: "Thành công", detail: "Đã xóa tài khoản" });
  }

  async function savePermissions() {
    setSavingPermissions(true);
    try {
      const res = await fetch(`/api/roles/${selectedRoleKey}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ permissions: activePermissions }) });
      const data = await res.json();
      if (!res.ok) { toast.current?.show({ severity: "error", summary: "Lỗi", detail: data.error ?? "Không lưu được phân quyền" }); return; }
      setRoles((prev) => prev.map((r) => (r.key === selectedRoleKey ? { ...r, permissions: activePermissions } : r)));
      toast.current?.show({ severity: "success", summary: "Thành công", detail: `Đã lưu cấu hình phân quyền cho "${data.role.name}"` });
      window.dispatchEvent(new CustomEvent("permissions-updated"));
    } finally { setSavingPermissions(false); }
  }

  async function handleCreateRole(v: { name: string; key: string; description: string; color: string; presetKey: string }) {
    setCreatingRole(true);
    try {
      const presetObj = roles.find((r) => r.key === v.presetKey);
      const res = await fetch("/api/roles", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: v.key.trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_"), name: v.name.trim(), description: v.description.trim() || undefined, color: v.color, permissions: presetObj ? presetObj.permissions : [] }) });
      const data = await res.json();
      if (!res.ok) { toast.current?.show({ severity: "error", summary: "Lỗi", detail: data.error ?? "Không tạo được vai trò mới" }); return; }
      toast.current?.show({ severity: "success", summary: "Thành công", detail: `Đã tạo vai trò mới "${data.role.name}"` });
      setCreateRoleOpen(false); await loadAllData(); setSelectedRoleKey(data.role.key); setActivePermissions(data.role.permissions);
      window.dispatchEvent(new CustomEvent("permissions-updated"));
    } finally { setCreatingRole(false); }
  }

  async function handleUpdateRole(v: { name: string; description: string; color: string }) {
    if (!editingRoleItem) return;
    setUpdatingRole(true);
    try {
      const res = await fetch(`/api/roles/${editingRoleItem.key}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: v.name.trim(), description: v.description.trim() || undefined, color: v.color }) });
      if (!res.ok) { const d = await res.json().catch(() => ({})); toast.current?.show({ severity: "error", summary: "Lỗi", detail: d.error ?? "Không cập nhật được vai trò" }); }
      else { toast.current?.show({ severity: "success", summary: "Thành công", detail: "Đã cập nhật thông tin vai trò" }); setEditRoleOpen(false); void loadAllData(); window.dispatchEvent(new CustomEvent("permissions-updated")); }
    } finally { setUpdatingRole(false); }
  }

  async function handleDeleteRoleConfirm() {
    if (!roleToDelete) return;
    setDeletingRole(true);
    try {
      const res = await fetch(`/api/roles/${roleToDelete.key}`, { method: "DELETE" });
      if (!res.ok) { const d = await res.json().catch(() => ({})); toast.current?.show({ severity: "error", summary: "Lỗi", detail: d.error ?? "Không xóa được vai trò" }); }
      else {
        toast.current?.show({ severity: "success", summary: "Thành công", detail: `Đã xóa vai trò "${roleToDelete.name}".` });
        if (selectedRoleKey === roleToDelete.key) setSelectedRoleKey("MEMBER");
        setDeleteRoleOpen(false); setRoleToDelete(null); void loadAllData(); window.dispatchEvent(new CustomEvent("permissions-updated"));
      }
    } finally { setDeletingRole(false); }
  }

  const filteredUsers = users.filter((u) => {
    if (teamFilter === "NO_TEAM" && u.teamId) return false;
    if (teamFilter !== "ALL" && teamFilter !== "NO_TEAM" && u.teamId !== teamFilter) return false;
    if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
    return true;
  });

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-background">
      <Toast ref={toast} />
      <div className="flex flex-col lg:flex-row min-h-16 shrink-0 lg:items-center justify-between border-b border-line px-4 sm:px-6 py-3 lg:py-0 bg-surface/50 backdrop-blur-md gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 min-w-0">
          <div className="flex items-center gap-2.5 font-bold text-foreground text-sm shrink-0">
            <div className="h-8 w-8 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent"><Shield className="h-4 w-4" /></div>
            <div><div className="leading-tight">Quản trị Cơ cấu &amp; Phân quyền</div><div className="text-[10px] text-muted font-normal">Hệ thống phân cấp phòng ban &amp; vai trò KZTEK</div></div>
          </div>
          <div className="flex items-center overflow-x-auto no-scrollbar rounded-xl bg-surface-2 p-1 border border-line shrink-0">
            {([["users", Users, `Nhân Sự (${users.length})`], ["teams", Building2, `Nhóm / Phòng Ban (${teams.length})`], ["roles", Lock, `Ma trận Phân quyền (${roles.length})`]] as const).map(([id, Icon, label]) => (
              <button key={id} onClick={() => setActiveTab(id)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all duration-200 active:scale-95 cursor-pointer ${activeTab === id ? "bg-accent text-white shadow-sm shadow-accent/25" : "text-muted hover:text-foreground hover:bg-surface-3/60"}`}>
                <Icon className="h-3.5 w-3.5" />{label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 self-start lg:self-auto shrink-0">
          {activeTab === "users" && <Button size="sm" onClick={() => { setEditingUser(null); setUserModalOpen(true); }} className="h-9 px-3.5 text-xs font-bold bg-accent hover:bg-accent/90 text-white shadow-md shadow-accent/25"><UserPlus className="h-3.5 w-3.5 mr-1.5" /> Thêm nhân sự mới</Button>}
          {activeTab === "teams" && <Button size="sm" onClick={() => { setEditingTeam(null); setTeamModalOpen(true); }} className="h-9 px-3.5 text-xs font-bold bg-accent hover:bg-accent/90 text-white shadow-md shadow-accent/25"><Plus className="h-3.5 w-3.5 mr-1.5" /> Thêm nhóm / phòng ban</Button>}
          {activeTab === "roles" && <Button size="sm" onClick={() => setCreateRoleOpen(true)} className="h-9 px-3.5 text-xs font-bold bg-accent hover:bg-accent/90 text-white shadow-md shadow-accent/25"><Plus className="h-3.5 w-3.5 mr-1.5" /> Tạo vai trò mới</Button>}
        </div>
      </div>

      {activeTab === "users" && <UsersTableTab users={users} filteredUsers={filteredUsers} teams={teams} roles={roles} currentUserId={currentUserId} globalFilter={globalFilter} teamFilter={teamFilter} roleFilter={roleFilter} sendingCredentialsId={sendingCredentialsId} onGlobalFilterChange={setGlobalFilter} onTeamFilterChange={setTeamFilter} onRoleFilterChange={setRoleFilter} onEditUser={(u) => { setEditingUser(u); setUserModalOpen(true); }} onSendCredentials={handleSendCredentials} onDeleteUser={handleDeleteUser} />}
      {activeTab === "teams" && <TeamsManagementTab teams={teams} onEditTeam={(t) => { setEditingTeam(t); setTeamModalOpen(true); }} onDeleteTeam={handleDeleteTeam} />}
      {activeTab === "roles" && <RolesMatrixTab roles={roles} categories={categories} selectedRoleKey={selectedRoleKey} activePermissions={activePermissions} savingPermissions={savingPermissions} deletingRole={deletingRole} onSelectRole={setSelectedRoleKey} onOpenCreateRole={() => setCreateRoleOpen(true)} onOpenEditRole={(r) => { setEditingRoleItem(r); setEditRoleOpen(true); }} onConfirmDeleteRole={(r) => { if (r.isSystem) { toast.current?.show({ severity: "warn", summary: "Cảnh báo", detail: `Không thể xóa vai trò hệ thống ("${r.name}")!` }); return; } setRoleToDelete(r); setDeleteRoleOpen(true); }} onTogglePermission={(k) => { if (selectedRoleKey !== "ADMIN") setActivePermissions((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k])); }} onSelectAll={() => { if (selectedRoleKey !== "ADMIN") setActivePermissions(categories.flatMap((c) => c.permissions.map((p) => p.key))); }} onDeselectAll={() => { if (selectedRoleKey !== "ADMIN") setActivePermissions([]); }} onSelectCategory={(cat) => { if (selectedRoleKey !== "ADMIN") setActivePermissions((p) => Array.from(new Set([...p, ...cat.permissions.map((x) => x.key)]))); }} onDeselectCategory={(cat) => { if (selectedRoleKey !== "ADMIN") { const s = new Set(cat.permissions.map((x) => x.key)); setActivePermissions((p) => p.filter((x) => !s.has(x))); } }} onApplyPreset={(key) => { const pr = roles.find((r) => r.key === key); if (pr && selectedRoleKey !== "ADMIN") { setActivePermissions([...pr.permissions]); toast.current?.show({ severity: "info", summary: "Đã nạp mẫu quyền", detail: `Đã áp dụng từ "${pr.name}"` }); } }} onSavePermissions={savePermissions} />}

      <TeamFormModal open={teamModalOpen} editingTeam={editingTeam} users={users} saving={savingTeam} onClose={() => { setTeamModalOpen(false); setEditingTeam(null); }} onSubmit={handleSaveTeam} />
      <UserFormModal open={userModalOpen} editingUser={editingUser} roles={roles} teams={teams} saving={savingUser} onClose={() => { setUserModalOpen(false); setEditingUser(null); }} onSubmit={handleSaveUser} />
      <CreateRoleModal open={createRoleOpen} roles={roles} creating={creatingRole} onClose={() => setCreateRoleOpen(false)} onSubmit={handleCreateRole} />
      <EditRoleModal open={editRoleOpen} role={editingRoleItem} updating={updatingRole} onClose={() => setEditRoleOpen(false)} onDeleteRequest={(r) => { setRoleToDelete(r); setDeleteRoleOpen(true); }} onSubmit={handleUpdateRole} />
      <DeleteRoleConfirmModal open={deleteRoleOpen} role={roleToDelete} deleting={deletingRole} onClose={() => setDeleteRoleOpen(false)} onConfirm={handleDeleteRoleConfirm} />
    </div>
  );
}
