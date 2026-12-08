---
step: 2.2
plan: ../PLAN-MASTER.md
agent: senior-developer
status: done
completed_at: 2026-12-07
deps: [2.1]
---

# STEP 2.2 — Backend `PLAN-11`: Executive Portfolio (`100+` Dự Án), Company OKRs, `FieldPolicyGuard`, `2FA/SSO`, `SecurityAuditLog` Bất Biến, `Remote Wipe` & Calendar Sync (`∥ 2.3`)

## Input nhận
- Handoff Payload từ `STEP-2.1` (Schema PG17 Wave 3 & Prisma Client đã sẵn sàng — KHÔNG chạy lại `prisma generate`).
- `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` (§3 & §5 File Ownership Matrix tách biệt tuyệt đối với Bước `2.3`).
- `src/lib/security/field-policy-guard.ts` (tái dùng trực tiếp từ Bước `2.1`).

## Nhiệm vụ
Thực thi trọn bộ Backend **`PLAN-11`** (chạy song song `∥` với Bước `2.3`, chỉ chỉnh sửa tệp trong vùng sở hữu `PLAN-11`).

## Definition of Done
- [x] Toàn bộ engine & API `PLAN-11` hoàn tất, bọc `withApiAuth` đầy đủ, không đụng tệp thuộc phạm vi Bước `2.3`.
- [x] `Portfolio` `120` dự án đạt `< 120ms` (`BR-17`); `FieldPolicyGuard` đạt `0%` rò rỉ (`costRate === undefined`, `budgetHours === undefined`, `0904***889`); `SecurityAuditLog` xác minh chuỗi `SHA-256` toàn vẹn `100%` & PG17 Trigger chặn cứng `UPDATE/DELETE/TRUNCATE` (`SQLSTATE 42501`).
- [x] `0` lỗi TypeScript trên toàn bộ tệp thuộc Bước `2.2` (`npx tsc --noEmit`), `npx vitest run tests/unit/wave3-plan11-enterprise.test.ts` PASS **10/10 (100%)**.
- [x] Cập nhật `STEP-2.2` (kèm Handoff Payload 3 khóa) + xuất `.docx` (`--no-pdf`). Dispatcher sẽ gộp commit sau khi `2.2 ∥ 2.3` hoàn tất.

## Đã làm
1. **Hợp đồng `OpenAPI 3.1.0` Zod Schemas:** Tạo `src/contracts/wave3-plan11-enterprise.ts` & barrel `src/contracts/wave3-plan11.ts` định nghĩa đầy đủ schema cho Portfolio `BR-17`, OKRs, 2FA, SSO, AuditLog, Remote Wipe, Calendar Sync và Weekly SLA Briefing.
2. **Động cơ `Executive Portfolio 100+` (`BR-17`), `Company OKRs` & `AI Weekly SLA Briefing`:**
   - `src/lib/portfolio-engine.ts`: Truy vấn gộp 2 câu SQL song song (0 N+1), chấm điểm `BR-17` (`GREEN ≥ 80`, `AMBER 50–79`, `RED < 50`), lọc tài chính qua `FieldPolicyGuard.sanitizePortfolioItem`, xuất báo cáo giao ban 1 chạm `DOCX/PDF/XLSX` thuần TypeScript.
   - `src/lib/okr-service.ts`: CRUD cây `CompanyOkr` → `OkrKeyResult` → `OkrProjectLink`, tự động cuộn tiến độ có trọng số (`PROJECT_ROLLUP`).
   - `src/lib/weekly-sla-briefing.ts`: Tổng hợp tuân thủ SLA (`slaResolutionDueAt`), điểm CSAT và khuyến nghị điều hành.
   - API routes: `/api/portfolio/summary`, `/api/portfolio/export`, `/api/okrs`, `/api/okrs/[okrId]`, `/api/okrs/[okrId]/link-project`, `/api/reports/weekly-sla-briefing`.
3. **Bảo mật Doanh nghiệp (`TOTP 2FA`, `OIDC/SAML/LDAP SSO`, `SecurityAuditLog SHA-256 Hash Chain`, `Remote Wipe EC-11`):**
   - `src/lib/security/totp-service.ts` + `/api/auth/2fa/{setup,verify,disable}`: RFC 6238 thuần `node:crypto`, cửa sổ `±1` step, mã hóa AES-256-GCM + 8 backup codes SHA-256.
   - `src/lib/security/sso-service.ts` + `/api/security/sso/providers` & `/api/auth/sso/[providerId]`: CRUD OIDC/SAML/LDAP Fail-Closed, chống CSRF bằng HMAC-signed `state`/`nonce`, JIT provisioning.
   - `src/lib/security/audit-log.ts` + `/api/security/audit-logs` & `/api/security/audit-logs/verify`: Chuỗi băm `SHA-256 Hash Chain` khóa tuần tự PG17 `pg_advisory_xact_lock`, bảo vệ bởi PG17 Trigger `kz_prevent_audit_log_mutation()`.
   - `src/lib/security/remote-wipe.ts` + `/api/security/remote-wipe` + nâng cấp `src/lib/api-guard.ts`: Trả `HTTP 403` `{ code: "ACCOUNT_DEACTIVATED", remoteWipe: true }` khi tài khoản bị vô hiệu hóa hoặc có lệnh thu hồi thiết bị `PENDING`.
