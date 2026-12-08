"use client";

import { useState } from "react";
import { Bot, Eye, EyeOff, MessageCircle, RefreshCw, Save, Send, Unlink, Webhook } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNotify } from "@/components/ui/kz-confirm-dialog";
import type { SystemConfigState } from "./settings-types";

export function DiscordSettingsTab({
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
  const [showSecret, setShowSecret] = useState(false);
  const [testUserId, setTestUserId] = useState("");
  const [sendingTest, setSendingTest] = useState<"DM" | "WEBHOOK" | null>(null);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const setDiscord = (patch: Partial<SystemConfigState["discord"]>) =>
    onChange((prev) => ({ ...prev, discord: { ...prev.discord, ...patch } }));

  const handleSendTest = async (channel: "DM" | "WEBHOOK") => {
    if (channel === "DM" && !testUserId) {
      notifyToast({ message: "Vui lòng nhập Discord User ID để gửi thử qua DM", variant: "warning" });
      return;
    }
    setSendingTest(channel);
    setTestResult(null);
    try {
      const res = await fetch("/api/integrations/discord/test-send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, discordUserId: channel === "DM" ? testUserId : undefined }),
      });
      const data = await res.json();
      setTestResult({ success: res.ok, message: res.ok ? data.message || "Gửi thử thành công!" : data.error || "Gửi thử thất bại" });
    } catch {
      setTestResult({ success: false, message: "Lỗi kết nối khi gửi thử Discord" });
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
            <span className="flex items-center gap-2"><Bot className="h-4 w-4 text-accent" /> Thông Số Discord Application &amp; Bot</span>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={config.discord.enabled} onChange={(e) => setDiscord({ enabled: e.target.checked })} className="rounded border-line text-accent h-4 w-4" />
              <span className="text-[11px] font-semibold">Bật tích hợp</span>
            </label>
          </div>
          <div className="rounded-xl border border-dashed border-line bg-surface-2/60 p-3 text-[11px] text-muted leading-relaxed">
            Tạo Application + Bot tại <a href="https://discord.com/developers/applications" target="_blank" rel="noreferrer" className="text-accent font-semibold underline">discord.com/developers/applications</a>. Khai báo <strong>OAuth2 Redirect URL</strong> = <code className="font-mono text-foreground">{baseUrl}/api/integrations/discord/oauth/callback</code>.
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Application (Client) ID</Label>
            <Input placeholder="VD: 1234567890123456789" value={config.discord.clientId} onChange={(e) => setDiscord({ clientId: e.target.value })} className="h-9 text-xs bg-surface-2 font-mono" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Client Secret (OAuth2)</Label>
            <div className="relative">
              <Input type={showSecret ? "text" : "password"} placeholder="Client Secret từ tab OAuth2" value={config.discord.clientSecret} onChange={(e) => setDiscord({ clientSecret: e.target.value })} className="h-9 text-xs bg-surface-2 pr-9 font-mono" />
              <button type="button" onClick={() => setShowSecret(!showSecret)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-foreground cursor-pointer p-1">
                {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4 text-accent" />}
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Bot Token</Label>
            <Input type="password" placeholder="Bot Token từ tab Bot" value={config.discord.botToken} onChange={(e) => setDiscord({ botToken: e.target.value })} className="h-9 text-xs bg-surface-2 font-mono" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold flex items-center gap-1"><Webhook className="h-3 w-3 text-muted" /> Webhook URL (kênh chung)</Label>
            <Input placeholder="https://discord.com/api/webhooks/..." value={config.discord.webhookUrl} onChange={(e) => setDiscord({ webhookUrl: e.target.value })} className="h-9 text-xs bg-surface-2 font-mono" />
            <p className="text-[11px] text-muted">Tạo tại: Cài đặt kênh Discord → Tích hợp → Webhook → Tạo Webhook mới.</p>
          </div>
        </div>
        <div className="pt-4 border-t border-line flex justify-end">
          <Button type="button" onClick={onSave} disabled={saving} className="font-bold text-xs gap-1.5 bg-accent hover:bg-accent/90 text-white cursor-pointer h-9">
            <Save className="h-3.5 w-3.5" /> {saving ? "Đang lưu..." : "Lưu Cấu Hình Discord"}
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4 shadow-sm flex flex-col justify-between">
        <div className="space-y-4">
          <div className="font-bold text-xs text-foreground flex items-center gap-2 border-b border-line/60 pb-3">
            <MessageCircle className="h-4 w-4 text-accent" /> DM Cá Nhân (chỉ user đã tự liên kết)
          </div>
          {([
            ["notifyOnAssign", "Giao việc mới"],
            ["notifyOnStatusChange", "Đổi trạng thái công việc"],
            ["notifyOnComment", "Bình luận & nhắc đến (@mention)"],
          ] as const).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2.5 cursor-pointer">
              <input type="checkbox" checked={config.discord[key]} onChange={(e) => setDiscord({ [key]: e.target.checked })} className="rounded border-line text-accent h-4 w-4" />
              <span className="text-[11px] font-medium">{label}</span>
            </label>
          ))}

          <div className="border-t border-line/60 pt-3 space-y-3">
            <div className="text-xs font-bold text-foreground flex items-center gap-1.5"><Webhook className="h-3.5 w-3.5 text-accent" /> Đăng Vào Kênh Chung (Webhook)</div>
            {([
              ["webhookOnAssign", "Giao việc mới"],
              ["webhookOnStatusChange", "Đổi trạng thái công việc"],
              ["webhookOnComment", "Bình luận mới"],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={config.discord[key]} onChange={(e) => setDiscord({ [key]: e.target.checked })} className="rounded border-line text-accent h-4 w-4" />
                <span className="text-[11px] font-medium">{label}</span>
              </label>
            ))}
          </div>

          <div className="rounded-xl border border-dashed border-line bg-surface-2/60 p-4 space-y-3 mt-2">
            <div className="text-xs font-bold text-foreground flex items-center gap-1.5"><Send className="h-3.5 w-3.5 text-accent" /> Gửi Thử Nghiệm</div>
            <div className="flex gap-2">
              <Input placeholder="Discord User ID (cùng server với Bot)" value={testUserId} onChange={(e) => setTestUserId(e.target.value)} className="h-9 text-xs bg-surface font-mono" />
              <Button type="button" onClick={() => handleSendTest("DM")} disabled={sendingTest !== null} className="shrink-0 text-xs font-bold gap-1 bg-accent hover:bg-accent/90 text-white cursor-pointer h-9 px-3">
                {sendingTest === "DM" ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <MessageCircle className="h-3.5 w-3.5" />}
                <span>DM</span>
              </Button>
            </div>
            <Button type="button" variant="outline" onClick={() => handleSendTest("WEBHOOK")} disabled={sendingTest !== null} className="w-full text-xs font-bold gap-1.5 bg-surface-2 hover:bg-line cursor-pointer h-9">
              {sendingTest === "WEBHOOK" ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Webhook className="h-3.5 w-3.5" />}
              Gửi Thử Webhook Kênh Chung
            </Button>
            {testResult && (
              <div className={`p-2.5 rounded-lg text-xs font-medium ${testResult.success ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-600" : "bg-accent-subtle border border-accent/20 text-accent"}`}>
                {testResult.message}
              </div>
            )}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-accent/5 border border-accent/20 text-[11px] text-muted space-y-1">
          <div className="font-bold text-accent flex items-center gap-1"><Unlink className="h-3.5 w-3.5" /> Cách người dùng liên kết tài khoản Discord:</div>
          <ul className="list-disc pl-4 space-y-0.5">
            <li><strong>Tự liên kết (OAuth):</strong> menu tài khoản → &quot;Kết nối Discord&quot; → đăng nhập Discord xác thực.</li>
            <li><strong>Admin nhập tay:</strong> nhập Discord User ID tại trang Quản trị Cơ cấu &amp; Phân quyền.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
