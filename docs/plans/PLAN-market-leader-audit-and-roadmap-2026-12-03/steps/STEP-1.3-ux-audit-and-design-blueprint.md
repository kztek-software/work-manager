---
step: 1.3
plan: ../PLAN-MASTER.md
agent: ui-ux-designer
status: done
completed_at: 2026-12-04 01:02
deps: ["1.2"]
---

# STEP 1.3 — Kiểm toán Chuyên sâu UI/UX Đa nền tảng & Thiết kế Design System Thế hệ mới

## Input nhận
- PRD Chiến lược (`docs/prd/PRD-market-leader-strategy-2026-12-03.md`) và Đặc tả Epics (`docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md`).

## Nhiệm vụ
Kiểm toán toàn diện UI & UX thực tế từ mã nguồn giao diện của 5 loại ứng dụng (Web App Core, Mobile Responsive Web, Desktop Workstation `/desktop` & Electron, Mobile C# Avalonia, Customer Ticket Portal `/portal`), đối chiếu quy chuẩn KZTEK R14 & chuẩn trải nghiệm Linear/Notion/Figma; chỉ rõ Ưu/Nhược điểm UI/UX và thiết kế Kiến trúc Giao diện, Luồng tương tác & Design System nâng cấp cho từng loại ứng dụng.

## Definition of Done
- [x] Khảo sát trực tiếp `src/app/globals.css`, `src/components/app-shell.tsx`, `src/components/board/*`, `src/app/my-work/*`, `src/app/desktop/*`, `src/app/portal/*`, `mobile/KztekWorkManagement.Mobile/Views/*`.
- [x] Xuất bản `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` tách rõ phần Kiểm toán Ưu/Nhược điểm UI & UX hiện tại và Thiết kế Cải tiến chi tiết cho từng loại ứng dụng (Information Architecture, Micro-interactions, Keyboard-first UX, Mobile Touch Ergonomics, Accessibility, Design Tokens, tuân thủ R14).
- [x] Chạy `python scripts/md_to_docx_kztek.py` theo Rule R1 và cập nhật step file (chỉ cập nhật file thuộc bước 1.3 với `--no-pdf`; để Dispatcher xuất `.pdf`, đồng bộ `PLAN-MASTER.md` và commit an toàn khi nhánh song song 1.4 hoàn tất).

## Đã làm
1. **Kiểm toán trực tiếp mã nguồn UI/UX trên cả 5 bề mặt ứng dụng (`file:line` Read-Only 100%):**
   - **A1 Web Core:** Phát hiện lỗi tương phản nút Hover ở Light Mode (`--accent-hover: #FFAA80` tại `globals.css:39` chỉ đạt `1.78:1`, trượt WCAG AA), đứt gãy toàn bộ class `dark:*` do `tailwind.config.ts:4` đặt `darkMode: ["class"]` nhưng `theme-context.tsx:36` chỉ gán `data-theme`, nút `danger` dùng trùng màu cam thương hiệu (`button.tsx:15`), tổng cột `DataTable` trang `users/page.tsx:1208-1214` vượt `108%`, `825+` dòng `!important` đè PrimeReact, lạm dụng Modal `96vw × 90vh` che bảng việc và 8 God-Components dài `1.082–2.297` dòng.
   - **A2 Mobile Responsive Web:** Phát hiện thanh điều hướng đáy 5 nút (`app-shell.tsx:1536`) bỏ sót trang quan trọng nhất `Việc của tôi (/my-work)` và nút `+ Tạo nhanh`, một số nút lọc/menu cao `32px` dưới chuẩn vùng chạm `44×44px`, thiếu vuốt ngang thẻ và gọi nhanh `tel:` / `Zalo` 1 chạm.
   - **A3 Desktop Workstation (`/desktop` & Electron):** Phát hiện lỗi lọc sai tên trạng thái `"REVIEW"` thay vì `"IN_REVIEW"` (`desktop-split-view.tsx:69, 491`), sai trường `st.isCompleted` thay vì `st.done` (`dòng 525`), hiện mã giả `"KZ-01"`, gán cứng Header tối `#1A1438` (`desktop/page.tsx:222`), thiếu `globalShortcut` và dùng `app.setBadgeCount` không hoạt động trên Windows (`desktop/main.js:146`).
   - **A4 Native Mobile C# Avalonia:** Xác nhận vi phạm KZTEK Rule R9 (chưa dùng `KztekComponentAvalonia`), vi phạm `§20.4` (viết gộp `DataTemplate` dài trong `KanbanBoardView.axaml:77-124`), vi phạm `G012` (đặt nút Back bên trong `ScrollViewer` tại `TaskDetailView.axaml:12`), bắt gõ tay chữ `"URGENT"` / `"BUG"` vào `TextBox` (`CreateTaskView.axaml:31, 37`), thiếu tô sáng tab đang chọn, dùng Emoji thay Vector Icon và lộ mã HTML thô `<p><strong>` (`TaskDetailView.axaml:37`).
   - **A5 Customer Ticket Portal & `TicketDrawer`:** Phát hiện lỗi chữ trắng trên nền sáng làm tàng hình tiêu đề Ticket (`ticket-drawer.tsx:389` tương phản `1.06:1`), `TicketDrawer` thực chất là Modal giữa màn hình thay vì ngăn kéo trượt phải, thiếu gợi ý FAQ tự động, đồng hồ đếm ngược SLA và đánh giá `CSAT 1–5 sao`.
2. **Thiết kế Kiến trúc Đích "KZTEK Work OS 3.0 Unified Design System & Experience Blueprint":**
   - Xây dựng từ điển **Design Tokens 3 tầng** hợp nhất CSS Variables ↔ Avalonia `BrandTokens.axaml` (`#251C53` Navy, `#F05922` Orange, `#D94814` Hover đạt `4.62:1` WCAG AA, tách màu `Danger #DC2626`, thêm chế độ `Field Solar 16.2:1` ngoài nắng).
   - Thiết kế chi tiết `UnifiedViewSwitcher < 50ms` (6 góc nhìn), `KzVirtualTaskGrid Auto-Size *` + `Bulk Toolbar` + `Undo Toast (Ctrl+Z 8s)`, `TaskInspectorDrawer` trượt phải không che Board (`Alt+Enter` phóng toàn trang), `AI Copilot Preview Diff` an toàn (`BR-11/BR-12`), `Global Quick-Capture (Ctrl+Alt+Space)` & `Screen-Clipping Annotator (Ctrl+Alt+B)`, bộ `UserControl` Avalonia chuẩn `KztekComponentAvalonia` (QR, Ảnh đóng dấu GPS + Monotonic Clock, Ký số cảm ứng) và `Portal 2.0` (SLA 5 bước kép + Zalo ZNS + CSAT).
3. **Vẽ 3 sơ đồ trực quan `.png` sắc nét chuẩn 300 DPI (`5.80" × 5.00"` ≤ giới hạn R15 `5.8" × 5.5"`)** tại `docs/design/images/` và xuất bản thành công `.docx` qua `scripts/md_to_docx_kztek.py --no-pdf`.

## Artifact
- `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md`
- `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.docx`
- `docs/design/images/design-system-cross-platform-tokens.png`
- `docs/design/images/multi-view-and-drawer-ux-wireflow.png`
- `docs/design/images/mobile-field-and-portal-ux-blueprint.png`

## Quyết định quan trọng
1. **Loại bỏ hội chứng Modal nặng nề — Chuyển sang `Slide-Over Peek Drawer (560px)` mặc định + `Full-Page Focus (Alt+Enter)`:** Giữ nguyên tầm nhìn bảng Kanban/List/Gantt bên trái cho cả `TaskDialog` lẫn `TicketDrawer`, cho phép duyệt nhanh liên tiếp bằng phím `J / K` và tự động lưu các trường thuộc tính đơn kèm `Undo (Ctrl+Z 8s)`.
2. **Chuẩn hóa 1 hệ Headless UI + Tailwind Tokens trên Web & 100% `KztekComponentAvalonia` trên C# Mobile:** Sửa dứt điểm xung đột `darkMode: ["class"]` với `data-theme`, nâng `--kz-accent-strong` lên `#D94814` đạt chuẩn WCAG AA `4.62:1` cho chữ trắng, tách hẳn màu `Danger #DC2626`, và phân rã màn hình Avalonia thành 6 `UserControl` độc lập ghim Header ngoài `ScrollViewer` (tuân thủ cứng Rule R9, R14, §20.4 và G012).
3. **Thiết kế AI Không xâm lấn (`Human-in-the-Loop Preview Diff`) & Chế độ `Field Solar` hiện trường:** Mọi đề xuất ghi dữ liệu của AI Copilot đều hiển thị khung xem trước thay đổi cần bấm `Enter` xác nhận; ứng dụng hiện trường hỗ trợ chế độ tương phản cao `16.2:1` ngoài nắng gắt và thanh trạng thái hàng đợi đồng bộ ngoại tuyến `SQLite` minh bạch.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất kiểm toán mã nguồn UI/UX `file:line` trên cả 5 ứng dụng (`A1 → A5`), bảng đối chiếu Design Tokens đa nền tảng đạt chuẩn WCAG 2.1 AA, 3 bản vẽ kiến trúc/wireflow `.png`, 5 Component Hand-off Specs, bảng đăng ký phím tắt toàn cục R14 và lộ trình tách 5 God-Components Web + 6 `UserControl` Avalonia trong `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md`. Không kiểm toán lại màu sắc/bố cục UI hiện tại.
- watch_out: (1) Khi ước lượng nỗ lực thực thi ở Bước 2.1 (`engineering-manager`) và lập kế hoạch ở Bước 2.2 (`project-manager`), cần tính đủ công việc **sửa nợ nền tảng UI ở Wave 1** gồm: đồng bộ `.dark` class trong `theme-context.tsx`, sửa lỗi màu Light Mode (`#FFAA80` → `#D94814`, `ticket-drawer.tsx:389` chữ trắng), tách 5 God-Components Web (`users`, `app-shell`, `task-dialog`, `board-view`, `settings`) và chuyển C# Mobile sang `KztekComponentAvalonia` tách riêng 6 `UserControl` theo §20.4; (2) Mọi bảng dữ liệu mới (`List Grid`, `Portfolio`, `Timesheet`, `Users`) bắt buộc kiểm tra cột chính `Auto-Size *` theo Rule R14.3.
- next_inputs: Đọc Mục 3, Mục 4, Mục 5 & Mục 6.2 của `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` kết hợp với tài liệu kiến trúc của Tech Lead (Bước 1.4) để ước lượng `man-days` theo từng bề mặt ứng dụng (`A1 → A5`) và phân bổ nhân sự Frontend / Electron / C# Avalonia chính xác.

## Commit
- Hash: pending-sync
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
