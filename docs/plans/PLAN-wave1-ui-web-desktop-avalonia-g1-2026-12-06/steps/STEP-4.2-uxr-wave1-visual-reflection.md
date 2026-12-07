---
step: 4.2
plan: ../PLAN-MASTER.md
agent: ux-ui-reflection
status: todo
completed_at: null
deps: ["4.1"]
---

# STEP 4.2 — Phản Biện Trực Quan `UX-UI Reflection` 4 Trục R1–R4 Trên Ứng Dụng Thật & `Avalonia Headless` (`GATE G1`)

## Input nhận
- `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.md` và Handoff Payload từ Bước 4.1 (`tech-lead-exec`).
- Bộ tiêu chí thiết kế tại `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md`, Rule R9, Rule R14.1–R14.3 và `GOTCHAS G012`.

## Nhiệm vụ
Khởi chạy ứng dụng thật (`Next.js` + `PostgreSQL 17`) và chụp ảnh màn hình thực tế bằng Playwright + `Avalonia Headless` trên cả **Light Mode** và **Obsidian Dark Mode**, sau đó thực hiện phản biện độc lập 4 trục **R1–R4** (lặp sửa-review nếu phát hiện lỗi hiển thị nghiêm trọng):
1. **Phạm vi chụp ảnh thực địa bắt buộc:**
   - **Web `A1` (`1440×900` Light & Dark):** `/board` (chế độ `Kanban+ Swimlanes`, `KzVirtualTaskGrid Auto-Size *`, mở `TaskInspectorDrawer 560px` và `Floating Bulk Action Bar`).
   - **Mobile Web `A2` (`390×844` Light & Dark):** `/my-work` và `/board` kiểm tra `Persistent Bottom Bar` 5 nút vàng (`≥ 44×44px`), `MobileFullSheet`, không tràn ngang (`0px`).
   - **Desktop `A3` (`1440×900` Light & Dark):** `/desktop` không gian `3-Pane Multi-Tab Workstation` mở đồng thời nhiều tab công việc/ticket.
   - **Ticket `A5` (`1440×900` Light & Dark):** `/tickets` mở `TicketSlideOverDrawer (620px)` phân biệt rõ luồng công khai vs ghi chú nội bộ.
   - **Native Mobile Avalonia `A4` (`Avalonia Headless` render `.png`):** màn hình danh sách/chi tiết/tạo việc xác nhận Header `KzMobileTopBarView` đứng yên ngoài `ScrollViewer` (`G012`), 5 `PathIcon` sạch Emoji, `KzSegmentedPills`, sạch thẻ HTML thô.
2. **Đánh giá 4 trục phản biện R1–R4:**
   - **R1 (Tương phản & Hệ màu WCAG AA):** Tỷ lệ tương phản `≥ 4.5:1` ở cả Light (`#D94814`) & Dark (`.dark`), không sót chữ trắng tàng hình hay nền gán cứng.
   - **R2 (Bố cục & Rule R14.1 / R14.3):** `100%` nút/huy hiệu/icon+chữ căn giữa dọc; cột bảng `KzVirtualTaskGrid` và `/desktop` co giãn `Auto-Size *` lấp kín khung hình; không bị che khuất hoặc tràn ngang.
   - **R3 (Tương tác & Rule R14.2):** Đủ Tooltip `<kbd>` cho phím tắt (`J/K`, `Ctrl+Tab`, `Ctrl+W`, `Ctrl+Z`, `Alt+C/D/L`), vùng chạm di động `≥ 44×44px`.
   - **R4 (Chuẩn Native Avalonia R9 & `G012`):** `100% KztekComponentAvalonia`, Header cố định khi cuộn dài, `0` Emoji làm icon, `0` HTML thô.
3. Xuất bản báo cáo `docs/qa/UX-REFLECTION-wave1-gate-g1-2026-12-06.md` (+ `.docx`, `.pdf` đính kèm ảnh chụp thực tế chuẩn Rule R1 & R15.8).

## Definition of Done
- [ ] Có đầy đủ bộ ảnh chụp thực tế Light & Dark cho cả 5 bề mặt (`A1`, `A2`, `A3`, `A4 Headless`, `A5`) lưu tại `docs/qa/images/wave1-g1/`.
- [ ] Toàn bộ 4 trục R1–R4 đạt trạng thái `PASS` (`0` lỗi P0/P1 về tương phản, tràn khung, `G012`, Emoji/HTML thô).
- [ ] Xuất bản `docs/qa/UX-REFLECTION-wave1-gate-g1-2026-12-06.{md,docx,pdf}` + cập nhật `STEP-4.2` (kèm Handoff Payload) + `PLAN-MASTER.md` + `git commit`.

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `docs/qa/UX-REFLECTION-wave1-gate-g1-2026-12-06.md` (+ `.docx`, `.pdf`) (dự kiến)
- `docs/qa/images/wave1-g1/*.png` (dự kiến)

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
