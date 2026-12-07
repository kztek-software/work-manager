---
step: 4.6
plan: ../PLAN-MASTER.md
agent: devops-lead
status: done
completed_at: 2026-12-07
deps: ["4.5"]
---

# STEP 4.6 — Thẩm Định `Two-Eyes` Toàn Bộ Cổng `GATE G1` (`PLAN-03 + PLAN-04 + PLAN-05`), Xuất Biên Bản Phát Hành & Mở Khóa Wave 2 (`PLAN-06..08`)

## Input nhận
- Toàn bộ chuỗi bằng chứng thẩm định `Two-Eyes`:
  - `docs/tech/TDD-wave1-ui-web-desktop-avalonia-2026-12-06.md` (Bước 1.1)
  - `docs/tech/REVIEW-wave1-g1-stride-audit-2026-12-06.md` (Bước 4.1)
  - `docs/qa/UX-REFLECTION-wave1-gate-g1-2026-12-06.md` (Bước 4.2)
  - `docs/qa/QA-REPORT-wave1-gate-g1-2026-12-06.md` (Bước 4.3)
  - `docs/qa/QA-SIGNOFF-wave1-gate-g1-2026-12-06.md` (Bước 4.4)
  - `.github/workflows/ci-gate-g0.yml`, `docs/SDLC-INDEX.md`, `code-graph/CODE-GRAPH.md` & Handoff Payload từ Bước 4.5 (`devops-engineer`).

## Nhiệm vụ
Thực hiện thẩm định `Two-Eyes` cuối cùng (`Rule R4`) của `DevOps Lead (L3)` để đóng cổng **`GATE G1`** và chính thức mở khóa **Wave 2 (`PLAN-06`, `PLAN-07`, `PLAN-08`)**:
1. **Đối soát độc lập toàn bộ tiêu chí `GATE G1` (`PLAN-03 + PLAN-04 + PLAN-05 = 236 MD`):**
   - Xác minh cấu hình CI/CD (`ci-gate-g0.yml`), bộ kiểm soát God-Component `< 300 dòng`, khả năng build sạch Production (`next build = 0`, `dotnet build/test = 0`) và tính sẵn sàng triển khai (kèm Runbook & Rollback chuẩn Rule R6/R15).
   - Xác minh đủ 100% chỉ tiêu kỹ thuật, hiệu năng, bảo mật (`STRIDE`), trực quan (`UX-UI Reflection`), `Rule R9`, `Rule R14`, `G012`, `QA Sign-off` (`P0 = P1 = 0`), và đồng bộ `SDLC-INDEX` + `CODE-GRAPH`.
2. **Xuất bản biên bản phê duyệt phát hành `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.md` (+ `.docx`, `.pdf` chuẩn Rule R1/R15):**
   - Kèm bảng bàn giao Handoff Payload chính thức mở khóa 3 gói Wave 2:
     - **`PLAN-06`** (`PLAN-gantt-timesheet-docs-and-custom-wf` — `168 MD`)
     - **`PLAN-07`** (`PLAN-avalonia-offline-gps-and-desktop-timer` — `104 MD`)
     - **`PLAN-08`** (`PLAN-portal-v2-sla-zalo-zns-and-csat` — `58 MD`)
