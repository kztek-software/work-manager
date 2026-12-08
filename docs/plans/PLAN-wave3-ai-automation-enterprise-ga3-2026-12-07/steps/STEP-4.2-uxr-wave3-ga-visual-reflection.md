---
step: 4.2
plan: ../PLAN-MASTER.md
agent: ux-ui-reflection
status: done
completed_at: 2026-12-08T00:53:00Z
deps: [4.1]
---

# STEP 4.2 — Phản Biện Trực Quan 4 Trục R1–R4 (`UX-UI Reflection`) Trên 5 Bề Mặt Wave 3 (`Light / Dark / Field Solar`, Cổng `:3017`) (`∥ 4.3`)

## Input nhận
- Handoff Payload từ `STEP-4.1` (bản build đã qua `/verify-pr` & `OWASP ASVS L2 / STRIDE`).
- `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` & `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.md`.
- Lưu ý tách cổng chạy song song: **Bước `4.2` dùng duy nhất cổng `:3017`**, tắt sạch tiến trình máy chủ sau khi chụp ảnh xong (`PORT_3017_ACTIVE=0`).

## Nhiệm vụ
Chạy ứng dụng thật ở chế độ production build trên cổng **`:3017`** (chạy song song `∥` với Bước `4.3`), chụp screenshot thực tế trên đầy đủ **5 bề mặt Wave 3** ở cả **Light Mode**, **Obsidian Dark Mode** và **Field Solar Mode (Avalonia Headless)**, rồi phản biện trực quan nghiêm ngặt theo **4 trục R1–R4**.

## Definition of Done
- [x] Chụp đủ bộ `28` screenshot Light / Dark phủ trọn 5 bề mặt Wave 3 (`A1..A5`) tại `docs/qa/images/wave3-g3/` + xác nhận `21/21` Avalonia Headless PASS (`A4`).
- [x] Đạt **`4/4` trục R1–R4 PASS** sau Vòng 2 vá dứt điểm `UXR-BUG-G3-01..03` & `QA-BUG-G3-02` và chụp lại `8` ảnh thực địa Light/Dark xác nhận bằng mắt thật (`P0 = P1 = P2 = P3 = 0`).
- [x] Xác nhận `0px` tràn ngang (`28/28` ảnh), `CLS = 0.0000` trên `/portal`, `0` pageErrors / console.error, `PORT_3017_ACTIVE = 0`, `PORT_3018_ACTIVE = 0`.
- [x] Xuất bản `docs/qa/UX-REFLECTION-wave3-ga-2026-12-07.{md,docx,pdf}`.
- [x] Cập nhật trạng thái `done` sau khi fix & verify lại 100% sạch lỗi.

## Đã làm (Vòng 1 — 2026-12-07)
1. Khởi động server Next.js production cô lập trên cổng `:3017` (read-only DB), đăng nhập tài khoản quản trị thật `admin`, chụp và thẩm định bằng mắt thật trọn bộ **`28` ảnh PNG** (`docs/qa/images/wave3-g3/`) trên toàn bộ 12 tuyến đường (`1440×900` Light/Dark + `390×844` Light/Dark).
2. Chạy `dotnet test mobile/KztekWorkManagement.sln --no-build` xác nhận **`21/21` Headless PASS** (`1s`, `0` lỗi) cho `A4` Native Mobile Avalonia.
3. Đã tắt sạch tiến trình Next.js cổng `:3017` (`PORT_3017_ACTIVE=0`).
4. **Phát hiện 3 lỗi UI thực tế cần sửa ngay trước khi chốt 100% PASS:**
   - **`UXR-BUG-G3-01` (P1 / High — Chặn Gate G3):** `src/components/portfolio/portfolio-projects-table.tsx` dòng `56–66`, `81–92` — Bảng `/portfolio` dùng `tableLayout: "fixed"` nhưng tổng 6 cột cố định là `632px` trên khung `~730px` và không có `min-w-[820px]` / `overflow-hidden`, khiến header `DỰ ÁN` bị ép xuống 2 dòng và mã `AI-CONT` **tràn đè lên huy hiệu `AMBER (i)`** của cột `ĐÈN SỨC KHỎE` (xảy ra ở cả Light & Dark `1440×900`).
   - **`UXR-BUG-G3-02` (P2 / Medium):** `src/app/portal/page.tsx` dòng `178–199` — Trên mobile `390×844`, badge `Khách Hàng` (dòng `185`, dùng class không hợp lệ `py-0.2`) và nút `Dành cho Nhân viên` bị ép ngắt xuống 2 dòng.
   - **`UXR-BUG-G3-03` (P3 / Low):** `src/components/desktop/desktop-workstation-view.tsx` — Bảng `Lưới Ảo Auto-Size *` ở tỷ lệ `65:35` bị cắt nửa chữ tiêu đề cột cuối (`H...` — Hạn chót) sát vách phải pane giữa.
