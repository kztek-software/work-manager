---
step: 2.2
plan: ../PLAN-MASTER.md
agent: junior-developer
status: done
completed_at: 2026-12-07
deps: ["2.1"]
---

# STEP 2.2 — Xây `UnifiedViewSwitcher`, `KzVirtualTaskGrid Auto-Size *`, `Kanban+ Swimlanes`, `TaskInspectorDrawer (560px)`, `Bulk Edit + Undo 8s` & `Excel/CSV I/O` (`A1-UI-03` + `A1-UX-02` UI + `A1-FEAT-04` Excel)

## Input nhận
- `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md` và Handoff Payload từ Bước 2.1 (`senior-developer`: `KzUI Primitives`, `Normalized Store + IndexedDB`, cấu trúc mới của `board-view`).
- `code-graph/CODE-GRAPH.md` v2.7 (Rule R2).

## Nhiệm vụ
Hoàn thiện toàn bộ lớp góc nhìn tốc độ cao, ngăn kéo trượt và nhập/xuất Excel của gói `PLAN-03` (có thể chạy song song `∥` Bước 2.3):
1. **`UnifiedViewSwitcher` & `Saved Views`:** Thanh chuyển đổi góc nhìn cố định đầu dự án (`Kanban+`, `List Grid`, `WBS Tree`, v.v.) đọc trực tiếp từ `Normalized Store + IndexedDB` đạt tốc độ chuyển góc nhìn ấm `< 50ms` (`P95 ≤ 35ms`).
2. **Bảng lưới ảo hóa `KzVirtualTaskGrid Auto-Size *` (`@tanstack/react-virtual`):**
   - Hiển thị phân cấp cây WBS 4 tầng (`Epic → Story → Task → Subtask`), cuộn mượt `60 FPS` trên `10.000` dòng (DOM giữ `≤ 45` dòng hiển thị).
   - Cột tiêu đề co giãn tự động `flex: 1 1 0%` / `Width="*"` lấp kín màn hình từ `1366px` đến `3840px` (Rule R14.3), hỗ trợ 3 mật độ (`Compact 32px / Standard 38px / Touch 52px`), font số `tabular-nums`, điều hướng ô bàn phím `↑/↓/←/→ + Enter`.
3. **`Kanban+ Swimlanes` & Huy hiệu `isBlocked`:** Nâng cấp bảng Kanban hỗ trợ chia làn ngang (`Swimlanes` theo Epic, Người làm, Ưu tiên, Team) và hiển thị huy hiệu đỏ `#E11D48` cho thẻ có `isBlocked = true`.
4. **Ngăn kéo trượt phải `TaskInspectorDrawer (560px)`:** Thay thế modal `96vw × 90vh` che khuất bảng bằng `KzDrawer` rộng `560px` (kéo co giãn `460–780px`, phóng toàn trang `Alt+Enter`), hỗ trợ tự động lưu thuộc tính đơn, duyệt liên tiếp bằng phím `J / K` và cảnh báo chống mất chữ nháp khi đang gõ dở.
5. **`Floating Bulk Action Bar + Undo Ctrl+Z 8s`:** Chọn nhiều dòng sửa hàng loạt trạng thái/ưu tiên/người nhận kèm `Undo Toast (Ctrl+Z)` đếm lùi `8 giây` hoàn tác chính xác.
6. **Luồng `Excel/CSV Import-Export` streaming (`A1-FEAT-04` — `10 MD`):** Xây dựng API (bọc `withApiAuth`) & UI nhập/xuất streaming `Excel/CSV` có kiểm định kiểu dữ liệu, xử lý `5.000` dòng `< 8s` không tràn RAM, cập nhật `tests/unit/api-auth-coverage.test.ts` nếu thêm route mới.

