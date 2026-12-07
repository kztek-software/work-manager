"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Dialog } from "primereact/dialog";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  KeyRound,
  Loader2,
  Mail,
  MessageCircle,
  Send,
  XCircle,
} from "lucide-react";
import { Avatar, AvatarFallback, initials } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Channel = "EMAIL" | "ZALO";
type ChannelResult = { channel: Channel; status: "SENT" | "SIMULATED" | "FAILED"; error?: string };
type Availability = {
  email: { available: boolean; address: string };
  zalo: { available: boolean; reason: string | null; phone: string | null; linked: boolean };
};

export type SendCredentialsTarget = { id: string; name: string; email: string; avatarColor: string };

type Props = {
  user: SendCredentialsTarget | null;
  onClose: () => void;
  /** Báo cho trang cha khi gửi xong (để hiện toast tóm tắt). */
  onSent?: (summary: { ok: boolean; message: string }) => void;
};

const CHANNEL_LABEL: Record<Channel, string> = { EMAIL: "Email", ZALO: "Zalo" };

export function SendCredentialsDialog({ user, onClose, onSent }: Props) {
  // key theo user để mỗi lần mở là một trạng thái mới (không cần reset thủ công)
  return user ? <SendCredentialsDialogBody key={user.id} user={user} onClose={onClose} onSent={onSent} /> : null;
}