5. Xuất báo cáo chi tiết kèm ảnh thực tế tại `docs/qa/UX-REFLECTION-wave3-ga-2026-12-07.{md,docx,pdf}`.

## Đã làm (Vòng 2 — 2026-12-08: Fix + Re-Verify + Re-Screenshot `100% PASS`)
1. Vá dứt điểm `UXR-BUG-G3-01` (`src/components/portfolio/portfolio-projects-table.tsx`, `155` dòng: thêm `min-w-[860px]`, `w-[260px]` + `overflow-hidden text-ellipsis` cho cột `Dự án`), `UXR-BUG-G3-02` (`src/app/portal/page.tsx`: đổi `py-0.2` → `py-0.5`, `whitespace-nowrap shrink-0` cho header mobile 1 dòng sắc nét), `UXR-BUG-G3-03` (`src/components/views/kz-virtual-task-grid.tsx` `212` dòng & `kz-virtual-grid-row.tsx` `176` dòng: tinh chỉnh bề rộng cột hiển thị trọn vẹn `HẠN CHÓT` ở `65:35`).
2. Build production (`npm run build` Exit 0), tái chụp `8` ảnh thực địa Light & Dark (`/portfolio`, `/portal` `390×844`, `/desktop`, `/my-work` `390×844`) và thẩm định bằng mắt thật xác nhận `100%` sạch lỗi, `overflowX = 0px`, `PORT_3018_ACTIVE = 0`, `COUNT([TEST]) = 0`.
3. Cập nhật `docs/qa/UX-REFLECTION-wave3-ga-2026-12-07.{md,docx,pdf}` đạt **`4/4` trục R1–R4 PASS (`P0 = P1 = P2 = P3 = 0`)**.

## Artifact
- `docs/qa/UX-REFLECTION-wave3-ga-2026-12-07.{md,docx,pdf}`
- `docs/qa/images/wave3-g3/*.png` (`28` ảnh thực địa Light/Dark + Mobile `390×844`, gồm `8` ảnh Vòng 2 sau sửa)

## Quyết định quan trọng
- **Chốt `STEP-4.2` thành `done` (`100% PASS ALL 4 AXES R1–R4`):** Toàn bộ `3/3` lỗi UI phát hiện ở Vòng 1 đã được vá dứt điểm và xác nhận lại trực quan bằng ảnh chụp mới trên cả Light & Dark.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Toàn bộ `28/28` ảnh thực địa Light/Dark trên 5 bề mặt Wave 3 (`A1..A5`) đã đạt `4/4` trục R1–R4 PASS (`UXR-BUG-G3-01..03` đã đóng, `overflowX = 0px`, `CLS = 0.0000`, `21/21` Avalonia Headless PASS).
- watch_out: Không còn lỗi tồn đọng (`P0 = P1 = P2 = P3 = 0`).
- next_inputs: `docs/qa/UX-REFLECTION-wave3-ga-2026-12-07.{md,docx,pdf}` bàn giao trực tiếp cho QA Lead (`Bước 4.4`) ký duyệt `GATE G3 — Work OS 3.0 GA`.

## Commit
- Hash: *(Chưa commit — chạy song song, Dispatcher điều phối sau khi fix)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
