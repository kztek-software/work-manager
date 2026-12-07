"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  KeyRound,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  B2bTicketsTable,
  resolveB2bTicketSla,
  type B2bTicketItem,
} from "@/components/portal/b2b-tickets-table";
import type { PortalSlaClockStatus } from "@/components/portal/portal-sla-logic";

interface B2bOrgInfo {
  id: string;
  name: string;
  code: string;
  slaTier: string;
}

const SESSION_KEY = "kztek_b2b_portal_api_key";

export default function B2bPortalPage() {
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [activeApiKey, setActiveApiKey] = useState<string | null>(null);
  const [org, setOrg] = useState<B2bOrgInfo | null>(null);
  const [tickets, setTickets] = useState<B2bTicketItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [slaFilter, setSlaFilter] = useState<"ALL" | PortalSlaClockStatus>("ALL");
  const [stationFilter, setStationFilter] = useState<string>("ALL");

  const fetchB2bTickets = useCallback(async (key: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/portal/b2b/tickets", {
        headers: { "X-Portal-Api-Key": key },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể xác thực khóa truy cập B2B Portal");
        setOrg(null);
        setTickets([]);
        return;
      }
      setOrg(data.organization);
      setTickets(Array.isArray(data.tickets) ? data.tickets : []);
      setActiveApiKey(key);
      window.sessionStorage.setItem(SESSION_KEY, key);
    } catch {
      setError("Lỗi kết nối mạng khi tải dữ liệu cổng B2B");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = window.sessionStorage.getItem(SESSION_KEY);
    if (saved) {
      setApiKeyInput(saved);
      void fetchB2bTickets(saved);
    }
  }, [fetchB2bTickets]);

  function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    if (!apiKeyInput.trim()) {
      setError("Vui lòng nhập khóa xác thực tổ chức (X-Portal-Api-Key).");
      return;
    }
    void fetchB2bTickets(apiKeyInput.trim());
  }

  function handleDisconnect() {
    window.sessionStorage.removeItem(SESSION_KEY);
    setActiveApiKey(null);
    setOrg(null);
    setTickets([]);
    setApiKeyInput("");
    setError("");
  }

  const stations = useMemo(() => {
    const set = new Set<string>();
    for (const t of tickets) {
      const name = t.project?.name || t.customerCompany || "Trạm chung";
      set.add(name);
    }
    return Array.from(set).sort();
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      const stationName = t.project?.name || t.customerCompany || "Trạm chung";
      if (stationFilter !== "ALL" && stationName !== stationFilter) return false;
      if (slaFilter !== "ALL" && resolveB2bTicketSla(t).overallStatus !== slaFilter) return false;
      if (q) {
        const hay = `${t.trackingCode} ${t.title} ${stationName} ${t.customerName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tickets, searchQuery, slaFilter, stationFilter]);

  const kpis = useMemo(() => {
    let onTrack = 0;
    let warning = 0;
    let paused = 0;
    let breached = 0;
    for (const t of tickets) {
      const st = resolveB2bTicketSla(t).overallStatus;
      if (st === "ON_TRACK") onTrack++;
      else if (st === "WARNING") warning++;
      else if (st === "PAUSED") paused++;
      else if (st === "BREACHED") breached++;
    }
    return { total: tickets.length, onTrack, warning, paused, breached };
  }, [tickets]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col overflow-x-hidden">
      <header className="border-b border-line bg-[#251C53] text-white sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link href="/portal" className="min-h-[40px] px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0">
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Portal</span>
            </Link>
            <div className="h-4 w-px bg-white/25" />
            <div className="inline-flex items-center gap-2 min-w-0">
              <Building2 className="w-5 h-5 text-[#D94814] shrink-0" />
              <span className="text-sm font-black tracking-tight truncate">KZTEK B2B Organization Portal</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link href="/portal/faq" className="min-h-[40px] px-3 py-1.5 rounded-lg hover:bg-white/10 text-xs font-semibold inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Public FAQ</span>
            </Link>
            {activeApiKey && (
              <Button variant="ghost" size="sm" onClick={handleDisconnect} className="min-h-[40px] text-xs text-white/90 hover:bg-white/10 inline-flex items-center gap-1.5 cursor-pointer">
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Đổi đơn vị</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-4 py-6 sm:py-8 space-y-6">
        {!org ? (
          <section className="max-w-lg mx-auto p-6 sm:p-8 rounded-2xl border border-line bg-surface shadow-sm space-y-5">
            <div className="space-y-2 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#251C53] text-white inline-flex items-center justify-center mx-auto">
                <KeyRound className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-bold text-foreground">Đăng nhập Cổng Khách hàng Doanh nghiệp</h1>
              <p className="text-xs text-muted leading-relaxed">
                Nhập khóa truy cập <code className="font-mono text-foreground">X-Portal-Api-Key</code> do KZTEK cấp để theo dõi tập trung toàn bộ phiếu hỗ trợ, đồng hồ SLA và tải Biên bản Nghiệm thu PDF của các trạm trực thuộc.
              </p>
            </div>

            <form onSubmit={handleConnect} className="space-y-3">
              <Input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="Nhập khóa xác thực B2B (X-Portal-Api-Key)..."
                className="h-11 bg-surface-2 border-line font-mono text-sm"
                autoComplete="off"
              />
              {error && <p className="text-xs font-semibold text-red-600 dark:text-red-400">{error}</p>}
              <Button
                type="submit"
                disabled={loading}
                className="w-full min-h-[44px] bg-[#D94814] hover:bg-[#b83b0f] text-white text-sm font-bold rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                <span>Truy cập bảng điều khiển B2B</span>
              </Button>
            </form>
          </section>
        ) : (
          <>
            <section className="p-5 rounded-2xl border border-line bg-surface shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#251C53] text-white font-mono text-xs font-bold">
                    {org.code}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#D94814]/15 text-[#D94814] dark:text-orange-300 text-[11px] font-bold">
                    Gói SLA: {org.slaTier}
                  </span>
                </div>
                <h1 className="text-xl font-bold text-foreground mt-1">{org.name}</h1>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => activeApiKey && void fetchB2bTickets(activeApiKey)}
                className="min-h-[40px] text-xs inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-center"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Làm mới dữ liệu</span>
              </Button>
            </section>

            <section className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: "Tổng phiếu", value: kpis.total, cls: "border-line bg-surface text-foreground" },
                { label: "Đúng hạn", value: kpis.onTrack, cls: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
                { label: "Sắp hết hạn", value: kpis.warning, cls: "border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300" },
                { label: "⏸ Tạm dừng", value: kpis.paused, cls: "border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300" },
                { label: "Vi phạm SLA", value: kpis.breached, cls: "border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300 col-span-2 sm:col-span-1" },
              ].map((kpi) => (
                <div key={kpi.label} className={`p-3.5 rounded-xl border ${kpi.cls}`}>
                  <div className="text-[11px] font-semibold opacity-85">{kpi.label}</div>
                  <div className="text-xl font-black tabular-nums mt-0.5">{kpi.value}</div>
                </div>
              ))}
            </section>

            <section className="p-4 rounded-2xl border border-line bg-surface flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Tìm theo mã phiếu, tiêu đề, người gửi..." className="pl-9 h-10 bg-surface-2 border-line text-xs" />
              </div>
              <select aria-label="Lọc theo trạng thái SLA" value={slaFilter} onChange={(e) => setSlaFilter(e.target.value as "ALL" | PortalSlaClockStatus)} className="h-10 px-3 rounded-lg border border-line bg-surface-2 text-xs font-semibold text-foreground">
                <option value="ALL">Tất cả SLA</option>
                <option value="ON_TRACK">Đúng hạn (Xanh)</option>
                <option value="WARNING">Sắp hết hạn (&lt; 25%)</option>
                <option value="PAUSED">⏸ Tạm dừng chờ khách</option>
                <option value="BREACHED">Vi phạm SLA (Đỏ)</option>
              </select>
              <select aria-label="Lọc theo trạm trực thuộc" value={stationFilter} onChange={(e) => setStationFilter(e.target.value)} className="h-10 px-3 rounded-lg border border-line bg-surface-2 text-xs font-semibold text-foreground">
                <option value="ALL">Tất cả trạm ({stations.length})</option>
                {stations.map((st) => (<option key={st} value={st}>{st}</option>))}
              </select>
            </section>

            <B2bTicketsTable tickets={filteredTickets} />
          </>
        )}
      </main>
    </div>
  );
}
