---
step: 3.2
plan: ../PLAN-MASTER.md
agent: qa-engineer
status: done
completed_at: 2026-12-04 23:20
deps: ["3.1"]
---

# STEP 3.2 — Kiểm thử Ứng dụng Thật & Đo Benchmark PostgreSQL 17 (`DAG`, Rollup, Merge, FTS, Outbox & Regression)

## Input nhận
- Mã nguồn `PLAN-02` đã được Tech Lead ký `APPROVED` ở Bước 3.1 (`0172ec7`) kèm `REVIEW-plan02-stride-audit-2026-12-04.md` và `code-graph/CODE-GRAPH.md` v2.6.

## Nhiệm vụ
Khởi động máy chủ ứng dụng thật nối PostgreSQL 17 (`WorkingManager`), viết và chạy bộ kiểm thử E2E/Integration thực tế (`tests/e2e/plan02-backbone.spec.ts`) kiểm chứng: (1) Cây WBS 4 tầng + `recomputeAncestorsRollup` loại trừ `CANCELLED`; (2) Chặn vòng lặp `DAG` `A → B → C → A` trả `HTTP 422 < 15ms`; (3) `Field-Level Merge` đồng thời (`200` khi khác trường, `409` khi trùng trường); (4) Tìm kiếm tiếng Việt không dấu (`"lap dat barrier"` khớp `"Lắp đặt Barrier"`, `P95 ≤ 15ms`, cô lập quyền dự án); (5) `TransactionalOutbox` bền vững + `GET /api/sync/delta` + `OpenAPI 3.1`; (6) Regression `wave0-gate-g0.spec.ts` vẫn `PASS 100%` (tương thích ngược tuyệt đối với UI hiện tại); dọn sạch `COUNT([TEST]) = 0`.

## Definition of Done
- [x] Toàn bộ `Playwright` (`wave0-gate-g0.spec.ts` + `plan02-backbone.spec.ts`) + `Vitest` + `dotnet test` đạt `100% PASS` (`82/82` automated tests PASS).
- [x] Đo đạc thực tế thời gian phản hồi `DAG Cycle Check < 15ms` (`PG17 + Directed DFS P50 = 0.78ms, P95 = 1.22ms`) và `Vietnamese FTS P95 ≤ 15ms` (`PG17 SQL P95 = 3.03ms, Server tookMs P95 = 6.53ms, HTTP Loopback P95 = 11.97ms`); dọn sạch `COUNT([TEST]) = 0`.
- [x] Xuất bản `docs/qa/QA-REPORT-plan02-backbone-2026-12-04.md` (+ `.docx`, `.pdf`), cập nhật `STEP-3.2` + `PLAN-MASTER.md` + `git commit`.

