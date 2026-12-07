"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, Cloud, Cpu } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AiSovereignMode } from "@/contracts/wave3-plan09-ai";

export interface AiStatusSnapshot {
  mode: AiSovereignMode;
  isLocalSovereign: boolean;
  activeProvider: "ollama-local" | "cloud-llm" | "local-heuristic";
  modelName: string;
  circuitState: "CLOSED" | "OPEN" | "HALF_OPEN";
  egressStats?: {
    blockedEgressAttempts: number;
    externalBytesSent: number;
  };
}

interface SovereignShieldBadgeProps {
  status?: AiStatusSnapshot | null;
  compact?: boolean;
  className?: string;
}

export function SovereignShieldBadge({
  status: initialStatus,
  compact = false,
  className,
}: SovereignShieldBadgeProps) {
  const [status, setStatus] = useState<AiStatusSnapshot | null>(initialStatus ?? null);

  useEffect(() => {
    if (initialStatus !== undefined) {
      setStatus(initialStatus);
      return;
    }
    let active = true;
    fetch("/api/ai/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.mode) setStatus(data);
      })
      .catch(() => {
        if (active) {
          setStatus({
            mode: "HEURISTIC_ONLY",
            isLocalSovereign: true,
            activeProvider: "local-heuristic",
            modelName: "local-heuristic",
            circuitState: "OPEN",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [initialStatus]);

  const mode = status?.mode ?? "LOCAL_ONLY";
  const isFallback =
    mode === "HEURISTIC_ONLY" ||
    status?.circuitState === "OPEN" ||
    status?.activeProvider === "local-heuristic";

  const config =
    mode === "HYBRID_CLOUD" && !isFallback
      ? {
          icon: Cloud,
          shortLabel: "Cloud AI",
          fullLabel: "Cloud AI (Hybrid)",
          tone: "border-amber-500/40 bg-amber-500/12 text-amber-800 dark:text-amber-300",
        }
      : isFallback && mode !== "LOCAL_ONLY"
        ? {
            icon: Cpu,
            shortLabel: "Heuristic",
            fullLabel: "Heuristic Fallback (LAN)",
            tone: "border-[#7C3AED]/40 bg-[#7C3AED]/12 text-[#5B21B6] dark:text-violet-300",
          }
        : {
            icon: ShieldCheck,
            shortLabel: "LAN 0-Egress",
            fullLabel: "Nội bộ LAN — 0 byte ra Internet",
            tone: "border-emerald-500/40 bg-emerald-500/12 text-emerald-800 dark:text-emerald-300",
          };

  const Icon = config.icon;
  const externalBytes = status?.egressStats?.externalBytesSent ?? 0;
  const blocked = status?.egressStats?.blockedEgressAttempts ?? 0;
  const tooltip = [
    `Chế độ AI: ${mode}`,
    `Động cơ: ${status?.modelName ?? "local-sovereign"} (${status?.activeProvider ?? "local"})`,
    `Circuit Breaker: ${status?.circuitState ?? "CLOSED"}`,
    `Egress ngoài LAN: ${externalBytes} byte (Đã chặn: ${blocked})`,
  ].join("\n");

  return (
    <span
      title={tooltip}
      data-testid="sovereign-shield-badge"
      data-ai-mode={mode}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none whitespace-nowrap select-none",
        config.tone,
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{compact ? config.shortLabel : config.fullLabel}</span>
    </span>
  );
}
