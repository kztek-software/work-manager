"use client";

import { ChevronRight, Crown, Edit2, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback, initials } from "@/components/ui/avatar";
import type { TeamItem } from "./users-types";

export function TeamsManagementTab({
  teams,
  onEditTeam,
  onDeleteTeam,
}: {
  teams: TeamItem[];
  onEditTeam: (team: TeamItem) => void;
  onDeleteTeam: (team: TeamItem) => void;
}) {
  return (
    <div className="flex-1 space-y-4 sm:space-y-6 overflow-y-auto p-3 sm:p-6 w-full max-w-[1600px] mx-auto animate-tab-fade">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {teams.map((team) => (
          <div
            key={team.id}
            className="rounded-2xl border border-line bg-surface p-4 sm:p-5 shadow-sm hover:border-line-strong hover:shadow-md transition-all space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div
                    className="h-3.5 w-3.5 rounded-full shrink-0 shadow-sm"
                    style={{ backgroundColor: team.color, boxShadow: `0 0 10px ${team.color}80` }}
                  />
                  <span className="font-mono font-bold text-xs text-muted">[{team.code}]</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onEditTeam(team)}
                    className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-surface-2 cursor-pointer transition-colors"
                    title="Chỉnh sửa nhóm"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => onDeleteTeam(team)}
                    className="p-1.5 rounded-lg text-muted hover:text-accent hover:bg-accent-subtle cursor-pointer transition-colors"
                    title="Xóa nhóm"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-foreground leading-snug">{team.name}</h3>
                <p className="text-xs text-muted mt-1 line-clamp-2 leading-relaxed">
                  {team.description || "Chưa có mô tả phòng ban"}
                </p>
              </div>

              <div className="rounded-xl border border-line bg-surface-2/60 p-3 flex items-center justify-between">
                <span className="text-[10px] font-bold text-muted uppercase flex items-center gap-1.5">
                  <Crown className="h-3.5 w-3.5 text-amber-600" />
                  Trưởng nhóm
                </span>
                {team.leader ? (
                  <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6 border border-white/10">
                      <AvatarFallback color={team.leader.avatarColor} className="text-[9px] font-bold">
                        {initials(team.leader.name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs font-bold text-foreground">{team.leader.name}</span>
                  </div>
                ) : (
                  <span className="text-xs text-muted/70 italic">Chưa chỉ định</span>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-muted">
                  <span>Thành viên ({team.memberCount})</span>
                  <span className="font-bold text-accent">{team.taskCount} tasks đang làm</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {team.members.slice(0, 6).map((m) => (
                    <span
                      key={m.id}
                      className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 border border-line px-2.5 py-1 text-[11px] font-medium text-foreground"
                    >
                      <Avatar className="h-4 w-4">
                        <AvatarFallback color={m.avatarColor} className="text-[8px]">
                          {initials(m.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="truncate max-w-[85px]">{m.name}</span>
                    </span>
                  ))}
                  {team.memberCount > 6 && (
                    <span className="rounded-full bg-surface-2 border border-line px-2 py-0.5 text-[10px] font-bold text-muted flex items-center">
                      +{team.memberCount - 6}
                    </span>
                  )}
                  {team.memberCount === 0 && (
                    <span className="text-xs text-muted/60 italic">Chưa có thành viên nào</span>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-line/60 flex items-center justify-between text-xs">
              <span className="text-muted">Cấp bậc: <strong>Phòng ban</strong></span>
              <button
                onClick={() => onEditTeam(team)}
                className="font-bold text-accent hover:underline cursor-pointer flex items-center gap-1"
              >
                Phân bổ nhân sự <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
