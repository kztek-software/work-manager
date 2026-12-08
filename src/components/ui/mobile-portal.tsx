"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useMediaQuery } from "@/lib/client-store";

/**
 * Dưới mốc `sm` (640px) render con ra `document.body`, từ `sm` trở lên render tại chỗ.
 *
 * Dùng cho dropdown nằm trong header: header có `backdrop-filter` nên trở thành containing block
 * của phần tử `position: fixed` -> dropdown `fixed` trên mobile bị định vị theo header thay vì viewport.
 * Lưu ý: click-outside phải xét cả ref của panel, vì `mousedown` gốc trên document không đi theo cây React qua portal.
 */
export function MobilePortal({ children }: { children: ReactNode }) {
  const isSmUp = useMediaQuery("(min-width: 640px)");
  return isSmUp ? children : createPortal(children, document.body);
}