## Đã làm
1. **Xây dựng & Thực thi Bộ Kiểm thử E2E Thực Địa & Đo Benchmark `tests/e2e/plan02-backbone.spec.ts` (`6/6 PASS`):**
   - Khởi chạy máy chủ `Next.js 16.3.1` Production thật trên cổng cô lập `http://127.0.0.1:3012` kết nối trực tiếp vào `PostgreSQL 17.11` (`WorkingManager`) và đóng sạch tiến trình sau khi hoàn tất (`ACTIVE_TEST_PORTS = 0`).
   - **`TC-P02-01` (WBS 4 tầng `ltree` & `recomputeAncestorsRollup`):** Tạo cây `EPIC (L1) → STORY (L2) → 3 TASK (L3) → 2 Subtask (L4)`, xác nhận `hierarchyPath` chuẩn `ltree` (`<@` trả đủ `5` dòng), xác nhận khi đánh dấu `Task L3-C (10 pts, 20h)` sang `CANCELLED` thì cả `Story` lẫn `Epic` loại trừ sạch 100% nhánh `CANCELLED` (`storyPoints = 10`, `estimatedHours = 20`, `progressPercent = 50%`); chặn vượt độ sâu 3 tầng (`422 MAX_HIERARCHY_DEPTH_EXCEEDED`), chặn Cross-Project IDOR trên `parentId`/`sprintId`/`labelIds` (`400`) và chặn `VIEWER` (`403 FORBIDDEN_VIEWER`).
   - **`TC-P02-02` (Đồ thị `DAG`, `Critical Path`, `BR-03` & Benchmark `< 15ms`):** Kiểm chứng `GET .../critical-path`, chặn cạnh trùng (`409`) và liên dự án (`404`); đo `20` lần ấm chèn cạnh khép vòng `C → A` (`A → B → C → A`) trả đúng `HTTP 422 CYCLE_DETECTED` kèm `cycleCodes` với độ trễ **PG17 + `Directed DFS` đạt `P50 = 0.78ms`, `P95 = 1.22ms` (`< 15ms`)** (`HTTP Loopback Avg = 12.16ms`); xác nhận `MEMBER` giả mạo `overrideBlocked: true` vẫn bị chặn `422 TASK_BLOCKED`, chỉ `ADMIN/OWNER` truyền `overrideBlocked: true` mới vượt rào thành công kèm nhật ký kiểm toán.
   - **`TC-P02-03` (`Field-Level Merge` `EC-02`):** Bắn đồng thời (`Promise.all`) 2 yêu cầu `PATCH` cùng `baseVersion = 1` trên 2 trường rời nhau (`priority` vs `dueDate`) → cả hai trả `200 OK` (`autoMerged: true`, `version = 3`, bảo toàn 100% cả 2 trường); sửa trùng trường `title` với `baseVersion` cũ → trả đúng `409 FIELD_CONFLICT` kèm `conflictingFields: ["title"]` và `serverState`.
   - **`TC-P02-04` (Tìm kiếm Tiếng Việt Không Dấu `GET /api/search` & Benchmark `P95 ≤ 15ms`):** Xác nhận truy vấn không dấu & chữ `đ/Đ` (`"lap dat barrier dong da"`, `"dau doc the uhf"`, `"nhan dien bien so dem mua"`) khớp hạng `#1`, `0%` lộ `internalNotes`/`customerEmail`, chặn `401` ẩn danh và `403 FORBIDDEN_PROJECT` chéo dự án; `EXPLAIN (COSTS OFF)` kích hoạt `BitmapOr` trên `idx_task_fts_vi_gin` + `idx_task_title_unaccent_trgm_gin`; đo `25` truy vấn ấm đạt **PG17 SQL `P50 = 2.74ms / P95 = 3.03ms`**, **Server `tookMs` `P50 = 5.56ms / P95 = 6.53ms`**, **HTTP Loopback `P50 = 11.06ms / P95 = 11.97ms` (`≤ 15ms`)**.
   - **`TC-P02-05` (`TransactionalOutbox`, `GET /api/sync/delta` & `GET /api/openapi`):** Xác nhận worker `SKIP LOCKED` xử lý `TASK_ASSIGNED` sang `COMPLETED` và sinh `Notification` thật; xác nhận `DigestCoalescer 180s` gom `3` lần đổi trạng thái liên tiếp thành `1` dòng `COMPLETED` + `1` dòng `PENDING` (`coalescedCount = 2`, `coalesceDelaySec = 180`); kiểm chứng phân trang con trỏ `/api/sync/delta` trả đúng `SyncTombstone` (`deletedTaskIds`, `deletedDependencyIds`); xác nhận `/api/openapi` trả `401` ẩn danh, `200` xác thực chuẩn `OpenAPI 3.1.0`.
   - **`TC-P02-06` (Tương thích Ngược & `0%` Hồi quy Trình duyệt Thật):** Mở Chrome thật điều hướng qua `/`, `/board?projects=...`, `/desktop`, `/portal` (`HTTP 200`, `pageErrors = []`, bảo toàn JSON di sản khi không truyền `limit/cursor`).
2. **Chạy Trọn Bộ Hồi Quy 3 Tầng & Làm Sạch 100% Dữ Liệu `[TEST]`:**
   - Bổ sung dọn sạch bảng `TransactionalOutbox` và thông báo `%[TEST]%` (kể cả tiêu đề có emoji đầu dòng) vào `cleanupWave0TestRecords` trong `tests/e2e/wave0-gate-g0.spec.ts`.
   - Kết quả chạy đồng bộ: `Playwright 11/11 PASS (24.4s)` (`plan02-backbone.spec.ts 6/6` + `wave0-gate-g0.spec.ts 5/5`) + `Vitest 12/12 suites • 66/66 PASS (2.95s)` + `dotnet test 5/5 PASS (812ms)` = **`82/82` bài test PASS (`100%`)**.
   - Hậu kiểm SQL độc lập trên `WorkingManager` xác nhận `COUNT = 0` trên toàn bộ 10 bảng (`Project`, `Task`, `Subtask`, `TaskDependency`, `CustomerTicket`, `TransactionalOutbox`, `SyncTombstone`, `Notification`, `Attachment`, `User`).
