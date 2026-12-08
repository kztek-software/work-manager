---
step: 2.1
plan: ../PLAN-MASTER.md
agent: senior-developer
status: done
completed_at: 2026-12-04T22:05:00+07:00
deps: ["1.1"]
---

# STEP 2.1 — Triển khai Migration PG17 Hợp Nhất, WBS 4 Tầng (`ltree`), Đồ thị Phụ thuộc `DAG`, `Field-Level Merge` & `Delta Sync` (`A1-FEAT-03`)

## Input nhận
- `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md` và Handoff Payload từ Bước 1.1 (`tech-lead-exec`).

## Nhiệm vụ
Thực thi trọn vẹn Migration PostgreSQL 17 hợp nhất (cho cả `A1-FEAT-03` và `A1-FEAT-02`) + chạy `npx prisma generate`; hiện thực hóa `src/lib/dag-cycle-checker.ts` (`Directed DFS < 15ms`, `Critical Path`), `src/lib/task-rollup.ts` (`recomputeAncestorsRollup` loại trừ `CANCELLED` theo `BR-01..03`), `src/lib/field-merge.ts` (`Field-Level Merge` `EC-02`), các API quản lý quan hệ phụ thuộc (`POST/DELETE/GET /api/projects/[projectId]/tasks/[taskId]/dependencies` & `DELETE .../dependencies/[depId]`), hỗ trợ `parentId`/`hierarchyLevel`/`version` trên Task APIs, `GET /api/sync/delta` và Cursor Pagination + bộ Unit Tests `Vitest`.

## Definition of Done
- [x] Migration PostgreSQL 17 áp dụng sạch 100% lên DB `WorkingManager` không mất dữ liệu cũ (`108` tasks giữ nguyên 100%, backfill `hierarchyPath` đầy đủ), `npx prisma generate` & `npx tsc --noEmit` đạt `0` lỗi.
- [x] `dag-cycle-checker.ts` chặn mọi chu trình `A → B → C → A` trả `HTTP 422 CYCLE_DETECTED` trong `< 15ms`, cuộn `%` tiến độ cha chính xác 100% loại trừ `CANCELLED`.
- [x] `Field-Level Merge` tự động gộp khi sửa khác trường và trả `HTTP 409 FIELD_CONFLICT` khi đụng cùng trường; `GET /api/sync/delta` & Cursor Pagination hoạt động chuẩn xác; toàn bộ `Vitest` PASS 100% (`9/9` suites, `51/51` tests).
- [x] Cập nhật `STEP-2.1` + `PLAN-MASTER.md` + `git commit`.

## Đã làm
1. **Mở rộng Schema Prisma 7 Hợp Nhất, Áp dụng Migration PostgreSQL 17 & `pg17-bootstrap.ts`:**
   - Mở rộng `prisma/schema.prisma` cho cả `A1-FEAT-03` và `A1-FEAT-02`: thêm `parentId`, `hierarchyLevel`, `hierarchyPath` (`String @default("")`), `estimatedHours`, `progressPercent`, `version`, `fieldUpdatedMap` trên `Task`; nâng cấp `Subtask` tầng 4 (`assigneeId`, `dueDate`, `estimatedHours`, `position`, `createdAt`, `updatedAt`); khởi tạo 3 bảng mới `TaskDependency`, `TransactionalOutbox`, `SyncTombstone`.
   - Viết và áp dụng thành công `prisma/migrations/20261204_plan02_wbs_dag_outbox_fts/migration.sql` trực tiếp lên PostgreSQL 17.11 (`WorkingManager`): kích hoạt `ltree 1.3`, `unaccent 1.1`, `pg_trgm 1.6`, tạo hàm `public.kz_immutable_unaccent(text)` (`IMMUTABLE PARALLEL SAFE STRICT` kèm `translate(..., 'đĐ', 'dD')`), backfill 108 Task hiện có (`0` dòng rỗng `hierarchyPath`), tạo chỉ mục `GIST` (`idx_task_hierarchy_path_gist`) và 3 chỉ mục `GIN` (`idx_task_fts_vi_gin`, `idx_task_title_unaccent_trgm_gin`, `idx_ticket_fts_vi_gin`).
   - Tạo `src/lib/pg17-bootstrap.ts` (`ensurePg17BackboneInitialized()`) tích hợp vào `prisma/seed.ts` để đảm bảo cả luồng `prisma migrate deploy` lẫn `prisma db push` (Docker/CI) luôn có đủ extensions và chỉ mục; chạy `npx prisma generate` một lần sạch sẽ vào `src/generated/prisma`.
