---
step: 4.2
plan: ../PLAN-MASTER.md
agent: ux-ui-reflection
status: todo
completed_at: null
deps: [4.1]
---

# STEP 4.2 — Phản Biện Trực Quan 4 Trục R1–R4 (`UX-UI Reflection`) Trên 5 Bề Mặt Wave 3 (`Light / Dark / Field Solar`, Cổng `:3017`) (`∥ 4.3`)

## Input nhận
- Handoff Payload từ `STEP-4.1` (bản build đã qua `/verify-pr` & `OWASP ASVS L2 / STRIDE`).
- `docs/design/DESIGN-ui-ux-audit-and-blueprint-2026-12-03.md` & `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.md`.
- Lưu ý tách cổng chạy song song: **Bước `4.2` dùng duy nhất cổng `:3017`** (tuyệt đối không dùng `:3018` của Bước `4.3`), tắt sạch tiến trình máy chủ sau khi chụp ảnh xong.

## Nhiệm vụ
Chạy ứng dụng thật ở chế độ production build trên cổng **`:3017`** (chạy song song `∥` với Bước `4.3`), chụp screenshot thực tế trên đầy đủ **5 bề mặt Wave 3** ở cả **Light Mode**, **Obsidian Dark Mode** và **Field Solar Mode (Avalonia Headless)**, rồi phản biện trực quan nghiêm ngặt theo **4 trục R1–R4**:
1. **Chụp ảnh thực địa đa bề mặt (`Light / Dark / Solar`):**
   - **`A1` Web:** `Sovereign Shield Badge` + `AiPreviewDiffCard`, `Ctrl+K` NLP `Filter Chips`, `/automations` (`Visual Automation Builder` + `12` mẫu), `/portfolio` (`Executive Portfolio 100+` & `Company OKRs`), hộp thoại phím tắt (`?`).
   - **`A2` Mobile Web (`390 × 844`):** `Mobile Executive Digest` (kiểm tra `0px` tràn ngang, vùng chạm `≥ 44×44px`).
   - **`A3` Desktop (`/desktop`):** bố cục `Portfolio` 4K & giao diện `Quick-Capture / Screen-Clipping Annotator` preview.
   - **`A4` Native Mobile Avalonia (`Headless`):** `AiVoiceSheetView`, `MobilePortfolioView`, `QrServerOnboardingView` ở Light / Dark / `Field Solar (16.2:1)` (`G008` `ClipToBounds="True"`, căn giữa R14).
   - **`A5` Customer Portal (`/portal`) & `/mobile` QR Hub:** `AI Smart Deflection Bar` (kiểm chứng `CLS = 0.00`, không che nút gửi), thẻ `AI Triage` trong `TicketDrawer`, và trang `/mobile` QR Hub.
2. **Đánh giá 4 trục phản biện (`R1–R4`):**
   - **R1 — Đọc & Tương phản (WCAG AA `≥ 4.5:1`, Field Solar `16.2:1`):** không chữ chìm, không tràn chữ, không màu cứng phá theme.
   - **R2 — Căn lề, Không gian & Bố cục Responsive (`0px` tràn ngang):** kiểm tra `Auto-Size *` R14.3, `CLS = 0.00` trên `/portal`, xác nhận `UXR-NOTE-G2-01..03` đã đóng.
   - **R3 — Công thái học & Phản hồi Trạng thái (`Human-in-the-Loop`, `Enter/Esc`, `HotKeys`):** rõ ràng, không cản trở thao tác.
   - **R4 — Nhất quán Thương hiệu KZTEK (`#251C53` & `#D94814`, Rule R9):** đồng bộ ngôn ngữ thiết kế trên cả 5 bề mặt.
3. **Xuất báo cáo & Dọn dẹp:**
   - Xuất `docs/qa/UX-REFLECTION-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}` (nhúng ảnh thực tế theo chuẩn Rule R1 & G024).
   - Xác nhận tắt sạch tiến trình trên cổng `:3017` (`PORT_3017_ACTIVE = 0`).

## Definition of Done
- [ ] Chụp đủ bộ screenshot Light / Dark / Field Solar phủ trọn 5 bề mặt Wave 3 (`A1..A5`).
- [ ] Đạt **`4/4` trục R1–R4 PASS** (hoặc lập danh sách lỗi P0/P1 rõ ràng nếu phát hiện lỗi chặn).
- [ ] Xác nhận đóng `UXR-NOTE-G2-01..03`, `0px` tràn ngang, `CLS = 0.00`, `PORT_3017_ACTIVE = 0`.
- [ ] Xuất bản `docs/qa/UX-REFLECTION-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}`.
- [ ] Cập nhật `STEP-4.2` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `docs/qa/UX-REFLECTION-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}`
- `docs/qa/screenshots/wave3-gate-g3/*`

## Quyết định quan trọng
*(Chờ ghi nhận khi thực thi)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Điền sau khi hoàn tất Bước 4.2)*
- watch_out: *(Điền sau khi hoàn tất Bước 4.2)*
- next_inputs: *(Điền sau khi hoàn tất Bước 4.2)*

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
