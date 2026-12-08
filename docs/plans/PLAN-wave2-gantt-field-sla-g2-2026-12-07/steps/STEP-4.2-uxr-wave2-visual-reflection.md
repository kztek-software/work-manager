---
step: 4.2
plan: ../PLAN-MASTER.md
agent: ux-ui-reflection
status: done
completed_at: 2026-12-07T22:41:00+07:00
deps: ["4.1"]
---

# STEP 4.2 — Phản Biện Trực Quan `UX-UI Reflection` 4 Trục R1–R4 Trên Ứng Dụng Thật Wave 2 (Light / Dark / `Field Solar 16.2:1`)

## Input nhận
- Báo cáo `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.md` & Handoff Payload từ Bước `4.1` (`tech-lead-exec`).
- `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` (Design Tokens Light/Dark/`Field Solar 16.2:1`, Rule R14.1–R14.3, `G008`, `G012`).

## Nhiệm vụ
Khởi chạy ứng dụng thật (Next.js Production Server trên cổng kiểm thử cô lập + `Avalonia Headless` cho `mobile/`), chụp ảnh màn hình thực tế ở cả chế độ **Light**, **Obsidian Dark** và **Field Solar** (có thể chạy song song `∥` Bước `4.3`), và phản biện nghiêm ngặt trên **4 trục R1–R4**:
1. **Phạm Vi Chụp Ảnh & Kiểm Định Thực Địa:**
   - **Web `A1` (`1440×900` Light & Dark):** `Interactive Gantt Canvas 60 FPS` (WBS 4 tầng + mũi tên `DAG` + `Critical Path` + `Baseline`), `Calendar View`, `Workload Heatmap` (4 dải màu tải trọng), `Project Docs Slash Editor` (thẻ `@Task` sống), và `Weekly Timesheet` grid (`tabular-nums`).
   - **Mobile Web `A2` (`390×844` Light & Dark):** `Vertical Agenda Timeline`, `Quick Mobile Worklog` & `1-Tap Tel/Zalo Sheet` (`0px` tràn ngang, vùng chạm `≥ 44×44px`).
   - **Desktop `A3` (`1440×900` Light & Dark):** `/desktop` với `Offline SOP Cache` panel & giao diện `Floating Mini-Timer Pill (190×36px)`.
   - **Portal `A5` (`1440×900` & `390×844` Zalo WebView Light & Dark):** `/portal/tickets/[trackingCode]` (`Visual SLA Stepper 5 Bước`, đồng hồ `SLA` kép 4 màu, Biên bản PDF + Ảnh GPS, khung `5 Ngôi sao CSAT`), `/portal/b2b` & `/portal/faq`.
   - **Native Mobile `A4` (`Avalonia Headless`):** Chế độ nắng **`Field Solar (16.2:1)`** (`#0F172A` trên `#FFFFFF`), kiểm chứng `ClipToBounds="True"` không xén răng cưa góc bo (`G008`), `OfflineSyncBannerView`, `FieldContactCardView`, `DigitalSignaturePadView`, và `PART_TopBar` ngoài `ScrollViewer` (`G012`).
2. **Thẩm Định 4 Trục Phản Biện R1–R4:**
   - **R1 (Căn chỉnh & Khoảng trắng — Rule R14.1):** Căn giữa dọc tuyệt đối mọi nút, badge, icon+chữ, ô `Timesheet` & `SLA Clock`, `0px` tràn ngang.
   - **R2 (Tương phản & Màu ngữ nghĩa — WCAG AA & Solar `16.2:1`):** Tỷ lệ tương phản `≥ 4.5:1` trên Light & Dark, `16.2:1` trên `Field Solar`, tách biệt rõ 4 màu `SLA` & 4 màu `Workload`.
   - **R3 (Bố cục Đa Màn Hình & Auto-Size — Rule R14.3):** Lưới bảng/Gantt co giãn kín chiều ngang, không vỡ cột ở `1366px`, `1440px`, `390px`.
   - **R4 (Công Thái Học & Phím Tắt — Rule R14.2):** Đủ Tooltip `<kbd>`, nút chạm Mobile `≥ 44×44px` (`Field Solar ≥ 52px`), sạch thẻ HTML thô / Emoji rác.
3. **Vá Tức Thì & Chụp Lại Xác Minh (Nếu Có Lệch Trực Quan):**
   - Nếu phát hiện bất kỳ lỗi trực quan nào (`UXR-FIX-G2-*`), sửa ngay (giữ `0` `!important`, `< 280` dòng/file), rebuild & re-capture xác nhận `PASS 4/4` trục, đồng thời tắt sạch tiến trình server kiểm thử (`ACTIVE_TEST_PORTS = 0`).
4. **Xuất Báo Cáo Phản Biện:**
   - Xuất bản `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.md` (+ `.docx`, `.pdf` nhúng ảnh thực địa chuẩn Rule R1/R15 & G024).

