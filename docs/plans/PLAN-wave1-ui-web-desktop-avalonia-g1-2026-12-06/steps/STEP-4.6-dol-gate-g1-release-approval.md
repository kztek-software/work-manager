---
step: 4.6
plan: ../PLAN-MASTER.md
agent: devops-lead
status: todo
completed_at: null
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
- [ ] Thẩm định `Two-Eyes` xác nhận đạt `100%` tiêu chí đóng cổng **`GATE G1`** (`PLAN-03 + PLAN-04 + PLAN-05`).
- [ ] Xuất bản `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.{md,docx,pdf}` (có Runbook triển khai, ngưỡng Rollback Rule R6 và bảng mở khóa `PLAN-06..08`).
- [ ] Cập nhật `docs/SDLC-INDEX.md` (+ `.docx`, `.pdf`), cập nhật `STEP-4.6` (kèm Handoff Payload sang Wave 2) và đóng `PLAN-MASTER.md` (`status: done`) + `git commit`.

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `docs/deploy/DEPLOY-wave1-gate-g1-2026-12-06.md` (+ `.docx`, `.pdf`) (dự kiến)
- `docs/SDLC-INDEX.md` (+ `.docx`, `.pdf`) (dự kiến)
- `docs/plans/PLAN-wave1-ui-web-desktop-avalonia-g1-2026-12-06/PLAN-MASTER.md` (`status: done`)

## Quyết định quan trọng
*(Sẽ ghi nhận khi thực thi)*

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: *(Điền sau khi hoàn thành)*
- watch_out: *(Điền sau khi hoàn thành)*
- next_inputs: *(Điền sau khi hoàn thành)*

## Commit
- Hash: —
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
