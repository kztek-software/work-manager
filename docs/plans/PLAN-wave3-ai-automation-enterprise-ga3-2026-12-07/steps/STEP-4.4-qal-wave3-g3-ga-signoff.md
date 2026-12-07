---
step: 4.4
plan: ../PLAN-MASTER.md
agent: qa-lead
status: todo
completed_at: null
deps: [4.2, 4.3]
---

# STEP 4.4 — Thẩm Định Độc Lập & Ký Duyệt `QA Release Sign-off` Cổng `GATE G3 — Work OS 3.0 GA` (Quyền `VETO` Rule R5)

## Input nhận
- Handoff Payload từ `STEP-4.1` (`REVIEW-wave3-g3-asvs-l2-stride-audit`), `STEP-4.2` (`UX-REFLECTION-wave3-gate-g3-ga`) và `STEP-4.3` (`QA-REPORT-wave3-gate-g3-ga`).
- `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (§7.3 tiêu chí cứng `GATE G3`).

## Nhiệm vụ
Thực thi quyền thẩm định độc lập **Two-Eyes Principle (`Rule R4`)** và quyền phủ quyết **`VETO` (`Rule R5`)** của **QA Lead (L3)** đối với toàn bộ Cổng **`GATE G3 — Work OS 3.0 GA`**:
1. **Chạy kiểm chứng độc lập trên môi trường thực địa (KHÔNG chỉ tin báo cáo):**
   - Tự chạy `npx vitest run` (`100%` PASS) và `dotnet test --no-build` (`Mobile.HeadlessTests` `100%` PASS).
   - Tự chạy truy vấn SQL chỉ đọc trên PostgreSQL 17 `WorkingManager` xác nhận đồng bộ 100% bảng Wave 0–3, Trigger bất biến trên `SecurityAuditLog` đang kích hoạt, và **`COUNT([TEST]) = 0`** trên toàn bộ bảng.
   - Tự kiểm toán God-Component Guard (`0` file UI ≥ 300 dòng), CSS Hygiene (`0` `!important` toàn dự án), `OpenAPI 3.1.0` `0-drift`, `ACTIVE_TEST_PORTS = 0` (`:3017` & `:3018` đều đã tắt sạch).
2. **Đối soát 100% Tiêu Chí Định Lượng Cứng `GATE G3` (`MASTER-PLAN §7.3`):**
   - `0-byte` rò rỉ ra Internet ở chế độ `Sovereign AI Local Only` (`BR-11`).
   - `0%` rò rỉ dữ liệu chéo dự án qua `Hybrid RAG` (`EC-05`) & `FieldPolicyGuard` (`US-012`, `BR-16`).
   - `SecurityAuditLog` bất biến (`SHA-256 Hash Chain` + Trigger chặn `UPDATE/DELETE/TRUNCATE`), `TOTP 2FA`, `OIDC/SAML/LDAP SSO`, `Remote Wipe` (`EC-11`).
   - Benchmark `100+` dự án đạt `API P95 < 120ms`, `Automation hopCount ≤ 3`.
   - `Ctrl+Alt+Space < 100ms`, `Ctrl+Alt+B ≤ 3s`, `KztekWorkApp.cs` sạch `node_modules` chuẩn WinForms `KztekComponent` (R9).
   - `UX-UI Reflection` đạt `4/4` trục R1–R4 PASS trên 5 bề mặt Light/Dark/Solar (`0px` tràn ngang, `CLS = 0.00`).
   - `OWASP ASVS Level 2` & `STRIDE 6/6` PASS; kho lỗi mở **`P0 = P1 = 0`**.
3. **Ra Phán Quyết Chính Thức & Xuất Biên Bản Ký Duyệt:**
   - Ban hành phán quyết **`✅ GO / GATE G3 GA QA RELEASE SIGN-OFF APPROVED`** (hoặc kích hoạt `VETO` nếu còn bất kỳ lỗi `P0/P1` nào).
   - Xuất `docs/qa/QA-SIGNOFF-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}` chuẩn Rule R1 & G024.

## Definition of Done
- [ ] Thực thi xong toàn bộ phép kiểm chứng độc lập (Vitest, dotnet test, SQL chỉ đọc PG17, Guard, Ports).
- [ ] Đối soát `100%` tiêu chí `GATE G3` (`MASTER-PLAN §7.3`), xác nhận **`P0 = P1 = 0`**, `COUNT([TEST]) = 0`.
- [ ] Xuất bản `docs/qa/QA-SIGNOFF-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}` chuẩn Rule R1 & G024.
- [ ] Cập nhật `STEP-4.4` (kèm Handoff Payload 3 khóa cho DevOps Engineer `4.5`) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `docs/qa/QA-SIGNOFF-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}`

## Quyết định quan trọng
*(Chờ ghi nhận khi thực thi)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Điền sau khi hoàn tất Bước 4.4)*
- watch_out: *(Điền sau khi hoàn tất Bước 4.4)*
- next_inputs: *(Điền sau khi hoàn tất Bước 4.4)*

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
