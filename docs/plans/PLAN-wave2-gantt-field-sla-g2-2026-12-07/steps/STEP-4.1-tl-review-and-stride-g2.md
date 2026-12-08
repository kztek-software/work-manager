---
step: 4.1
plan: ../PLAN-MASTER.md
agent: tech-lead-exec
status: done
completed_at: 2026-12-07
deps: ["3.1", "3.2", "3.3"]
---

# STEP 4.1 — Code Review Toàn Diện, `/verify-pr` & `/security-audit-stride` Cổng `GATE G2`

## Input nhận
- Toàn bộ mã nguồn mới & chỉnh sửa của Phase 2 và Phase 3 (`STEP-2.1`, `STEP-2.2`, `STEP-3.1`, `STEP-3.2`, `STEP-3.3`) cùng Handoff Payload.
- `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` & `public/openapi.json`.

## Nhiệm vụ
Thực thi kiểm duyệt chéo **Two-Eyes Principle (`Rule R4`)**, `/verify-pr` và kiểm toán bảo mật `/security-audit-stride` cho toàn bộ Wave 2 (`PLAN-06` + `PLAN-07` + `PLAN-08`):
1. **Code Review Chuyên Sâu & Kiểm Soát Kỷ Luật Mã Nguồn:**
   - Kiểm tra `100%` file UI mới/sửa của Wave 2 (`Gantt`, `Workload`, `Docs`, `Timesheet`, `Portal v2`, `Desktop`) đều **`< 300 dòng/file`**, **`0` `!important`** trong `src/app/globals.css`, `0` `window.confirm/alert`.
   - Kiểm tra `mobile/` `.NET 8` Avalonia tuân thủ **100% `KztekComponentAvalonia` (`Rule R9`)**, `ClipToBounds="True"` (`G008`), tái dùng `SKBitmap` `0` rác LOH (`G009`), `PART_TopBar` ngoài `ScrollViewer` (`G012`), `SelectedItem` (`G018`).
   - Kiểm tra `desktop/main.js` bảo toàn tuyệt đối `sandbox: true`, `contextIsolation: true`, `safeOpenExternal` khi thêm `Floating Mini-Timer` IPC và `setOverlayIcon`.
2. **Chạy Trọn Bộ `/verify-pr`:**
   - `npx tsc --noEmit` (`0` lỗi).
   - `npm run build` (`0` lỗi).
   - `npx vitest run` (`100%` PASS, bao gồm `api-auth-coverage.test.ts` và các bài test Wave 2).
   - `dotnet build -warnaserror` & `dotnet test` cho toàn bộ Solution `mobile/` (`100%` PASS).
   - Xác minh `public/openapi.json` (`OpenAPI 3.1.0`) khớp `0-drift` với `src/contracts/*`.
3. **Kiểm Toán Bảo Mật `/security-audit-stride` (OWASP Top 10 + STRIDE 6 Trụ Cột):**
   - Thẩm định chuyên sâu 5 bề mặt rủi ro mới của Wave 2:
     1. **`Chunked Resumable Upload 1MB`** (`Path Traversal`, `Idempotency-Key` spoofing, Magic Bytes bypass, giới hạn dung lượng/chunk).
     2. **`Git PR Webhook HMAC`** (`timingSafeEqual`, `Fail-Closed` khi thiếu secret, chống Replay/Spoofing, giới hạn quyền chuyển trạng thái Task).
     3. **`B2B Organization Portal` & `CSAT Magic Token`** (`Tenant Isolation` chống IDOR xuyên tổ chức, `0%` rò rỉ `internalNotes` `BR-16`, chống spam `REOPEN` / brute-force token).
     4. **`TimeLog Concurrency` & `Timesheet Lock`** (`Partial Unique Index` chống race condition `50` requests, chặn sửa lùi khi `isLocked = true`).
     5. **`SQLite Offline` & `Skia GPS Watermark`** (`ClockTamperGuard` chống chỉnh lùi giờ `> 5 phút`, `SQLite Parameterized Queries` chống SQLi cục bộ).
   - Vá dứt điểm mọi điểm cứng hóa `TL-FIX-G2-*` nếu phát hiện và chạy lại toàn bộ `/verify-pr`.
