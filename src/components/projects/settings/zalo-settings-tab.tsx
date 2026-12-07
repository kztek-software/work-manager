"use client";

import { useState } from "react";
import { Eye, EyeOff, Link2, MessageCircle, RefreshCw, Save, Send, Smartphone, Unlink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNotify } from "@/components/ui/kz-confirm-dialog";
import type { SystemConfigState } from "./settings-types";

export function ZaloSettingsTab({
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
  const notifyToast = useNotify();
  const [showSecret, setShowSecret] = useState(false);
  const [testUserId, setTestUserId] = useState("");
  const [testPhone, setTestPhone] = useState("");
  const [sendingTest, setSendingTest] = useState<"OA" | "ZNS" | null>(null);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const setZalo = (patch: Partial<SystemConfigState["zalo"]>) =>
    onChange((prev) => ({ ...prev, zalo: { ...prev.zalo, ...patch } }));

  const getZaloAuthUrl = () => {
    const base = (config.branding.appUrl || (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/+$/, "");
    const params = new URLSearchParams({
      app_id: config.zalo.appId,
      redirect_uri: `${base}/api/integrations/zalo/oauth/callback`,
      state: projectId,
    });
    return `https://oauth.zaloapp.com/v4/oa/permission?${params.toString()}`;
  };

  const handleSendTest = async (channel: "OA" | "ZNS") => {
    if (channel === "OA" && !testUserId) {
      notifyToast({ message: "Vui lòng nhập Zalo User ID để gửi thử qua OA", variant: "warning" });
      return;
    }
    if (channel === "ZNS" && !testPhone) {
      notifyToast({ message: "Vui lòng nhập số điện thoại để gửi thử qua ZNS", variant: "warning" });
      return;
    }
    setSendingTest(channel);
    setTestResult(null);
    try {
      const res = await fetch("/api/integrations/zalo/test-send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          zaloUserId: channel === "OA" ? testUserId : undefined,
          phone: channel === "ZNS" ? testPhone : undefined,
        }),
      });
      const data = await res.json();
      setTestResult({ success: res.ok, message: res.ok ? data.message || "Gửi thử thành công!" : data.error || "Gửi thử thất bại" });
    } catch {
      setTestResult({ success: false, message: "Lỗi kết nối khi gửi thử Zalo" });
    } finally {
      setSendingTest(null);
    }
  };

  const baseUrl = (config.branding.appUrl || "").replace(/\/+$/, "");

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4 shadow-sm flex flex-col justify-between">
        <div className="space-y-4">
          <div className="font-bold text-xs text-foreground flex items-center gap-2 border-b border-line/60 pb-3 justify-between">
            <span className="flex items-center gap-2"><MessageCircle className="h-4 w-4 text-accent" /> Thông Số Ứng Dụng Zalo Developer</span>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={config.zalo.enabled} onChange={(e) => setZalo({ enabled: e.target.checked })} className="rounded border-line text-accent h-4 w-4" />
              <span className="text-[11px] font-semibold">Bật tích hợp</span>
            </label>
          </div>

          <div className="rounded-xl border border-dashed border-line bg-surface-2/60 p-3 text-[11px] text-muted leading-relaxed">
            Tạo App tại <a href="https://developers.zalo.me" target="_blank" rel="noreferrer" className="text-accent font-semibold underline">developers.zalo.me</a>, gắn OA tại <a href="https://oa.zalo.me" target="_blank" rel="noreferrer" className="text-accent font-semibold underline">oa.zalo.me</a>. Khai báo <strong>Webhook URL</strong> = <code className="font-mono text-foreground">{baseUrl}/api/integrations/zalo/webhook</code> và <strong>OAuth Redirect URL</strong> = <code className="font-mono text-foreground">{baseUrl}/api/integrations/zalo/oauth/callback</code>.
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">App ID</Label>
            <Input placeholder="VD: 1234567890123456789" value={config.zalo.appId} onChange={(e) => setZalo({ appId: e.target.value })} className="h-9 text-xs bg-surface-2 font-mono" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">App Secret Key</Label>
            <div className="relative">
              <Input type={showSecret ? "text" : "password"} placeholder="Secret Key từ developers.zalo.me" value={config.zalo.appSecret} onChange={(e) => setZalo({ appSecret: e.target.value })} className="h-9 text-xs bg-surface-2 pr-9 font-mono" />
              <button type="button" onClick={() => setShowSecret(!showSecret)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-foreground cursor-pointer p-1">
                {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4 text-accent" />}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Official Account ID</Label>
              <Input placeholder="OA ID" value={config.zalo.oaId} onChange={(e) => setZalo({ oaId: e.target.value })} className="h-9 text-xs bg-surface-2 font-mono" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">OA Secret Key (verify webhook)</Label>
              <Input type="password" placeholder="OA Secret Key" value={config.zalo.oaSecretKey} onChange={(e) => setZalo({ oaSecretKey: e.target.value })} className="h-9 text-xs bg-surface-2 font-mono" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">ZNS Template ID (đã được Zalo duyệt)</Label>
            <Input placeholder="VD: 123456" value={config.zalo.znsTemplateId} onChange={(e) => setZalo({ znsTemplateId: e.target.value })} className="h-9 text-xs bg-surface-2 font-mono" />
          </div>
        </div>
        <div className="pt-4 border-t border-line flex justify-end">
          <Button type="button" onClick={onSave} disabled={saving} className="font-bold text-xs gap-1.5 bg-accent hover:bg-accent/90 text-white cursor-pointer h-9">
            <Save className="h-3.5 w-3.5" /> {saving ? "Đang lưu..." : "Lưu Cấu Hình Zalo"}
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4 shadow-sm flex flex-col justify-between">
        <div className="space-y-4">
          <div className="font-bold text-xs text-foreground flex items-center gap-2 border-b border-line/60 pb-3">
            <Link2 className="h-4 w-4 text-accent" /> Kết Nối OAuth &amp; Trạng Thái Token
          </div>
          <div className="p-3 rounded-xl bg-surface-2/70 border border-line space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted">Access Token:</span>
              <span className={`font-bold font-mono ${config.zalo.accessToken ? "text-emerald-600" : "text-muted"}`}>
                {config.zalo.accessToken ? "Đã có • •" : "Chưa kết nối"}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted">Hết hạn lúc:</span>
              <span className="font-semibold font-mono text-foreground">
                {config.zalo.tokenExpiresAt ? new Date(config.zalo.tokenExpiresAt).toLocaleString("vi-VN") : "—"}
              </span>
            </div>
          </div>

          {config.zalo.appId ? (
            <a href={getZaloAuthUrl()} className="flex items-center justify-center gap-2 rounded-xl bg-accent hover:bg-accent/90 text-white text-xs font-bold h-9 px-4 transition-colors">
              <Link2 className="h-3.5 w-3.5" /> Kết Nối OA (OAuth Zalo)
            </a>
          ) : (
            <div className="text-[11px] text-muted italic">Nhập &amp; lưu App ID trước khi kết nối OAuth.</div>
          )}

          <div className="border-t border-line/60 pt-3 space-y-3">
            <div className="text-xs font-bold text-foreground">Quy Tắc Kích Hoạt Thông Báo Zalo</div>
            {([
              ["notifyOnAssign", "Giao việc mới"],
              ["notifyOnStatusChange", "Đổi trạng thái công việc"],
              ["notifyOnComment", "Bình luận & nhắc đến (@mention)"],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={config.zalo[key]} onChange={(e) => setZalo({ [key]: e.target.checked })} className="rounded border-line text-accent h-4 w-4" />
                <span className="text-[11px] font-medium">{label}</span>
              </label>
            ))}
          </div>

          <div className="rounded-xl border border-dashed border-line bg-surface-2/60 p-4 space-y-3 mt-2">
            <div className="text-xs font-bold text-foreground flex items-center gap-1.5"><Send className="h-3.5 w-3.5 text-accent" /> Gửi Thử Nghiệm</div>
            <div className="flex gap-2">
              <Input placeholder="Zalo User ID (đã follow OA)" value={testUserId} onChange={(e) => setTestUserId(e.target.value)} className="h-9 text-xs bg-surface font-mono" />
              <Button type="button" onClick={() => handleSendTest("OA")} disabled={sendingTest !== null} className="shrink-0 text-xs font-bold gap-1 bg-accent hover:bg-accent/90 text-white cursor-pointer h-9 px-3">
                {sendingTest === "OA" ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <MessageCircle className="h-3.5 w-3.5" />}
                <span>OA</span>
              </Button>
            </div>
            <div className="flex gap-2">
              <Input placeholder="Số điện thoại (ZNS)" value={testPhone} onChange={(e) => setTestPhone(e.target.value)} className="h-9 text-xs bg-surface font-mono" />
              <Button type="button" onClick={() => handleSendTest("ZNS")} disabled={sendingTest !== null} className="shrink-0 text-xs font-bold gap-1 bg-accent hover:bg-accent/90 text-white cursor-pointer h-9 px-3">
                {sendingTest === "ZNS" ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Smartphone className="h-3.5 w-3.5" />}
                <span>ZNS</span>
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
          <div className="font-bold text-accent flex items-center gap-1"><Unlink className="h-3.5 w-3.5" /> Cách người dùng liên kết tài khoản Zalo:</div>
          <ul className="list-disc pl-4 space-y-0.5">
            <li><strong>Tự liên kết (OA):</strong> menu tài khoản → &quot;Kết nối Zalo&quot; → gửi mã 6 số tới OA.</li>
            <li><strong>Admin nhập tay (ZNS):</strong> nhập số điện thoại tại trang Quản trị Cơ cấu &amp; Phân quyền.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
