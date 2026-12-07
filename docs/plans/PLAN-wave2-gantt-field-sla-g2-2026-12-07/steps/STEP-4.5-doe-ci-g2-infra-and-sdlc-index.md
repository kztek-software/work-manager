---
step: 4.5
plan: ../PLAN-MASTER.md
agent: devops-engineer
status: todo
completed_at: null
deps: ["4.4"]
---

# STEP 4.5 — Khóa Cứng CI `GATE G2`, Xuất `INFRA-wave2-gate-g2` (Kèm SQL Rollback An Toàn), Cập Nhật `SDLC-INDEX` & `CODE-GRAPH`

## Input nhận
- `docs/qa/QA-SIGNOFF-wave2-gate-g2-2026-12-07.md` & Handoff Payload từ Bước `4.4` (`qa-lead`).
- `.github/workflows/ci-gate-g0.yml`, `prisma/migrations/*_wave2_gantt_field_sla/*`, `.env.example`, `docs/SDLC-INDEX.md` v1.4, `code-graph/CODE-GRAPH.md` v3.0.

## Nhiệm vụ
Nâng cấp đường ống CI/CD, hạ tầng Migration/Rollback PostgreSQL 17 Wave 2 và đồng bộ toàn bộ hồ sơ quản trị SDLC (Rule R13, R15):
1. **Nâng Cấp `.github/workflows/ci-gate-g0.yml` Khóa Cứng Cổng `GATE G2`:**
   - Bổ sung bước chạy Migration PostgreSQL 17 Wave 2, kịch bản E2E `tests/e2e/wave2-gate-g2.spec.ts` vào tầng `playwright-e2e-gate-g0`, và mở rộng bộ `God-Component Guard (< 300 dòng/file)` phủ thêm toàn bộ thư mục UI mới của Wave 2 (`gantt`, `calendar`, `workload`, `docs`, `timesheet`, `custom-fields`, `portal`, `mobile`, `desktop`).
   - Giữ nguyên khóa `0` `!important` trong `globals.css`, `0-drift` cho `public/openapi.json` (`OpenAPI 3.1.0`), và kiểm định cú pháp YAML bằng `yaml.safe_load` (`Exit 0`).
   - Cập nhật `.env.example` bổ sung ghi chú biến môi trường Fail-Closed mới của Wave 2 (`GIT_WEBHOOK_SECRET`, `ZALO_ZNS_TEMPLATE_ID`, `ZALO_ZNS_ENABLED`, `UPLOAD_CHUNK_MAX_MB`).
2. **Xuất Bản Tài Liệu Hạ Tầng `docs/deploy/INFRA-wave2-gate-g2-2026-12-07.md` (+ `.docx`, `.pdf`):**
   - Ghi chi tiết cấu trúc Migration PostgreSQL 17 hợp nhất Wave 2 (UP DDL: toàn bộ bảng, `Partial Unique Index` đơn phiên `TimeLog`, `GIN` `Task.customFields`).
   - Cung cấp kịch bản **Safe Transactional DOWN Migration (SQL Rollback đối xứng 1:1)** bảo toàn 100% dữ liệu cũ (`Wave 0 + Wave 1`), hướng dẫn kiểm thử Rollback trên staging và tương thích Dual-Mode (`On-Premise 0-Redis` ↔ `Cloud HA`).
3. **Đồng Bộ `docs/SDLC-INDEX.md` & `code-graph/CODE-GRAPH.md` (+ `.docx`, `.pdf`):**
   - Cập nhật `docs/SDLC-INDEX.md` (giữ nguyên thứ tự `01_VS → 17_Admin_Guide` theo `Rule R13`, ghi nhận đầy đủ bộ hồ sơ bằng chứng Wave 2 đợt 2).
   - Cập nhật `code-graph/CODE-GRAPH.md` đồng bộ tuyệt đối với trạng thái cuối cùng sau `TL-FIX` / `UXR-FIX` / CI Gate G2 (+ `.docx`, `.pdf`).

## Definition of Done
- [ ] `.github/workflows/ci-gate-g0.yml` hợp lệ YAML (`Exit 0`), tích hợp `wave2-gate-g2.spec.ts`, Migration PG17 Wave 2 & mở rộng `God-Component Guard` (`0` vi phạm).
- [ ] `.env.example` cập nhật đầy đủ biến môi trường Fail-Closed Wave 2.
- [ ] Xuất bản `docs/deploy/INFRA-wave2-gate-g2-2026-12-07.{md,docx,pdf}` kèm SQL Rollback an toàn đối xứng 1:1.
- [ ] Cập nhật `docs/SDLC-INDEX.{md,docx,pdf}` & `code-graph/CODE-GRAPH.{md,docx,pdf}` + `STEP-4.5` (Handoff Payload 3 khóa) + `PLAN-MASTER.md` + `git commit` (KHÔNG `git add -A`, KHÔNG `git push`).

## Đã làm
*(Chưa thực hiện)*

## Artifact
- `.github/workflows/ci-gate-g0.yml` & `.env.example`
- `docs/deploy/INFRA-wave2-gate-g2-2026-12-07.md` (+ `.docx`, `.pdf`)
- `docs/SDLC-INDEX.md` (+ `.docx`, `.pdf`)
- `code-graph/CODE-GRAPH.md` (+ `.docx`, `.pdf`)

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