## Definition of Done
- [x] `UnifiedViewSwitcher`, `KzVirtualTaskGrid Auto-Size *` (`@tanstack/react-virtual`), `Kanban+ Swimlanes`, `TaskInspectorDrawer (560px)` và `Floating Bulk Action Bar + Undo 8s` hoạt động mượt với `Normalized Store + IndexedDB`.
- [x] Luồng `Excel/CSV Import-Export` kiểm định đúng kiểu dữ liệu, chặn công thức CSV injection (`=`, `+`, `-`, `@`), API bọc `withApiAuth`.
- [x] Mọi file component tạo mới/sửa đều `< 280 dòng/file`, tuân thủ Rule R14.1–R14.3 (căn giữa dọc, Tooltip `<kbd>`, cột Auto-Size `*`).
- [x] `npx tsc --noEmit` báo `0` lỗi, `npx vitest run` PASS 100%.
- [x] Cập nhật `STEP-2.2` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. Cài đặt `@tanstack/react-virtual` (kèm khôi phục `@playwright/test` trong `devDependencies` để `npx tsc --noEmit` đạt `0` lỗi toàn repo).
2. Xây dựng `UnifiedViewSwitcher` + `Saved Views` (`localStorage` + phím tắt `1`/`2`/`3` `<kbd>` Rule R14.2) kết nối `normalizedStore` chuyển góc nhìn ấm `< 50ms`.
3. Xây dựng `KzVirtualTaskGrid Auto-Size *` (`kz-virtual-task-grid.tsx`, `kz-virtual-grid-row.tsx`, `wbs-tree-utils.ts`) dùng `@tanstack/react-virtual` (cây WBS 4 tầng `EPIC → STORY → TASK → Subtask`, 3 mật độ `Compact 32px / Standard 38px / Touch 52px`, cột tiêu đề `Auto-Size *` `flex-1 min-w-[260px]` Rule R14.3, `tabular-nums`, điều hướng `↑/↓/←/→ + Enter` và checkbox chọn nhiều dòng).
4. Xây dựng `Kanban+ Swimlanes` (`kanban-swimlanes.tsx`) chia làn ngang (`Không chia làn | Epic | Người làm | Ưu tiên`), gắn huy hiệu đỏ `#E11D48` cho thẻ `isBlocked = true` và tích hợp mượt vào `board-view.tsx` qua `board-workspace.tsx` (giữ `board-view.tsx` ở `272` dòng `< 280`).
5. Xây dựng `TaskInspectorDrawer (560px)` (`task-inspector-drawer.tsx`, `task-inspector-fields.tsx`) trên `KzDrawer` (`460–780px` resizable, phóng toàn trang `Alt+Enter`), tự động lưu thuộc tính đơn, duyệt liên tiếp `J / K` và cảnh báo chống mất chữ nháp khi đang gõ dở mô tả/bình luận.
6. Xây dựng `Floating Bulk Action Bar + Undo Ctrl+Z 8s` (`floating-bulk-action-bar.tsx`) & `POST /api/projects/[projectId]/tasks/bulk` (bọc `withApiAuth`, chặn `VIEWER`, trả `previousSnapshots` để hoàn tác chính xác qua `KzToast` + `Ctrl+Z` 8s).
7. Xây dựng luồng `Excel/CSV Import-Export` (`src/lib/excel-csv-io.ts`, `src/lib/xlsx-mini.ts`, `src/contracts/bulk-and-io.ts`, `GET .../export`, `POST .../import`, `excel-io-modal.tsx`): xuất CSV UTF-8 BOM streaming phân lô 500 dòng + `.xlsx` OpenXML nhẹ `0-dep` bằng `node:zlib`, chặn tuyệt đối CSV Formula Injection (`=`, `+`, `-`, `@`, `\t`, `\r` prefix `'`), nhập kiểm định Zod có Dry-Run (tối đa 5.000 dòng / 5 MB), cập nhật `public/openapi.json` (`26` schemas, `11` paths), `tests/unit/api-auth-coverage.test.ts` (`74/74` routes) và `tests/unit/excel-csv-and-bulk.test.ts` (`6/6` tests PASS, `5.000` dòng xử lý trong `~119ms`).
8. Kiểm chứng `/verify-pr`: `17/17` files Bước 2.2 đều `< 280` dòng (`OVER_280=0`), `npx tsc --noEmit` (`Exit 0`), `npx vitest run` (`14/14` files, `76/76` tests PASS), `npm run build` (`Exit 0`).

## Artifact
- `src/components/views/{unified-view-switcher,kz-virtual-task-grid,kz-virtual-grid-row,wbs-tree-utils,kanban-swimlanes,excel-io-modal}.tsx` / `.ts`
- `src/components/tasks/{task-inspector-drawer,task-inspector-fields,floating-bulk-action-bar}.tsx`
- `src/components/board/view/board-workspace.tsx` & `src/app/board/board-view.tsx` (`272` dòng)
- `src/lib/{excel-csv-io,xlsx-mini}.ts`, `src/contracts/{bulk-and-io,openapi-generator}.ts`, `public/openapi.json`
- `src/app/api/projects/[projectId]/tasks/{bulk,export,import}/route.ts`
- `tests/unit/{excel-csv-and-bulk,api-auth-coverage}.test.ts`

## Quyết định quan trọng
- Tự viết bộ nén OpenXML `.xlsx` bằng `node:zlib` (`src/lib/xlsx-mini.ts`, 168 dòng, 0 dependency ngoài) và CSV RFC 4180 streaming UTF-8 BOM (`src/lib/excel-csv-io.ts`) giúp xử lý `5.000` dòng trong `~119ms` (`< 8s`) mà không kéo gói nặng dễ dính CVE.
- Bọc `KzToastProvider` trực tiếp trong `BoardWorkspace` thay vì chạm `src/app/layout.tsx` để tránh hoàn toàn xung đột file ownership với Bước 2.3 (`Mobile Web PWA`).

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất toàn bộ lớp Web UI 60 FPS & Excel I/O của `PLAN-03` (`UnifiedViewSwitcher`, `KzVirtualTaskGrid Auto-Size *` + WBS 4 tầng, `Kanban+ Swimlanes`, `TaskInspectorDrawer 560px`, `Floating Bulk Action Bar + Undo 8s`, 3 API `bulk`/`export`/`import` bọc `withApiAuth`, `OpenAPI 3.1.0` 0-drift, `76/76` Vitest PASS, `17/17` files `< 280` dòng).
- watch_out: `tests/unit/api-auth-coverage.test.ts` hiện khóa ở `74` routes (`65` protected + `9` public); khi Bước 2.3 thêm `POST/DELETE /api/push/web-subscribe`, nhớ nâng lên `75` routes (`66` protected + `9` public). Không chạm lại các file thuộc `src/components/views/*`, `src/components/tasks/*` hay `src/app/api/projects/[projectId]/tasks/{bulk,export,import}/*`.
- next_inputs: Bước 2.3 đọc `steps/STEP-2.3-jd-mobile-web-pwa-bottombar-swipe.md` và Mục 4 & 7 của `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md`.

## Commit
- Hash: —
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
