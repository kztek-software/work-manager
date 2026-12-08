---
step: 2.1
plan: ../PLAN-MASTER.md
agent: senior-developer
status: done
completed_at: 2026-12-07
deps: ["1.1"]
---

# STEP 2.1 — Xây `KzUI Primitives`, Gỡ `!important`, Dựng `Normalized Store + IndexedDB < 50ms` & Giải Phẫu 5 God-Components (`A1-UI-02` + `A1-UX-02` Lõi)

## Input nhận
- `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md` và Handoff Payload từ Bước 1.1 (`tech-lead-exec`).
- `code-graph/CODE-GRAPH.md` v2.7 (Rule R2).

## Nhiệm vụ
Thực thi phần lõi kiến trúc giao diện Web của gói `PLAN-03`:
1. Bộ `KzUI Primitives` (`src/components/ui/kz-*.tsx`): `KzDrawer`, `KzModal`, `KzCombobox`, `KzToast`, `KzBadge` chuẩn Rule R14.1 & WCAG AA Light/Dark.
2. Dọn sạch `411 → 0` lệnh `!important` trong `src/app/globals.css`.
3. Nâng cấp `src/lib/tab-cache.ts` và xây `Normalized Client Store + IndexedDB < 50ms` nối `GET /api/sync/delta` & SSE `/api/board/stream`.
4. Giải phẫu trọn vẹn 5 God-Components (`9.262` dòng) thành 43 module con `< 280 dòng/file`.

## Definition of Done
- [x] `KzUI Primitives` (`KzDrawer`, `KzModal`, `KzCombobox`, `KzToast`, `KzBadge`) hoàn thiện, căn giữa dọc chuẩn Rule R14.1 ở cả Light & Dark Mode.
- [x] Dọn sạch `411 → 0` dòng `!important` trong `src/app/globals.css`, bảo toàn 100% Light (`#D14412` / `#D94814`) & Obsidian Dark (`.dark` + `data-theme`).
- [x] `Normalized Store + IndexedDB` đồng bộ vi sai mượt qua `GET /api/sync/delta` & SSE, vượt Unit Tests `Vitest` 100% (`70/70` tests PASS).
- [x] Toàn bộ 5 cụm God-Components đã tách gọn `< 280 dòng/file` (`43/43` files `< 280` dòng, `0` file vượt ngưỡng); `npx tsc --noEmit` (`Exit 0`), `npm run build` (`Exit 0`), `npx vitest run` (`13/13` files, `70/70` tests PASS).
- [x] Cập nhật `STEP-2.1` (kèm Handoff Payload 3 khóa cho Bước `2.2`, `2.3`, `3.1`) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. **Xây bộ `KzUI Primitives` (`src/components/ui/kz-*.tsx`):**
   - `kz-badge.tsx` (`KzBadge`: neutral/brand/info/success/warning/danger/purple/blocked `#DC2626`/wbs-epic/wbs-story/wbs-task, `inline-flex items-center justify-center`).
   - `kz-drawer.tsx` (`KzDrawer`: trượt phải/trái/dưới `variant="sheet"`, hỗ trợ kéo co giãn độ rộng `resizable`, `Esc` đóng kèm `<kbd>`, sẵn sàng cho `TaskInspectorDrawer 560px` & `TicketSlideOverDrawer 620px`).
   - `kz-modal.tsx` (`KzModal`: `sm/md/lg/xl/full`, `Esc` + `<kbd>`).
   - `kz-combobox.tsx` (`KzCombobox`: tìm kiếm real-time, `↑/↓/Enter/Esc`, portal chống cắt tràn).
   - `kz-toast.tsx` (`KzToast` + `KzToastProvider` + `useKzToast`: thanh đếm lùi `8s` + nút `Hoàn tác (Ctrl+Z)`).
