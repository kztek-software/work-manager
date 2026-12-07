"use client";

import { CheckSquare, ChevronRight, Edit2, Loader2, Lock, Plus, Save, Trash2 } from "lucide-react";
import { Dropdown } from "primereact/dropdown";
import { Button } from "@/components/ui/button";
import type { PermissionCategory } from "@/lib/permissions";
import type { RoleItem } from "./users-types";

export function RolesMatrixTab({
  roles,
  categories,
  selectedRoleKey,
  activePermissions,
  savingPermissions,
  deletingRole,
  onSelectRole,
  onOpenCreateRole,
  onOpenEditRole,
  onConfirmDeleteRole,
  onTogglePermission,
  onSelectAll,
  onDeselectAll,
  onSelectCategory,
  onDeselectCategory,
  onApplyPreset,
  onSavePermissions,
}: {
  roles: RoleItem[];
  categories: PermissionCategory[];
  selectedRoleKey: string;
  activePermissions: string[];
  savingPermissions: boolean;
  deletingRole: boolean;
  onSelectRole: (key: string) => void;
  onOpenCreateRole: () => void;
  onOpenEditRole: (r: RoleItem) => void;
  onConfirmDeleteRole: (r: RoleItem) => void;
  onTogglePermission: (key: string) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onSelectCategory: (cat: PermissionCategory) => void;
  onDeselectCategory: (cat: PermissionCategory) => void;
  onApplyPreset: (roleKey: string) => void;
  onSavePermissions: () => void;
}) {
  const selectedRole = roles.find((r) => r.key === selectedRoleKey);
  const totalPerms = categories.reduce((sum, c) => sum + c.permissions.length, 0);

  return (
    <div className="flex-1 overflow-y-auto lg:overflow-hidden grid grid-cols-1 lg:grid-cols-[320px_1fr] divide-y lg:divide-y-0 lg:divide-x divide-line animate-tab-fade">
      <div className="p-4 space-y-3 overflow-y-auto bg-surface/30 flex flex-col h-full">
        <div className="flex items-center justify-between px-1 pb-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted">Danh sách vai trò ({roles.length})</span>
          <button onClick={onOpenCreateRole} className="inline-flex items-center gap-1 text-[11px] font-bold text-accent hover:underline cursor-pointer" title="Tạo vai trò tùy chỉnh mới">
            <Plus className="h-3 w-3" /> Thêm vai trò
          </button>
        </div>

        <div className="space-y-2 flex-1 overflow-y-auto pr-0.5">
          {roles.map((r) => {
            const isSelected = r.key === selectedRoleKey;
            return (
              <div
                key={r.key}
                onClick={() => onSelectRole(r.key)}
                className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer group ${
                  isSelected ? "bg-surface-2 border-accent shadow-md ring-1 ring-accent/40" : "bg-surface/60 border-line hover:border-line-strong hover:bg-surface-2/60"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="h-3.5 w-3.5 rounded-full shrink-0 shadow-sm" style={{ backgroundColor: r.color, boxShadow: `0 0 8px ${r.color}80` }} />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-xs text-foreground truncate flex items-center gap-1.5">
                      <span className="truncate">{r.name}</span>
                      {r.isSystem && <span className="rounded bg-surface-3 px-1 py-0.2 text-[8px] font-mono text-muted shrink-0">SYSTEM</span>}
                    </div>
                    <div className="text-[10px] text-muted font-mono truncate">{r.key}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="rounded-full bg-surface-3 px-2 py-0.5 text-[9px] font-bold text-muted">{r.permissions.length}</span>
                  {!r.isSystem && (
                    <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 transition-opacity">
                      <button type="button" onClick={(e) => { e.stopPropagation(); onOpenEditRole(r); }} className="p-1.5 rounded text-muted hover:text-foreground hover:bg-surface-3 cursor-pointer"><Edit2 className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={(e) => { e.stopPropagation(); onConfirmDeleteRole(r); }} className="p-1.5 rounded text-muted hover:text-red-500 hover:bg-red-500/10 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  )}
                  <ChevronRight className={`h-3.5 w-3.5 text-muted transition-transform ${isSelected ? "text-accent translate-x-0.5" : ""}`} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-2 border-t border-line/60">
          <Button variant="outline" size="sm" onClick={onOpenCreateRole} className="w-full text-xs font-bold border-dashed border-line-strong hover:border-accent hover:text-accent">
            <Plus className="h-3.5 w-3.5 mr-1" /> Tạo vai trò mới
          </Button>
        </div>
      </div>

      <div className="flex flex-col overflow-hidden bg-background">
        <div className="flex items-center justify-between border-b border-line p-4 bg-surface/40 backdrop-blur-md gap-4 flex-wrap">
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded-full shadow-sm" style={{ backgroundColor: selectedRole?.color || "#6366f1" }} />
                {selectedRole?.name}
              </h2>
              <span className="rounded-md bg-surface-2 border border-line px-2 py-0.5 text-[10px] font-mono font-bold text-muted">KEY: {selectedRole?.key}</span>
              {selectedRole?.isSystem ? (
                <span className="rounded-full bg-blue-500/10 border border-blue-500/30 px-2 py-0.5 text-[9px] font-bold text-blue-600">Vai trò hệ thống mặc định</span>
              ) : (
                <span className="rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[9px] font-bold text-emerald-600">Vai trò tùy chỉnh (Custom)</span>
              )}
              <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] text-muted font-medium">{selectedRole?.userCount || 0} tài khoản đang áp dụng</span>
            </div>
            <p className="text-xs text-muted">{selectedRole?.description || "Chưa có mô tả chi tiết cho vai trò này."}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {selectedRole && (
              <Button variant="outline" size="sm" onClick={() => onOpenEditRole(selectedRole)} className="h-8 text-xs font-semibold cursor-pointer">
                <Edit2 className="h-3.5 w-3.5 mr-1" /> Sửa thông tin
              </Button>
            )}
            {selectedRole && !selectedRole.isSystem && (
              <Button variant="outline" size="sm" onClick={() => onConfirmDeleteRole(selectedRole)} disabled={deletingRole} className="h-8 text-xs font-bold text-red-500 border-red-500/30 hover:bg-red-500/10 cursor-pointer">
                <Trash2 className="h-3.5 w-3.5 mr-1" /> Xóa vai trò
              </Button>
            )}
            {selectedRole?.isSystem && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-2 border border-line text-[11px] font-semibold text-muted">
                <Lock className="h-3 w-3 text-muted/70" /> Vai trò hệ thống
              </span>
            )}
            <Button size="sm" onClick={onSavePermissions} disabled={savingPermissions || selectedRole?.key === "ADMIN"} className="h-8 text-xs font-bold bg-accent hover:bg-accent/90 text-white shadow-md shadow-accent/25 cursor-pointer">
              {savingPermissions ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Save className="h-3.5 w-3.5 mr-1" />}
              Lưu phân quyền
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between px-5 py-2.5 border-b border-line bg-surface-2/30 text-xs gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-muted">
            <span>Đang cấp: <strong className="text-accent font-bold">{selectedRole?.key === "ADMIN" ? totalPerms : activePermissions.length}</strong>/{totalPerms} quyền</span>
            {selectedRole?.key === "ADMIN" && <span className="text-[11px] text-amber-600 font-medium">(ADMIN luôn sở hữu toàn bộ quyền)</span>}
          </div>
          {selectedRole?.key !== "ADMIN" && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] text-muted font-medium">Thao tác nhanh:</span>
              <button type="button" onClick={onSelectAll} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface-2 hover:bg-surface border border-line text-[11px] font-bold text-foreground cursor-pointer">
                <CheckSquare className="h-3 w-3 text-emerald-600" /> Chọn tất cả
              </button>
              <button type="button" onClick={onDeselectAll} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-[11px] font-bold text-red-500 cursor-pointer">
                <Trash2 className="h-3 w-3" /> Xóa toàn bộ quyền
              </button>
              <div className="h-3.5 w-[1px] bg-line mx-1" />
              <span className="text-[11px] text-muted">Sao chép mẫu từ:</span>
              <Dropdown
                value=""
                options={[{ label: "-- Chọn vai trò mẫu --", value: "", disabled: true }, ...roles.map((r) => ({ label: `${r.name} (${r.permissions.length} quyền)`, value: r.key }))]}
                onChange={(e) => { if (e.value) onApplyPreset(e.value); }}
                placeholder="-- Chọn vai trò mẫu --"
                className="p-inputtext-sm h-6.5 text-[11px] bg-surface border border-line rounded-md"
              />
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {categories.map((cat) => {
            const catKeys = cat.permissions.map((p) => p.key);
            const selectedInCat = selectedRole?.key === "ADMIN" ? catKeys.length : catKeys.filter((k) => activePermissions.includes(k)).length;
            return (
              <div key={cat.id} className="rounded-2xl border border-line bg-surface p-4 shadow-sm space-y-3 flex flex-col">
                <div className="flex items-center justify-between border-b border-line pb-2.5">
                  <div>
                    <h4 className="text-xs font-bold text-foreground">{cat.name}</h4>
                    <p className="text-[10px] text-muted">{cat.description}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-bold text-accent">{selectedInCat}/{catKeys.length}</span>
                    {selectedRole?.key !== "ADMIN" && (
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => onSelectCategory(cat)} disabled={selectedInCat === catKeys.length} className="text-[10px] font-bold text-emerald-600 hover:bg-emerald-500/10 px-1.5 py-0.5 rounded cursor-pointer disabled:opacity-40">+ Cấp cả mục</button>
                        <span className="text-muted/30">|</span>
                        <button type="button" onClick={() => onDeselectCategory(cat)} disabled={selectedInCat === 0} className="text-[10px] font-bold text-red-500 hover:bg-red-500/10 px-1.5 py-0.5 rounded cursor-pointer disabled:opacity-40">✕ Xóa</button>
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-1 flex-1">
                  {cat.permissions.map((perm) => {
                    const isChecked = activePermissions.includes(perm.key) || selectedRole?.key === "ADMIN";
                    return (
                      <div
                        key={perm.key}
                        onClick={() => onTogglePermission(perm.key)}
                        className={`flex items-start gap-2 p-2 rounded-xl transition-all ${selectedRole?.key === "ADMIN" ? "cursor-not-allowed opacity-90" : "hover:bg-surface-2 cursor-pointer"} ${isChecked ? "bg-surface-2/60 border border-accent/20" : "border border-transparent"}`}
                      >
                        <input type="checkbox" checked={isChecked} readOnly className="mt-0.5 h-3.5 w-3.5 accent-accent cursor-pointer" />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-foreground flex items-center justify-between">
                            <span>{perm.name}</span>
                            <span className="text-[9px] font-mono text-muted/70">{perm.key}</span>
                          </div>
                          <div className="text-[10px] text-muted">{perm.description}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
