"use client";

import * as React from "react";
import { KzDrawer } from "@/components/ui/kz-drawer";
import { cn } from "@/lib/utils";

export interface MobileFullSheetProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

/**
 * MobileFullSheet (A2-UI-02):
 * Ngăn kéo chi tiết chuẩn di động kích thước 100vw × 96dvh trên viewport < 640px,
 * xây dựng trực tiếp trên KzDrawer variant="sheet" kèm đệm tai thỏ safe-bottom.
 */
export function MobileFullSheet({
  open,
  onClose,
  title,
  subtitle,
  headerActions,
  footer,
  className,
  bodyClassName,
  children,
}: MobileFullSheetProps) {
  return (
    <KzDrawer
      open={open}
      onClose={onClose}
      variant="sheet"
      title={title}
      subtitle={subtitle}
      headerActions={headerActions}
      footer={footer}
      className={cn(
        "w-screen max-w-none h-[96dvh] max-h-[96dvh] sm:h-auto sm:max-h-[88dvh] sm:w-full sm:max-w-xl sm:mx-auto rounded-t-2xl safe-bottom",
        className
      )}
      bodyClassName={cn("px-4 py-3.5 sm:px-5 sm:py-4 overflow-x-hidden", bodyClassName)}
    >
      {children}
    </KzDrawer>
  );
}
