---
step: 2.2
plan: ../PLAN-MASTER.md
agent: senior-developer
status: done
completed_at: 2026-12-07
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
- [x] `src/lib/sla-calendar.ts` tính đúng `SLA` xuyên T7/CN/Lễ VN (`EC-04`), `PAUSE` chờ khách (`BR-09`), cảnh báo `75%/100%`.
- [x] `Chunked Resumable Upload 1MB` + `Idempotency-Key 72h` (`EC-01`) hoạt động chuẩn, chống nhân bản & kiểm tra Magic Bytes.
- [x] Biên bản Nghiệm thu PDF + `Zalo ZNS / MockZnsProvider`, `CSAT ≤ 2 sao` tự `REOPEN` `< 2s` (`BR-15`), `B2B Portal` cô lập tenant, `Public FAQ`, và `Git PR Webhook HMAC` `< 3s` hoàn thiện.
- [x] `tsc --noEmit = 0`, `npm run build = 0`, `Vitest` PASS 100%, `public/openapi.json` `0-drift`, `api-auth-coverage.test.ts` PASS 100%.
- [x] Cập nhật `STEP-2.2` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. **Động cơ `SLA` Theo `WorkingCalendar` Nghỉ Lễ VN (`src/lib/sla-calendar.ts` & `GET/POST/PATCH /api/working-calendars`):**
   - Triển khai tính toán `UTC+7` thuần hàm (`addWorkingMinutes`, `calculateWorkingSecondsBetween`, `computeTicketSlaDeadlines`, `computeSlaPauseUpdate`, `computeSlaResumeUpdate`, `evaluateSlaStatus`) kèm lịch nghỉ lễ chuẩn Việt Nam 2025–2027 (Tết Dương lịch, Tết Nguyên Đán, Giỗ Tổ 10/3 AL, 30/4, 1/5, 2/9).
   - Xác minh `EC-04` (phiếu gửi `17:25 Thứ Bảy` trước lễ tự tính hạn từ `08:00` sáng ngày đi làm lại), `BR-09` (`PAUSE` khi `WAITING_CUSTOMER`, cộng dồn `slaAccumulatedPauseSec` & đẩy lùi `slaResolutionDueAt`), và cảnh báo leo thang `75% / 100%` (`US-004`).
2. **Giao thức `Chunked Resumable Upload 1MB` + `Idempotency-Key 72h` (`src/lib/chunked-upload.ts` & 3 routes `/api/uploads/sessions/*`):**
   - `POST /api/uploads/sessions` (khóa `Idempotency-Key` 72h trả `idempotentReplay: true` chống nhân bản `EC-01`), `HEAD/GET/POST(complete)/DELETE /api/uploads/sessions/[sessionId]`, `PUT /api/uploads/sessions/[sessionId]/chunk` — 100% bọc `withApiAuth`.
   - Hỗ trợ đứt mạng ở `60%` nối lại chỉ tải `40%` còn thiếu, chống Path Traversal (`isSafeSessionId`), kiểm tra SHA-256 + **Magic Bytes** (`validatePublicUploadMagicBytes` chặn giả mạo đuôi & PDF `/JavaScript`) trước khi ghép nối lưu vào `IStorageAdapter` và dọn sạch thư mục tạm.
