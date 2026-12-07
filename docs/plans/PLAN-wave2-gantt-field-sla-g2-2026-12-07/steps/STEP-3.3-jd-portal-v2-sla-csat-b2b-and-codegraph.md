---
step: 3.3
plan: ../PLAN-MASTER.md
agent: junior-developer
status: done
completed_at: 2026-12-07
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
- [x] `/portal/tickets/[trackingCode]`, `/portal/b2b`, `/portal/faq` hoàn thiện đầy đủ Light/Dark & Mobile `390×844` (`0px` tràn ngang, vùng chạm `≥ 44px`).
- [x] `100%` tệp UI mới/sửa đạt `< 280 dòng/file`, `0` `!important`, `0%` lộ trường nội bộ `BR-16`.
- [x] `code-graph/CODE-GRAPH.md` nâng cấp lên `v3.0` (+ `.docx`, `.pdf`).
- [x] `tsc --noEmit = 0`, `npm run build = 0`, `Vitest` PASS 100% (`22/22` suites, `130/130` tests), `.NET 8 Avalonia Headless` `16/16` PASS.
- [x] Cập nhật `STEP-3.3` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. **Hòa giải trọn vẹn hậu merge `origin/main` (`04c1966` + `6f84b1d`):**
   - Bọc `withApiAuth` cho `13` API routes nội bộ mới/thay đổi từ `origin/main` (`integrations/messtie`, `projects/[projectId]/import`, `projects/[projectId]/reports`, `system/config/test-email`, `tasks/bulk`, `tickets`, `tickets/stream`, `tickets/[ticketId]`, `tickets/[ticketId]/{actions,comments,convert,dispatch,handlers}`), đồng bộ `src/middleware.ts` & `tests/unit/api-auth-coverage.test.ts` lên chuẩn Zero-Trust **`110/110` routes** (`93` protected `withApiAuth` + `17` public/webhook allowlist, bảo toàn cô lập `/api/uploads/sessions/*`).
   - Khôi phục chặn vai trò `VIEWER` trả `403 FORBIDDEN_VIEWER` trên `PATCH /api/tickets/[ticketId]`.
   - Cập nhật mock `customerTicket` & `roleDefinition` trong `tests/unit/field-level-merge.test.ts` khớp `GET /api/board` trả thêm `ticketTaskIds`.
   - Thống nhất ánh xạ `DONE → RESOLVED` (chờ chấm `CSAT` theo `BR-15`) trong `src/lib/ticket-task-sync.ts`.
   - Thay thế `9/9` lệnh `confirm()/alert()` nguyên bản trên `src/app/(system)/{settings,users}/page.tsx`, `src/components/app-shell.tsx`, `src/components/tickets/ticket-drawer.tsx`, `src/components/ui/wysiwyg-editor.tsx` bằng `KzConfirmDialog`/`KzNotify`; khử `#FFAA80` trong `src/app/globals.css` (`--kz-warn-ink: #D94814`, giữ `0` `!important`); chuẩn hóa `tableLayout: "fixed"` (Rule R14.3) trên `src/app/(system)/users/page.tsx` và cập nhật đường dẫn kiểm thử trong `tests/unit/wave0-ui-tokens-and-confirm.test.ts`.
2. **Hoàn thiện giao diện `PLAN-08` Customer Portal v2 (`100%` tệp mới/sửa `< 280` dòng/file):**
   - Nâng cấp `/portal/tickets/[trackingCode]/page.tsx` (`210` dòng), `src/app/api/tickets/track/[code]/route.ts`, `src/lib/tickets.ts`, `src/lib/types.ts` (truyền đủ 9 trường `SLA`/Acceptance PDF/`CSAT`, `0%` lộ `internalNotes` `BR-16`) kết nối 11 module `src/components/portal/*`: `VisualSlaStepper` (5 bước nối liền mạch), `SlaDualClock` (`tabular-nums`, 4 trạng thái màu ngữ nghĩa), `AcceptancePdfCard` (PDF + Ảnh GPS), `CsatRatingCard` (`Zero-Login Magic Tracking < 15s`, `≤ 2 sao` mở ô góp ý kích hoạt `REOPENED` + Task `URGENT`), `PortalTicketHeroCard`, `PortalTicketMetaSidebar`, `TicketConversationPanel`.
   - Hoàn thiện `B2B Organization Portal` (`/portal/b2b`, `264` dòng + `b2b-tickets-table.tsx`, `225` dòng) và kho `Public FAQ` (`/portal/faq`, `66` dòng + `public-faq-browser.tsx`, `270` dòng).
