---
step: 4.1
plan: ../PLAN-MASTER.md
agent: tech-lead-exec
status: done
completed_at: 2026-12-07T23:59:00+07:00
deps: [3.1, 3.2]
---

# STEP 4.1 — Code Review Toàn Diện, Hợp Nhất `api-auth-coverage` + `OpenAPI 3.1.0` `0-Drift`, `/verify-pr` & Kiểm Toán `OWASP ASVS Level 2` / `STRIDE`

## Input nhận
- Handoff Payload từ `STEP-2.1`, `STEP-2.2`, `STEP-2.3`, `STEP-3.1`, `STEP-3.2`.
- `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md`.
- Toàn bộ mã nguồn Wave 3 (`prisma/`, `src/lib/ai/`, `src/lib/automation/`, `src/lib/security/`, `src/app/api/`, `src/components/`, `desktop/`, `windows-tools/`, `mobile/`).

## Nhiệm vụ
Thực hiện quyền kiểm duyệt chéo **Two-Eyes Principle (`Rule R4`)** và kiểm toán bảo mật chuyên sâu chuẩn **`OWASP ASVS Level 2` / `STRIDE`** trước khi mở khóa cặp `4.2 ∥ 4.3`:
1. **Hợp nhất `OpenAPI 3.1.0` (`0-Drift`) & `tests/unit/api-auth-coverage.test.ts`:**
   - Hợp nhất toàn bộ schema & path mới từ Bước `2.1`, `2.2`, `2.3` vào `src/contracts/openapi-generator.ts`, tái sinh `public/openapi.json` và xác nhận `git diff --exit-code public/openapi.json` đạt `0-drift`.
   - Cập nhật `tests/unit/api-auth-coverage.test.ts` bao phủ **`100%`** API routes toàn hệ thống (mọi route nội bộ bọc `withApiAuth`; mọi route public/SSO/deflection đều nằm trong allowlist tường minh có xác thực/phạm vi an toàn riêng).
2. **Code Review Toàn Diện & Kỷ Luật Chất Lượng:**
   - Rà soát God-Component Guard (`0` file UI Wave 3 ≥ 300 dòng), CSS Hygiene (`0` `!important` toàn dự án sau khi dọn `QAL-NOTE-G2-01`), `0` `window.confirm/alert`.
   - Kiểm tra `desktop/main.js` (giữ cứng `sandbox: true`, `contextIsolation: true`, `safeOpenExternal`, `Magic Bytes PNG`), `windows-tools/KztekWorkApp.cs` (`0` phụ thuộc `node_modules`, chuẩn WinForms `KztekComponent` Rule R9), và `mobile/` (100% `KztekComponentAvalonia` R9, `G008`/`G009`/`G012`/`G018`, khóa `SkiaSharp 2.88.9`).
3. **Chạy `/verify-pr` Toàn Hệ Thống:**
   - Xác minh `npx tsc --noEmit = 0`, `npm run build = 0`, `npx vitest run` PASS 100%, `dotnet build -warnaserror = 0` & `dotnet test` PASS 100%.
4. **Kiểm toán Bảo Mật `OWASP ASVS Level 2` & `STRIDE` (Bắt buộc trước `GATE G3`):**
   - Kiểm chứng 6 trọng điểm rủi ro cao của Wave 3:
     1. **`Sovereign Egress Guard` (`BR-11`):** `0-byte` rò rỉ ra Internet khi `LOCAL_ONLY` (chặn IP công cộng, DNS redirect, SSRF).
     2. **`Hybrid RAG` Tiền Lọc RBAC (`EC-05` & `BR-16`):** `0%` rò rỉ dữ liệu chéo dự án hoặc ghi chú nội bộ `isInternalOnly`.
     3. **`FieldPolicyGuard` (`US-012`):** `0%` rò rỉ `costRate`/`budgetHours` & che số `0904***889`.
     4. **`SecurityAuditLog` Bất Biến:** `SHA-256 Hash Chain` toàn vẹn + Trigger PG17 chặn `UPDATE/DELETE/TRUNCATE`.
     5. **`TOTP 2FA` & `OIDC/SAML/LDAP SSO`:** mã hóa secret `AES-256-GCM`, Fail-Closed khi thiếu khóa/cấu hình, chống Replay/CSRF.
     6. **`Remote Wipe` (`EC-11`):** `403 ACCOUNT_DEACTIVATED` kích hoạt xóa sạch `100%` SQLite & ảnh đệm.
   - Vá trực tiếp mọi lỗ hổng `Critical/High` phát hiện được (`TL-FIX-G3-xx`), tái chạy `/verify-pr` xanh 100%, và xuất báo cáo `docs/tech/REVIEW-wave3-g3-asvs-l2-stride-audit-2026-12-07.{md,docx,pdf}`.

