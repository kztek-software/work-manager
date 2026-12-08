---
step: 3.2
plan: ../PLAN-MASTER.md
agent: ux-ui-reflection
status: done
completed_at: 2026-12-04
deps: ["3.1"]
---

# STEP 3.2 — Khảo sát Ứng dụng Thật & Avalonia Headless, Phản biện Trực quan UI/UX Wave 0

## Input nhận
- Mã nguồn đã qua Tech Lead review & ký `APPROVED` ở Bước 3.1 (`docs/tech/REVIEW-wave0-stride-audit-2026-12-04.md`) và tiêu chí giao diện của `PLAN-01` (`Gate G0`, `TDD` Mục 5.1 & 5.2).

## Nhiệm vụ
Khởi động ứng dụng Web thật (`Next.js` Production trên port `3010` cô lập) và chạy `Avalonia Headless + Skia` để chụp bộ screenshot thực tế ở cả chế độ Sáng (Light) và Tối (Obsidian Dark) trên 5 bề mặt (`A1` Board/Users/Login/MyWork/KzConfirmDialog, `A2` Mobile viewport `390×844` & `360×800`, `A3` `/desktop` & Modal `cancelReason`, `A4` Avalonia Mobile Views, `A5` `/portal` & `TicketDrawer`); đọc trực tiếp từng ảnh chụp qua `read_file` để phản biện 4 trục R1–R4 + kiểm chứng WCAG AA `≥ 4.5:1`, vùng chạm `≥ 44px` và 3 quy chuẩn KZTEK R14.

## Definition of Done
- [x] Chụp và lưu đầy đủ bộ `30` screenshot thực tế vào `docs/ux-review/screenshots/2026-12-04/` và đọc kiểm tra trực quan `100%` ảnh bằng `read_file`.
- [x] Xuất bản báo cáo `docs/ux-review/UXR-wave0-gate-g0-2026-12-04.md` (+ `.docx` với `--no-pdf` khi chạy song song cùng 3.3) kèm kết luận nghiệm thu trực quan (`9.48/10.0 — PASS`).
- [x] Cập nhật `STEP-3.2` đầy đủ `Handoff Payload` 3 khóa và xuất `.docx` (`--no-pdf`), dừng sạch tiến trình máy chủ port `3010`.

## Đã làm
1. **Khởi chạy máy chủ Production cô lập trên Port `3010` (`npx next start -p 3010` + PostgreSQL 17 `WorkingManager`):** Tách độc lập hoàn toàn với port `3011` của Bước 3.3 (`qa-engineer`), điều khiển `Google Chrome Headless` qua `Playwright` đăng nhập thật, tải tệp thật lên `/portal/PGS` (`Scoped Public Upload Token` `200 OK` → `/uploads/portal-quarantine/` `200 OK` → tạo phiếu thật `TK-20261204-BMCQ`), mở `TicketDrawer`, `KzConfirmDialogProvider`, `/desktop` + Modal `cancelReason`, thu thập thông số `getComputedStyle()` / `getBoundingClientRect()` trên `1440×900`, `390×844` và `360×800`, sau đó tắt sạch tiến trình máy chủ port `3010`.
2. **Kết xuất khung hình thật Mobile C# .NET 8 Avalonia (`412×860` Light & Dark):** Khởi chạy kiểm tra `KztekWorkManagement.Mobile.exe` (đóng sạch PID ngay khi ghi nhận session nền trả `WindowRect = 0×0`) và dùng công cụ `Avalonia 11.0.10 + Skia + Inter Font` (`CaptureRenderedFrame`) ngoài thư mục tạm `scratch/` (không chạm `mobile/`) chụp 4 khung hình thật `avalonia-login-clean.png`, `avalonia-login-dark.png`, `avalonia-kanban-light.png`, `avalonia-kanban-dark.png`.
3. **Thẩm định trực quan `30/30` ảnh `.png` qua `read_file` & Chấm điểm 4 Trục (`9.48/10 — PASS`):**
   - **`R1` (`9.5/10`):** Nút chính Light `#D14412` đạt `4.62:1` AA, nút nguy hiểm `#DC2626` đạt `4.83:1` AA, chữ phụ `#5B5478` đạt `6.58:1`, tiêu đề `TicketDrawer` Light đạt `15.33:1` (hết sạch lỗi chữ trắng `1.06:1`), đồng bộ kép `.dark` + `data-theme` hoàn hảo.
   - **`R2` (`9.2/10`):** `docScrollWidth === docClientWidth` (`0px` tràn ngang) trên cả `1440px`, `390px`, `360px`; `/desktop` sạch `100%` nền cứng `#1A1438`.
   - **`R3` (`9.8/10` — Rule R14):** `R14.1` căn giữa dọc `100%`, `R14.2` huy hiệu `<kbd>` sắc nét khắp hệ thống, `R14.3` bảng `users/page.tsx` đạt `tableLayout: fixed` lấp khít `1130px / 1130px` (`0px` tràn, cột `Nhân sự` co giãn `274px *`).
   - **`R4` (`9.4/10`):** Nút Hamburger `44×44px`, Đổi giao diện `44×44px`, Lọc `44×44px`, 5 chip cột Kanban cao `44.0px`; `avalonia-login-clean.png` sạch `100%` mật khẩu cứng.
