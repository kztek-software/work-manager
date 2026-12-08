"use client";

import { useState } from "react";
import { Eye, EyeOff, Mail, RefreshCw, Save, Send, Server, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNotify } from "@/components/ui/kz-confirm-dialog";
import type { SystemConfigState } from "./settings-types";

export function SmtpSettingsTab({
  config,
  saving,
  onChange,
  onSave,
}: {
  config: SystemConfigState;
  saving: boolean;
  onChange: (updater: (prev: SystemConfigState) => SystemConfigState) => void;
  onSave: () => void;
}) {
  const notifyToast = useNotify();
  const [showPassword, setShowPassword] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const applyPreset = (type: "gmail" | "office365") => {
    onChange((prev) => ({
      ...prev,
      smtp: {
        ...prev.smtp,
        host: type === "gmail" ? "smtp.gmail.com" : "smtp.office365.com",
        port: 587,
        secure: false,
      },
    }));
  };

  const handleSendTestEmail = async () => {
    if (!testEmail) {
      notifyToast({ message: "Vui lòng nhập địa chỉ email nhận kiểm tra", variant: "warning" });
      return;
    }
    setSendingTest(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/notifications/email-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientEmail: testEmail, recipientName: "Quản trị viên Kiểm thử" }),
      });
      const data = await res.json();
      setTestResult({
        success: res.ok,
        message: res.ok ? data.message || "Gửi email thử nghiệm thành công! Kiểm tra hộp thư." : data.error || "Gửi email thử nghiệm thất bại.",
      });
    } catch {
      setTestResult({ success: false, message: "Lỗi kết nối khi gửi thử nghiệm email" });
    } finally {
      setSendingTest(false);
    }
  };

  const setSmtp = (patch: Partial<SystemConfigState["smtp"]>) =>
    onChange((prev) => ({ ...prev, smtp: { ...prev.smtp, ...patch } }));

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-line bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-accent/10 text-accent"><Sparkles className="h-4 w-4" /></div>
          <div>
            <div className="text-xs font-bold text-foreground">Thiết Lập Nhanh Nhà Cung Cấp Email</div>
            <div className="text-[11px] text-muted">Chọn mẫu cấu hình máy chủ phổ biến để tự động điền thông số kết nối</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => applyPreset("gmail")} className="text-xs h-8 cursor-pointer font-semibold bg-surface-2 hover:bg-line">Google Gmail</Button>
          <Button type="button" variant="outline" size="sm" onClick={() => applyPreset("office365")} className="text-xs h-8 cursor-pointer font-semibold bg-surface-2 hover:bg-line">Microsoft 365</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <div className="font-bold text-xs text-foreground flex items-center gap-2 border-b border-line/60 pb-3">
              <Server className="h-4 w-4 text-accent" /> Thông Số Kết Nối Máy Chủ SMTP
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">SMTP Host (Máy chủ gửi) *</Label>
              <Input placeholder="VD: smtp.gmail.com hoặc mail.kztek.net" value={config.smtp.host} onChange={(e) => setSmtp({ host: e.target.value })} className="h-9 text-xs bg-surface-2" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Cổng (Port) *</Label>
                <Input type="number" placeholder="587 hoặc 465" value={config.smtp.port} onChange={(e) => setSmtp({ port: Number(e.target.value) })} className="h-9 text-xs bg-surface-2" />
              </div>
              <div className="space-y-1.5 flex flex-col justify-end">
                <label className="flex items-center gap-2 cursor-pointer pb-2.5">
                  <input type="checkbox" checked={config.smtp.secure} onChange={(e) => setSmtp({ secure: e.target.checked })} className="rounded border-line text-accent h-4 w-4" />
                  <span className="text-xs font-medium">Bật SSL/TLS (Port 465)</span>
                </label>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Tài khoản gửi (Username / Email) *</Label>
              <Input placeholder="VD: notification@kztek.net" value={config.smtp.user} onChange={(e) => setSmtp({ user: e.target.value })} className="h-9 text-xs bg-surface-2" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Mật khẩu / App Password *</Label>
              <div className="relative">
                <Input type={showPassword ? "text" : "password"} placeholder="Nhập mật khẩu ứng dụng..." value={config.smtp.pass || ""} onChange={(e) => setSmtp({ pass: e.target.value })} className="h-9 text-xs bg-surface-2 pr-9 font-mono" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-foreground cursor-pointer p-1" title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4 text-accent" />}
                </button>
              </div>
              <p className="text-[11px] text-muted">Với Gmail/Office365, hãy sử dụng <strong>App Password (Mật khẩu ứng dụng 16 ký tự)</strong>.</p>
            </div>
          </div>
          <div className="pt-4 border-t border-line flex justify-end">
            <Button type="button" onClick={onSave} disabled={saving} className="font-bold text-xs gap-1.5 bg-accent hover:bg-accent/90 text-white cursor-pointer h-9">
              <Save className="h-3.5 w-3.5" /> {saving ? "Đang lưu..." : "Lưu Cấu Hình SMTP"}
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <div className="font-bold text-xs text-foreground flex items-center gap-2 border-b border-line/60 pb-3">
              <Mail className="h-4 w-4 text-accent" /> Thông Tin Người Gửi &amp; Thử Nghiệm
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Email hiển thị người gửi (From Address) *</Label>
              <Input placeholder="VD: no-reply@kztek.net" value={config.smtp.from} onChange={(e) => setSmtp({ from: e.target.value })} className="h-9 text-xs bg-surface-2" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Tên người gửi đại diện (From Name) *</Label>
              <Input placeholder="VD: KZTEK Work Management" value={config.smtp.fromName} onChange={(e) => setSmtp({ fromName: e.target.value })} className="h-9 text-xs bg-surface-2" />
            </div>
            <div className="rounded-xl border border-dashed border-line bg-surface-2/60 p-4 space-y-3 mt-4">
              <div className="text-xs font-bold text-foreground flex items-center gap-1.5"><Send className="h-3.5 w-3.5 text-accent" /> Gửi Thử Nghiệm Email Kết Nối</div>
              <div className="flex gap-2">
                <Input type="email" placeholder="Nhập email nhận kiểm tra..." value={testEmail} onChange={(e) => setTestEmail(e.target.value)} className="h-9 text-xs bg-surface" />
                <Button type="button" onClick={handleSendTestEmail} disabled={sendingTest || !testEmail} className="shrink-0 text-xs font-bold gap-1 bg-accent hover:bg-accent/90 text-white cursor-pointer h-9 px-3">
                  {sendingTest ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  <span>Gửi Thử</span>
                </Button>
              </div>
              {testResult && (
                <div className={`p-2.5 rounded-lg text-xs font-medium ${testResult.success ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-600" : "bg-accent-subtle border border-accent/20 text-accent"}`}>
                  {testResult.message}
                </div>
              )}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-accent/5 border border-accent/20 text-[11px] text-muted space-y-1">
            <div className="font-bold text-accent">Lưu ý về máy chủ gửi Email:</div>
            <div>Toàn bộ cấu hình SMTP được lưu vào CSDL PostgreSQL và duy trì vĩnh viễn qua các lần khởi động lại máy chủ.</div>
          </div>
        </div>
      </div>
    </div>
  );
}
