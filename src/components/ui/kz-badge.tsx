"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type KzBadgeVariant =
  | "neutral"
  | "brand"
  | "info"
  | "success"
  | "warning"
  | "danger"
  | "purple"
  | "blocked"
  | "wbs-epic"
  | "wbs-story"
  | "wbs-task";

export type KzBadgeSize = "xs" | "sm" | "md";

export interface KzBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: KzBadgeVariant;
  size?: KzBadgeSize;
  dot?: boolean;
  dotColor?: string;
  icon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<KzBadgeVariant, string> = {
  neutral:
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-700",
  brand:
    "bg-orange-50 text-[#C2410C] border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800/60",
  info:
    "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60",
  success:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60",
  warning:
    "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60",
  danger:
    "bg-red-50 text-[#DC2626] border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/60",
  purple:
    "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/60",
  blocked:
    "bg-[#DC2626] text-white border-[#B91C1C] font-semibold shadow-xs dark:bg-[#DC2626] dark:text-white dark:border-red-500",
  "wbs-epic":
    "bg-purple-100 text-purple-800 border-purple-300 font-semibold dark:bg-purple-950/70 dark:text-purple-200 dark:border-purple-700",
  "wbs-story":
    "bg-emerald-100 text-emerald-800 border-emerald-300 font-semibold dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-700",
  "wbs-task":
    "bg-blue-50 text-blue-700 border-blue-200 font-medium dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-800",
};

const SIZE_CLASSES: Record<KzBadgeSize, string> = {
  xs: "h-5 px-1.5 text-[10px] gap-1 rounded",
  sm: "h-6 px-2 text-[11px] gap-1.5 rounded-md",
  md: "h-7 px-2.5 text-xs gap-1.5 rounded-lg",
};

export const KzBadge = React.forwardRef<HTMLSpanElement, KzBadgeProps>(
  (
    {
      variant = "neutral",
      size = "sm",
      dot = false,
      dotColor,
      icon,
      className,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <span
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap border leading-none select-none transition-colors",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className
        )}
        {...props}
      >
        {dot && (
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
            style={dotColor ? { backgroundColor: dotColor } : undefined}
            aria-hidden="true"
          />
        )}
        {icon && (
          <span className="inline-flex shrink-0 items-center justify-center" aria-hidden="true">
            {icon}
          </span>
        )}
        <span className="inline-flex items-center leading-none">{children}</span>
      </span>
    );
  }
);

KzBadge.displayName = "KzBadge";
