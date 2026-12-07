---
step: 4.2
plan: ../PLAN-MASTER.md
agent: ux-ui-reflection
status: todo
completed_at: null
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
- [ ] Chụp và thẩm định đủ bộ ảnh thực tế Light / Dark / `Field Solar` trên `A1`, `A2`, `A3`, `A4` (Headless), `A5`.
- [ ] Đạt **`PASS 4/4` trục R1–R4** (tương phản WCAG AA `≥ 4.5:1` Light/Dark, `Field Solar 16.2:1`, `G008` không xén góc, `0px` tràn ngang, vùng chạm `≥ 44×44px`).
- [ ] Đóng sạch cổng kiểm thử tạm (`ACTIVE_TEST_PORTS = 0`), giữ `tsc = 0` & `npm run build = 0` nếu có vá `UXR-FIX-G2-*`.
- [ ] Xuất bản `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.{md,docx,pdf}` + cập nhật `STEP-4.2` (Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.md` (+ `.docx`, `.pdf`)
- Bộ ảnh chụp thực địa trong `docs/qa/images/wave2-g2-*`

## Quyết định quan trọng
*(Sẽ ghi nhận sau khi hoàn thành)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Sẽ cập nhật)*
- watch_out: *(Sẽ cập nhật)*
- next_inputs: *(Sẽ cập nhật)*

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
