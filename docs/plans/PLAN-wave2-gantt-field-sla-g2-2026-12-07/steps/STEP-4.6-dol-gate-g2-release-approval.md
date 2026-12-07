---
step: 4.6
plan: ../PLAN-MASTER.md
agent: devops-lead
status: todo
completed_at: null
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
- [ ] Thẩm định `Two-Eyes` xác nhận đối xứng Migration/Rollback PG17 Wave 2 và đạt `100%` tiêu chí đóng cổng **`GATE G2`**.
- [ ] Xuất bản `docs/deploy/DEPLOY-wave2-gate-g2-2026-12-07.{md,docx,pdf}` (kèm Runbook, ngưỡng Rollback Rule R6 và bảng mở khóa `PLAN-09..11`).
- [ ] Cập nhật `docs/SDLC-INDEX.{md,docx,pdf}`, cập nhật `STEP-4.6` (kèm Handoff Payload sang Wave 3) và đóng `PLAN-MASTER.md` (`status: done`) + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `docs/deploy/DEPLOY-wave2-gate-g2-2026-12-07.md` (+ `.docx`, `.pdf`)
- `docs/SDLC-INDEX.md` (+ `.docx`, `.pdf`)
- `docs/plans/PLAN-wave2-gantt-field-sla-g2-2026-12-07/steps/STEP-4.6-dol-gate-g2-release-approval.md` (+ `.docx`)
- `docs/plans/PLAN-wave2-gantt-field-sla-g2-2026-12-07/PLAN-MASTER.md` (+ `.docx`, `status: done`)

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
