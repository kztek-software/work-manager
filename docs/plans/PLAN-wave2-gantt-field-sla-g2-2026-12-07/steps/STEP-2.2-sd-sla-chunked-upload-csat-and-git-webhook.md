---
step: 2.2
plan: ../PLAN-MASTER.md
agent: senior-developer
status: todo
completed_at: null
deps: ["2.1"]
---

# STEP 2.2 — Backend Lõi `PLAN-08` (`SLA Calendar`, `Zalo ZNS PDF`, `CSAT` Tự `REOPEN`, `B2B`, `FAQ`, `Git PR Webhook`) & `Chunked Upload 1MB` (`PLAN-07`)

## Input nhận
- `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (Kiến trúc `SLA`, `Chunked Upload`, `Zalo ZNS`, `CSAT`, `B2B Portal`, `Git Webhook`).
- Handoff Payload từ Bước `2.1` (`senior-developer` — Prisma Client đã generate sẵn toàn bộ bảng Wave 2, KHÔNG cần chạy lại `prisma generate`).

## Nhiệm vụ
Xây dựng toàn bộ tầng Backend cho **`PLAN-08`** (`A5-FEAT-03`) và cổng tải phân mảnh **`Chunked Resumable Upload 1MB`** phục vụ **`PLAN-07`** (`A4-FEAT-03`):
1. **Động cơ `SLA` Theo `WorkingCalendar` Nghỉ Lễ VN (`src/lib/sla-calendar.ts` — `EC-04`, `BR-09`, `US-004`):**
   - Xây dựng module thuần hàm `src/lib/sla-calendar.ts` sử dụng `WorkingCalendar` (ca hành chính + ngày nghỉ lễ Việt Nam: Tết Dương lịch, Tết Nguyên Đán, Giỗ Tổ, 30/4, 1/5, 2/9...) tính chính xác `slaFirstResponseDueAt` & `slaResolutionDueAt`.
   - Đảm bảo phiếu gửi lúc `17:25 chiều Thứ Bảy` trước kỳ nghỉ lễ tính đúng hạn vào sáng ngày đi làm lại (`0` báo trễ oan), tự động `PAUSE` đồng hồ khi chờ khách phản hồi (`WAITING_CUSTOMER` — `BR-09`) và bắn sự kiện cảnh báo leo thang khi đạt `75% / 100%`.
2. **Giao thức `Chunked Resumable Upload 1MB` + `Idempotency-Key 72h` (`EC-01` — phục vụ `A4`):**
   - Xây dựng 3 endpoints `POST /api/uploads/sessions`, `PUT /api/uploads/sessions/[sessionId]/chunks/[chunkIndex]`, `HEAD /api/uploads/sessions/[sessionId]` & `POST /api/uploads/sessions/[sessionId]/complete` bọc `withApiAuth`.
   - Kiểm tra `Idempotency-Key` lưu vết `72h` chống nhân bản khi mạng đứt giữa chừng (đứt ở `60%`, nối lại tải tiếp từ chunk bị ngắt, kiểm tra SHA-256 & Magic Bytes trước khi hợp nhất).
3. **Biên Bản Nghiệm Thu PDF, `Zalo ZNS / MockZnsProvider` & Khảo Sát `CSAT 1–5 Sao` (`BR-08`, `BR-15`, `US-009`):**
   - Tự động kết xuất **Biên bản Nghiệm thu PDF** (nhúng thông tin phiếu, ảnh hiện trường GPS Watermark, chữ ký số SHA-256) và đẩy thông báo qua `Zalo ZNS / MockZnsProvider` (tuân thủ trần chống spam `≤ 1 tin / 15 phút` `BR-08` qua `TransactionalOutbox`).
   - Xây dựng API `POST /api/portal/tickets/[trackingCode]/csat` (kèm `magicToken` xác thực an toàn): khi khách chấm **`≤ 2 sao`** tự động chuyển `REOPENED` mở lại **cả `CustomerTicket` lẫn `Task` kỹ thuật ở mức `URGENT`** trong `< 2 giây` (`BR-15`); tự động đóng `CLOSED` sau `72h` không phản hồi.
4. **`B2B Organization Portal`, Kho `Public FAQ` & `GitHub/GitLab PR Webhook` (`US-011`):**
   - Xây dựng API `B2B Organization Portal` (cô lập nghiêm ngặt theo `organizationId`, cho phép khách doanh nghiệp xem toàn bộ phiếu của các trạm trực thuộc, `0%` rò rỉ `internalNotes` theo `BR-16`).
   - Xây dựng API kho tri thức công khai `GET /api/portal/faq` (chỉ trả bài viết `isPublicKb = true`).
   - Xây dựng `POST /api/webhooks/git/[provider]` (hỗ trợ `github` & `gitlab`) xác thực chữ ký `HMAC-SHA256` (`timingSafeEqual`, chế độ `Fail-Closed`), phân tích cú pháp `[Closes KZ-xxx]` / `[Fixes KZ-xxx]` trong PR merged để tự động chuyển Task sang `DONE` trong `< 3 giây`.
5. **Hợp đồng `OpenAPI 3.1.0`, Zero-Trust `withApiAuth` & `Vitest`:**
   - Cập nhật `src/contracts/*`, xuất lại `public/openapi.json` (`0-drift`), cập nhật `tests/api-auth-coverage.test.ts` và viết bộ `Vitest` đầy đủ cho `sla-calendar` xuyên nghỉ lễ VN, `Chunked Upload` đứt `60%` + `Idempotency-Key`, `CSAT ≤ 2 sao` tự `REOPEN`, cô lập `B2B Tenant`, và `Git PR Webhook HMAC`.

## Definition of Done
- [ ] `src/lib/sla-calendar.ts` tính đúng `SLA` xuyên T7/CN/Lễ VN (`EC-04`), `PAUSE` chờ khách (`BR-09`), cảnh báo `75%/100%`.
- [ ] `Chunked Resumable Upload 1MB` + `Idempotency-Key 72h` (`EC-01`) hoạt động chuẩn, chống nhân bản & kiểm tra Magic Bytes.
- [ ] Biên bản Nghiệm thu PDF + `Zalo ZNS / MockZnsProvider`, `CSAT ≤ 2 sao` tự `REOPEN` `< 2s` (`BR-15`), `B2B Portal` cô lập tenant, `Public FAQ`, và `Git PR Webhook HMAC` `< 3s` hoàn thiện.
- [ ] `tsc --noEmit = 0`, `npm run build = 0`, `Vitest` PASS 100%, `public/openapi.json` `0-drift`, `api-auth-coverage.test.ts` PASS 100%.
- [ ] Cập nhật `STEP-2.2` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `src/lib/sla-calendar.ts`, `src/lib/chunked-upload.ts`, `src/lib/acceptance-pdf.ts`, `src/lib/csat-reopen.ts`, `src/lib/git-webhook.ts`
- Các API routes trong `src/app/api/sla/*`, `src/app/api/uploads/sessions/*`, `src/app/api/portal/tickets/[trackingCode]/csat/*`, `src/app/api/portal/tickets/[trackingCode]/acceptance-pdf/*`, `src/app/api/portal/b2b/*`, `src/app/api/portal/faq/*`, `src/app/api/webhooks/git/[provider]/*`
- `src/contracts/*`, `public/openapi.json`, `tests/api-auth-coverage.test.ts`, `tests/wave2-plan08-and-upload.test.ts`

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
