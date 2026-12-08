"use client";

import { Building2, ExternalLink, Globe, HelpCircle, Mail, Phone, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SystemConfigState } from "./settings-types";

export function BrandingSettingsTab({
  config,
  projectId,
  saving,
  onChange,
  onSave,
}: {
  config: SystemConfigState;
  projectId: string;
  saving: boolean;
  onChange: (updater: (prev: SystemConfigState) => SystemConfigState) => void;
  onSave: () => void;
}) {
  const setBranding = (patch: Partial<SystemConfigState["branding"]>) =>
    onChange((prev) => ({ ...prev, branding: { ...prev.branding, ...patch } }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4 shadow-sm flex flex-col justify-between">
        <div className="space-y-4">
          <div className="font-bold text-xs text-foreground flex items-center gap-2 border-b border-line/60 pb-3">
            <Building2 className="h-4 w-4 text-accent" /> Nhận Diện Thương Hiệu Doanh Nghiệp
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Tên hệ thống ứng dụng</Label>
            <Input value={config.branding.systemName} onChange={(e) => setBranding({ systemName: e.target.value })} className="h-9 text-xs bg-surface-2" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Tên công ty / Doanh nghiệp</Label>
            <Input value={config.branding.companyName} onChange={(e) => setBranding({ companyName: e.target.value })} className="h-9 text-xs bg-surface-2" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold flex items-center gap-1"><Phone className="h-3 w-3 text-muted" /> Hotline hỗ trợ</Label>
              <Input value={config.branding.hotline} onChange={(e) => setBranding({ hotline: e.target.value })} className="h-9 text-xs bg-surface-2" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold flex items-center gap-1"><Mail className="h-3 w-3 text-muted" /> Email hỗ trợ</Label>
              <Input value={config.branding.supportEmail} onChange={(e) => setBranding({ supportEmail: e.target.value })} className="h-9 text-xs bg-surface-2" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold flex items-center gap-1"><Globe className="h-3 w-3 text-muted" /> Trang web công ty (Website URL)</Label>
            <Input placeholder="https://kztek.net" value={config.branding.website} onChange={(e) => setBranding({ website: e.target.value })} className="h-9 text-xs bg-surface-2" />
          </div>
        </div>
        <div className="pt-4 border-t border-line flex justify-end">
          <Button type="button" onClick={onSave} disabled={saving} className="font-bold text-xs gap-1.5 bg-accent hover:bg-accent/90 text-white cursor-pointer h-9">
            <Save className="h-3.5 w-3.5" /> {saving ? "Đang lưu..." : "Lưu Thông Tin Thương Hiệu"}
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4 shadow-sm flex flex-col justify-between">
        <div className="space-y-4">
          <div className="font-bold text-xs text-foreground flex items-center gap-2 border-b border-line/60 pb-3">
            <Globe className="h-4 w-4 text-accent" /> Cấu Hình Địa Chỉ Web/App (App Base URL)
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-accent">Địa chỉ Web/App hệ thống (Base URL) *</Label>
              <span className="text-[10px] text-muted font-mono bg-surface-2 px-1.5 py-0.5 rounded border border-line">Dùng cho nút bấm trong Email</span>
            </div>
            <Input placeholder="VD: http://192.168.21.48:3000 hoặc https://work.kztek.net" value={config.branding.appUrl} onChange={(e) => setBranding({ appUrl: e.target.value })} className="h-9.5 text-xs bg-surface-2 font-mono font-bold text-accent border-accent/40 focus:border-accent" required />
          </div>
          <div className="rounded-xl border border-line bg-surface-2/70 p-4 space-y-2.5">
            <div className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
              <ExternalLink className="h-3.5 w-3.5 text-accent" /> Mô phỏng liên kết trong Email người dùng:
            </div>
            <div className="p-3 rounded-lg bg-surface border border-line space-y-2">
              <div className="text-xs font-semibold text-foreground">Bạn có một công việc mới: <strong>Triển khai module cấu hình CSDL</strong></div>
              <div className="text-[11px] text-muted">Bấm vào nút dưới đây để truy cập trực tiếp vào hệ thống:</div>
              <div className="pt-1">
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-accent text-white text-[11px] font-bold shadow-sm">Xem công việc →</span>
              </div>
              <div className="text-[10px] font-mono text-muted truncate border-t border-line/60 pt-1.5">
                URL thực tế: <span className="text-accent font-semibold">{config.branding.appUrl || "http://localhost:3000"}</span>/projects/{projectId}/board?taskId=...
              </div>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-accent/5 border border-accent/20 text-[11px] text-muted space-y-1">
            <div className="font-bold text-accent flex items-center gap-1"><HelpCircle className="h-3.5 w-3.5" /> Hướng dẫn cấu hình IP / Domain:</div>
            <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
              <li><strong>Mạng LAN nội bộ:</strong> Nhập IP máy chủ kèm cổng (VD: <code className="font-mono text-foreground font-semibold">http://192.168.21.48:3000</code>).</li>
              <li><strong>Tên miền Internet:</strong> Nhập Domain kèm giao thức HTTPS (VD: <code className="font-mono text-foreground font-semibold">https://work.kztek.net</code>).</li>
            </ul>
          </div>
        </div>
        <div className="pt-4 border-t border-line flex justify-end">
          <Button type="button" onClick={onSave} disabled={saving} className="font-bold text-xs gap-1.5 bg-accent hover:bg-accent/90 text-white cursor-pointer h-9">
            <Save className="h-3.5 w-3.5" /> {saving ? "Đang lưu..." : "Lưu Base URL & Thương Hiệu"}
          </Button>
        </div>
      </div>
    </div>
  );
}