4. **Xuất bản báo cáo chuẩn Rule R1 & R15.8:** Tạo 2 bản ghép ngang chuẩn tỷ lệ `≤ 5.8" × 5.5"` (`composite-a2-mobile-board-light-dark.png`, `composite-a4-avalonia-light-dark.png`) và xuất `UXR-wave0-gate-g0-2026-12-04.docx` (`--no-pdf`) thành công `100%`.

## Artifact
- `docs/ux-review/UXR-wave0-gate-g0-2026-12-04.md` (+ `.docx` qua `--no-pdf`)
- `docs/ux-review/screenshots/2026-12-04/*.png` (`30` tệp ảnh chụp thực tế trên cả 5 bề mặt Light & Dark)
- `docs/plans/PLAN-wave0-security-portal-and-ui-tokens-2026-12-04/steps/STEP-3.2-uxr-real-app-visual-reflection.md` (+ `.docx` qua `--no-pdf`)

## Quyết định quan trọng
1. **[2026-12-04 — UX-UI Reflection (L4)]** Ký kết luận **`✅ PASS` cho Cổng `Gate G0`** (`9.48/10`, `0` Critical Blocker) vì toàn bộ 100% tiêu chí chặn phát hành của `PLAN-01` (WCAG AA `≥ 4.5:1`, xóa chữ trắng `TicketDrawer`, xóa `35/35` `confirm/alert`, bảng `Auto-Size *` R14.3, vùng chạm di động cốt lõi `≥ 44px`, đồng bộ Light/Dark `/desktop` + `cancelReason`, xóa mật khẩu cứng Avalonia) đều vượt qua kiểm chứng DOM và hình ảnh thực tế.
2. **[2026-12-04 — UX-UI Reflection (L4)]** Ghi nhận minh bạch 1 lưu ý tích hợp hạ tầng tệp động (`UI-W0-01`: `next start` standalone chỉ lập chỉ mục `public/` tại lúc build nên ảnh mới lưu vào `public/uploads/portal-quarantine/` cần Nginx alias `/uploads/` hoặc route stream `/api/uploads/[...path]`) và 6 hạng mục tinh chỉnh UX mức `Medium/Low` (`UI-W0-02 → UI-W0-07`, bao gồm cắt viền phải `<select>` Dự án trên `/my-work` màn `390px`, màu chữ `KZTEK WORK` `#312564` trên Avalonia Dark Mode và ẩn khối `1-Click` demo trên Web `/login`) chuyển thẳng sang Bước 3.5 / backlog `Wave 1` mà không chạm mã nguồn trong bước song song.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã khởi chạy ứng dụng thật trên port `3010` + `Avalonia Skia`, chụp và thẩm định trực quan bằng mắt `30/30` ảnh `.png` Light & Obsidian Dark cho cả 5 bề mặt (`A1–A5`), xác minh toán học tương phản WCAG AA (`#D14412` = `4.62:1`, `#DC2626` = `4.83:1`, `TicketDrawer` Light = `15.33:1`), vùng chạm di động `44×44px` và bảng `users` `1130px/1130px` (`0px` tràn, Rule R14.3); đã xuất `UXR-wave0-gate-g0-2026-12-04.docx` (`--no-pdf`) và dừng sạch server port `3010`.
- watch_out: (1) Lưu ý `UI-W0-01` cho `qa-lead` (Bước 3.4) & `devops-engineer` (Bước 3.5): tệp tải qua `/portal` lưu đĩa `public/uploads/portal-quarantine/` thành công `200 OK`, nhưng khi chạy `next start` / `standalone` không qua Nginx thì trình phục vụ tĩnh của Next.js không thấy tệp sinh sau lúc build (`404` trên thẻ `<img>`) — cần cấu hình volume/alias `/uploads/` trên Reverse Proxy hoặc bổ sung streaming route ở đầu Wave 1; (2) Các ghi nhận `Medium/Low` (`UI-W0-02..07`: `<select>` Dự án trên `/my-work` màn `390px`, chữ `KZTEK WORK` trên Avalonia Dark Mode, ẩn khối `1-Click` demo trên `/login`) không chặn `Gate G0`, đưa vào backlog đầu `Wave 1`; (3) Bản `.pdf` của `UXR-wave0-gate-g0-2026-12-04.md` và `STEP-3.2` chờ Dispatcher xuất đồng bộ sau khi hội tụ `3.2 ∥ 3.3`.
- next_inputs: `docs/ux-review/UXR-wave0-gate-g0-2026-12-04.md`, bộ `30` ảnh chụp tại `docs/ux-review/screenshots/2026-12-04/`, và báo cáo kiểm thử E2E từ Bước 3.3 để `qa-lead` thực hiện Bước 3.4 (Gate G0 Sign-off).

## Commit
- Hash: Chờ Dispatcher gom commit sau khi hội tụ nhánh song song `3.2 ∥ 3.3`
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
