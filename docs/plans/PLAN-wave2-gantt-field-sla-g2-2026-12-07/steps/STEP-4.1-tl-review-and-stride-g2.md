---
step: 4.1
plan: ../PLAN-MASTER.md
agent: tech-lead-exec
status: todo
completed_at: null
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
- [ ] `100%` `/verify-pr` xanh (`tsc = 0`, `npm run build = 0`, `Vitest` PASS, `dotnet build/test` PASS, `OpenAPI 3.1.0` `0-drift`).
- [ ] `10/10` OWASP Top 10 PASS & `6/6` STRIDE MITIGATED (`0` lỗ hổng High/Critical còn mở).
- [ ] `0` file UI ≥ 300 dòng, `0` `!important`, `100%` tuân thủ `Rule R9`, `G008`, `G009`, `G012`.
- [ ] Xuất bản `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.{md,docx,pdf}` + cập nhật `STEP-4.1` (Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.md` (+ `.docx`, `.pdf`)
- Các bản vá cứng hóa `TL-FIX-G2-*` (nếu có)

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