3. **Cập nhật `docs/SDLC-INDEX.md` (+ `.docx`, `.pdf`) & Đóng sổ `PLAN-MASTER.md` (`status: done`):**
   - Đánh dấu Bước `4.6` hoàn thành (`✅`) và chuyển trạng thái `PLAN-MASTER.md` sang `status: done`, xuất `.docx` cho `STEP-4.6` và `PLAN-MASTER.md` rồi `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Definition of Done
- [x] Thẩm định `Two-Eyes` xác nhận đạt `100%` tiêu chí đóng cổng **`GATE G1`** (`PLAN-03 + PLAN-04 + PLAN-05`).
- [x] Xuất bản `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.{md,docx,pdf}` (có Runbook triển khai, ngưỡng Rollback Rule R6 và bảng mở khóa `PLAN-06..08`).
- [x] Cập nhật `docs/SDLC-INDEX.md` (+ `.docx`, `.pdf`), cập nhật `STEP-4.6` (kèm Handoff Payload sang Wave 2) và đóng `PLAN-MASTER.md` (`status: done`) + `git commit`.

## Đã làm
1. **Thẩm định độc lập `Two-Eyes` cổng `GATE G1` (`Rule R4`):**
   - Xác thực cú pháp YAML `.github/workflows/ci-gate-g0.yml` (`3` jobs: `web-security-and-typecheck`, `playwright-e2e-gate-g0`, `avalonia-mobile-headless` — `125` tests) và `docker-compose.yml` (`4` services: `db`, `redis`, `migrate`, `app`) đều `OK`.
   - Kiểm chứng trực tiếp `public/openapi.json` (`OpenAPI 3.1.0`, `v2.6.0`, `12` paths, `29` schemas, `0-drift`), `God-Component Guard` (`49` files, max `279 < 300` dòng, `0` vi phạm), `CSS Hygiene` (`0` `!important` trong `src/app/globals.css`), và `Dockerfile` (`USER nextjs` non-root + `HEALTHCHECK /api/health`).
   - Đối chiếu toàn bộ chuỗi phê duyệt `1.1 → 4.5` (`TDD`, `REVIEW/STRIDE` `10/10` OWASP & `6/6` STRIDE, `UX-REFLECTION` `4/4` trục, `QA-REPORT` `125/125` PASS, `QA-SIGNOFF` `GO` `P0=P1=P2=0`, CI Gate G1) xác nhận đạt **`10/10` tiêu chí `GATE G1` (`MASTER-PLAN §7.3`)**.
2. **Xuất bản biên bản phê duyệt phát hành & cập nhật `SDLC-INDEX` (`v1.4`):**
   - Ban hành `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.{md,docx,pdf}` kèm Runbook cắt chuyển Production không gián đoạn, danh sách biến môi trường `Fail-Closed` (`AUTH_SECRET ≥ 32`, `ENCRYPTION_KEY = 64 hex`, `ZALO_WEBHOOK_SECRET / oaSecretKey`), Rollback Plan `< 90s` (`Rule R6`) và bảng mở khóa **Wave 2 (`PLAN-06`, `PLAN-07`, `PLAN-08`)**.
   - Cập nhật `docs/SDLC-INDEX.{md,docx,pdf}` lên `v1.4` ghi nhận chính thức biên bản phát hành `GATE G1` (bảo toàn thứ tự `01..17` theo `Rule R13`).
3. **Đóng sổ `PLAN-MASTER.md` (`status: done`):**
   - Cập nhật `STEP-4.6` (`status: done`), đóng `PLAN-MASTER.md` (`status: done`, tick `[x]` toàn bộ Artifacts, dòng `4.6` thành `✅`), xuất đủ `.docx` + `.pdf` cho cả `PLAN-MASTER.md` và `STEP-4.6`.

## Artifact
- `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.md`, `.docx`, `.pdf`
- `docs/SDLC-INDEX.md`, `.docx`, `.pdf` (`v1.4`)
- `docs/plans/PLAN-wave1-ui-web-desktop-avalonia-g1-2026-12-06/steps/STEP-4.6-dol-gate-g1-release-approval.md`, `.docx`, `.pdf`
- `docs/plans/PLAN-wave1-ui-web-desktop-avalonia-g1-2026-12-06/PLAN-MASTER.md`, `.docx`, `.pdf` (`status: done`)

## Quyết định quan trọng
- **Phán quyết chính thức:** **`✅ GATE G1 PASSED — APPROVED FOR PRODUCTION RELEASE & UNLOCKING WAVE 2 (PLAN-06, PLAN-07, PLAN-08)`**.
- **Chiến lược Rollback `< 90s` không mất dữ liệu (`Rule R6`):** Do `0.3.0-wave1-gate-g1` tương thích `100%` với lược đồ PG17 `PLAN-02`, việc Rollback chỉ cần lùi `IMAGE_TAG` container `app` bằng `docker compose up -d --no-deps app`.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Toàn bộ Làn sóng 1 (`Wave 1`: `PLAN-02 + PLAN-03 + PLAN-04 + PLAN-05 = 320 MD`) đã hoàn tất, đạt `10/10` tiêu chí `GATE G1`, `125/125` tests PASS, `49/49` files `< 300` dòng, `0` `!important`, `OpenAPI 3.1.0` `29/12` `0-drift`, `QA Sign-off GO`, `DEPLOY-wave1-gate-g1` đã phê duyệt, `SDLC-INDEX` v1.4 & `CODE-GRAPH` v2.9 đã đồng bộ.
- watch_out:
  1. Mọi PR thuộc **Wave 2 (`PLAN-06: 168 MD`, `PLAN-07: 104 MD`, `PLAN-08: 58 MD`)** phải tiếp tục vượt qua cổng CI `.github/workflows/ci-gate-g0.yml` (God-Component Guard `< 300` dòng, `0` `!important`, `0-drift` `public/openapi.json`, `125+` tests).
  2. Giữ nguyên kiến trúc **Dual-Mode** (`On-Premise 0-Redis` ↔ `Cloud HA`), nguyên tắc **Fail-Closed** (`AUTH_SECRET ≥ 32`, `ENCRYPTION_KEY 64 hex`, `ZALO_WEBHOOK_SECRET`), và **100% `KztekComponentAvalonia` (`Rule R9`)** + `G012` trên Mobile `A4`.
  3. Tại chặng `Gate G1 → Gate G2`, bắt đầu chuẩn hóa các tài liệu nền tảng vào `docs/sdlc/01_VS..17_Admin_Guide` theo `docs/SDLC-INDEX.md` v1.4.
- next_inputs: Khởi tạo kế hoạch Wave 2 (`PLAN-06`, `PLAN-07`, `PLAN-08`) dựa trên `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md`, `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.md`, `public/openapi.json`, `docs/SDLC-INDEX.md` v1.4 và `code-graph/CODE-GRAPH.md` v2.9.

## Commit
- Hash: (xem `git log -1` sau khi commit Bước 4.6)
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