2. **Dọn sạch `411 → 0` `!important` trong `src/app/globals.css`:**
   - Hợp nhất toàn bộ quy tắc Dark & Light vào `@layer base` (CSS variables chuẩn hóa gồm `--bg-surface`, `--bg-elevated`, `--bg-subtle`, `--bg-hover`, `--text-primary`, `--text-secondary`, `--text-muted`) và `@layer components` với `0` lệnh `!important` (giảm từ `1.154` xuống `834` dòng).
3. **Xây `Normalized Client Store + IndexedDB < 50ms` & nâng cấp `src/lib/tab-cache.ts`:**
   - `src/lib/store/idb-persistence.ts`: lưu trữ `IndexedDB` (`kztek_work_cache_v1`) tự hạ cấp an toàn về RAM khi SSR/Node.
   - `src/lib/store/normalized-store.ts`: bảng chuẩn hóa `tasksById`, `taskIdsByProject`, `projectsById`, `dependenciesByTaskId`, `sprintsByProject`, `sprintIds`, `lastCursor`, `syncCursorByProject`, `BroadcastChannel("kztek-work-store-v1")`, `optimisticUpdateTasks` + `rollback` + `HTTP 409 FIELD_CONFLICT` + `UndoStack` `8s` (`Ctrl+Z`).
   - `src/lib/store/delta-sync.ts`: `syncProjectDelta` (phân trang `GET /api/sync/delta`) & `connectBoardSse` (Exponential Backoff `1s → 30s`, tự bù delta sau reconnect).
   - Giữ 100% tương thích ngược các export cũ của `src/lib/tab-cache.ts` và `src/lib/client-store.ts` (`useLocalStorageRaw`, `writeLocalStorage`, `useIsClient`, `useUrlParam`), thêm re-export `src/lib/idb-storage.ts` & `src/lib/sse-client.ts`.
   - Viết `tests/unit/normalized-store.test.ts` (`4/4` tests PASS, hydrate `< 50ms`).
4. **Giải phẫu trọn vẹn 5 God-Components (`9.262` dòng → `43` files đều `< 280` dòng):**
   - `src/components/app-shell.tsx`: `1.971 → 275` dòng + `9` module con tại `src/components/shell/*` (max `279` dòng).
   - `src/app/board/board-view.tsx`: `1.647 → 254` dòng + `7` module con tại `src/components/board/view/*` (max `220` dòng).
   - `src/components/board/task-dialog.tsx`: `1.702 → 259` dòng + `8` module con tại `src/components/board/task-dialog/*` (max `265` dòng).
   - `src/app/projects/[projectId]/settings/page.tsx`: `1.630 → 216` dòng + `7` module con tại `src/components/projects/settings/*` (max `203` dòng).
   - `src/app/projects/[projectId]/users/page.tsx`: `2.312 → 226` dòng + `7` module con tại `src/components/projects/users/*` (max `221` dòng, giữ nguyên `tableLayout: "fixed"` Rule R14.3).
5. **Kiểm chứng `/verify-pr`:**
   - `npx tsc --noEmit`: `Exit 0` (`0` lỗi).
   - `npx vitest run`: `13/13` files, `70/70` tests PASS (cập nhật 2 đường dẫn đọc tệp trong `tests/unit/wave0-ui-tokens-and-confirm.test.ts` theo cấu trúc đã tách).
   - `npm run build`: `Exit 0` (Turbopack `11.7s`, `42/42` trang hợp lệ).

## Artifact
- `src/components/ui/kz-badge.tsx`, `kz-drawer.tsx`, `kz-modal.tsx`, `kz-combobox.tsx`, `kz-toast.tsx`
- `src/app/globals.css` (`0` lệnh `!important`)
- `src/lib/store/{idb-persistence,normalized-store,delta-sync}.ts`, `src/lib/{client-store,idb-storage,sse-client,tab-cache}.ts`
- `src/components/app-shell.tsx` + `src/components/shell/*` (10 files `< 280` dòng)
- `src/app/board/board-view.tsx` + `src/components/board/view/*` (8 files `< 280` dòng)
- `src/components/board/task-dialog.tsx` + `src/components/board/task-dialog/*` (9 files `< 280` dòng)
- `src/app/projects/[projectId]/settings/page.tsx` + `src/components/projects/settings/*` (8 files `< 280` dòng)
- `src/app/projects/[projectId]/users/page.tsx` + `src/components/projects/users/*` (8 files `< 280` dòng)
- `tests/unit/normalized-store.test.ts`, `tests/unit/wave0-ui-tokens-and-confirm.test.ts`

