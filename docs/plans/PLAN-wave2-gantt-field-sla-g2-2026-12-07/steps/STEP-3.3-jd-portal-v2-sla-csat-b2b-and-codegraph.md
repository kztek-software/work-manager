---
step: 3.3
plan: ../PLAN-MASTER.md
agent: junior-developer
status: todo
completed_at: null
deps: ["2.1", "2.2"]
---

# STEP 3.3 — Giao Diện `PLAN-08` (`Portal v2 Visual SLA Stepper 5 Bước`, `CSAT 5 Sao`, `B2B Portal`, `Public FAQ`) & Cập Nhật `CODE-GRAPH` v3.0

## Input nhận
- `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (Kiến trúc UI `PLAN-08` & File Ownership Matrix).
- Handoff Payload từ Bước `2.2` (`SLA Calendar`, `Acceptance PDF`, `CSAT REOPEN`, `B2B Portal`, `Public FAQ` APIs).
- `src/app/portal/tickets/[trackingCode]/page.tsx` và `code-graph/CODE-GRAPH.md` v2.9.

## Nhiệm vụ
Triển khai trọn bộ giao diện & trải nghiệm cho **`PLAN-08`** (`A5-UI-03`, `A5-UX-03`) và đồng bộ `CODE-GRAPH` v3.0 (chạy song song `∥` Bước `3.1` & `3.2` theo File Ownership Matrix, đảm bảo **100% file UI `< 280 dòng/file`** và **`0` `!important`**):
1. **Nâng Cấp `/portal/tickets/[trackingCode]` — `Visual SLA Stepper 5 Bước` & Đồng Hồ `SLA` Kép (`A5-UI-03`):**
   - Nâng cấp dải trạng thái cũ thành **Thanh Tiến Trình 5 Nút Tròn Nối Liền Mạch** (`1. Đã tiếp nhận → 2. Đã phân công → 3. Đang xử lý → 4. Chờ nghiệm thu → 5. Hoàn tất`) hiển thị rõ mốc giờ thực tế từng bước.
   - Gắn 2 huy hiệu đồng hồ `SLA` (Phản hồi đầu tiên & Xử lý hoàn tất) dùng font `tabular-nums` với đủ 4 trạng thái màu ngữ nghĩa (`Xanh đúng hạn` • `Vàng < 25%` • `Lam ⏸ Tạm dừng chờ khách` • `Đỏ vi phạm`).
   - Bản sắc thương hiệu KZTEK (`#251C53` & `#D94814`), tương phản chuẩn WCAG AA Light & Dark, hiển thị gọn mượt trên `Zalo In-App WebView` (`360px–430px`, `0px` tràn ngang).
2. **Thẻ Biên Bản Nghiệm Thu PDF + Ảnh GPS & Khung Đánh Giá `5 Ngôi Sao CSAT` (`A5-UI-03`, `A5-UX-03` — `US-009`):**
   - Thiết kế thẻ xem & tải trực tiếp **Biên bản Nghiệm thu PDF** cùng bộ sưu tập **Ảnh hiện trường có GPS Watermark** (tuyệt đối không lộ `internalNotes` theo `BR-16`).
   - Xây dựng trải nghiệm **`Zero-Login Magic Tracking < 15 giây`**: khi khách mở từ liên kết `magicToken` của tin nhắn `Zalo ZNS`, cuộn thẳng tới khu vực Biên bản & khung chấm **5 Ngôi sao CSAT** cảm ứng lớn (`≥ 48px`):
     - Chạm `4–5 sao`: xác nhận nghiệm thu hoàn tất ngay trong `< 15 giây` kèm lời cảm ơn.
     - Chạm `1–2 sao`: tự động trượt mở ô góp ý ngắn *"Điểm nào chưa được khắc phục triệt để?"*, khi gửi kích hoạt ngay luồng `REOPENED` mở lại cả Ticket lẫn Task ở mức `URGENT` (`BR-15`).
3. **`B2B Organization Portal` (`/portal/b2b`) & Kho Tri Thức Công Khai `Public FAQ` (`/portal/faq`):**
   - Xây dựng trang `/portal/b2b` cho khách hàng doanh nghiệp theo dõi tập trung toàn bộ phiếu của các trạm trực thuộc (lọc theo trạng thái `SLA`, trạm, tìm kiếm nhanh, tải biên bản PDF, `0%` rò rỉ dữ liệu nội bộ).
   - Xây dựng trang `/portal/faq` tìm kiếm tức thì các bài hướng dẫn tự xử lý (`isPublicKb = true`) kèm mục lục phân nhóm rõ ràng.
4. **Cập Nhật `code-graph/CODE-GRAPH.md` v3.0 (+ `.docx`, `.pdf`) — Rule R3:**
   - Cập nhật sơ đồ module & danh mục file mới của toàn bộ Wave 2 (`PLAN-06`, `PLAN-07`, `PLAN-08`), xuất `.docx` & `.pdf` qua `scripts/md_to_docx_kztek.py`.

## Definition of Done
- [ ] `/portal/tickets/[trackingCode]`, `/portal/b2b`, `/portal/faq` hoàn thiện đầy đủ Light/Dark & Mobile `390×844` (`0px` tràn ngang, vùng chạm `≥ 44px`).
- [ ] `100%` tệp UI mới/sửa đạt `< 280 dòng/file`, `0` `!important`, `0%` lộ trường nội bộ `BR-16`.
- [ ] `code-graph/CODE-GRAPH.md` nâng cấp lên `v3.0` (+ `.docx`, `.pdf`).
- [ ] `tsc --noEmit = 0`, `npm run build = 0`, `Vitest` PASS 100%.
- [ ] Cập nhật `STEP-3.3` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `src/components/portal/visual-sla-stepper.tsx`, `src/components/portal/sla-dual-clock.tsx`, `src/components/portal/acceptance-pdf-card.tsx`, `src/components/portal/csat-rating-card.tsx`
- `src/app/portal/tickets/[trackingCode]/page.tsx`
- `src/app/portal/b2b/page.tsx` & `src/components/portal/b2b-tickets-table.tsx`
- `src/app/portal/faq/page.tsx` & `src/components/portal/public-faq-browser.tsx`
- `code-graph/CODE-GRAPH.md` v3.0 (+ `.docx`, `.pdf`)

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
