---
step: 4.1
plan: ../PLAN-MASTER.md
agent: tech-lead-exec
status: todo
completed_at: null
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
- [ ] `OpenAPI 3.1.0` hợp nhất `0-drift`; `api-auth-coverage.test.ts` phủ `100%` API routes Zero-Trust.
- [ ] `/verify-pr` xanh `100%` (`tsc = 0`, `npm run build = 0`, `Vitest` PASS 100%, `dotnet build -warnaserror = 0`, `dotnet test` PASS 100%).
- [ ] Kiểm toán `OWASP ASVS Level 2` & `STRIDE 6/6` đạt PASS (`0` lỗ hổng Critical/High còn mở).
- [ ] Xuất bản `docs/tech/REVIEW-wave3-g3-asvs-l2-stride-audit-2026-12-07.{md,docx,pdf}` chuẩn Rule R1 & G024.
- [ ] Cập nhật `STEP-4.1` (kèm Handoff Payload 3 khóa cho `4.2 ∥ 4.3`) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `public/openapi.json`, `src/contracts/openapi-generator.ts`, `tests/unit/api-auth-coverage.test.ts`
- `docs/tech/REVIEW-wave3-g3-asvs-l2-stride-audit-2026-12-07.{md,docx,pdf}`

## Quyết định quan trọng
*(Chờ ghi nhận khi thực thi)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Điền sau khi hoàn tất Bước 4.1)*
- watch_out: *(Điền sau khi hoàn tất Bước 4.1)*
- next_inputs: *(Điền sau khi hoàn tất Bước 4.1)*

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