2. **Triển khai Động cơ Thuần Hàm `DAG`, `WBS 4-Tier Rollup`, `Field-Level Merge` & `Cursor Pagination`:**
   - `src/lib/dag-cycle-checker.ts`: `detectDependencyCycle` (Iterative Directed DFS `O(V + E)` đạt `< 2ms` trên `1.000` đỉnh / `2.500` cạnh, trả chính xác chuỗi mã chu trình `["KZ-10", "KZ-12", "KZ-15", "KZ-10"]`), `computeCriticalPath` (Kahn Topological Sort + Forward/Backward Pass tính `ES/EF/LS/LF/totalFloat/isCritical` loại trừ `CANCELLED`), `computeBlockedState` (`BR-03`).
   - `src/lib/task-rollup.ts`: `sanitizeLtreeLabel`, `validateHierarchyPlacement` (chặn tự làm cha, chặn chu trình cây WBS `422 HIERARCHY_CYCLE_DETECTED`, khóa trần `≤ 3` tầng Task `422 MAX_HIERARCHY_DEPTH_EXCEEDED`), `cascadeDescendantHierarchyPaths`, và `recomputeAncestorsRollup` cuộn ngược `Subtask → Task → Story → Epic` loại trừ tuyệt đối `status === "CANCELLED"` (`BR-01`, `BR-02`).
   - `src/lib/field-merge.ts` & `src/lib/task-activity.ts`: tích hợp `resolveFieldLevelMerge` (`EC-02`: tự gộp `autoMerged: true` khi sửa khác trường dù `baseVersion < dbTask.version`, hội tụ idempotent khi trùng giá trị đích, trả `409 FIELD_CONFLICT` khi đụng cùng trường, khóa ghi nguyên tử `updateMany WHERE version = task.version` có retry), chặn `MEMBER` đóng việc đang bị chặn (`422 TASK_BLOCKED` trừ khi `ADMIN/OWNER` gửi `overrideBlocked: true` có ghi `Activity`), và `executeTaskDelete` ghi vết nguyên tử `SyncTombstone` cho cả Task lẫn các cạnh `TaskDependency` bị cascade xóa.
   - `src/lib/cursor-pagination.ts`: mã hóa/giải mã con trỏ `base64url` cho phân trang bảng việc & đồng bộ vi sai.
3. **Triển khai REST APIs Mới & Mở Rộng Tương Thích Ngược 100%:**
   - Tạo mới 4 route files đều bọc `withApiAuth`:
     - `src/app/api/projects/[projectId]/tasks/[taskId]/dependencies/route.ts` (`GET`, `POST` chặn tự nối & chu trình `422 CYCLE_DETECTED`, chống Cross-Project IDOR, chặn `VIEWER`, và `DELETE` qua `?dependencyId=`)
     - `src/app/api/projects/[projectId]/tasks/[taskId]/dependencies/[depId]/route.ts` (`DELETE` ghi `SyncTombstone`)
     - `src/app/api/projects/[projectId]/critical-path/route.ts` (`GET` trả đường găng dự án/sprint + `blockedTaskIds`)
     - `src/app/api/sync/delta/route.ts` (`GET` trả `upsertedTasks`/`tasks`, `upsertedDependencies`/`dependencies`, `deletedTaskIds`, `deletedDependencyIds`, `nextCursor`, `hasMore`, `serverTime`/`serverTimestamp` cô lập theo quyền dự án)
   - Mở rộng `POST/PATCH/DELETE` Task, `Subtask` Tier 4, và bổ sung Cursor Pagination tùy chọn (`cursor`, `limit`, `parentId`) trên `GET /api/projects/[projectId]/tasks` & `GET /api/board` (giữ nguyên 100% cấu trúc JSON gốc khi không truyền `cursor`/`limit`).
4. **Kiểm thử Đơn vị & Verification Gate Thực tế:**
   - Viết `tests/unit/dag-cycle-and-rollup.test.ts` (7 tests, gồm benchmark `1.000` đỉnh / `2.500` cạnh `< 15ms`), `tests/unit/field-level-merge.test.ts` (8 tests), và cập nhật `tests/unit/api-auth-coverage.test.ts` (`65 → 69` routes: `60` protected + `9` public).
   - Chạy kiểm chứng thực tế:
     - `npx next typegen` & `npx tsc --noEmit` → **`0` lỗi**.
     - `npx vitest run` → **`9/9` test files PASS, `51/51` tests PASS** (`1.87s`).

## Artifact
- `prisma/schema.prisma`
- `prisma/migrations/20261204_plan02_wbs_dag_outbox_fts/migration.sql`
- `src/generated/prisma/*`
- `src/lib/pg17-bootstrap.ts`
- `prisma/seed.ts`
- `src/lib/dag-cycle-checker.ts`
- `src/lib/task-rollup.ts`
- `src/lib/field-merge.ts`
- `src/lib/cursor-pagination.ts`
- `src/lib/task-activity.ts`
- `src/lib/types.ts`
- `src/app/api/projects/[projectId]/tasks/route.ts`
- `src/app/api/projects/[projectId]/tasks/[taskId]/route.ts`
- `src/app/api/tasks/[taskId]/route.ts`
- `src/app/api/projects/[projectId]/tasks/[taskId]/subtasks/route.ts`
- `src/app/api/projects/[projectId]/tasks/[taskId]/subtasks/[subtaskId]/route.ts`
- `src/app/api/projects/[projectId]/tickets/[ticketId]/convert/route.ts`
- `src/app/api/projects/[projectId]/notion/import/route.ts`
- `src/app/api/board/route.ts`
- `src/app/api/projects/[projectId]/tasks/[taskId]/dependencies/route.ts`
- `src/app/api/projects/[projectId]/tasks/[taskId]/dependencies/[depId]/route.ts`
- `src/app/api/projects/[projectId]/critical-path/route.ts`
- `src/app/api/sync/delta/route.ts`
- `tests/unit/dag-cycle-and-rollup.test.ts`
- `tests/unit/field-level-merge.test.ts`
- `tests/unit/api-auth-coverage.test.ts`