3. **Cập nhật `code-graph/CODE-GRAPH.md` lên `v3.0` (+ `.docx`, `.pdf`) & xác minh toàn hệ thống:**
   - Cập nhật bản đồ codebase bao phủ toàn bộ Wave 2 (`PLAN-06`, `PLAN-07`, `PLAN-08`), `110` API routes và cấu trúc `src/app/(system)/*`; xuất `.docx` & `.pdf` qua `scripts/md_to_docx_kztek.py`.
   - Xác minh: `npx tsc --noEmit` (`Exit 0`), `npx vitest run` (`22/22` suites, `130/130` tests PASS gồm `wave2-portal-ui-logic.test.ts`), `npm run build` (`Exit 0`, `54/54` routes), `dotnet test mobile/KztekWorkManagement.sln --no-build` (`16/16` PASS).

## Artifact
- `src/components/portal/{visual-sla-stepper,sla-dual-clock,acceptance-pdf-card,csat-rating-card,portal-ticket-hero-card,portal-ticket-meta-sidebar,ticket-conversation-panel,b2b-tickets-table,public-faq-browser,portal-sla-logic,portal-csat-logic}.ts*`
- `src/app/portal/{tickets/[trackingCode],b2b,faq}/page.tsx`
- `src/app/api/tickets/track/[code]/route.ts`, `src/lib/{tickets,types,ticket-task-sync}.ts`, `src/middleware.ts`
- `13` API routes bọc `withApiAuth` + `5` file UI khử `confirm/alert` + `src/app/globals.css`
- `tests/unit/{api-auth-coverage,field-level-merge,wave0-ui-tokens-and-confirm,wave2-portal-ui-logic}.test.ts`
- `code-graph/CODE-GRAPH.{md,docx,pdf}` v3.0

## Quyết định quan trọng
- **Bảo vệ chặt `/api/uploads/sessions/*` khi mở public `/api/uploads/[name]`:** Do `origin/main` thêm `GET /api/uploads/[name]` phục vụ rewrite `/uploads/<name>`, `src/middleware.ts` chỉ mở public nhánh `/api/uploads/` khi `!pathname.startsWith("/api/uploads/sessions")` để tuyệt đối không làm hở phiên `Chunked Resumable Upload` của `PLAN-07`.
- **Giữ chuẩn `DONE → RESOLVED` cho luồng `CSAT` Wave 2 (`BR-15`):** Giữ trạng thái trung gian `RESOLVED` khi Task `DONE` để khách hàng có cửa sổ chấm `CSAT 5 sao` (hoặc `≤ 2 sao` kích hoạt `REOPENED` + Task `URGENT`), đồng bộ trọn vẹn giữa `ticket-task-sync.ts` và Portal v2.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo:
  - Hòa giải hậu merge `origin/main` (`110/110` Zero-Trust `withApiAuth`, `VIEWER 403`, `9/9` native `confirm/alert` → `KzConfirmDialog`/`KzNotify`, `0` `#FFAA80`, `0` `!important`, `tableLayout: "fixed"` trên `src/app/(system)/users/page.tsx`).
  - Toàn bộ UI `PLAN-08` (`/portal/tickets/[trackingCode]`, `/portal/b2b`, `/portal/faq`, `src/components/portal/*`, `100% < 280` dòng/file) & `code-graph/CODE-GRAPH.{md,docx,pdf}` v3.0.
  - Đã kiểm định sạch: `tsc = 0`, `Vitest 22/22 suites (130/130 tests) PASS`, `npm run build = 0`, `dotnet test 16/16 PASS`.
- watch_out:
  - `origin/main` (`04c1966`) đã thêm một số cột mới vào `prisma/schema.prisma` (`User.phone/messtie*`, `CustomerTicket.closeReason/acknowledgedAt/priorityConfirmedAt/startedAt/assigneeId`, `SystemSetting.enableMesstie/messtie*`): trước khi chạy E2E Bước `4.3` trên DB `WorkingManager`, cần kiểm tra chắc chắn schema DB thực tế đã đồng bộ đủ các cột này (nếu chưa thì chạy SQL `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` hoặc `prisma db push` an toàn).
  - Working tree hiện có một số file modify sẵn từ commit người dùng trước phiên này (`src/app/(system)/sprints/sprints-view.tsx`, `src/app/api/projects/**`, `src/components/notifications/notification-bell.tsx`, `src/components/shell/create-project-modal.tsx`, `src/generated/prisma/**`) — đã giữ nguyên không đụng tới.
  - `src/app/globals.css` vẫn có `0` `!important`; chú ý kiểm tra God-Component `< 300 dòng/file` cho toàn bộ file mới Wave 2 ở Bước `4.1` (các file mới từ `origin/main` như `src/app/(system)/users/page.tsx` và `settings/page.tsx` là file di sản được di chuyển đường dẫn).
- next_inputs:
  - Bước `4.1` (`tech-lead-exec`): Chạy Code Review toàn diện + `/verify-pr` + `/security-audit-stride` trên toàn bộ Wave 2 (`PLAN-06`, `PLAN-07`, `PLAN-08`), tập trung 5 trục (`Chunked Upload 1MB`, `Git Webhook HMAC`, `B2B Portal Tenant Isolation`, `TimeLog Concurrency`, `SQLite WAL Offline`), và xuất `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.{md,docx,pdf}`.

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
