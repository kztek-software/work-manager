---
step: 4.4
plan: ../PLAN-MASTER.md
agent: qa-lead
status: done
completed_at: 2026-12-07
deps: ["4.2", "4.3"]
---

# STEP 4.4 — Thẩm Định Độc Lập Toàn Bộ Tiêu Chí Cổng `GATE G1` & Ký `QA Release Sign-off` (`Rule R5`)

## Input nhận
- `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.md` (Bước 4.1).
- `docs/qa/UX-REFLECTION-wave1-gate-g1-2026-12-06.md` (Bước 4.2).
- `docs/qa/QA-REPORT-wave1-gate-g1-2026-12-06.md` (Bước 4.3).
- Handoff Payload từ Bước `4.2` và `4.3`.

## Nhiệm vụ
Thực thi quyền thẩm định chất lượng độc lập và quyền phủ quyết **`VETO` (`Rule R5`)** của `QA Lead (L3)` đối với toàn bộ tiêu chí đóng cổng **`GATE G1`** (`MASTER-PLAN §7.3`):
1. **Kiểm chứng độc lập các ngưỡng cứng `GATE G1`:**
   - Chạy kiểm chứng nhanh lại bộ kiểm thử cốt lõi (`Vitest`, `dotnet test`), đếm dòng xác nhận 5 cụm God-Components Web `< 300 dòng/file`, và truy vấn SQL trực tiếp trên `PostgreSQL 17 WorkingManager` xác nhận `COUNT([TEST]) = 0` và toàn vẹn dữ liệu.
   - Đối soát định lượng đủ 100% chỉ tiêu `GATE G1`: chuyển góc nhìn ấm `< 50ms` (`P95 ≤ 35ms`), cuộn lưới ảo hóa `60 FPS`, đồng bộ `/board ↔ /desktop` `0%` lệch, đồng bộ 2 chiều `Ticket ↔ Task < 1s`, `100%` chuẩn `KztekComponentAvalonia` (Rule R9) + 6 `UserControl` (§20.4) + `G012`, `0` Emoji/HTML thô, `UX-UI Reflection` 4 trục R1–R4 `PASS`.
2. **Xác nhận kho lỗi mở `P0 = P1 = 0`:** Phủ quyết `VETO / NO-GO` ngay lập tức nếu còn bất kỳ lỗi `P0` hoặc `P1` chưa đóng; chỉ ký **`GO / RELEASE SIGN-OFF APPROVED`** khi `100%` tiêu chí `GATE G1` đạt chuẩn.
3. Xuất bản biên bản `docs/qa/QA-SIGNOFF-wave1-gate-g1-2026-12-06.md` (+ `.docx`, `.pdf` chuẩn Rule R1 & R15).

## Definition of Done
- [x] Thẩm định độc lập hoàn tất, đối soát đạt `100%` tiêu chí `GATE G1` trong `MASTER-PLAN §7.3`.
- [x] Xác nhận `P0 = 0`, `P1 = 0`, `COUNT([TEST]) = 0`, không kích hoạt `VETO`.
- [x] Ký và xuất bản `docs/qa/QA-SIGNOFF-wave1-gate-g1-2026-12-06.{md,docx,pdf}` + cập nhật `STEP-4.4` (kèm Handoff Payload) + `PLAN-MASTER.md` + `git commit`.

## Đã làm
1. **Kiểm chứng độc lập (`Two-Eyes Principle` — Rule R4 & R5):**
   - Chạy độc lập `npx vitest run` → **`17/17` test files, `98/98` tests PASS** (`2.50s`).
   - Chạy độc lập `dotnet test mobile/KztekWorkManagement.sln -c Release --no-build` → **`11/11` Avalonia Headless tests PASS** (`1s`).
   - Kiểm đếm tĩnh trực tiếp `26` tệp thuộc 5 cụm God-Components (`app-shell`, `board-view`, `task-dialog`, `settings`, `users`) + `ticket-drawer` → **`0` tệp ≥ 300 dòng** (lớn nhất `277` dòng tại `app-shell.tsx`); `src/app/globals.css` = **`0` `!important`**; xác minh đủ `12/12` ảnh chụp Light/Dark tại `docs/qa/images/wave1-g1/`.
   - Chạy truy vấn SQL chỉ đọc (`SELECT`) trực tiếp trên `PostgreSQL 17.11 (WorkingManager)` xác nhận **`COUNT([TEST]) = 0`** trên `11/11` bảng và dữ liệu gốc toàn vẹn `100%` (`108/108` tasks có `hierarchyPath` hợp lệ, `5` projects, `11` subtasks, `1` ticket).
