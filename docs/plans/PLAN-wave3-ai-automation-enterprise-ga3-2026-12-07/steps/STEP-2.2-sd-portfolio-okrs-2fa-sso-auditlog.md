---
step: 2.2
plan: ../PLAN-MASTER.md
agent: senior-developer
status: todo
completed_at: null
deps: [2.1]
---

# STEP 2.2 — Backend `PLAN-11`: Executive Portfolio (`100+` Dự Án), Company OKRs, `FieldPolicyGuard`, `2FA/SSO`, `SecurityAuditLog` Bất Biến, `Remote Wipe` & Calendar Sync (`∥ 2.3`)

## Input nhận
- Handoff Payload từ `STEP-2.1` (Schema PG17 Wave 3 & Prisma Client đã sẵn sàng — KHÔNG chạy lại `prisma generate`).
- `docs/tech/TDD-wave3-ai-automation-enterprise-ga3-2026-12-07.md` (Kiến trúc `PLAN-11` & File Ownership Matrix tách biệt tuyệt đối với Bước `2.3`).
- `code-graph/CODE-GRAPH.md` (`v3.1`).

## Nhiệm vụ
Thực thi trọn bộ Backend **`PLAN-11`** (chạy song song `∥` với Bước `2.3`, tuyệt đối chỉ chỉnh sửa các tệp trong vùng sở hữu `PLAN-11` theo File Ownership Matrix):
1. **Động cơ sức khỏe `Executive Portfolio` `100+` dự án (`BR-17`) & cây `Company OKRs`:**
   - Xây dựng `src/lib/portfolio-health.ts` tính toán tổng hợp `GREEN / AMBER / RED` (`BR-17`) cho `100+` dự án bằng truy vấn gộp SQL (tránh N+1, đạt `API P95 < 120ms`).
   - API `GET /api/portfolio/summary` & `GET /api/portfolio/export` (xuất Báo cáo Giao ban 1 chạm `DOCX/PDF/XLSX` thuần TypeScript không phụ thuộc Chromium/Python).
   - API CRUD cây `Company OKRs` (`/api/okrs`, `/api/okrs/[okrId]`, `/api/okrs/[okrId]/link-project`) tự động cuộn tiến độ Key Result từ các dự án liên kết.
2. **`FieldPolicyGuard` (`US-012`) — Cắt bỏ trường tài chính & Che số điện thoại:**
   - Xây dựng `src/lib/security/field-policy-guard.ts` cắt bỏ hoàn toàn `costRate`, `budgetHours` khỏi JSON trả về đối với vai trò không được phép và che số điện thoại khách hàng dạng `0904***889` theo vai trò/quyền (`US-012`), đồng bộ hàm `buildAiWhereClause(user)` đã dùng ở Bước `2.1`.
3. **Xác thực Doanh nghiệp `TOTP 2FA` & `OIDC/SAML/LDAP SSO`:**
   - Xây dựng `src/lib/security/totp.ts` (RFC 6238 thuần `node:crypto`, mã hóa secret bằng `AES-256-GCM` `ENCRYPTION_KEY`) + API `/api/auth/2fa/setup`, `/api/auth/2fa/verify`, `/api/auth/2fa/disable`.
   - Xây dựng `src/lib/security/sso-provider.ts` hỗ trợ cấu hình và xác thực `OIDC / SAML / LDAP` (kèm Fail-Closed khi thiếu khóa/metadata) + API `/api/security/sso/providers` & `/api/auth/sso/[providerId]`.
4. **Nhật ký Bảo mật `SecurityAuditLog` Bất Biến (`SHA-256 Hash Chain`):**
   - Xây dựng `src/lib/security/audit-log-chain.ts` ghi nối tiếp chuỗi băm `entryHash = SHA256(prevHash + payload)` với khóa tuần tự giao dịch PG17, kèm API `GET /api/security/audit-logs` & `GET /api/security/audit-logs/verify` xác minh toàn vẹn `100%` chuỗi băm (và kiểm chứng Trigger DB chặn cứng `UPDATE/DELETE/TRUNCATE`).
5. **Cơ chế `Remote Wipe` (`EC-11`), `Calendar Sync` (`Google/Outlook`) & `AI Weekly SLA Briefing`:**
   - Xây dựng `src/lib/security/remote-wipe.ts` & API `/api/security/remote-wipe` phát lệnh xóa đệm cho thiết bị nhân sự bị vô hiệu hóa; nâng cấp guard phiên để tài khoản `isActive = false` trả chính xác **`HTTP 403` mã `ACCOUNT_DEACTIVATED`** kích hoạt xóa sạch SQLite trên `A4` (`EC-11`).
   - API `/api/calendar/sync` (đồng bộ 2 chiều iCal/OAuth2 `Google Calendar / Microsoft Outlook`) và `/api/reports/weekly-sla-briefing` (`AI Weekly SLA & CSAT Briefing` cho Ban Giám đốc).
6. **Kiểm thử Unit (`Vitest`):**
   - Viết `tests/unit/wave3-enterprise-security.test.ts` kiểm chứng sức khỏe `100+` dự án (`BR-17` `< 120ms`), `FieldPolicyGuard` (`0%` lộ `costRate`/`budgetHours` & mask `0904***889`), `TOTP 2FA`, `SSO`, chuỗi băm `SecurityAuditLog` + PG17 Trigger chặn `UPDATE/DELETE`, và `Remote Wipe` (`403 ACCOUNT_DEACTIVATED`).

## Definition of Done
- [ ] Toàn bộ engine & API `PLAN-11` hoàn tất, bọc `withApiAuth` đầy đủ, không đụng tệp thuộc phạm vi Bước `2.3`.
- [ ] `Portfolio` `100+` dự án đạt `< 120ms`; `FieldPolicyGuard` đạt `0%` rò rỉ; `SecurityAuditLog` xác minh chuỗi `SHA-256` toàn vẹn `100%` & Trigger DB chặn `UPDATE/DELETE/TRUNCATE`.
- [ ] `npx tsc --noEmit = 0`, `npx vitest run tests/unit/wave3-enterprise-security.test.ts` PASS 100%.
- [ ] Cập nhật `STEP-2.2` (kèm Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `src/lib/portfolio-health.ts`, `src/lib/security/*`, `src/lib/calendar-sync.ts`, `src/lib/weekly-sla-briefing.ts`
- `src/app/api/portfolio/*`, `src/app/api/okrs/*`, `src/app/api/auth/2fa/*`, `src/app/api/auth/sso/*`, `src/app/api/security/*`, `src/app/api/calendar/sync/*`, `src/app/api/reports/weekly-sla-briefing/*`
- `tests/unit/wave3-enterprise-security.test.ts`

## Quyết định quan trọng
*(Chờ ghi nhận khi thực thi)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Điền sau khi hoàn tất Bước 2.2)*
- watch_out: *(Điền sau khi hoàn tất Bước 2.2)*
- next_inputs: *(Điền sau khi hoàn tất Bước 2.2)*

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
