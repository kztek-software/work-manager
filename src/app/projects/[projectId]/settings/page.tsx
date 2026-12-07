"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  BellRing,
  Bot,
  Building2,
  CheckCircle2,
  Mail,
  MessageCircle,
  RefreshCw,
  Save,
  Settings,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { boardHref } from "@/lib/board-link";
import {
  DEFAULT_SYSTEM_CONFIG,
  type SettingsTabId,
  type SystemConfigState,
} from "@/components/projects/settings/settings-types";
import { SmtpSettingsTab } from "@/components/projects/settings/smtp-settings-tab";
import { BrandingSettingsTab } from "@/components/projects/settings/branding-settings-tab";
import { NotificationsSettingsTab } from "@/components/projects/settings/notifications-settings-tab";
import { ZaloSettingsTab } from "@/components/projects/settings/zalo-settings-tab";
import { DiscordSettingsTab } from "@/components/projects/settings/discord-settings-tab";
import { DiagnosticsSettingsTab } from "@/components/projects/settings/diagnostics-settings-tab";

export default function AdminSettingsPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params?.projectId as string;

  const [activeTab, setActiveTab] = useState<SettingsTabId>("smtp");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [config, setConfig] = useState<SystemConfigState>(DEFAULT_SYSTEM_CONFIG);

  async function fetchConfig() {
    setLoading(true);
    setErrorMessage("");
    try {
      const res = await fetch("/api/system/config");
      if (res.status === 403) {
        setAccessDenied(true);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setConfig(data.config);
      } else {
        const data = await res.json().catch(() => ({}));
        setErrorMessage(data.error || "Không thể tải cấu hình hệ thống");
      }
    } catch {
      setErrorMessage("Lỗi kết nối tới máy chủ cấu hình");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchConfig();
    const searchParams = new URLSearchParams(window.location.search);
    const zaloStatus = searchParams.get("zalo_oauth");
    if (zaloStatus === "connected") {
      setActiveTab("zalo");
      setSuccessMessage("✓ Kết nối Zalo OA thành công! Access token đã được lưu vào CSDL.");
    } else if (zaloStatus === "error") {
      setActiveTab("zalo");
      setErrorMessage(searchParams.get("zalo_oauth_message") || "Kết nối Zalo OA thất bại");
    }
    if (zaloStatus) window.history.replaceState({}, "", window.location.pathname);
  }, []);

  async function handleSaveConfig() {
    setSaving(true);
    setSuccessMessage("");
    setErrorMessage("");
    try {
      const res = await fetch("/api/system/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessMessage("✓ Lưu cấu hình hệ thống vào CSDL PostgreSQL thành công!");
        if (data.config) setConfig(data.config);
        setTimeout(() => setSuccessMessage(""), 5000);
      } else {
        setErrorMessage(data.error || "Lỗi khi lưu cấu hình");
      }
    } catch (err: unknown) {
      setErrorMessage("Không thể kết nối máy chủ để lưu cấu hình: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center p-8">
        <div className="flex flex-col items-center gap-3 text-muted">
          <RefreshCw className="h-8 w-8 animate-spin text-accent" />
          <p className="text-xs font-semibold">Đang tải cấu hình hệ thống từ PostgreSQL...</p>
        </div>
      </div>
    );
  }

  if (accessDenied) {
    return (
      <div className="flex h-full min-h-[500px] items-center justify-center p-6 bg-background">
        <div className="max-w-md w-full rounded-2xl border border-accent/30 bg-surface p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-subtle text-accent mb-4 ring-8 ring-accent/5">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <h2 className="text-lg font-bold text-foreground">Truy Cập Bị Từ Chối</h2>
          <p className="text-xs text-muted leading-relaxed mt-2">
            Trang Cấu hình Hệ thống chỉ dành cho tài khoản <strong>Quản Trị Viên (ADMIN)</strong>.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button onClick={() => router.push(boardHref(projectId))} className="font-bold text-xs gap-1.5 cursor-pointer bg-accent hover:bg-accent/90">
              <ArrowLeft className="h-4 w-4" /> Quay lại Board Công Việc
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const tabs: { id: SettingsTabId; label: string; icon: typeof Mail; badge?: string }[] = [
    { id: "smtp", label: "Máy Chủ Email (SMTP)", icon: Mail },
    { id: "branding", label: "Thương Hiệu & Base URL", icon: Building2 },
    { id: "notifications", label: "Quy Tắc Thông Báo", icon: BellRing },
    { id: "zalo", label: "Zalo (ZNS/OA)", icon: MessageCircle, badge: !config.zalo.enabled ? "CHƯA BẬT" : undefined },
    { id: "discord", label: "Discord", icon: Bot, badge: !config.discord.enabled ? "CHƯA BẬT" : undefined },
    { id: "diagnostics", label: "Chẩn Đoán & Trạng Thái", icon: Activity },
  ];

  return (
    <div className="min-w-0 w-full overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-[96rem] mx-auto space-y-6">
      <div className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-[#d44715] text-white shadow-lg shadow-accent/25 ring-4 ring-accent/10">
            <Settings className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold text-foreground tracking-tight">Trung Tâm Cấu Hình Hệ Thống</h1>
              <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-[10px] font-black text-accent border border-accent/30 flex items-center gap-1 shrink-0">
                <ShieldCheck className="h-3 w-3" /> CHỈ ADMIN
              </span>
            </div>
            <p className="text-xs text-muted mt-1 leading-relaxed">
              Quản lý máy chủ Email SMTP, nhận diện thương hiệu công ty và quy tắc thông báo giao việc
            </p>
          </div>
        </div>
        <Button type="button" onClick={handleSaveConfig} disabled={saving} className="w-full sm:w-auto font-bold text-xs gap-2 bg-accent hover:bg-accent/90 text-white shadow-md shadow-accent/20 cursor-pointer h-9 px-4 rounded-xl">
          {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          <span>{saving ? "Đang lưu CSDL..." : "Lưu Toàn Bộ Cấu Hình"}</span>
        </Button>
      </div>

      {successMessage && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 text-xs text-emerald-600 font-semibold flex items-center justify-between gap-2 animate-fade-in-up shadow-sm">
          <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 shrink-0" /><span>{successMessage}</span></div>
          <span className="text-[10px] font-mono opacity-70">Đã đồng bộ PostgreSQL</span>
        </div>
      )}
      {errorMessage && (
        <div className="rounded-xl bg-accent-subtle border border-accent/30 p-3.5 text-xs text-accent font-semibold flex items-center gap-2 animate-fade-in-up shadow-sm">
          <AlertCircle className="h-4 w-4 shrink-0" /><span>{errorMessage}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5 border-b border-line pb-px">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all duration-200 cursor-pointer whitespace-nowrap rounded-t-xl ${
                isActive ? "border-accent text-accent bg-accent/5 font-extrabold" : "border-transparent text-muted hover:text-foreground hover:bg-surface-2"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{tab.label}</span>
              {tab.badge && <span className="px-1.5 py-0.1 rounded text-[8px] font-black bg-surface-3 text-muted border border-line font-mono">{tab.badge}</span>}
            </button>
          );
        })}
      </div>

      {activeTab === "smtp" && <SmtpSettingsTab config={config} saving={saving} onChange={setConfig} onSave={handleSaveConfig} />}
      {activeTab === "branding" && <BrandingSettingsTab config={config} projectId={projectId} saving={saving} onChange={setConfig} onSave={handleSaveConfig} />}
      {activeTab === "notifications" && <NotificationsSettingsTab config={config} saving={saving} onChange={setConfig} onSave={handleSaveConfig} />}
      {activeTab === "zalo" && <ZaloSettingsTab config={config} projectId={projectId} saving={saving} onChange={setConfig} onSave={handleSaveConfig} />}
      {activeTab === "discord" && <DiscordSettingsTab config={config} saving={saving} onChange={setConfig} onSave={handleSaveConfig} />}
      {activeTab === "diagnostics" && <DiagnosticsSettingsTab config={config} onSync={fetchConfig} />}
    </div>
  );
}