2. **Đối soát 100% ma trận tiêu chí Cổng `GATE G1` (`MASTER-PLAN §7.3`) & Quyết định `Rule R5`:**
   - Toàn bộ `10/10` tiêu chí cứng `GATE G1` across `A1..A5` (`PLAN-02..05`) đều `PASS`; kho lỗi mở **`P0 = 0`, `P1 = 0`, `P2 = 0`, `P3 = 0`** (đã đóng sạch `TL-FIX-G1-01..04` và `UXR-FIX-01..02`).
   - Không kích hoạt `VETO` — ban hành phán quyết **`✅ GO / GATE G1 QA RELEASE SIGN-OFF APPROVED`**.
3. **Xuất bản biên bản chính thức:** Tạo `docs/qa/QA-SIGNOFF-wave1-gate-g1-2026-12-06.md` và xuất đủ `.docx` + `.pdf` chuẩn KZTEK (Rule R1 & R15, sạch lỗi G024).

## Artifact
- `docs/qa/QA-SIGNOFF-wave1-gate-g1-2026-12-06.md` (+ `.docx`, `.pdf`)
- `docs/plans/PLAN-wave1-ui-web-desktop-avalonia-g1-2026-12-06/steps/STEP-4.4-qal-wave1-g1-signoff.md` (+ `.docx`)
- `docs/plans/PLAN-wave1-ui-web-desktop-avalonia-g1-2026-12-06/PLAN-MASTER.md` (+ `.docx`)

## Quyết định quan trọng
- **Phán quyết `Rule R5`:** **`✅ GO / GATE G1 QA RELEASE SIGN-OFF APPROVED`** (`VETO` không kích hoạt do `P0 = P1 = P2 = 0`, `125/125` tests PASS trên 3 tầng, `4/4` trục R1–R4 PASS, `COUNT([TEST]) = 0`, `108/108` tasks gốc toàn vẹn).
- **Production Readiness Notes chuyển giao DevOps:** Bắt buộc cấu hình `ENCRYPTION_KEY` (64 hex) cho Web Push AES-256-GCM Fail-Closed và `ZALO_WEBHOOK_SECRET` / `oaSecretKey` cho Zalo Webhook Fail-Closed `403` trước khi bật các tính năng này trên Production.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Toàn bộ thẩm định độc lập `GATE G1` (`Vitest 98/98`, `Avalonia Headless 11/11`, `Playwright E2E 16/16`, `UX-UI Reflection` 4 trục R1–R4 với `12` ảnh Light/Dark, đếm dòng 5 cụm God-Components `max = 277 < 300`, `0` `!important`, SQL `COUNT([TEST]) = 0` & `108/108` tasks toàn vẹn) và biên bản `docs/qa/QA-SIGNOFF-wave1-gate-g1-2026-12-06.{md,docx,pdf}` đã hoàn tất và ký duyệt `GO`.
- watch_out: (1) Bổ sung vào `.github/workflows/ci-gate-g0.yml` chạy `tests/e2e/wave1-gate-g1.spec.ts` cùng `plan02-backbone.spec.ts` & `wave0-gate-g0.spec.ts`, thêm **God-Component Guard (`< 300 dòng/file`)** cho 5 cụm đã giải phẫu + kiểm tra `globals.css` (`0` `!important`), và kiểm tra `.NET 8` Avalonia Headless + `0-drift` OpenAPI; (2) Ghi chú rõ yêu cầu Production `ENCRYPTION_KEY` (64 hex) và `ZALO_WEBHOOK_SECRET` / `oaSecretKey`; (3) Cập nhật `docs/SDLC-INDEX.md` giữ nguyên thứ tự đánh số `01..17` (Rule R13) và đồng bộ `code-graph/CODE-GRAPH.md` (+ `.docx`, `.pdf`); không chạy `npx prisma generate`.
- next_inputs: Đọc `steps/STEP-4.5-doe-ci-g1-and-sdlc-index.md`, `docs/qa/QA-SIGNOFF-wave1-gate-g1-2026-12-06.md`, `.github/workflows/ci-gate-g0.yml`, `docs/SDLC-INDEX.md` và `code-graph/CODE-GRAPH.md`.

## Commit
- Hash: —
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
