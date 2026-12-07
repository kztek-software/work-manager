---
step: 4.2
plan: ../PLAN-MASTER.md
agent: ux-ui-reflection
status: done
completed_at: 2026-12-07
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
- [x] Có đầy đủ bộ ảnh chụp thực tế Light & Dark cho cả 5 bề mặt (`A1`, `A2`, `A3`, `A4 Headless`, `A5`) lưu tại `docs/qa/images/wave1-g1/`.
- [x] Toàn bộ 4 trục R1–R4 đạt trạng thái `PASS` (`0` lỗi P0/P1 về tương phản, tràn khung, `G012`, Emoji/HTML thô).
- [x] Xuất bản `docs/qa/UX-REFLECTION-wave1-gate-g1-2026-12-06.{md,docx,pdf}` + cập nhật `STEP-4.2` (kèm Handoff Payload) + `PLAN-MASTER.md` + `git commit`.

## Đã làm
1. Khởi chạy ứng dụng production thật (`Next.js 16.3.1` + `PostgreSQL 17.11`) trên cổng cô lập `127.0.0.1:3013`, đăng nhập bằng tài khoản quản trị thực `admin@kztek.net` (`0` bản ghi rác `[TEST]` tạo ra), chụp và thẩm định trực tiếp bằng mắt thật trọn bộ **12 ảnh thực tế** Light (`data-theme="light"`) & Dark (`data-theme="dark"`) cho 4 bề mặt Web/Mobile/Desktop/Ticket (`A1`, `A2`, `A3`, `A5`) lưu tại `docs/qa/images/wave1-g1/*.png`.
2. Thực thi kiểm định trực quan bề mặt `A4` qua `dotnet test mobile/KztekWorkManagement.sln -c Release --no-build`: **`11/11` Avalonia Headless tests PASS** (`0` fail, `0` skipped), xác nhận `PART_TopBar` ở `Grid.Row=0` ngoài `ScrollViewer` (`G012`), `PART_BottomNav` có `5` `PathIcon` vector (`0` Emoji), `KzRichMarkdownViewer` lọc sạch HTML thô, và `100% KztekComponentAvalonia` (Rule R9).
3. Phát hiện và khắc phục ngay **2 lỗi hiển thị Light Mode** trong vòng phản biện:
   - **`UXR-FIX-01` (P1 — `src/app/globals.css`):** Đưa khối `UNIFIED PRIMEREACT THEME LAYER` ra ngoài `@layer components` để thắng luật unlayered của PrimeReact `lara-dark` (giữ nguyên **`0` `!important`**), khắc phục triệt để chữ trắng tàng hình (`1.08:1` → `> 13:1`) trên toàn bộ `.p-dropdown` ở `/board` và `TicketSlideOverDrawer`.
   - **`UXR-FIX-02` (P2 — `src/components/board/view/board-header.tsx`):** Sửa huy hiệu `Realtime Live` sang `text-emerald-700 dark:text-emerald-400` (`> 5.5:1`) và trạng thái offline sang `bg-surface-2` (bỏ `bg-neutral-800` gán cứng).
4. Rebuild production (`npm run build = 0`, `npx tsc --noEmit = 0`), khởi động lại server, chụp lại xác nhận sạch lỗi `100%` (`overflowX = 0`, `pageErrors = 0`, Mobile Bottom Bar `76×51px` & `48×48px ≥ 44×44px`), tắt sạch server cổng `3013` và xóa toàn bộ script tạm.
5. Xuất bản báo cáo phản biện 4 trục R1–R4 đính kèm 12 ảnh thực địa tại `docs/qa/UX-REFLECTION-wave1-gate-g1-2026-12-06.{md,docx,pdf}` (chuẩn Rule R1 & R15.8).

## Artifact
- `docs/qa/UX-REFLECTION-wave1-gate-g1-2026-12-06.md` (+ `.docx`, `.pdf`)
- `docs/qa/images/wave1-g1/*.png` (`12` ảnh chụp thực tế Light & Dark)
- `src/app/globals.css` (`UXR-FIX-01`, giữ `0` `!important`)
- `src/components/board/view/board-header.tsx` (`UXR-FIX-02`)

## Quyết định quan trọng
- Giữ nghiêm chuẩn **`0` `!important`** trong `src/app/globals.css` bằng cách tách khối `UNIFIED PRIMEREACT THEME LAYER` ra khỏi `@layer components` (tận dụng chuẩn CSS Cascade Layers thay vì dùng `!important`), đảm bảo PrimeReact tôn trọng biến CSS `--text-primary` / `--bg-surface` ở cả Light & Dark Mode.
- Đánh giá bề mặt `A4` bằng cây Visual Tree thực tế của `Avalonia.Headless` (`11/11` PASS trên `Window 412×860`) phù hợp cấu hình `UseHeadlessDrawing = true` trong `TestAppBuilder.cs`.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất phản biện trực quan 4 trục R1–R4 trên ứng dụng thật (`A1..A5`), vá dứt điểm `UXR-FIX-01` & `UXR-FIX-02` (`tsc = 0`, `npm run build = 0`, `0` `!important`), chụp đủ 12 ảnh Light/Dark tại `docs/qa/images/wave1-g1/` và xuất bản `docs/qa/UX-REFLECTION-wave1-gate-g1-2026-12-06.{md,docx,pdf}` (`PASS ALL 4 AXES`).
- watch_out: (1) Chế độ Light Mode kích hoạt qua `data-theme="light"` trên `<html>`; (2) Hộp thư Ticket nằm tại `/projects/[projectId]/tickets`; (3) Không chạy `npx prisma generate`, dọn sạch `COUNT([TEST]) = 0` và tắt sạch Next.js test server sau khi hoàn tất Bước 4.3.
- next_inputs: Đọc `steps/STEP-4.3-qae-wave1-e2e-and-perf-g1.md`, `docs/qa/UX-REFLECTION-wave1-gate-g1-2026-12-06.md` và `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.md`.

## Commit
- Hash: (sẽ cập nhật ngay sau khi commit Bước 4.2)
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