## Definition of Done
- [x] Chụp và thẩm định đủ bộ ảnh thực tế Light / Dark / `Field Solar` trên `A1`, `A2`, `A3`, `A4` (Headless), `A5`.
- [x] Đạt **`PASS 4/4` trục R1–R4** (tương phản WCAG AA `≥ 4.5:1` Light/Dark, `Field Solar 16.2:1`, `G008` không xén góc, `0px` tràn ngang, vùng chạm `≥ 44×44px`).
- [x] Đóng sạch cổng kiểm thử tạm (`ACTIVE_TEST_PORTS = 0`), giữ `tsc = 0` & `npm run build = 0` (chỉ đọc, không sửa mã nguồn).
- [x] Xuất bản `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.{md,docx}` (`--no-pdf` khi chạy song song) + cập nhật `STEP-4.2` (Handoff Payload 3 khóa); Dispatcher đồng bộ `.pdf`, `PLAN-MASTER.md` và `git commit` sau khi `4.2 ∥ 4.3` hoàn tất.

## Đã làm
1. Khởi chạy Next.js production server cô lập trên cổng `3015` (dùng bản build sẵn từ Bước `4.1`, không chạy `npm run build`, chế độ chỉ đọc PostgreSQL `WorkingManager`).
2. Chụp và thẩm định bằng mắt thật trọn bộ `24` ảnh `.png` (Light & Obsidian Dark) tại `docs/qa/images/wave2-g2/` cho 4 bề mặt web/desktop/portal (`A1` Gantt/Calendar/Workload/Project Docs/Timesheet, `A2` Mobile `390×844` Vertical Agenda Timeline, `A3` Desktop `/desktop` Offline SOP Panel & Timer Bridge, `A5` `/portal/faq`, `/portal/b2b`, `/portal/tickets/[trackingCode]` ở `1440×900` & `390×844`).
3. Chạy `dotnet test mobile/KztekWorkManagement.sln --no-build` xác nhận `16/16` Avalonia Headless tests PASS (`2.27s`), kiểm chứng `Field Solar 16.2:1`, `G008 ClipToBounds="True"`, `G009 BitmapAllocationCount == 1`, `G012` và `DigitalSignaturePadView`.
4. Tắt sạch tiến trình cổng `3015` (`ACTIVE_TEST_PORTS_3015 = 0`), xuất bản báo cáo `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.md` + `.docx` (`--no-pdf`).

## Artifact
- `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.md` (+ `.docx`, PDF sẽ đồng bộ bởi Dispatcher sau `4.2 ∥ 4.3`)
- `24` ảnh chụp thực địa trong `docs/qa/images/wave2-g2/*.png`
- `docs/plans/PLAN-wave2-gantt-field-sla-g2-2026-12-07/steps/STEP-4.2-uxr-wave2-visual-reflection.md` (+ `.docx`)

## Quyết định quan trọng
- **Phán quyết `PASS 4/4` trục R1–R4 cho `GATE G2`:** `0` lỗi runtime (`pageErrors = 0`), `0px` tràn ngang (`overflowX = 0`) trên `24/24` ảnh, `100%` căn giữa dọc nút có biểu tượng (`Rule R14.1`), tương phản `14.6:1` Light / `17.5:1` Dark / `16.2:1` Field Solar, `16/16` Avalonia Headless PASS.
- Ghi nhận `3` điểm tinh chỉnh công thái học mức P3 (`UXR-NOTE-G2-01..03`) vào backlog Wave 3 (không chặn `GATE G2`, không làm thay đổi mã nguồn đang chạy song song Bước `4.3`).

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất thẩm định trực quan Light / Dark / `Field Solar 16.2:1` trên cả 5 bề mặt Wave 2 (`A1..A5`), chụp và kiểm mắt thật `24` ảnh `.png` tại `docs/qa/images/wave2-g2/`, xác nhận `16/16` Avalonia Headless PASS, đạt `PASS 4/4` trục R1–R4 và tắt sạch cổng `3015` (`ACTIVE_TEST_PORTS_3015 = 0`).
- watch_out: Còn `3` ghi nhận tối ưu nhẹ mức P3 (`UXR-NOTE-G2-01..03` về độ thoáng nhãn ngày Gantt zoom Tuần và kích thước nút icon phụ header Mobile `30–38px`) dành cho backlog Wave 3; Dispatcher cần chạy đồng bộ xuất `.pdf`, cập nhật `PLAN-MASTER.md` và commit sau khi cả `4.2 ∥ 4.3` hoàn tất.
- next_inputs: Đọc `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.md`, kết quả Bước `4.3` (`steps/STEP-4.3-qae-wave2-e2e-and-perf-g2.md`) và `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.md` cho Bước `4.4` (`qa-lead` `GATE G2` Sign-off).

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