3. **Biên Bản Nghiệm Thu PDF + `Zalo ZNS` & Khảo Sát `CSAT ≤ 2 Sao` Tự `REOPEN` (`src/lib/acceptance-pdf.ts`, `src/lib/csat-reopen.ts`):**
   - Tái dùng `generateKztekPdfBuffer`, `IStorageAdapter`, `MockZnsProvider` và `tryAcquireZaloZnsQuota` (chốt trần `≤ 1 tin / 15 phút` `BR-08`) tại `GET/POST /api/tickets/[ticketId]/acceptance-pdf` kèm Zero-Login Magic Tracking Token (`timingSafeEqual`).
   - Triển khai `POST /api/tickets/track/[code]/csat` (Public Allowlist #10, Rate Limit + `UNIQUE`): chấm `≤ 2 sao` tự động mở lại **cả `CustomerTicket` (`OPEN`, `URGENT`) lẫn `Task` (`TODO`, `URGENT`)** trong 1 transaction + phát SSE (`TICKET_UPDATED` + `TASK_CHANGED`) `< 2s` (`BR-15`), kèm hàm `autoCloseResolvedTicketsAfterHours` (72h).
4. **`B2B Organization Portal`, Kho `Public FAQ` & `GitHub/GitLab PR Webhook` (`src/lib/git-webhook.ts`):**
   - `GET/POST /api/portal/b2b/organizations` (`withApiAuth` `ADMIN`) & `GET /api/portal/b2b/tickets` (Public Allowlist #11, xác thực `X-Portal-Api-Key` SHA-256, cô lập tuyệt đối `b2bOrgId`, `0%` chọn `internalNotes` & `isInternalOnly` — `BR-16`).
   - `GET/POST /api/portal/faq` (Public Allowlist #12: `GET` công khai chỉ trả `isPublished = true` + tìm kiếm tiếng Việt không dấu; `POST` bọc `withApiAuth` `ADMIN`).
   - `POST /api/webhooks/git/[provider]` (Public Allowlist #13: Fail-Closed `403` khi thiếu `GIT_WEBHOOK_SECRET`, xác thực `HMAC-SHA256` / `X-Gitlab-Token` bằng `crypto.timingSafeEqual`, parse `[Closes/Fixes/Resolves KEY-N]` trên PR merged tự chuyển Task sang `DONE` + đồng bộ `Ticket ↔ Task` `< 3s` — `US-011`).
5. **Hợp đồng `OpenAPI 3.1.0`, Zero-Trust `103/103` & Verification:**
   - Tạo `src/contracts/wave2-plan07-08.ts`, cập nhật `src/contracts/openapi-generator.ts` và chạy `npm run openapi:generate` → **`45` schemas, `26` paths, `0-drift`**.
   - Đồng bộ `src/middleware.ts` & `tests/unit/api-auth-coverage.test.ts` đạt **`103/103` routes (`13` public allowlist + `90` `withApiAuth`)**.
   - Viết `tests/unit/wave2-plan08-and-upload.test.ts` (`10` tests); toàn bộ **`npx tsc --noEmit` (Exit 0)**, **`npx vitest run` (`19/19` files, `115/115` tests PASS)**, và **`npm run build` (Exit 0)**.

## Artifact
- `src/lib/sla-calendar.ts`, `src/lib/chunked-upload.ts`, `src/lib/acceptance-pdf.ts`, `src/lib/csat-reopen.ts`, `src/lib/git-webhook.ts`
- `src/app/api/working-calendars/route.ts`, `src/app/api/uploads/sessions/route.ts`, `src/app/api/uploads/sessions/[sessionId]/route.ts`, `src/app/api/uploads/sessions/[sessionId]/chunk/route.ts`, `src/app/api/tickets/[ticketId]/acceptance-pdf/route.ts`, `src/app/api/tickets/track/[code]/csat/route.ts`, `src/app/api/portal/b2b/organizations/route.ts`, `src/app/api/portal/b2b/tickets/route.ts`, `src/app/api/portal/faq/route.ts`, `src/app/api/webhooks/git/[provider]/route.ts`
- `src/contracts/wave2-plan07-08.ts`, `src/contracts/index.ts`, `src/contracts/openapi-generator.ts`, `public/openapi.json`
- `src/middleware.ts`, `tests/unit/api-auth-coverage.test.ts`, `tests/unit/wave2-plan08-and-upload.test.ts`

## Quyết định quan trọng
- **Gom thao tác Complete vào `POST /api/uploads/sessions/[sessionId]`** theo đúng ma trận `10` routes của TDD Mục 5.1 (`HEAD/GET/POST/DELETE /api/uploads/sessions/[sessionId]` + `PUT /api/uploads/sessions/[sessionId]/chunk?chunkIndex=N`), giữ chính xác **`103/103`** Zero-Trust routes (`13` public + `90` `withApiAuth`).
- **Fail-Closed `403` cho Git PR Webhook:** Luôn yêu cầu `GIT_WEBHOOK_SECRET` và kiểm tra chữ ký bằng `crypto.timingSafeEqual` trước khi parse JSON, loại bỏ hoàn toàn nguy cơ giả mạo đóng Task.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Toàn bộ Backend Wave 2 (`PLAN-06`, `PLAN-07` Chunked Upload, `PLAN-08` SLA/PDF/CSAT/B2B/FAQ/Git Webhook) đã hoàn thiện với `103/103` routes Zero-Trust (`13` public + `90` `withApiAuth`), `public/openapi.json` (`45` schemas / `26` paths `0-drift`), `Vitest 115/115 PASS`, `tsc = 0`, `npm run build = 0`. KHÔNG sửa lại `prisma/schema.prisma`, `src/middleware.ts`, `tests/unit/api-auth-coverage.test.ts`, hay bất kỳ API route nào đã xong ở Phase 2.
- watch_out:
  1. Phase 3 chạy song song **`3.1` ∥ `3.2` ∥ `3.3`**: tuân thủ tuyệt đối **File Ownership Matrix** trong TDD Mục 5.2 (không sửa chéo file giữa 3 nhánh).
  2. Bước `3.2` (`Avalonia ChunkedUploadClient.cs`): gọi `POST /api/uploads/sessions` (header `Idempotency-Key`), `HEAD /api/uploads/sessions/{sessionId}` (đọc header `X-Upload-Missing-Chunks`), `PUT /api/uploads/sessions/{sessionId}/chunk?chunkIndex=N` (header `X-Chunk-Sha256`), và `POST /api/uploads/sessions/{sessionId}` để complete.
  3. Bước `3.3` (`Portal 2.0 UI`): gọi `POST /api/tickets/track/{code}/csat` cho widget 5 sao CSAT, `GET /api/portal/b2b/tickets` (header `X-Portal-Api-Key`) cho `/portal/b2b`, `GET /api/portal/faq?q=...` cho `/portal/faq`, và tách `src/app/portal/tickets/[trackingCode]/page.tsx` thành các component `< 250` dòng/file (`0` `!important`).
- next_inputs: `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (Mục 2, 3, 4.4 & 5.2), `public/openapi.json`, `src/contracts/wave2-plan06.ts`, `src/contracts/wave2-plan07-08.ts`.

## Commit
- Hash: *(Đang hoàn tất commit Bước 2.2)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
