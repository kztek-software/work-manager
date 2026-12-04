---
step: 3.2
plan: ../PLAN-MASTER.md
agent: qa-engineer
status: todo
completed_at:
deps: ["3.1"]
---

# STEP 3.2 — Kiểm thử Ứng dụng Thật & Đo Benchmark PostgreSQL 17 (`DAG`, Rollup, Merge, FTS, Outbox & Regression)

## Input nhận
- Mã nguồn `PLAN-02` đã được Tech Lead ký `APPROVED` ở Bước 3.1.

## Nhiệm vụ
Khởi động máy chủ ứng dụng thật nối PostgreSQL 17 (`WorkingManager`), viết và chạy bộ kiểm thử E2E/Integration thực tế (`tests/e2e/plan02-backbone.spec.ts`) kiểm chứng: (1) Cây WBS 4 tầng + `recomputeAncestorsRollup` loại trừ `CANCELLED`; (2) Chặn vòng lặp `DAG` `A → B → C → A` trả `HTTP 422 < 15ms`; (3) `Field-Level Merge` đồng thời (`200` khi khác trường, `409` khi trùng trường); (4) Tìm kiếm tiếng Việt không dấu (`"lap dat barrier"` khớp `"Lắp đặt Barrier"`, `P95 ≤ 15ms`, cô lập quyền dự án); (5) `TransactionalOutbox` bền vững + `GET /api/sync/delta` + `OpenAPI 3.1`; (6) Regression `wave0-gate-g0.spec.ts` vẫn `PASS 100%` (tương thích ngược tuyệt đối với UI hiện tại); dọn sạch `COUNT([TEST]) = 0`.

## Definition of Done
- [ ] Toàn bộ `Playwright` (`wave0-gate-g0.spec.ts` + `plan02-backbone.spec.ts`) + `Vitest` + `dotnet test` đạt `100% PASS`.
- [ ] Đo đạc thực tế thời gian phản hồi `DAG Cycle Check < 15ms` và `Vietnamese FTS P95 ≤ 15ms`; dọn sạch `COUNT([TEST]) = 0`.
- [ ] Xuất bản `docs/qa/QA-REPORT-plan02-backbone-2026-12-04.md` (+ `.docx`, `.pdf`), cập nhật `STEP-3.2` + `PLAN-MASTER.md` + `git commit`.

## Đã làm


## Artifact
- 

## Quyết định quan trọng


## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: 
- watch_out: 
- next_inputs: 

## Commit
- Hash: 
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
