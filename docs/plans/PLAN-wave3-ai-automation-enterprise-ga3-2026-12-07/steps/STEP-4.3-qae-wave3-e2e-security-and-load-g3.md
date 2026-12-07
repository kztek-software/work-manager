---
step: 4.3
plan: ../PLAN-MASTER.md
agent: qa-engineer
status: todo
completed_at: null
deps: [4.1]
---

# STEP 4.3 — Kiểm Thử E2E `GATE G3 GA`, Hồi Quy Toàn Hệ Thống (`G0 + PLAN-02 + G1 + G2 + G3`), Bảo Mật & Benchmark `100+` Dự Án (`:3018`) (`∥ 4.2`)

## Input nhận
- Handoff Payload từ `STEP-4.1`.
- `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (§7.3 tiêu chí cứng `GATE G3`).
- `tests/e2e/wave0-gate-g0.spec.ts`, `tests/e2e/plan02-backbone.spec.ts`, `tests/e2e/wave1-gate-g1.spec.ts`, `tests/e2e/wave2-gate-g2.spec.ts`.
- Lưu ý tách cổng chạy song song: **Bước `4.3` dùng duy nhất cổng `:3018`** (tuyệt đối không dùng `:3017` của Bước `4.2`), tắt sạch tiến trình máy chủ sau khi test xong.

## Nhiệm vụ
Viết & chạy bộ kiểm thử E2E, bảo mật, hiệu năng và hồi quy toàn diện trên môi trường PG17 thực địa tại cổng **`:3018`** (chạy song song `∥` với Bước `4.2`), dọn sạch toàn bộ dữ liệu kiểm thử (`COUNT([TEST]) = 0`):
1. **Viết & chạy `tests/e2e/wave3-gate-g3-ga.spec.ts` (`:3018`):**
   - **`Sovereign AI Copilot` (`PLAN-09`):** xác minh `Sovereign Shield Badge` ở chế độ `LOCAL_ONLY`, `0-byte` Egress ra Internet (`BR-11`), `Hybrid RAG` tiền lọc RBAC `0%` rò rỉ chéo dự án (`EC-05`), `AiPreviewDiffCard` (`Enter/Esc` `BR-12`), `Ctrl+K` NLP `Filter Chips`, `CircuitBreaker 8s` (`EC-08`), `AI Smart Deflection` trên `/portal` (`0%` lộ `isInternalOnly` `BR-16`, `CLS = 0.00`) & `AI Auto-Triage` (`≥ 85%`).
   - **`Visual Automation` (`PLAN-10`):** tạo/chạy thử rule `When – If – Then`, xác minh chặn vòng lặp vô hạn `hopCount ≤ 3` ghi `SKIPPED_LOOP_GUARD`.
   - **`Executive Portfolio & OKRs` (`PLAN-11`):** benchmark tải `100+` dự án đạt **`API P95 < 120ms`** (`BR-17`), cây `Company OKRs`, xuất Báo cáo Giao ban 1 chạm (`DOCX/PDF/XLSX`), trang `/mobile` QR Hub.
   - **Bảo mật Doanh nghiệp (`PLAN-11`):**
     - `FieldPolicyGuard` (`US-012`): `0%` rò rỉ `costRate`/`budgetHours` & che số `0904***889`.
     - `TOTP 2FA` & `SSO`: bật/xác minh 2FA và Fail-Closed cấu hình SSO.
     - `SecurityAuditLog` bất biến: xác minh `SHA-256 Hash Chain` toàn vẹn `100%` và kiểm chứng lệnh `UPDATE/DELETE` trực tiếp xuống PG17 bị **Trigger chặn cứng**.
     - `Remote Wipe` (`EC-11`): tài khoản bị vô hiệu hóa (`isActive = false`) trả chính xác `HTTP 403 ACCOUNT_DEACTIVATED`.
2. **Chạy trọn bộ Hồi Quy Đa Tầng (`0%` Regression):**
   - Chạy đầy đủ Playwright E2E: `wave0-gate-g0.spec.ts` + `plan02-backbone.spec.ts` + `wave1-gate-g1.spec.ts` + `wave2-gate-g2.spec.ts` + `wave3-gate-g3-ga.spec.ts`.
   - Chạy đầy đủ `npx vitest run` (`100%` PASS) & `dotnet test` (`Mobile.HeadlessTests` gồm B3 `4 giờ` + `Remote Wipe` + `AI Voice Sheet` — `100%` PASS).
3. **Vệ sinh Dữ liệu Thực địa & Đóng Cổng Test:**
   - Xóa sạch toàn bộ bản ghi `[TEST]` trên PG17, kiểm chứng SQL `COUNT([TEST]) = 0` trên mọi bảng.
   - Xác nhận tắt sạch tiến trình trên cổng `:3018` (`PORT_3018_ACTIVE = 0`).
   - Xuất báo cáo `docs/qa/QA-REPORT-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}` chuẩn Rule R1 & G024.

## Definition of Done
- [ ] `tests/e2e/wave3-gate-g3-ga.spec.ts` cùng trọn bộ hồi quy `G0 + PLAN-02 + G1 + G2 + G3` PASS `100%` (`0%` regression).
- [ ] Benchmark `100+` dự án đạt `P95 < 120ms`; `0-byte Egress`; `0%` rò rỉ `FieldPolicyGuard`/`RAG`; `SecurityAuditLog` chặn `UPDATE/DELETE`; `Remote Wipe` PASS; `Vitest` & `dotnet test` PASS `100%`.
- [ ] `COUNT([TEST]) = 0` trên PG17; `PORT_3018_ACTIVE = 0`; `P0 = P1 = 0`.
- [ ] Xuất bản `docs/qa/QA-REPORT-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}`.
- [ ] Cập nhật `STEP-4.3` (kèm Handoff Payload 3 khóa cho QA Lead `4.4`) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `tests/e2e/wave3-gate-g3-ga.spec.ts`
- `docs/qa/QA-REPORT-wave3-gate-g3-ga-2026-12-07.{md,docx,pdf}`

## Quyết định quan trọng
*(Chờ ghi nhận khi thực thi)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Điền sau khi hoàn tất Bước 4.3)*
- watch_out: *(Điền sau khi hoàn tất Bước 4.3)*
- next_inputs: *(Điền sau khi hoàn tất Bước 4.3)*

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
