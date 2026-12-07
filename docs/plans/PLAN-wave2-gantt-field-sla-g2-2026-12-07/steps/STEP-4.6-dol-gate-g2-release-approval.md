---
step: 4.6
plan: ../PLAN-MASTER.md
agent: devops-lead
status: done
completed_at: 2026-12-07
deps: ["4.5"]
---

# STEP 4.6 — Thẩm Định `Two-Eyes` Migration/Rollback PG17 Wave 2 & Toàn Bộ Cổng `GATE G2`, Xuất Biên Bản Phát Hành & Mở Khóa Wave 3 (`PLAN-09..11` → `GA 3.0`)

## Input nhận
- Toàn bộ chuỗi bằng chứng thẩm định `Two-Eyes` của Wave 2:
  - `docs/tech/TDD-wave2-gantt-field-sla-g2-2026-12-07.md` (Bước `1.1`)
  - `docs/tech/REVIEW-wave2-g2-stride-audit-2026-12-07.md` (Bước `4.1`)
  - `docs/qa/UX-REFLECTION-wave2-gate-g2-2026-12-07.md` (Bước `4.2`)
  - `docs/qa/QA-REPORT-wave2-gate-g2-2026-12-07.md` (Bước `4.3`)
  - `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.md` (Bước `4.4`)
  - `docs/deploy/INFRA-wave2-gate-g2-2026-12-07.md`, `.github/workflows/ci-gate-g0.yml`, `docs/SDLC-INDEX.md`, `code-graph/CODE-GRAPH.md` & Handoff Payload từ Bước `4.5` (`devops-engineer`).

## Nhiệm vụ
Thực hiện thẩm định `Two-Eyes` cuối cùng (`Rule R4`) của **DevOps Lead (L3)** đối xứng trên Migration/Rollback PG17 Wave 2 và toàn bộ cổng **`GATE G2`**, chính thức mở khóa **Wave 3 (`PLAN-09`, `PLAN-10`, `PLAN-11` → `GA 3.0`)**:
1. **Kiểm Toán Độc Lập `Two-Eyes` Hạ Tầng, Migration/Rollback & Tiêu Chí `GATE G2`:**
   - Kiểm chứng trực tiếp cú pháp YAML `.github/workflows/ci-gate-g0.yml` & `docker-compose.yml`, hợp đồng `public/openapi.json` (`OpenAPI 3.1.0` `0-drift`), `God-Component Guard` (`0` file ≥ 300 dòng, `0` `!important`), `Dockerfile` non-root + healthcheck, và biến môi trường Fail-Closed trong `.env.example`.
   - Đối soát đối xứng 1:1 giữa **UP Migration PG17 Wave 2** và **Safe Transactional DOWN Migration** trong `INFRA-wave2-gate-g2-2026-12-07.md` bảo đảm khôi phục an toàn không mất dữ liệu (`Rule R6`).
   - Xác minh đạt `100%` toàn bộ tiêu chí đóng cổng **`GATE G2`** (`MASTER-PLAN §7.3`) của trọn bộ Wave 2 (`PLAN-06: 168 MD` + `PLAN-07: 104 MD` + `PLAN-08: 58 MD` = `330 MD`).
2. **Xuất Bản Biên Bản Phê Duyệt Phát Hành `docs/deploy/DEPLOY-wave2-gate-g2-2026-12-07.md` (+ `.docx`, `.pdf` chuẩn Rule R1/R15 & G024):**
   - Kèm Runbook cắt chuyển Production có Migration PG17 (`pg_dump -Fc` trước cutover, 6 phép Smoke Test sau deploy), ngưỡng Rollback tự động (`Rule R6`) và bảng bàn giao Handoff Payload chính thức mở khóa 3 gói **Wave 3 (`310 MD` → `GA 3.0`)**:
     - **`PLAN-09`** (`PLAN-sovereign-ai-ollama-and-hybrid-rag` — `124 MD`)
     - **`PLAN-10`** (`PLAN-visual-automation-and-desktop-os-tools` — `68 MD`)
     - **`PLAN-11`** (`PLAN-executive-portfolio-sso-and-ga-release` — `118 MD`)