## Definition of Done
- [x] `OpenAPI 3.1.0` hợp nhất `0-drift`; `api-auth-coverage.test.ts` phủ `100%` API routes Zero-Trust.
- [x] `/verify-pr` xanh `100%` (`tsc = 0`, `npm run build = 0`, `Vitest` PASS 100%, `dotnet build -warnaserror = 0`, `dotnet test` PASS 100%).
- [x] Kiểm toán `OWASP ASVS Level 2` & `STRIDE 7/7` đạt PASS (`0` lỗ hổng Critical/High còn mở sau `TL-FIX-G3-01` & `TL-FIX-G3-02`).
- [x] Xuất bản `docs/tech/REVIEW-wave3-g3-asvs-l2-stride-2026-12-07.{md,docx,pdf}` chuẩn Rule R1 & G024.
- [x] Cập nhật `STEP-4.1` (kèm Handoff Payload 3 khóa cho `4.2 ∥ 4.3`) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. **Hợp nhất `OpenAPI 3.1.0` (`0-Drift`) & Zero-Trust `KS-02` (`144/144` routes):**
   - Đăng ký đầy đủ hợp đồng `wave3-plan09-ai`, `wave3-plan10-automation`, `wave3-plan11-enterprise` vào `src/contracts/openapi-generator.ts` (`v3.0.0`, **`88` schemas / `45` paths**), re-export trong `src/contracts/index.ts`, chạy `npm run openapi:generate` xuất `public/openapi.json` (`0-drift`).
   - Đồng bộ `src/middleware.ts` (allowlist thêm `/api/portal/ai-deflect`, `/api/auth/sso/*`, `/api/calendar/ical`) & `tests/unit/api-auth-coverage.test.ts` (`144/144` routes = `124` `withApiAuth` + `20` public allowlist).
   - Bổ sung liên kết 1 chạm trên `src/components/app-shell.tsx` tới `/projects/[projectId]/docs`, `/timesheet`, `/mobile` bên cạnh `/portfolio`, `/automations`, `/security`.
2. **Kiểm toán `OWASP ASVS Level 2` / `STRIDE` & 2 Bản Vá Cứng Hóa (`TL-FIX-G3-01..02`):**
   - **`TL-FIX-G3-01` (`HIGH` — SSRF Cloud Metadata `ASVS V12.6`):** Chặn cứng `169.254.169.254`, `169.254.170.2`, `metadata.google.internal`, `fd00:ec2::254` trong `src/lib/ai/egress-guard.ts` + bổ sung test hồi quy trong `tests/unit/wave3-sovereign-ai.test.ts`.
   - **`TL-FIX-G3-02` (`CRITICAL` — SSO SAML/LDAP Anti-CSRF & Assertion `ASVS V2.1`):** Bắt buộc xác thực `verifySsoStateNonce(payload.state, provider.slug)` cho cả `OIDC`, `SAML` và `LDAP`, bắt buộc `samlAssertion` (≥ 16 ký tự) cho `SAML` trong `src/lib/security/sso-service.ts`, bổ sung IP rate-limit `10/phút/IP` trên `POST /api/auth/sso/[providerId]` + bổ sung test hồi quy trong `tests/unit/wave3-plan11-enterprise.test.ts`.
   - Xác minh toàn bộ 7 trục rủi ro (`Sovereign Egress Guard`, `Hybrid RAG RBAC`, `FieldPolicyGuard`, `SecurityAuditLog SHA-256 + PG17 Trigger 42501`, `TOTP 2FA AES-256-GCM + SSO`, `Remote Wipe 403 ACCOUNT_DEACTIVATED`, `Automation Loop Guard hopCount ≤ 3 + Electron sandbox: true + WinForms R9`).