function SendCredentialsDialogBody({ user, onClose, onSent }: Props & { user: SendCredentialsTarget }) {
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [loadingAvail, setLoadingAvail] = useState(true);
  const [selected, setSelected] = useState<Channel[]>(["EMAIL"]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ChannelResult[] | null>(null);
  const [password, setPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Tải kênh khả dụng (Zalo cần KZ-Messtie đã cấu hình + SĐT hợp lệ)
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/users/${user.id}/send-credentials`)
      .then((r) => r.json())
      .then((data: Availability) => {
        if (cancelled || !data?.email) return;
        setAvailability(data);
        setSelected(data.zalo.available ? ["EMAIL", "ZALO"] : ["EMAIL"]);
      })
      .catch(() => {})
      .finally(() => !cancelled && setLoadingAvail(false));
    return () => {
      cancelled = true;
    };
  }, [user.id]);

  function toggle(c: Channel) {
    setSelected((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  }

  async function handleSend() {
    if (selected.length === 0) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/users/${user.id}/send-credentials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channels: selected }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Không gửi được thông tin tài khoản");
        if (data.results) setResults(data.results);
        return;
      }
      setResults(data.results ?? []);
      setPassword(data.password ?? null);
      const okChannels = (data.results as ChannelResult[]).filter((r) => r.status === "SENT").map((r) => CHANNEL_LABEL[r.channel]);
      onSent?.({
        ok: true,
        message: okChannels.length
          ? `Đã gửi thông tin tài khoản của ${user.name} qua ${okChannels.join(" và ")}`
          : `Đã cấp mật khẩu tạm cho ${user.name} (chưa gửi thực tế)`,
      });
    } catch {
      setError("Lỗi kết nối máy chủ");
    } finally {
      setSending(false);
    }
  }

  async function copyPassword() {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  }

  const done = results !== null && !error;

  const header = (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-subtle text-accent">
        {done ? <CheckCircle2 className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
      </div>
      <div className="min-w-0">
        <div className="text-sm font-bold text-foreground">{done ? "Đã cấp mật khẩu tạm" : "Gửi thông tin đăng nhập"}</div>
        <div className="text-[11px] font-normal text-muted">
          {done ? "Kết quả gửi theo từng kênh" : "Cấp mật khẩu tạm mới và gửi cho người dùng"}
        </div>
      </div>
    </div>
  );

  return (
    <Dialog
      visible
      onHide={() => !sending && onClose()}
      header={header}
      dismissableMask={!sending}
      closeOnEscape={!sending}
      className="w-full max-w-md border border-line bg-surface rounded-2xl shadow-2xl"
    >
      <div className="space-y-4 pt-1">
          {/* Người nhận */}
          <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2/60 p-3">
            <Avatar className="h-10 w-10 shrink-0">
              <AvatarFallback color={user.avatarColor} className="text-xs font-bold">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-foreground">{user.name}</div>
              <div className="truncate font-mono text-[11px] text-muted">{user.email}</div>
            </div>
          </div>

          {!done ? (
            <>
              {/* Chọn kênh */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted">Kênh gửi</div>
                <ChannelOption
                  icon={<Mail className="h-4 w-4" />}
                  title="Email"
                  detail={user.email}
                  checked={selected.includes("EMAIL")}
                  onToggle={() => toggle("EMAIL")}
                  disabled={sending}
                />
                <ChannelOption
                  icon={<MessageCircle className="h-4 w-4" />}
                  title="Zalo"
                  detail={
                    loadingAvail
                      ? "Đang kiểm tra…"
                      : availability?.zalo.available
                        ? [availability.zalo.phone, availability.zalo.linked ? "đã liên kết Zalo" : null].filter(Boolean).join(" · ") || "Sẵn sàng"
                        : availability?.zalo.reason ?? "Không kiểm tra được"
                  }
                  checked={selected.includes("ZALO")}
                  onToggle={() => toggle("ZALO")}
                  disabled={sending || loadingAvail || !availability?.zalo.available}
                  loading={loadingAvail}
                />
              </div>

              {/* Cảnh báo */}
              <div className="flex gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-[12px] leading-relaxed">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <ul className="space-y-0.5 text-foreground/80">
                  <li>
                    Mật khẩu hiện tại của <strong className="text-foreground">{user.name}</strong> sẽ bị thay bằng mật khẩu tạm mới.
                  </li>
                  <li>Mọi phiên đang đăng nhập sẽ bị đăng xuất.</li>
                  <li>Người dùng phải đổi mật khẩu ở lần đăng nhập đầu tiên.</li>
                </ul>
              </div>

              {error && (
                <div className="space-y-1.5 rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-[12px] text-red-600">
                  <div className="flex items-start gap-2 font-semibold">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>Không gửi được — mật khẩu cũ vẫn được giữ nguyên.</span>
                  </div>
                  {results?.length ? (
                    <ul className="space-y-0.5 pl-6">
                      {results.map((r) => (
                        <li key={r.channel}>
                          <strong>{CHANNEL_LABEL[r.channel]}:</strong> {r.error}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="pl-6">{error}</div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-line pt-3">
                <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={sending}>
                  Huỷ
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleSend}
                  disabled={sending || selected.length === 0}
                  className="cursor-pointer bg-accent font-bold text-white shadow-md shadow-accent/25 hover:bg-accent/90"
                >
                  {sending ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Send className="mr-1 h-3.5 w-3.5" />}
                  {sending ? "Đang gửi…" : selected.length === 2 ? "Gửi qua Email & Zalo" : selected.length === 1 ? `Gửi qua ${CHANNEL_LABEL[selected[0]]}` : "Chọn kênh gửi"}
                </Button>
              </div>
            </>
          ) : (
            <>
              {/* Kết quả */}
              <div className="space-y-2">
                {results!.map((r) => (
                  <ResultRow key={r.channel} result={r} />
                ))}
              </div>

              {password && (
                <div className="space-y-2 rounded-xl border border-accent/30 bg-accent/5 p-3">
                  <div className="text-[12px] text-foreground/80">
                    Chưa có kênh nào thực sự tới người dùng. Hãy bàn giao mật khẩu tạm này trực tiếp:
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 select-all rounded-lg border border-line bg-surface px-3 py-2 font-mono text-sm font-bold tracking-wide text-foreground">
                      {password}
                    </code>
                    <Button type="button" variant="outline" size="sm" onClick={copyPassword} className="h-9 cursor-pointer">
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex justify-end border-t border-line pt-3">
                <Button type="button" size="sm" onClick={onClose} className="cursor-pointer bg-accent font-bold text-white hover:bg-accent/90">
                  Đóng
                </Button>
              </div>
            </>
          )}
      </div>
    </Dialog>
  );
}

function ChannelOption({
  icon,
  title,
  detail,
  checked,
  onToggle,
  disabled,
  loading,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  checked: boolean;
  onToggle: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  const active = checked && !disabled;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={active}
      onClick={onToggle}
      disabled={disabled}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors",
        active ? "border-accent/50 bg-accent/5" : "border-line bg-surface hover:bg-surface-2/60",
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
      )}
    >
      <div
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
          active ? "bg-accent text-white" : "bg-surface-2 text-muted"
        )}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-semibold text-foreground">{title}</div>
        <div className="truncate text-[11px] text-muted">{detail}</div>
      </div>
      <div
        className={cn(
          "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
          active ? "border-accent bg-accent text-white" : "border-line bg-surface"
        )}
      >
        {loading ? <Loader2 className="h-3 w-3 animate-spin text-muted" /> : active && <Check className="h-3.5 w-3.5" />}
      </div>
    </button>
  );
}

function ResultRow({ result }: { result: ChannelResult }) {
  const Icon = result.channel === "EMAIL" ? Mail : MessageCircle;
  const view =
    result.status === "SENT"
      ? {
          badge: result.channel === "ZALO" ? "Đã vào hàng đợi" : "Đã gửi",
          tone: "text-emerald-600 bg-emerald-500/10 border-emerald-500/25",
          StatusIcon: result.channel === "ZALO" ? Clock : CheckCircle2,
          note: result.channel === "ZALO" ? "KZ-Messtie sẽ gửi tin trong giây lát" : undefined,
        }
      : result.status === "SIMULATED"
        ? { badge: "Giả lập", tone: "text-amber-600 bg-amber-500/10 border-amber-500/25", StatusIcon: AlertTriangle, note: "Chưa cấu hình SMTP — email chưa thực sự được gửi" }
        : { badge: "Thất bại", tone: "text-red-600 bg-red-500/10 border-red-500/25", StatusIcon: XCircle, note: result.error };
  return (
    <div className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-muted">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-foreground">{CHANNEL_LABEL[result.channel]}</span>
          <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold", view.tone)}>
            <view.StatusIcon className="h-3 w-3" />
            {view.badge}
          </span>
        </div>
        {view.note && <div className="mt-0.5 text-[11px] text-muted">{view.note}</div>}
      </div>
    </div>
  );
}