4. **Đồng bộ Lịch 2 Chiều (`Google / Outlook / iCal`):**
   - `src/lib/calendar-sync.ts` + `/api/calendar/sync` & `/api/calendar/ical`: Sinh/phân tích iCalendar RFC 5545 `.ics` và lưu cấu hình OAuth2/iCal mã hóa.
5. **Kiểm chứng Unit & DB Trigger:** `tests/unit/wave3-plan11-enterprise.test.ts` đạt **10/10 PASS** (bao gồm kiểm chứng trực tiếp PG17 Trigger chặn `TRUNCATE TABLE "SecurityAuditLog"` với `SQLSTATE 42501`).

## Artifact
- `src/contracts/wave3-plan11-enterprise.ts`, `src/contracts/wave3-plan11.ts`
- `src/lib/portfolio-engine.ts`, `src/lib/okr-service.ts`, `src/lib/weekly-sla-briefing.ts`, `src/lib/calendar-sync.ts`, `src/lib/api-guard.ts`
- `src/lib/security/totp-service.ts`, `src/lib/security/sso-service.ts`, `src/lib/security/audit-log.ts`, `src/lib/security/remote-wipe.ts`
- `src/app/api/portfolio/{summary,export}/route.ts`, `src/app/api/okrs/route.ts`, `src/app/api/okrs/[okrId]/route.ts`, `src/app/api/okrs/[okrId]/link-project/route.ts`, `src/app/api/reports/weekly-sla-briefing/route.ts`
- `src/app/api/auth/2fa/{setup,verify,disable}/route.ts`, `src/app/api/auth/sso/[providerId]/route.ts`
- `src/app/api/security/{sso/providers,audit-logs,audit-logs/verify,remote-wipe}/route.ts`
- `src/app/api/calendar/{sync,ical}/route.ts`
- `tests/unit/wave3-plan11-enterprise.test.ts`

## Quyết định quan trọng
- Kiểm tra `Remote Wipe` (`EC-11`) được đặt trong `src/lib/api-guard.ts` (khi `getSessionUser` trả `null` do `isActive=false` hoặc `tokenVersion` thay đổi) để không sửa `src/lib/auth.ts` và vẫn giữ tương thích `100%` với các unit test hiện hữu.
- `appendAuditLog` dùng `pg_advisory_xact_lock(927311001)` trong `prisma.$transaction` để đảm bảo chuỗi `prevHash → entryHash` tuần tự tuyệt đối ngay cả khi có nhiều request đồng thời.
- Dùng đúng tên cột thực địa trên PG17: `CustomerTicket.slaResolutionDueAt`, `Task.creatorId`, `Task.startedAt`.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Toàn bộ Backend `PLAN-11` (`Portfolio 100+`, `Company OKRs`, `Weekly SLA Briefing`, `TOTP 2FA`, `OIDC/SAML/LDAP SSO`, `SecurityAuditLog SHA-256 Hash Chain`, `Remote Wipe 403 ACCOUNT_DEACTIVATED`, `Calendar Sync .ics`) và bộ test `tests/unit/wave3-plan11-enterprise.test.ts` (10/10 PASS) đã hoàn tất.
- watch_out: Bước `4.1` (Tech Lead) cần bổ sung `auth/sso/[providerId]/route.ts` và `calendar/ical/route.ts` vào public allowlist của `src/middleware.ts` & `tests/unit/api-auth-coverage.test.ts`, đồng thời đăng ký các schemas từ `src/contracts/wave3-plan11-enterprise.ts` vào `src/contracts/openapi-generator.ts`.
- next_inputs: Bước `3.1` (Junior Dev UI) gọi trực tiếp `/api/portfolio/{summary,export}`, `/api/okrs/**`, `/api/reports/weekly-sla-briefing`, `/api/auth/2fa/**`, `/api/security/{sso/providers,audit-logs,audit-logs/verify,remote-wipe}`, `/api/calendar/sync`; Bước `3.2` (Mobile A4) bắt mã `HTTP 403` `code === "ACCOUNT_DEACTIVATED"` (`remoteWipe: true`) từ `withApiAuth`.

## Commit
- Hash: *(Chờ Dispatcher gộp commit sau khi 2.2 ∥ 2.3 hoàn tất)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