3. **Cập Nhật `docs/SDLC-INDEX.md` (+ `.docx`, `.pdf`) & Đóng Sổ `PLAN-MASTER.md` (`status: done`):**
   - Đánh dấu Bước `4.6` hoàn thành (`✅`) và chuyển trạng thái `PLAN-MASTER.md` sang `status: done`, tick `[x]` toàn bộ Artifacts, xuất `.docx` cho `STEP-4.6` và `PLAN-MASTER.md`, rồi `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Definition of Done
- [x] Thẩm định `Two-Eyes` xác nhận đối xứng Migration/Rollback PG17 Wave 2 và đạt `100%` tiêu chí đóng cổng **`GATE G2`**.
- [x] Xuất bản `docs/deploy/DEPLOY-wave2-gate-g2-2026-12-07.{md,docx,pdf}` (kèm Runbook, ngưỡng Rollback Rule R6 và bảng mở khóa `PLAN-09..11`).
- [x] Cập nhật `docs/SDLC-INDEX.{md,docx,pdf}`, cập nhật `STEP-4.6` (kèm Handoff Payload sang Wave 3) và đóng `PLAN-MASTER.md` (`status: done`) + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
1. **Kiểm toán độc lập `Two-Eyes` (Rule R4):**
   - Chạy diễn tập giao dịch an toàn `BEGIN → down.sql → kiểm đếm (0 bảng/0 chỉ mục/0 cột Wave 2, bảo toàn 100% bản ghi gốc) → migration.sql → kiểm đếm tái tạo (14 bảng/5 chỉ mục/18 cột) → ROLLBACK` trên `PostgreSQL 17.11 (WorkingManager)` — xác nhận đối xứng `1:1`, `0` mất dữ liệu, `0` tồn dư.
   - Xác minh cú pháp YAML bằng Python `yaml.safe_load` (`Exit 0`) cho `.github/workflows/ci-gate-g0.yml` (`3` jobs, `167` tests) và `docker-compose.yml` (`4` services Dual-Mode).
   - Xác minh `public/openapi.json` (`OpenAPI 3.1.0`, `v2.8.0`, `26` paths / `45` schemas, `git diff --exit-code = 0`), `God-Component Guard` (`83/83` files `< 300` dòng, max `297` dòng; `0` `!important` mới từ Wave 2, ghi nhận `QAL-NOTE-G2-01` dòng `734` dọn đầu Wave 3), `Dockerfile` (`USER nextjs` non-root + `HEALTHCHECK`), và `.env.example` đủ biến Fail-Closed Wave 2.
   - Đối soát đạt `10/10` tiêu chí đóng cổng **`GATE G2`** (`MASTER-PLAN §7.3`) của trọn bộ Wave 2 (`330 MD`).
2. **Xuất bản hồ sơ phát hành & đóng sổ Wave 2:**
   - Xuất bản `docs/deploy/DEPLOY-wave2-gate-g2-2026-12-07.{md,docx,pdf}` kèm Runbook cắt chuyển có Migration PG17 (`pg_dump -Fc`, 6 phép Smoke Test), kế hoạch Rollback 2 tầng (`< 90s` + `down.sql`, Rule R6) và bảng Handoff Payload chính thức mở khóa **Wave 3 (`PLAN-09: 124 MD`, `PLAN-10: 68 MD`, `PLAN-11: 118 MD` = `310 MD` → `GA 3.0`)**.
   - Cập nhật `docs/SDLC-INDEX.{md,docx,pdf}` lên `v1.6` (đánh dấu `GATE G2` đã đóng, giữ thứ tự `01_VS → 17_Admin_Guide` theo Rule R13).
   - Đóng `STEP-4.6.{md,docx,pdf}` và `PLAN-MASTER.{md,docx,pdf}` (`status: done`, tick `[x]` 100% artifacts).

## Artifact
- `docs/deploy/DEPLOY-wave2-gate-g2-2026-12-07.md` (+ `.docx`, `.pdf`)
- `docs/SDLC-INDEX.md` (+ `.docx`, `.pdf`) — `v1.6`
- `docs/plans/PLAN-wave2-gantt-field-sla-g2-2026-12-07/steps/STEP-4.6-dol-gate-g2-release-approval.md` (+ `.docx`, `.pdf`)
- `docs/plans/PLAN-wave2-gantt-field-sla-g2-2026-12-07/PLAN-MASTER.md` (+ `.docx`, `.pdf`, `status: done`)

## Quyết định quan trọng
- **Phán quyết chính thức (`Rule R4 & R7`):** DevOps Lead (L3) ký duyệt **`✅ GATE G2 PASSED — APPROVED FOR PRODUCTION RELEASE & UNLOCKING WAVE 3 (PLAN-09, PLAN-10, PLAN-11 → GA 3.0)`** cho bản `0.4.0-wave2-gate-g2` (tích lũy hoàn tất `730 / 1.040 MD` = `70.2%`).
- **Quyết định vận hành Production:** Duy trì Rollback 2 tầng (Tầng 1 đổi `IMAGE_TAG` `< 90s` không đụng DB; Tầng 2 `down.sql` nguyên tử đã kiểm chứng dry-run `1:1`) và bắt buộc cấu hình đủ khóa Fail-Closed (`GIT_WEBHOOK_SECRET`, `ZALO_WEBHOOK_SECRET`, `ZALO_ZNS_*`, `ENCRYPTION_KEY 64 hex`) trước cutover.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Toàn bộ Wave 0 (`80 MD`), Wave 1 (`320 MD`) và Wave 2 (`330 MD`) đã hoàn tất & đóng cổng `GATE G2` (`167/167` tests CI, `111/111` Zero-Trust routes, `OpenAPI 3.1.0` `45` schemas / `26` paths `0-drift`, `83/83` files `< 300` dòng, `OWASP 10/10`, `STRIDE 6/6`, đối xứng `UP ↔ DOWN 1:1`, `SDLC-INDEX` v1.6, `CODE-GRAPH` v3.1). Không xây dựng lại các nền tảng này trong Wave 3.
- watch_out: (1) Dọn `QAL-NOTE-G2-01` (`src/app/globals.css:734` kế thừa `origin/main` bằng prop `scrollHeight`) và `UXR-NOTE-G2-01..03` đầu Wave 3; (2) Bật đủ biến Fail-Closed Production (`GIT_WEBHOOK_SECRET`/`GITHUB_WEBHOOK_SECRET`/`GITLAB_WEBHOOK_TOKEN`, `ZALO_ZNS_*`, `ENCRYPTION_KEY 64 hex`); (3) Chuẩn bị sớm GPU Lab `Ollama` (`DEP-05`) cho `tcpdump 0-byte Egress`, bổ sung `pgvector` kèm `down.sql` đối xứng `1:1` cho Migration Wave 3 và chuẩn hóa đủ `17/17` tài liệu `docs/sdlc/01_VS..17_Admin_Guide` cho `GATE G3 GA`.
- next_inputs: `docs/deploy/DEPLOY-wave2-gate-g2-2026-12-07.md`, `docs/deploy/INFRA-wave2-gate-g2-2026-12-07.md`, `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`Chương 7–8`), `public/openapi.json` (`v2.8.0`), `docs/SDLC-INDEX.md` (`v1.6`), `code-graph/CODE-GRAPH.md` (`v3.1`) để khởi tạo Wave 3 (`PLAN-09: 124 MD`, `PLAN-10: 68 MD`, `PLAN-11: 118 MD`).

## Commit
- Hash: *(Chưa commit)*
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
