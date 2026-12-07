---
step: 3.1
plan: ../PLAN-MASTER.md
agent: senior-developer
status: todo
completed_at: null
deps: ["2.1", "2.2"]
---

# STEP 3.1 — `PLAN-04`: Hợp Nhất 100% `/desktop` Vào `Normalized Store + SSE`, Sửa 3 Lỗi Lệch Dữ Liệu & Xây `3-Pane Multi-Tab Workstation` (`A3-FEAT-02`, `A3-UI-02`, `A3-UX-02`)

## Input nhận
- `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md`.
- Handoff Payload từ Bước 2.1 (`Normalized Store + IndexedDB`, `KzUI Primitives`) và Bước 2.2 (`KzVirtualTaskGrid Auto-Size *`, `TaskInspectorDrawer`).
- `code-graph/CODE-GRAPH.md` v2.7 (Rule R2).

## Nhiệm vụ
Triển khai trọn vẹn gói **`PLAN-04` (`42 MD` — chạy song song `∥` Bước 3.2)** cho trạm làm việc `/desktop`:
1. **Hợp nhất 100% `/desktop` vào `Normalized Store + SSE` (`A3-FEAT-02`):**
   - Xóa bỏ toàn bộ các biến `useState` và lời gọi `fetch` rời rạc trong `src/app/desktop/page.tsx`, kết nối trực tiếp vào `Normalized Store` (`src/lib/tab-cache.ts`) và kênh `Multiplexed SSE /api/board/stream` + `GET /api/sync/delta`.
   - Sửa dứt điểm 3 lỗi lệch dữ liệu nghiêm trọng tại `src/components/desktop/desktop-split-view.tsx`:
     1. Đổi bộ lọc sai `"REVIEW"` → `"IN_REVIEW"` và bổ sung đủ cột `"BACKLOG"`.
     2. Đổi mã giả `"KZ-01"` → mã thật `projectKey-number`.
     3. Đổi thuộc tính sai `st.isCompleted` → `st.done`.
   - Bổ sung đủ 9 trường thiếu trong khung chi tiết Desktop: `assigneeId`, `startedAt`, `dueDate`, `sprintId`, `type`, `contactName`, `contactPhone`, `labels`, `attachments`.
   - Đảm bảo độ lệch dữ liệu giữa `/board` và `/desktop` bằng **`0%`**; kéo đổi cột trên `/board` cập nhật tức thì sang `/desktop` trong `< 200ms` không cần F5.
2. **Bố cục `3-Pane Multi-Tab Workstation` (`A3-UI-02`):**
   - Thay thế bảng 4 cột tĩnh bằng không gian 3 khung chuyên nghiệp: Khung Trái (Điều hướng dự án thu gọn), Khung Giữa (nhúng trực tiếp `KzVirtualTaskGrid Auto-Size *` chuẩn Rule R14.3 & `Kanban+`), và Khung Phải trang bị **Thanh Tab Đa Nhiệm (`Multi-Tab Strip`)** cho phép ghim mở song song nhiều công việc, phiếu `Ticket` và tài liệu mà không giật khung hình.
3. **Điều hướng Đa Tab Không Dùng Chuột & Kéo Chia Khung (`A3-UX-02`):**
   - Triển khai đủ bộ phím tắt kèm Tooltip `<kbd>` (Rule R14.2): `Ctrl+Tab` (tab kế), `Ctrl+Shift+Tab` (lùi tab), `Ctrl+W` (đóng tab hiện tại), `Middle-Click` trên dòng công việc mở tab nền mới.
   - Triển khai thanh kéo chia tỷ lệ khung mượt `60 FPS` hỗ trợ nấc `65:35 ↔ 50:50 ↔ 35:65` có lưu cấu hình cá nhân vào `localStorage`.

## Definition of Done
- [ ] `/desktop` dùng 100% `Normalized Store + SSE`, không còn state/fetch rời rạc; sạch 3 lỗi lệch dữ liệu (`IN_REVIEW` + `BACKLOG`, `projectKey-number`, `st.done`) và đủ 9 trường thiếu.
- [ ] `3-Pane Multi-Tab Workstation` mở đồng thời `≥ 5` tab mượt `60 FPS`, hỗ trợ đủ `Ctrl+Tab`, `Ctrl+Shift+Tab`, `Ctrl+W`, `Middle-Click` và kéo chia khung `65:35 ↔ 50:50 ↔ 35:65`.
- [ ] Mọi file mới/sửa đều `< 280 dòng/file`, tuân thủ Rule R14.1–R14.3 (căn giữa dọc, Tooltip `<kbd>`, cột bảng Auto-Size `*`) ở cả Light & Dark Mode.
- [ ] `npx tsc --noEmit` báo `0` lỗi và `npx vitest run` PASS 100% (kèm Unit Tests cho Multi-Tab state & parity mapping).
- [ ] Cập nhật `STEP-3.1` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `src/app/desktop/page.tsx` & các module `src/components/desktop/*` (`desktop-3pane-layout.tsx`, `desktop-multi-tab-strip.tsx`, `desktop-task-pane.tsx`, v.v.) (dự kiến)
- `tests/unit/desktop-multitab-and-parity.test.ts` (dự kiến)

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