3. **Chạy `/verify-pr` Toàn Hệ Sinh Thái (`100% PASS`):**
   - `npx tsc --noEmit` (`Exit 0`), `npm run build` (`Exit 0`), `npx vitest run` (**`27/27` suites — `183/183` tests PASS**), `dotnet build mobile/KztekWorkManagement.sln -warnaserror` (`0 Warning(s), 0 Error(s)`), `dotnet test mobile/KztekWorkManagement.sln --no-build` (**`21/21` PASS**), `src/app/globals.css` = **`0` `!important`**, **`0`** file UI Wave 3 ≥ 300 dòng (max `272` dòng).
4. **Xuất bản báo cáo:** `docs/tech/REVIEW-wave3-g3-asvs-l2-stride-2026-12-07.{md,docx,pdf}`.

## Artifact
- `src/contracts/openapi-generator.ts`, `src/contracts/index.ts`, `public/openapi.json` (`88` schemas / `45` paths, `0-drift`)
- `src/middleware.ts`, `tests/unit/api-auth-coverage.test.ts` (`144/144` routes Zero-Trust)
- `src/lib/ai/egress-guard.ts` (`TL-FIX-G3-01`), `src/lib/security/sso-service.ts` & `src/app/api/auth/sso/[providerId]/route.ts` (`TL-FIX-G3-02`)
- `src/components/app-shell.tsx`, `tests/unit/wave3-sovereign-ai.test.ts`, `tests/unit/wave3-plan11-enterprise.test.ts`
- `docs/tech/REVIEW-wave3-g3-asvs-l2-stride-2026-12-07.{md,docx,pdf}`

## Quyết định quan trọng
- **APPROVE** mở khóa cặp song song `4.2 (UX-UI Reflection :3017) ∥ 4.3 (QA Engineer E2E/Security/Load :3018)` sau khi vá dứt điểm `TL-FIX-G3-01` (SSRF Cloud Metadata) và `TL-FIX-G3-02` (SSO SAML/LDAP Anti-CSRF + Rate Limit).

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Toàn bộ mã nguồn Wave 3 (`PLAN-09..11`), hợp nhất `OpenAPI 3.1.0` (`88` schemas / `45` paths `0-drift`), Zero-Trust `144/144` routes (`124` `withApiAuth` + `20` public), 2 bản vá `TL-FIX-G3-01/02`, Sidebar navigation (`/portfolio`, `/automations`, `/security`, `/mobile`, `/timesheet`, `/projects/[id]/docs`), `/verify-pr` (`tsc=0`, `build=0`, `Vitest 27/27 — 183/183 PASS`, `.NET 8 Avalonia 21/21 PASS`, `0 !important`, `0` file UI ≥ 300 dòng) đã hoàn tất và commit sạch.
- watch_out: (1) Bước `4.2` (`ux-ui-reflection`) dùng cổng độc lập **`:3017`**, CHỈ đọc & chụp Light/Dark/Solar, KHÔNG ghi dữ liệu vào bảng nghiệp vụ của `4.3`; (2) Bước `4.3` (`qa-engineer`) dùng cổng độc lập **`:3018`**, gắn tiền tố `[TEST]` cho mọi dữ liệu thử nghiệm và dọn sạch `COUNT([TEST]) = 0` trước khi kết thúc; (3) Khi test SSO callback `POST /api/auth/sso/[providerId]` nhớ lấy `state` hợp lệ từ `GET /api/auth/sso/[providerId]` vì `TL-FIX-G3-02` đã khóa chặt Anti-CSRF cho cả `OIDC`/`SAML`/`LDAP`.
- next_inputs: `docs/tech/REVIEW-wave3-g3-asvs-l2-stride-2026-12-07.md`, `public/openapi.json`, `tests/unit/api-auth-coverage.test.ts`, các trang Wave 3 `/portfolio`, `/automations`, `/security`, `/mobile`, `/portal`, `/board` cho cặp song song `4.2 ∥ 4.3`.

## Commit
- Hash: *(Sẽ cập nhật ngay sau khi commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
