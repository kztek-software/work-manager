"use client";

/**
 * Backward-compatible re-export for Desktop Workstation Layout.
 * Toàn bộ 3 lỗi lệch dữ liệu cũ ("REVIEW", mã giả "KZ-01", `st.isCompleted`)
 * đã được loại bỏ hoàn toàn và thay thế bằng Desktop3PaneLayout + Normalized Store.
 */
export {
  Desktop3PaneLayout as DesktopSplitView,
  type Desktop3PaneLayoutProps as DesktopSplitViewProps,
} from "./desktop-3pane-layout";
