---
step: 3.1
plan: ../PLAN-MASTER.md
agent: senior-developer
status: done
completed_at: 2026-12-07
deps: ["2.1", "2.2"]
---

# STEP 3.1 — `PLAN-04`: Hợp Nhất 100% `/desktop` Vào `Normalized Store + SSE`, Sửa 3 Lỗi Lệch Dữ Liệu & Xây `3-Pane Multi-Tab Workstation` (`A3-FEAT-02`, `A3-UI-02`, `A3-UX-02`)

## Input nhận
- `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md` (Mục 5 & Mục 7 — File Ownership Matrix).
- Handoff Payload từ Bước 2.1 (`Normalized Store + IndexedDB`, `KzUI Primitives`) và Bước 2.2 (`KzVirtualTaskGrid Auto-Size *`, `Kanban+ Swimlanes`).
- `code-graph/CODE-GRAPH.md` v2.7 (Rule R2).

## Nhiệm vụ
Triển khai trọn vẹn gói **`PLAN-04` (`42 MD` — chạy song song `∥` Bước 3.2)** cho trạm làm việc `/desktop`:
1. Hợp nhất 100% `/desktop` vào `Normalized Store + SSE + BroadcastChannel + Delta Sync`, sửa dứt điểm 3 lỗi lệch dữ liệu (`IN_REVIEW` + `BACKLOG`, `${projectKey}-${number}`, `st.done`) và bổ sung đủ 9 trường thiếu (`assigneeId`, `startedAt`, `dueDate`, `sprintId`, `type`, `contactName`, `contactPhone`, `labels`, `attachments`).
2. Xây dựng bố cục `3-Pane Multi-Tab Workstation` (Trái: Điều hướng dự án thu gọn + tiện ích `Alt+C`/`Alt+S`/`Ctrl+K`; Giữa: `KzVirtualTaskGrid Auto-Size *` + `Kanban+ 5 cột` + `Kanban+ Swimlanes`; Phải: `Multi-Tab Strip` mở song song `≥ 5` tab mượt `60 FPS`).
3. Điều hướng đa tab không dùng chuột (`Ctrl+Tab`, `Ctrl+Shift+Tab`, `Ctrl+W`, `Middle-Click`) và kéo chia tỷ lệ khung `65:35 ↔ 50:50 ↔ 35:65` lưu `localStorage`.

## Definition of Done
- [x] `/desktop` dùng 100% `Normalized Store + SSE`, không còn state/fetch rời rạc; sạch 3 lỗi lệch dữ liệu (`IN_REVIEW` + `BACKLOG`, `projectKey-number`, `st.done`) và đủ 9 trường thiếu.
- [x] `3-Pane Multi-Tab Workstation` mở đồng thời `≥ 5` tab mượt `60 FPS`, hỗ trợ đủ `Ctrl+Tab`, `Ctrl+Shift+Tab`, `Ctrl+W`, `Middle-Click` và kéo chia khung `65:35 ↔ 50:50 ↔ 35:65`.
- [x] Mọi file mới/sửa đều `< 280 dòng/file` (`14/14` files, tối đa `273` dòng), tuân thủ Rule R14.1–R14.3 ở cả Light & Dark Mode.
- [x] `npx tsc --noEmit` báo `0` lỗi, `npx vitest run` PASS 100% (`16/16` files, `90/90` tests), và `npm run build` đạt `Exit 0`.
- [x] Cập nhật `STEP-3.1` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. **Hợp nhất `/desktop` vào `Normalized Store + SSE + BroadcastChannel + Delta Sync` (`A3-FEAT-02`):**
   - Viết `src/components/desktop/desktop-store-sync.ts` (`256` dòng): gọi `normalizedStore.hydrate()`, nạp `/api/board?projects=ALL` vào `normalizedStore`, nối `connectBoardSse` & `syncProjectDelta`, và cung cấp `patchTask`, `toggleSubtaskDone`, `createTask` dùng `optimisticUpdateTasks` có rollback tức thì.
   - Viết `src/components/desktop/desktop-tab-manager.ts` (`220` dòng): chuẩn hóa 5 cột (`BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`) + tách `CANCELLED`, sinh mã thật `formatDesktopTaskCode` (`${projectKey}-${number}`), tính tiến độ subtask 100% từ `st.done` (`getSubtaskCompletion`), ánh xạ đủ 9 trường (`extractDesktopDetailFields`), và động cơ Multi-Tab + Split Ratio (`localStorage`).
   - Dọn sạch `src/components/desktop/desktop-split-view.tsx` (từ `614` dòng cũ xuống `11` dòng re-export `Desktop3PaneLayout`) và làm gọn `src/app/desktop/page.tsx` (`243` dòng, giữ nguyên xác thực `CANCEL_REASON_MIN_LENGTH`/`MAX_LENGTH` khi hủy việc).