## Quyết định quan trọng
- **DEC-2.1-01 (Hỗ trợ kép cả `DELETE .../dependencies/[depId]` lẫn `DELETE .../dependencies?dependencyId=`):** Triển khai cả route động `[depId]/route.ts` và query/body `DELETE` trên `dependencies/route.ts` (đều bọc `withApiAuth` và ghi `SyncTombstone`) để tương thích đồng thời cả đặc tả RESTful path param lẫn query param, nâng tổng số route API từ `65` lên `69` (`60` protected + `9` public).
- **DEC-2.1-02 (Tương thích kép tên trường trên `GET /api/sync/delta`):** Phản hồi đồng thời cả bộ khóa `upsertedTasks` / `upsertedDependencies` / `serverTime` và alias `tasks` / `dependencies` / `serverTimestamp` / `hasMore` để khớp thống nhất cho cả Web/Desktop/Mobile và bộ sinh `OpenAPI 3.1` ở Bước 2.2.
- **DEC-2.1-03 (Toàn vẹn Tombstone & Cây con khi xóa Task):** `executeTaskDelete` thu thập trước mọi cạnh `TaskDependency` gắn với Task sắp xóa để ghi đầy đủ `SyncTombstone(entityType="DEPENDENCY")` cùng `SyncTombstone(entityType="TASK")`, chuẩn hóa lại `hierarchyPath` cho các Task con trực tiếp bị đưa về gốc và gọi `recomputeAncestorsRollup` cho cha cũ ngay trong cùng `$transaction`.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất 100% mở rộng `prisma/schema.prisma`, áp dụng `migration.sql` lên PostgreSQL 17 `WorkingManager` (đã có đủ bảng `TransactionalOutbox`, `TaskDependency`, `SyncTombstone`, extensions `ltree` • `unaccent` • `pg_trgm`, hàm `public.kz_immutable_unaccent`, chỉ mục `idx_task_fts_vi_gin` • `idx_task_title_unaccent_trgm_gin` • `idx_ticket_fts_vi_gin` • `idx_task_hierarchy_path_gist`), tạo sẵn `src/lib/pg17-bootstrap.ts` (`ensurePg17BackboneInitialized()`) và chạy xong `npx prisma generate` — TUYỆT ĐỐI KHÔNG sửa lại `prisma/schema.prisma` và KHÔNG chạy lại `npx prisma generate` ở Bước 2.2 (tránh lỗi khóa file `query_engine-windows.dll.node` trên Windows)!
- watch_out: (1) Bước 2.1 đã thêm **4** route files bọc `withApiAuth` (`dependencies/route.ts`, `dependencies/[depId]/route.ts`, `critical-path/route.ts`, `sync/delta/route.ts`), nên tổng số route trong `tests/unit/api-auth-coverage.test.ts` hiện đang là **`69` (`60` protected + `9` public)**; khi Bước 2.2 thêm 2 route mới (`src/app/api/openapi/route.ts` và `src/app/api/search/route.ts`, bắt buộc dùng `export const GET = withApiAuth(...)` và cấm gọi `getSessionUser`/`requireUser`/`requireAuthUser` trực tiếp trong `route.ts`), hãy cập nhật `tests/unit/api-auth-coverage.test.ts` từ **`69 → 71` (`62` protected + `9` public)**; (2) Gọi `await ensurePg17BackboneInitialized()` lười 1 lần trong `/api/search` trước truy vấn FTS để an toàn trên cả môi trường chạy `prisma db push`; (3) Giữ nguyên chữ ký đồng bộ `publish(projectId, event)` & `subscribe(projectId, cb)` trong `src/lib/bus.ts` và giữ nguyên chữ ký các hàm `notifyTask*` trong `src/lib/notifications.ts`; (4) Trong môi trường `NODE_ENV === "test"` không đặt cờ mạng, `PostgresListenNotifyBus` & `PostgresOutboxQueue` không được mở kết nối socket/timer treo làm kẹt Vitest; (5) Cập nhật `code-graph/CODE-GRAPH.md` lên v2.6 (bao phủ đầy đủ cả Bước 2.1 và Bước 2.2) và xuất `.docx`/`.pdf` theo Rule R1 & R3.
- next_inputs: Đọc trực tiếp **Mục 4, Mục 5 và Mục 6 (hàng Bước 2.2)** trong `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md`, sử dụng các kiểu/hằng số đã có trong `src/generated/prisma/client`, `src/lib/pg17-bootstrap.ts`, `src/lib/dag-cycle-checker.ts`, `src/lib/field-merge.ts`, `src/lib/cursor-pagination.ts` và `src/lib/board-access.ts`.

## Commit
- Hash: 175833c
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
