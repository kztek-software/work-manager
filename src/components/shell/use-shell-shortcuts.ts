"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useShellShortcuts(handlers: {
  onToggleCommandPalette: () => void;
  onToggleCalculator: () => void;
  onToggleScratchpad: () => void;
  onToggleShortcuts: () => void;
}) {
  const ref = useRef(handlers);
  useEffect(() => {
    ref.current = handlers;
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      const isInput =
        targetTag === "input" ||
        targetTag === "textarea" ||
        (e.target as HTMLElement)?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        ref.current.onToggleCommandPalette();
        return;
      }
      if (e.altKey && e.key.toLowerCase() === "c") {
        e.preventDefault();
        ref.current.onToggleCalculator();
        return;
      }
      if (e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        ref.current.onToggleScratchpad();
        return;
      }
      if ((e.key === "?" && !isInput) || ((e.ctrlKey || e.metaKey) && e.key === "/")) {
        e.preventDefault();
        ref.current.onToggleShortcuts();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
}

export function useSidebarWidth() {
  const [sidebarWidth, setSidebarWidth] = useState<number>(260);
  const isResizingRef = useRef(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("kztek_sidebar_width");
      if (saved) {
        const val = parseInt(saved, 10);
        if (!isNaN(val) && val >= 220 && val <= 460) {
          setSidebarWidth(val);
        }
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  const startResizingSidebar = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isResizingRef.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    const onMouseMove = (moveEvent: MouseEvent) => {
      if (!isResizingRef.current) return;
      const newWidth = Math.min(Math.max(moveEvent.clientX, 220), 460);
      setSidebarWidth(newWidth);
    };

    const onMouseUp = () => {
      if (!isResizingRef.current) return;
      isResizingRef.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      setSidebarWidth((w) => {
        try {
          localStorage.setItem("kztek_sidebar_width", String(w));
        } catch {
          // Ignore
        }
        return w;
      });
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  }, []);

  const resetSidebarWidth = useCallback(() => {
    setSidebarWidth(260);
    try {
      localStorage.setItem("kztek_sidebar_width", "260");
    } catch {
      // Ignore
    }
  }, []);

  return { sidebarWidth, startResizingSidebar, resetSidebarWidth };
}