3. **Xuất Bản Hồ Sơ Kiểm Thử (`Rule R1` & `R15`):**
   - Xuất bản `docs/qa/QA-REPORT-plan02-backbone-2026-12-04.{md,docx,pdf}` đầy đủ bảng số liệu thực đo `Min/P50/P95/Max/Avg`, log thực thi và bằng chứng hậu kiểm SQL.

## Artifact
- `tests/e2e/plan02-backbone.spec.ts`
- `tests/e2e/wave0-gate-g0.spec.ts` *(bổ sung dọn `TransactionalOutbox` & `%[TEST]%` Notification)*
- `docs/qa/QA-REPORT-plan02-backbone-2026-12-04.md` (+ `.docx`, `.pdf`)

## Quyết định quan trọng
- **Đo tách lớp độ trễ trên hạ tầng thật (PG17 SQL/Engine vs Server `tookMs` vs Full HTTP Loopback keep-alive):** Sử dụng `fetch` keep-alive trực tiếp tới `127.0.0.1:3012` kết hợp đo trực tiếp `pg.Pool` giúp loại bỏ nhiễu cầu nối IPC của trình duyệt Playwright, phản ánh trung thực hiệu năng của PostgreSQL 17.11 và Next.js 16 Production Server (`DAG PG17+DFS P95 = 1.22ms`, `FTS SQL P95 = 3.03ms`, `FTS HTTP P95 = 11.97ms`).
- **Khép kín dọn rác `TransactionalOutbox` cho cả bộ test Wave 0:** Vì bảng `TransactionalOutbox` lưu `aggregateId` đa hình (không gắn khóa ngoại cứng sang `Task`), việc bổ sung truy vấn dọn Outbox vào `wave0-gate-g0.spec.ts` đảm bảo dù chạy các file spec theo bất kỳ thứ tự nào trên CI thì bảng `TransactionalOutbox` và `Notification` vẫn luôn sạch tuyệt đối (`0` dòng tồn đọng).

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất 100% kiểm thử thực địa và đo benchmark trên `PostgreSQL 17.11 (WorkingManager)` + `Next.js 16.3.1` Production (`http://127.0.0.1:3012`), đạt **`82/82` bài kiểm thử tự động PASS (`Playwright 11/11` + `Vitest 66/66` + `.NET 8 Headless 5/5`)**, xác nhận `DAG PG17+DFS P95 = 1.22ms (< 15ms)`, `Vietnamese FTS SQL P95 = 3.03ms & HTTP P95 = 11.97ms (≤ 15ms)`, `0%` hồi quy Wave 0, đóng sạch tiến trình test server (`ACTIVE_TEST_PORTS = 0`), dọn sạch 100% dữ liệu `[TEST]` (`COUNT = 0` trên cả 10 bảng) và xuất bản `docs/qa/QA-REPORT-plan02-backbone-2026-12-04.{md,docx,pdf}`.
- watch_out:
  1. CSDL thật `WorkingManager` hiện đã ở trạng thái sạch tuyệt đối (`0` dòng `[TEST]`, `0` dòng `TransactionalOutbox`, `0` dòng `SyncTombstone`); `qa-lead` ở Bước 3.3 KHÔNG cần chạy lại benchmark tạo rác DB trừ khi muốn đối chứng đột xuất, và KHÔNG chạy `npx prisma generate` để tránh khóa tệp trên Windows.
  2. Mọi bảng biểu trong `QA-SIGNOFF-plan02-backbone-2026-12-04.md` ở Bước 3.3 phải tuân thủ `GOTCHAS G024` + `Rule R15` (cấm `<br>`, cấm `\|`, cấm LaTeX thô, xuất đủ `.docx` và `.pdf`).
- next_inputs: Đọc `docs/plans/PLAN-pg17-wbs-dag-and-dual-mode-backbone-2026-12-04/steps/STEP-3.3-qal-plan02-signoff.md`, `docs/qa/QA-REPORT-plan02-backbone-2026-12-04.md` và `docs/tech/REVIEW-plan02-stride-audit-2026-12-04.md` để thẩm định độc lập P0 và ký ban hành `docs/qa/QA-SIGNOFF-plan02-backbone-2026-12-04.md`.

## Commit
- Hash: 4217e3e
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
