"use client";

import { Activity, Database, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SystemConfigState } from "./settings-types";

export function DiagnosticsSettingsTab({
  config,
  onSync,
}: {
  config: SystemConfigState;
  onSync: () => void;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4 shadow-sm">
        <div className="font-bold text-xs text-foreground flex items-center gap-2 border-b border-line/60 pb-3">
          <Activity className="h-4 w-4 text-accent" /> Thông Số Môi Trường Ứng Dụng
        </div>
        <div className="space-y-2 text-xs">
          <div className="flex justify-between py-2.5 border-b border-line/50">
            <span className="text-muted font-medium">Phiên bản hệ thống:</span>
            <span className="font-bold font-mono text-foreground">v2.4.0-enterprise (Build 2026.08)</span>
          </div>
          <div className="flex justify-between py-2.5 border-b border-line/50">
            <span className="text-muted font-medium">Framework &amp; Engine:</span>
            <span className="font-bold font-mono text-foreground">Next.js 16 (App Router) + React 19</span>
          </div>
          <div className="flex justify-between py-2.5 border-b border-line/50">
            <span className="text-muted font-medium">Cơ sở dữ liệu CSDL:</span>
            <span className="font-bold font-mono text-emerald-600 flex items-center gap-1">
              <Database className="h-3.5 w-3.5" /> PostgreSQL (WorkingManager)
            </span>
          </div>
          <div className="flex justify-between py-2.5 border-b border-line/50">
            <span className="text-muted font-medium">Dịch vụ Email Engine:</span>
            <span className="font-bold font-mono text-emerald-600">SMTP Engine RFC 5321 (Nodemailer Pool)</span>
          </div>
          <div className="flex justify-between py-2.5">
            <span className="text-muted font-medium">App Base URL hiện hành:</span>
            <span className="font-bold font-mono text-accent">{config.branding.appUrl || "http://localhost:3000"}</span>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4 shadow-sm flex flex-col justify-between">
        <div className="space-y-4">
          <div className="font-bold text-xs text-foreground flex items-center gap-2 border-b border-line/60 pb-3">
            <Database className="h-4 w-4 text-accent" /> Trạng Thái Lưu Trữ &amp; Đồng Bộ CSDL
          </div>
          <div className="p-4 rounded-xl bg-surface-2/60 border border-line space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted font-medium">Bảng lưu trữ:</span>
              <span className="font-mono text-xs font-bold text-foreground">dbo.SystemSetting</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted font-medium">Khóa chính (Primary Key):</span>
              <span className="font-mono text-xs font-bold text-accent">id = &quot;default&quot;</span>
            </div>
            <div className="flex items-center justify-between border-t border-line/60 pt-2.5">
              <span className="text-xs text-muted font-medium">Cập nhật lần cuối:</span>
              <span className="font-semibold text-xs text-foreground">
                {config.updatedAt ? new Date(config.updatedAt).toLocaleString("vi-VN") : "Chưa ghi nhận"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted font-medium">Người thực hiện:</span>
              <span className="font-semibold text-xs text-foreground">
                {config.updatedBy || "Quản trị viên KZTEK"}
              </span>
            </div>
          </div>
        </div>
        <div className="pt-4 border-t border-line flex justify-end">
          <Button type="button" variant="outline" onClick={onSync} className="font-bold text-xs gap-1.5 bg-surface-2 hover:bg-line cursor-pointer h-9">
            <RefreshCw className="h-3.5 w-3.5" /> Đồng Bộ Lại Từ PostgreSQL
          </Button>
        </div>
      </div>
    </div>
  );
}
