"use client";

import { Building2, CheckSquare, Edit2, Loader2, Plus, Search, Send, Shield, Trash2, Users } from "lucide-react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Dropdown } from "primereact/dropdown";
import { Avatar, AvatarFallback, initials } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import type { RoleItem, TeamItem, UserItem } from "./users-types";

export function UsersTableTab({
  users,
  filteredUsers,
  teams,
  roles,
  currentUserId,
  globalFilter,
  teamFilter,
  roleFilter,
  sendingCredentialsId,
  onGlobalFilterChange,
  onTeamFilterChange,
  onRoleFilterChange,
  onEditUser,
  onSendCredentials,
  onDeleteUser,
}: {
  users: UserItem[];
  filteredUsers: UserItem[];
  teams: TeamItem[];
  roles: RoleItem[];
  currentUserId: string;
  globalFilter: string;
  teamFilter: string;
  roleFilter: string;
  sendingCredentialsId: string | null;
  onGlobalFilterChange: (v: string) => void;
  onTeamFilterChange: (v: string) => void;
  onRoleFilterChange: (v: string) => void;
  onEditUser: (u: UserItem) => void;
  onSendCredentials: (u: UserItem) => void;
  onDeleteUser: (u: UserItem) => void;
}) {
  const totalTasksCount = users.reduce((sum, u) => sum + (u._count?.assignedTasks || 0), 0);

  const userBody = (row: UserItem) => (
    <div className="flex items-center gap-3">
      <Avatar className="h-9 w-9 border border-white/10 shadow-sm shrink-0">
        <AvatarFallback color={row.avatarColor} className="text-xs font-bold">
          {initials(row.name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <div className="font-bold text-foreground flex items-center gap-1.5 text-xs truncate">
          <span>{row.name}</span>
          {row.id === currentUserId && (
            <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.2 text-[9px] font-bold text-emerald-600">
              Bạn
            </span>
          )}
        </div>
        <div className="text-[11px] text-muted font-mono truncate">{row.email}</div>
      </div>
    </div>
  );

  const titleBody = (row: UserItem) => (
    <span className="text-xs font-medium text-foreground/90">
      {row.title || <span className="text-muted/60 italic">—</span>}
    </span>
  );

  const teamBody = (row: UserItem) =>
    row.team ? (
      <span
        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold"
        style={{ backgroundColor: `${row.team.color}18`, color: row.team.color, border: `1px solid ${row.team.color}35` }}
      >
        <Building2 className="h-3.5 w-3.5" />
        {row.team.name}
      </span>
    ) : (
      <button onClick={() => onEditUser(row)} className="inline-flex items-center gap-1 text-[11px] text-muted/70 hover:text-accent font-medium hover:underline cursor-pointer">
        <Plus className="h-3 w-3" /> Gán phòng ban
      </button>
    );

  const roleBody = (row: UserItem) => {
    const r = roles.find((role) => role.key === row.role);
    const color = r?.color || "#6366f1";
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold"
        style={{ backgroundColor: `${color}18`, color, border: `1px solid ${color}35` }}
      >
        <Shield className="h-3.5 w-3.5" />
        {r?.name || row.role}
      </span>
    );
  };

  const projectCountBody = (row: UserItem) => (
    <div className="text-center">
      <span className="inline-flex items-center justify-center h-6 min-w-[24px] px-1.5 rounded-md bg-surface-2 border border-line text-xs font-mono font-bold text-foreground">
        {row._count?.memberships || 0}
      </span>
    </div>
  );

  const taskCountBody = (row: UserItem) => (
    <div className="text-center">
      <span className="inline-flex items-center justify-center h-6 min-w-[24px] px-1.5 rounded-md bg-accent/15 border border-accent/30 text-xs font-mono font-bold text-accent">
        {row._count?.assignedTasks || 0}
      </span>
    </div>
  );

  const actionBody = (row: UserItem) => (
    <div className="flex items-center justify-end gap-1.5">
      <button onClick={() => onEditUser(row)} className="inline-flex items-center justify-center p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-surface-2 transition-colors cursor-pointer" title="Chỉnh sửa tài khoản / Gán nhóm">
        <Edit2 className="h-4 w-4" />
      </button>
      {row.id !== currentUserId && (
        <button onClick={() => onSendCredentials(row)} disabled={sendingCredentialsId === row.id} className="inline-flex items-center justify-center p-1.5 rounded-lg text-muted hover:text-accent hover:bg-accent-subtle transition-colors cursor-pointer disabled:opacity-50" title="Gửi email tài khoản + mật khẩu khởi tạo">
          {sendingCredentialsId === row.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      )}
      {row.id !== currentUserId && (
        <button onClick={() => onDeleteUser(row)} className="inline-flex items-center justify-center p-1.5 rounded-lg text-muted hover:text-[var(--danger)] hover:bg-red-500/10 transition-colors cursor-pointer" title="Xóa tài khoản">
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-4 sm:space-y-5 w-full max-w-[1600px] mx-auto animate-tab-fade">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-line bg-surface p-4 flex items-center justify-between shadow-sm">
          <div>
            <div className="text-[11px] font-bold text-muted uppercase tracking-wider">Tổng nhân sự</div>
            <div className="text-2xl font-extrabold text-foreground mt-0.5">{users.length}</div>
          </div>
          <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600"><Users className="h-5 w-5" /></div>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-4 flex items-center justify-between shadow-sm">
          <div>
            <div className="text-[11px] font-bold text-muted uppercase tracking-wider">Phòng ban nội bộ</div>
            <div className="text-2xl font-extrabold text-foreground mt-0.5">{teams.length}</div>
          </div>
          <div className="h-10 w-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-600"><Building2 className="h-5 w-5" /></div>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-4 flex items-center justify-between shadow-sm">
          <div>
            <div className="text-[11px] font-bold text-muted uppercase tracking-wider">Vai trò hệ thống</div>
            <div className="text-2xl font-extrabold text-foreground mt-0.5">{roles.length}</div>
          </div>
          <div className="h-10 w-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600"><Shield className="h-5 w-5" /></div>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-4 flex items-center justify-between shadow-sm">
          <div>
            <div className="text-[11px] font-bold text-muted uppercase tracking-wider">Tasks đang phụ trách</div>
            <div className="text-2xl font-extrabold text-accent mt-0.5">{totalTasksCount}</div>
          </div>
          <div className="h-10 w-10 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent"><CheckSquare className="h-5 w-5" /></div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap bg-surface p-3.5 rounded-2xl border border-line shadow-sm">
        <div className="flex items-center gap-3 flex-wrap flex-1">
          <div className="relative min-w-[260px] flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted pointer-events-none z-10" />
            <Input value={globalFilter} onChange={(e) => onGlobalFilterChange(e.target.value)} placeholder="Tìm kiếm tên, email, chức danh..." className="pl-9 h-9 text-xs bg-surface-2 border-line rounded-xl w-full" />
          </div>
          <div className="flex items-center gap-1.5">
            <Building2 className="h-4 w-4 text-muted" />
            <Dropdown
              value={teamFilter}
              options={[
                { label: `Tất cả phòng ban (${users.length})`, value: "ALL" },
                { label: "Chưa phân nhóm", value: "NO_TEAM" },
                ...teams.map((t) => ({ label: `${t.name} (${t.memberCount})`, value: t.id })),
              ]}
              onChange={(e) => onTeamFilterChange(e.value)}
              className="p-inputtext-sm h-9 text-xs bg-surface-2 border border-line rounded-xl"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <Shield className="h-4 w-4 text-muted" />
            <Dropdown
              value={roleFilter}
              options={[{ label: `Tất cả vai trò (${users.length})`, value: "ALL" }, ...roles.map((r) => ({ label: r.name, value: r.key }))]}
              onChange={(e) => onRoleFilterChange(e.value)}
              className="p-inputtext-sm h-9 text-xs bg-surface-2 border border-line rounded-xl"
            />
          </div>
        </div>
        <div className="text-xs text-muted font-medium pr-2">
          Hiển thị: <strong className="text-foreground">{filteredUsers.length}</strong> / {users.length} nhân sự
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-surface overflow-hidden shadow-lg w-full">
        <DataTable value={filteredUsers} paginator rows={10} rowsPerPageOptions={[5, 10, 20, 50]} globalFilter={globalFilter} emptyMessage="Không tìm thấy nhân sự nào phù hợp" className="w-full text-xs" tableStyle={{ width: "100%", tableLayout: "fixed" }}>
          <Column field="name" header="Nhân sự" body={userBody} sortable />
          <Column field="title" header="Chức danh" body={titleBody} sortable style={{ width: "16%" }} />
          <Column field="team.name" header="Phòng ban / Nhóm" body={teamBody} sortable style={{ width: "18%" }} />
          <Column field="role" header="Vai trò hệ thống" body={roleBody} sortable style={{ width: "16%" }} />
          <Column field="_count.memberships" header="Dự án" body={projectCountBody} sortable style={{ width: "8%" }} />
          <Column field="_count.assignedTasks" header="Tasks" body={taskCountBody} sortable style={{ width: "8%" }} />
          <Column header="Thao tác" body={actionBody} style={{ width: "110px" }} />
        </DataTable>
      </div>
    </div>
  );
}