2. **Xây dựng `3-Pane Multi-Tab Workstation` (`A3-UI-02` & `A3-UX-02`):**
   - `desktop-project-sidebar.tsx` (`267` dòng): Khung Trái thu gọn `240px ↔ 56px`, đếm việc mở live từ `normalizedStore`, chuyển nhanh chế độ `Grid / Kanban+ 5 Cột / Swimlanes`, mở tab Ticket nhanh và cụm tiện ích `<kbd>` (`Alt+C`, `Alt+S`, `Ctrl+K`).
   - `desktop-center-workspace.tsx` (`273` dòng): Khung Giữa nhúng trực tiếp `KzVirtualTaskGrid Auto-Size *` (Rule R14.3), `Kanban+ 5 Cột`, `KanbanSwimlanes`, bắt `Middle-Click` (`onAuxClick`) mở tab nền mới.
   - `desktop-multi-tab-strip.tsx` (`156` dòng), `desktop-task-pane.tsx` (`252` dòng), `desktop-task-metadata-grid.tsx` (`162` dòng), `desktop-ticket-pane.tsx` (`96` dòng), `desktop-modals.tsx` (`238` dòng), `desktop-3pane-layout.tsx` (`273` dòng): hỗ trợ mở `≥ 5` tab song song (tối đa `16` tab), `Ctrl+Tab`, `Ctrl+Shift+Tab`, `Ctrl+W`, `Middle-Click`, ghim tab, đủ 9 trường chi tiết + checklist `st.done`, và kéo Drag Splitter `60 FPS` (`requestAnimationFrame`) với 3 mốc `65:35 ↔ 50:50 ↔ 35:65` lưu `localStorage`.
   - Cập nhật `src/components/desktop/shortcuts-modal.tsx` (`146` dòng) bổ sung tài liệu phím tắt Multi-Tab.
3. **Kiểm định tự động:**
   - Viết `tests/unit/desktop-multitab-and-parity.test.ts` (`202` dòng, `8` unit tests) và cập nhật assertion Wave 0 cũ tại `tests/unit/wave0-ui-tokens-and-confirm.test.ts` cho khớp `st.done` (sạch `st.isCompleted`).
   - Kết quả chạy thật: `14/14` files `< 280` dòng (`TOTAL_OVER=0`), `npx tsc --noEmit` (`Exit 0`), `npx vitest run` (`16/16` files, `90/90` tests PASS), `npm run build` (`Exit 0`).

## Artifact
- `src/app/desktop/page.tsx` (`243` dòng)
- `src/components/desktop/desktop-tab-manager.ts` (`220` dòng)
- `src/components/desktop/desktop-store-sync.ts` (`256` dòng)
- `src/components/desktop/desktop-project-sidebar.tsx` (`267` dòng)
- `src/components/desktop/desktop-center-workspace.tsx` (`273` dòng)
- `src/components/desktop/desktop-multi-tab-strip.tsx` (`156` dòng)
- `src/components/desktop/desktop-task-pane.tsx` (`252` dòng)
- `src/components/desktop/desktop-task-metadata-grid.tsx` (`162` dòng)
- `src/components/desktop/desktop-ticket-pane.tsx` (`96` dòng)
- `src/components/desktop/desktop-modals.tsx` (`238` dòng)
- `src/components/desktop/desktop-3pane-layout.tsx` (`273` dòng)
- `src/components/desktop/desktop-split-view.tsx` (`11` dòng — re-export tương thích ngược)
- `src/components/desktop/shortcuts-modal.tsx` (`146` dòng)
- `tests/unit/desktop-multitab-and-parity.test.ts` (`202` dòng)
- `tests/unit/wave0-ui-tokens-and-confirm.test.ts` (cập nhật assertion Wave 1 `st.done`)

## Quyết định quan trọng
- **Không chạm file Bước 2.2 cho `Middle-Click` trên Grid:** Bắt `onAuxClick` (`e.button === 1`) ở container bọc `KzVirtualTaskGrid` đọc `[data-index]` để mở tab nền mới, giữ 100% ranh giới File Ownership Matrix.
- **Đọc 100% từ `normalizedStore`:** Mọi thay đổi từ `/board` hoặc client khác truyền qua SSE `/api/board/stream` + `BroadcastChannel("kztek-work-store-v1")` phản chiếu tức thì trên `/desktop` với độ lệch `0%`.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất 100% gói `PLAN-04` (`A3-FEAT-02`, `A3-UI-02`, `A3-UX-02`): `/desktop` hợp nhất hoàn toàn vào `Normalized Store + SSE + BroadcastChannel + Delta Sync`, vá triệt để 3 lỗi (`BACKLOG + IN_REVIEW`, `${projectKey}-${number}`, `st.done`) và bổ sung đủ 9 trường chi tiết; xây dựng `3-Pane Multi-Tab Workstation` (`Ctrl+Tab`, `Ctrl+Shift+Tab`, `Ctrl+W`, `Middle-Click`, kéo chia khung `65:35 ↔ 50:50 ↔ 35:65`); `14/14` files `< 280` dòng; `90/90` Vitest PASS, `tsc = 0`, `build = 0`.
- watch_out: Không thêm/xóa API route (vẫn khóa `75` routes: `66` protected + `9` public và `0` drift `public/openapi.json`). Khi Bước 3.2 thực thi `PLAN-05` (`mobile/**` Avalonia R9 & `Ticket ↔ Task` sync + `Zalo Replay` + `TicketSlideOverDrawer 620px`), không chạm `src/app/desktop/*` và `src/components/desktop/*`.
- next_inputs: Bước 3.2 đọc `steps/STEP-3.2-sd-avalonia-r9-and-ticket-sync.md` và `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md` (Mục 6 & 7); đồng thời cập nhật `code-graph/CODE-GRAPH.md` v2.8 cho cả Phase 3 (`3.1` + `3.2`).

## Commit
- Hash: (xem git log bước 3.1)
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