4. **Xuất Báo Cáo Kiểm Duyệt:**
   - Xuất bản `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.md` (+ `.docx`, `.pdf` chuẩn Rule R1/R15 & G024).

## Definition of Done
- [x] `100%` `/verify-pr` xanh (`tsc = 0`, `npm run build = 0`, `Vitest 131/131` PASS, `dotnet build -warnaserror = 0` & `dotnet test 16/16` PASS, `OpenAPI 3.1.0` `45` schemas / `26` paths `0-drift`).
- [x] `10/10` OWASP Top 10 PASS & `6/6` STRIDE MITIGATED (`0` lỗ hổng High/Critical còn mở; đã vá dứt điểm `TL-FIX-G2-01..04`).
- [x] `0` file UI Wave 2 ≥ 300 dòng, `0` `!important`, `0` `window.confirm/alert`, `100%` tuân thủ `Rule R9`, `G008`, `G009`, `G012`, Electron `sandbox: true`.
- [x] Xuất bản `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.{md,docx,pdf}` + cập nhật `STEP-4.1` (Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` sạch cục bộ (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. **Đối soát đồng bộ Schema PG17 `WorkingManager` hậu merge `origin/main`:** Xác nhận khớp `37/37` bảng, `0` cột thiếu (`MISSING_COLS_COUNT = 0`), đầy đủ chỉ mục `uq_timelog_single_active_per_user`, `idx_ticket_sla_active_due`, `uq_ticket_magic_token_hash` và các chỉ mục `GIN`/`trgm`.
2. **Code Review định lượng (`Rule R4`, `R9`, `R14`):** Xác nhận `0` file UI mới/sửa Wave 2 ≥ 300 dòng, `0` `!important` trong `src/app/globals.css`, `0` `window.confirm/alert/prompt` trong `src/`, `OpenAPI 3.1.0` `0-drift` (`45` schemas / `26` paths), `110/110` API routes Zero-Trust, Avalonia `60` lượt `<kz:*>` + `SQLite WAL` + `100%` Parameterized Queries + `SKBitmap` đơn (`G009`), Electron `sandbox: true` & `contextIsolation: true` trên cả `mainWindow` và `timerPillWindow`.
3. **Kiểm toán bảo mật `/security-audit-stride` & vá `TL-FIX-G2-01..04`:**
   - `TL-FIX-G2-01` (`src/app/api/uploads/sessions/route.ts`): Kiểm tra sở hữu `existing.userId` vô điều kiện kể cả khi phiên quá hạn và gọi `cleanupChunkSessionTempDir(existing.id)` trước khi tái khởi tạo phiên hết hạn.
   - `TL-FIX-G2-02` (`src/app/api/uploads/sessions/[sessionId]/chunk/route.ts`): Chặn `VIEWER` (`403`) và kiểm tra sớm `Content-Length > session.chunkSizeBytes` trả `413 CHUNK_TOO_LARGE` trước `req.arrayBuffer()` chống OOM DoS.
   - `TL-FIX-G2-03` (`src/lib/git-webhook.ts`, `src/app/api/webhooks/git/[provider]/route.ts`): Bổ sung IP Rate Limit (`60 req/min`) và bộ đệm chống Replay theo `X-GitHub-Delivery`/`X-Gitlab-Event-UUID` (trần `10.000` mục, TTL `24h`, trả `409 REPLAY_DUPLICATE`) thực thi sau khi chữ ký HMAC/Token hợp lệ.
   - `TL-FIX-G2-04` (`src/lib/csat-reopen.ts`): Bắt buộc xác thực `magicToken` (`timingSafeEqual`) trên mọi phiếu đã cấp `magicTokenHash`, chặn triệt để kịch bản bỏ trống `magicToken` để bypass.
   - Bổ sung 2 bài kiểm thử hồi quy cho `TL-FIX-G2-03` & `TL-FIX-G2-04` trong `tests/unit/wave2-plan08-and-upload.test.ts`.
4. **Thực thi `/verify-pr` toàn phần & xuất bản báo cáo:** `tsc = 0`, `npm run build = 0`, `Vitest 22/22 suites (131/131 tests) PASS`, `dotnet build -warnaserror = 0` & `dotnet test --no-build 16/16 PASS`; xuất `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.{md,docx,pdf}`.

## Artifact
- `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.md` (+ `.docx`, `.pdf`)
- `src/app/api/uploads/sessions/route.ts` (`TL-FIX-G2-01`)
- `src/app/api/uploads/sessions/[sessionId]/chunk/route.ts` (`TL-FIX-G2-02`)
- `src/lib/git-webhook.ts`, `src/app/api/webhooks/git/[provider]/route.ts` (`TL-FIX-G2-03`)
- `src/lib/csat-reopen.ts` (`TL-FIX-G2-04`)
- `tests/unit/wave2-plan08-and-upload.test.ts` (bổ sung regression tests `TL-FIX-G2-03..04`)

## Quyết định quan trọng
- **Phán quyết Cổng `GATE G2` Code Review & STRIDE:** `✅ APPROVED FOR PARALLEL UX-UI REFLECTION (4.2) ∥ GATE G2 E2E (4.3)` (OWASP `10/10` PASS, STRIDE `6/6` MITIGATED, `0` High/Critical còn mở).
- **Siết chặt Magic Token CSAT (`TL-FIX-G2-04`):** Mọi phiếu đã cấp `magicTokenHash` bắt buộc phải kèm `magicToken` hợp lệ khi gửi CSAT (`403 INVALID_MAGIC_TOKEN` nếu thiếu hoặc sai); phiếu chưa cấp `magicTokenHash` vẫn cho phép đánh giá Zero-Login bằng mã tra cứu `TK-...`.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Toàn bộ Bước `4.1` (đối soát schema PG17 `WorkingManager` `37/37` bảng / `0` cột thiếu, Code Review Wave 2, 4 bản vá bảo mật `TL-FIX-G2-01..04`, `/verify-pr` `tsc = 0` + `npm run build = 0` + `Vitest 131/131` + `Avalonia Headless 16/16` + `OpenAPI 3.1.0 0-drift`, báo cáo `REVIEW-wave2-g2-stride-audit-2026-12-07.{md,docx,pdf}`) đã hoàn tất và ký `APPROVED FOR 4.2 ∥ 4.3`.
- watch_out: (1) Khi chạy E2E CSAT trên phiếu đã phát hành `magicTokenHash` (từ Biên bản Nghiệm thu PDF), bắt buộc truyền kèm `magicToken` (`?token=...` hoặc header `X-Magic-Token` hoặc body) theo `TL-FIX-G2-04`; (2) Khi test `POST /api/webhooks/git/[provider]`, mỗi request hợp lệ dùng `X-GitHub-Delivery` / `X-Gitlab-Event-UUID` duy nhất và có thể kiểm thử Replay trả `409 REPLAY_DUPLICATE` theo `TL-FIX-G2-03`; (3) Không chạy `npx prisma generate`, dùng `dotnet test mobile/KztekWorkManagement.sln --no-build` và dọn sạch `COUNT([TEST]) = 0` cuối Bước `4.3`.
- next_inputs: Bước `4.2` (`UX/UI Reviewer`) đọc `steps/STEP-4.2-uxr-wave2-visual-reflection.md` và Bước `4.3` (`QA Engineer`) đọc `steps/STEP-4.3-qae-wave2-e2e-and-b3-drill-g2.md` để chạy song song `4.2 ∥ 4.3` trên `WorkingManager` đã xác minh sạch `0` lỗi cột.

## Commit
- Hash: *(Xem commit sạch cục bộ Bước 4.1)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
