---
step: 2.1
plan: ../PLAN-MASTER.md
agent: senior-developer
status: todo
completed_at:
deps: ["1.1"]
---

# STEP 2.1 — Triển khai Migration PG17 Hợp Nhất, WBS 4 Tầng (`ltree`), Đồ thị Phụ thuộc `DAG`, `Field-Level Merge` & `Delta Sync` (`A1-FEAT-03`)

## Input nhận
- `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md` và Handoff Payload từ Bước 1.1.

## Nhiệm vụ
Thực thi trọn vẹn Migration PostgreSQL 17 hợp nhất (cho cả `A1-FEAT-03` và `A1-FEAT-02`) + chạy `npx prisma generate`; hiện thực hóa `src/lib/dag-cycle-checker.ts` (`Directed DFS < 15ms`, `Critical Path`), `src/lib/task-rollup.ts` (`recomputeAncestorsRollup` loại trừ `CANCELLED` theo `BR-01..03`), `src/lib/field-merge.ts` (`Field-Level Merge` `EC-02`), các API quản lý quan hệ phụ thuộc (`POST/DELETE/GET /api/projects/[projectId]/tasks/[taskId]/dependencies`), hỗ trợ `parentId`/`hierarchyLevel`/`version` trên Task APIs, `GET /api/sync/delta` và Cursor Pagination + bộ Unit Tests `Vitest`.

## Definition of Done
- [ ] Migration PostgreSQL 17 áp dụng sạch 100% lên DB `WorkingManager` không mất dữ liệu cũ, `npx prisma generate` & `npx tsc --noEmit` đạt `0` lỗi.
- [ ] `dag-cycle-checker.ts` chặn mọi chu trình `A → B → C → A` trả `HTTP 422 CYCLE_DETECTED` trong `< 15ms`, cuộn `%` tiến độ cha chính xác 100% loại trừ `CANCELLED`.
- [ ] `Field-Level Merge` tự động gộp khi sửa khác trường và trả `HTTP 409 FIELD_CONFLICT` khi đụng cùng trường; `GET /api/sync/delta` & Cursor Pagination hoạt động chuẩn xác; toàn bộ `Vitest` PASS 100%.
- [ ] Cập nhật `STEP-2.1` + `PLAN-MASTER.md` + `git commit`.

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