## Quyết định quan trọng
- Bảo toàn 100% export cũ của `src/lib/client-store.ts` (`useLocalStorageRaw`, `writeLocalStorage`, `useIsClient`, `useUrlParam`) và `src/lib/tab-cache.ts` đồng thời re-export `normalizedStore`, `syncProjectDelta`, `connectBoardSse` để cả bước `2.2`, `2.3`, `3.1` có thể import từ `@/lib/store/*` hoặc `@/lib/client-store` đều hoạt động thống nhất.
- Chuẩn hóa bộ biến màu ngữ nghĩa `--bg-surface`, `--bg-elevated`, `--bg-subtle`, `--bg-hover`, `--text-primary`, `--text-secondary`, `--text-muted` ngay trong `@layer base` của `globals.css` giúp gỡ sạch `411` lệnh `!important` mà không làm đổi màu bất kỳ màn hình Light/Dark hiện hữu nào.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn thiện 5 `KzUI Primitives` (`kz-drawer`, `kz-modal`, `kz-combobox`, `kz-toast`, `kz-badge`), gỡ sạch `411 → 0` `!important` trong `globals.css`, xây `Normalized Client Store + IndexedDB + Delta Sync + SSE + Undo 8s + 409 Conflict` (`src/lib/store/*`, re-export qua `client-store.ts`/`tab-cache.ts`), giải phẫu trọn vẹn 5 God-Components thành 43 files đều `< 280` dòng và đạt `tsc = 0`, `npm run build = 0`, `70/70` Vitest PASS.
- watch_out:
  1. Bước `2.2` (`KzVirtualTaskGrid`, `UnifiedViewSwitcher`, `TaskInspectorDrawer`, `FloatingBulkActionBar`, `Excel I/O`) cần dùng trực tiếp `KzDrawer` (`width={560}`), `KzModal`, `KzBadge` (`variant="blocked"` / `"wbs-epic"`), `KzToast`, và `normalizedStore` từ `@/lib/client-store` hoặc `@/lib/store/normalized-store`; tuyệt đối không để `board-view.tsx` vượt lại `280` dòng khi gắn `UnifiedViewSwitcher`.
  2. Bước `2.3` (`Mobile PWA`, `PersistentBottomBar`, `MobileFullSheet`, `SwipeableTaskCard`) dùng `KzDrawer variant="sheet"` cho `MobileFullSheet` / `BottomSheetPicker` và không sửa đè các tệp của Bước `2.2` (tuân thủ File Ownership Matrix Mục 7 TDD).
  3. Bước `3.1` (`Desktop 3-Pane IDE`) đọc/ghi 100% qua `normalizedStore` + `connectBoardSse` + `syncProjectDelta` và tái sử dụng các module đã tách trong `src/components/board/view/*` & `src/components/board/task-dialog/*`.
- next_inputs: Bước `2.2` đọc `steps/STEP-2.2-jd-virtual-grid-drawer-excel.md` + TDD Mục 3 & 7; Bước `2.3` đọc `steps/STEP-2.3-jd-mobile-web-pwa-bottombar-swipe.md` + TDD Mục 4 & 7; Bước `3.1` đọc `steps/STEP-3.1-sd-desktop-3pane-ide-sync.md` + TDD Mục 5 & 7.

## Commit
- Hash: *(sẽ gắn tại commit Bước 2.1)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
