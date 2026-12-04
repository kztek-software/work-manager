---
step: 1.1
plan: ../PLAN-MASTER.md
agent: tech-lead-exec
status: done
completed_at: 2026-12-04T21:40:00+07:00
deps: []
---

# STEP 1.1 — Thiết kế Kỹ thuật Chi tiết (`TDD`) & Schema PostgreSQL 17 Hợp Nhất cho Gói `PLAN-02`

## Input nhận
- `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`A1-FEAT-02`, `A1-FEAT-03`), `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` (`EPIC-01`, `EPIC-11`, `EPIC-12`, `BR-01..03`, `EC-02`, `EC-03`, `EC-09`), `docs/architecture/ADR-002-market-leader-product-roadmap.md` (`DEC-02`), `prisma/schema.prisma` và `code-graph/CODE-GRAPH.md` v2.5.2.

## Nhiệm vụ
Kiểm tra thực tế các PostgreSQL 17 extensions khả dụng trên CSDL `WorkingManager` (`ltree`, `unaccent`, `pg_trgm`), thiết kế `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md` đặc tả đầy đủ DDL Migration hợp nhất, thuật toán `Directed DFS` chặn vòng lặp `DAG` & `recomputeAncestorsRollup`, `Field-Level Merge` (`version` + `fieldUpdatedMap`), `OpenAPI 3.1` Zod contracts, `IRealtimeBus` (`PG LISTEN/NOTIFY` ↔ `Redis`), `TransactionalOutbox` + `IDurableJobQueue` (`SKIP LOCKED` + `DigestCoalescer`), Vietnamese FTS và `IStorageAdapter`.

## Definition of Done
- [x] Kiểm tra thực tế kết nối PostgreSQL 17 & extensions (`ltree`, `unaccent`, `pg_trgm`) trên DB hiện hành để chọn cú pháp SQL/Index chính xác 100%.
- [x] Xuất bản `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md` (+ `.docx`, `.pdf` & sơ đồ kiến trúc `.png` 300 DPI chuẩn Rule R1/R15).
- [x] Cập nhật `STEP-1.1` (kèm Handoff Payload 3 key) + `PLAN-MASTER.md` + `git commit`.

## Đã làm
1. **Kiểm chứng thực địa trên PostgreSQL 17.11 (`WorkingManager` tại `localhost:5432`) trong giao dịch `ROLLBACK` không ghi đè:**
   - Xác nhận cả 3 extensions chuẩn `ltree (1.3)`, `unaccent (1.1)` và `pg_trgm (1.6)` đều có sẵn và đều mang cờ **`trusted = true`** (tương thích 100% cả Windows PG17 local lẫn `postgres:17-alpine` trong Docker/CI mà không đòi quyền `SUPERUSER`).
   - Kiểm chứng trực tiếp biểu thức `''::ltree` (`nlevel = 0`), nhãn có dấu gạch ngang `'task-101.task_202'::ltree` (`nlevel = 2`), hàm `public.kz_immutable_unaccent(text)` (`IMMUTABLE PARALLEL SAFE STRICT` không dùng `SET` để Optimizer nội tuyến hóa 0-overhead, kèm `translate(..., 'đĐ', 'dD')`) và chỉ mục `GIST (("hierarchyPath"::ltree))` + `GIN` FTS/trigram chạy thành công 100%.
   - Xác nhận `zod@4.4.3` có sẵn hàm gốc `z.toJSONSchema(schema, { target: "draft-2020-12" })` tương thích trực tiếp `OpenAPI 3.1.0`.
2. **Soạn thảo & xuất bản `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md` (+ `.docx`, `.pdf`) kèm 2 sơ đồ kiến trúc `.png` `300 DPI` (`5.60" × 4.25"`):**
   - Đặc tả đầy đủ Prisma 7 schema mở rộng (`Task`, `Subtask`, `TaskDependency`, `TransactionalOutbox`, `SyncTombstone`), kịch bản DDL SQL hợp nhất + Rollback SQL + `pg17-bootstrap.ts`.
   - Đặc tả thuật toán thuần hàm `dag-cycle-checker.ts` (`detectDependencyCycle` `O(V+E) < 15ms`, `computeCriticalPath` Forward/Backward Pass, `computeBlockedState`), `task-rollup.ts` (`recomputeAncestorsRollup` loại trừ `CANCELLED`), `field-merge.ts` (`Auto-Merge 200 OK` vs `409 FIELD_CONFLICT`), `GET /api/sync/delta` & Cursor Pagination tương thích ngược.
   - Đặc tả `src/contracts/*` (`OpenAPI 3.1`), `IRealtimeBus` (`PostgresListenNotifyBus` 1 kết nối `LISTEN` riêng biệt ↔ `RedisPubSubBus` giao thức `RESP` thuần `node:net/tls` + chống lặp `originInstanceId`), `IDurableJobQueue` (`FOR UPDATE SKIP LOCKED` + `DigestCoalescer 180s`), `GET /api/search` FTS tiếng Việt không dấu `< 15ms` cô lập dự án và `IStorageAdapter` (`LocalFsStorageAdapter` ↔ `S3MinioStorageAdapter` AWS Signature V4 thuần `node:crypto`).

## Artifact
- `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md`
- `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.docx`
- `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.pdf`
- `docs/tech/images/plan02-pg17-wbs-dag-and-merge-engine.png`
- `docs/tech/images/plan02-dualmode-bus-outbox-fts-storage.png`

## Quyết định quan trọng
- **DEC-TDD-01 (Kiểu `hierarchyPath` trên Prisma 7):** Dùng `hierarchyPath String @default("")` trong `prisma/schema.prisma` kết hợp chỉ mục biểu thức SQL `GIST (("hierarchyPath"::public.ltree))` (không dùng `Unsupported("ltree")` thiếu default để bảo toàn 100% kiểu `prisma.task.create` / `update` cho 65 routes hiện hữu).
- **DEC-TDD-02 (Bổ sung `SyncTombstone` & `pg17-bootstrap.ts`):** Ghi vết xóa vật lý vào `SyncTombstone` trong `$transaction` để `GET /api/sync/delta` trả chính xác `deletedTaskIds` / `deletedDependencyIds`; đồng thời tạo `src/lib/pg17-bootstrap.ts` idempotent để cả luồng `prisma migrate deploy` lẫn `prisma db push` (trong Docker/CI) đều luôn có đủ extensions, hàm `kz_immutable_unaccent` và chỉ mục `GIST`/`GIN`.
- **DEC-TDD-03 (Zero Heavy SDK Bloat):** Sử dụng trực tiếp `z.toJSONSchema` của `zod@4.4.3`, `pg` sẵn có, `node:net/tls` cho Redis RESP Pub/Sub và `node:crypto` AWS Signature V4 cho S3/MinIO, không kéo thêm hàng chục MB dependencies ngoài.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã kiểm chứng thực tế PostgreSQL 17.11 (`WorkingManager`) xác nhận `ltree 1.3`, `unaccent 1.1`, `pg_trgm 1.6` đều khả dụng (`trusted = true`), `''::ltree` hợp lệ và `zod@4.4.3` có sẵn `z.toJSONSchema({ target: "draft-2020-12" })` — KHÔNG cần khảo sát lại DB extensions hay thiết kế lại lược đồ.
- watch_out: (1) Áp dụng TRỌN VẸN toàn bộ schema Prisma 7 & SQL Migration hợp nhất (gồm cả `Task` WBS, `Subtask` tầng 4, `TaskDependency`, `TransactionalOutbox`, `SyncTombstone`, hàm `public.kz_immutable_unaccent`, chỉ mục `GIST ltree` & `GIN FTS/trigram`) + chạy `npx prisma generate` MỘT LẦN ở Bước 2.1 để Bước 2.2 không đụng khóa `query_engine-windows.dll.node`; (2) Giữ `hierarchyPath String @default("")` (cấm dùng `Unsupported("ltree")` làm ẩn `prisma.task.create`); (3) Mọi route mới BẮT BUỘC xuất `export const GET/POST/DELETE = withApiAuth(...)` và cập nhật số đếm trong `tests/unit/api-auth-coverage.test.ts` (`65 → 68` ở Bước 2.1, `68 → 70` ở Bước 2.2); (4) `GET /api/board` và `GET /api/projects/[projectId]/tasks` khi KHÔNG truyền `cursor`/`limit` phải giữ nguyên 100% cấu trúc JSON hiện tại; `recomputeAncestorsRollup` bắt buộc loại trừ `status === "CANCELLED"` (`BR-01`, `BR-02`).
- next_inputs: Đọc trực tiếp Mục 2, Mục 3 và Mục 6 (hàng Bước 2.1) trong `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md` để triển khai Bước 2.1 (`A1-FEAT-03` + Unified PG17 Schema).

## Commit
- Hash: 61a858a
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
