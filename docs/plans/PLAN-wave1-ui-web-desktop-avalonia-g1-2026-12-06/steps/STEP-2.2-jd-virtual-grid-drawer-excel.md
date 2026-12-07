---
step: 2.2
plan: ../PLAN-MASTER.md
agent: junior-developer
status: todo
completed_at: null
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
- [ ] `UnifiedViewSwitcher`, `KzVirtualTaskGrid Auto-Size *` (`@tanstack/react-virtual`), `Kanban+ Swimlanes`, `TaskInspectorDrawer (560px)` và `Floating Bulk Action Bar + Undo 8s` hoạt động mượt với `Normalized Store + IndexedDB`.
- [ ] Luồng `Excel/CSV Import-Export` kiểm định đúng kiểu dữ liệu, chặn công thức CSV injection (`=`, `+`, `-`, `@`), API bọc `withApiAuth`.
- [ ] Mọi file component tạo mới/sửa đều `< 280 dòng/file`, tuân thủ Rule R14.1–R14.3 (căn giữa dọc, Tooltip `<kbd>`, cột Auto-Size `*`).
- [ ] `npx tsc --noEmit` báo `0` lỗi, `npx vitest run` PASS 100%.
- [ ] Cập nhật `STEP-2.2` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `src/components/views/unified-view-switcher.tsx`, `kz-virtual-task-grid.tsx`, `kanban-swimlanes.tsx` (dự kiến)
- `src/components/tasks/task-inspector-drawer.tsx`, `floating-bulk-action-bar.tsx` (dự kiến)
- API & UI `Excel/CSV Import-Export` + Unit Tests `Vitest` (dự kiến)

## Quyết định quan trọng
*(Sẽ ghi nhận khi thực thi)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Điền sau khi hoàn thành)*
- watch_out: *(Điền sau khi hoàn thành)*
- next_inputs: *(Điền sau khi hoàn thành)*

## Commit
- Hash: —
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
