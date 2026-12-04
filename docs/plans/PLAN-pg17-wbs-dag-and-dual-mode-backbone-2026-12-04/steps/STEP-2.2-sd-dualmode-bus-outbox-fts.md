---
step: 2.2
plan: ../PLAN-MASTER.md
agent: senior-developer
status: done
completed_at: 2026-12-04T22:30:00+07:00
deps: ["2.1"]
---

# STEP 2.2 — Triển khai `OpenAPI 3.1`, Hạ tầng Kép `Dual-Mode Bus/Outbox`, Tìm kiếm Tiếng Việt Không Dấu & `Storage Adapter` (`A1-FEAT-02`)

## Input nhận
- `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md` và Handoff Payload từ Bước 2.1 (đã có sẵn schema & Prisma client mới).

## Nhiệm vụ
Thực thi `A1-FEAT-02`: xây dựng `src/contracts/*` bằng Zod + endpoint/script sinh `public/openapi.json` & `GET /api/openapi` chuẩn `OpenAPI 3.1` (bọc `withApiAuth` để khớp guard kiểm thử); nâng cấp `src/lib/bus.ts` / `src/lib/realtime-bus.ts` với `IRealtimeBus` (`PostgresListenNotifyBus` ↔ `RedisPubSubBus`); xây dựng `src/lib/durable-queue.ts` dựa trên bảng `TransactionalOutbox` (`FOR UPDATE SKIP LOCKED` + `DigestCoalescer 180s` `EC-09`) nối vào hệ thống thông báo; xây dựng `GET /api/search` tìm kiếm toàn văn tiếng Việt không dấu (`unaccent + tsvector + pg_trgm`, `P95 ≤ 15ms`); xây dựng `src/lib/storage-adapter.ts` (`LocalFsStorageAdapter` ↔ `S3MinioStorageAdapter`); viết Unit Tests `Vitest` và cập nhật `code-graph/CODE-GRAPH.md` + `.pdf` v2.6 (Rule R3).

## Definition of Done
- [x] `openapi.json` chuẩn `OpenAPI 3.1` phản ánh đầy đủ các contract mới; mọi route mới đều tuân thủ `api-auth-coverage.test.ts` (`71/71` routes: `62` protected + `9` public).
- [x] `IRealtimeBus` và `TransactionalOutbox` (`IDurableJobQueue` + `DigestCoalescer`) hoạt động bền vững trên PostgreSQL 17 mặc định và sẵn sàng chuyển mạch sang Redis qua biến môi trường.
- [x] `GET /api/search` tìm kiếm tiếng Việt không dấu chính xác và nhanh (`≤ 15ms`), tôn trọng phân quyền dự án của user; `IStorageAdapter` có đủ cả `LocalFs` và `S3Minio`.
- [x] `npx tsc --noEmit = 0`, `npm run build = 0`, toàn bộ `Vitest` PASS 100% (`12/12` suites, `65/65` tests), cập nhật `CODE-GRAPH.md` + `.docx`/`.pdf` v2.6, cập nhật `STEP-2.2` + `PLAN-MASTER.md` + `git commit`.

## Đã làm
1. **Nguồn Sự Thật Hợp Đồng `src/contracts/*` & Xuất Bản `OpenAPI 3.1.0` (`DEC-02`):**
   - Triển khai trọn bộ Zod v4 contracts (`common.ts`, `task-wbs.ts`, `dependency.ts`, `sync-merge.ts`, `search-outbox.ts`, `openapi-generator.ts`, `index.ts`): `TaskWbsSchema`, `SubtaskTier4Schema`, `TaskDependencySchema`, `FieldMergePatchSchema`, `FieldConflictResponseSchema`, `SyncDeltaResponseSchema`, `SearchQuerySchema`, `SearchResponseSchema`, `OutboxJobSchema`.
   - Sinh tài liệu chuẩn `OpenAPI 3.1.0` (`jsonSchemaDialect: "https://json-schema.org/draft/2020-12/schema"`) trực tiếp bằng `z.toJSONSchema(..., { target: "draft-2020-12" })` gốc của `zod@4.4.3`, xuất ra `public/openapi.json` qua `npm run openapi:generate` (`scripts/generate-openapi.ts`) và phục vụ runtime tại `GET /api/openapi` bọc `withApiAuth` (`Cache-Control: private, max-age=60`).
2. **Hạ Tầng Thời Gian Thực Kép `IRealtimeBus` (`src/lib/realtime-bus.ts` + `src/lib/bus.ts`):**
   - Hiện thực hóa `InMemoryRealtimeBus`, `PostgresListenNotifyBus` (mở lười đúng `01` kết nối `pg.Client` riêng cho `LISTEN kztek_realtime` tách khỏi `PrismaPg` pool, phát nội bộ `0ms` + `pg_notify` rút gọn an toàn `< 7.500 bytes`, tự kết nối lại lùi mũ `.unref()`, khử lặp 100% qua `originInstanceId`) và `RedisPubSubBus` (bộ mã hóa/giải mã khung dây `RESP2/RESP3` nhị phân thuần `node:net` / `node:tls` hỗ trợ `AUTH`, `SELECT`, `PING`, `SUBSCRIBE`, `PUBLISH`).
   - Giữ nguyên 100% chữ ký đồng bộ `publish(projectId, event)` và `subscribe(projectId, listener)` trong `src/lib/bus.ts`, tự chọn adapter qua `REALTIME_ADAPTER=postgres|redis|memory` / `INFRA_PROFILE=CLUSTER`.
3. **Hàng Đợi Bền Vững `TransactionalOutbox`, `DigestCoalescer 180s` (`EC-09`) & Chốt Hạn Ngạch Zalo ZNS (`BR-08`):**
   - Hiện thực hóa `src/lib/durable-queue.ts`: `PostgresOutboxQueue` ghi nguyên tử `enqueueInTransaction(tx, ...)` / `enqueue(...)`, worker chiếm hàng an toàn đa container `SELECT ... FOR UPDATE SKIP LOCKED` (kèm thu hồi khóa treo quá `5 phút`), lùi mũ `Exponential Backoff` (`5s → 30s → 2m → 10m → 30m` ±10% jitter), chuyển `DEAD_LETTER` sau `maxAttempts`, `DigestCoalescer` gom bão thông báo cùng khóa trong cửa sổ `180s` thành 1 bản tin tổng hợp, `RedisOutboxQueueAdapter` đánh thức liên node qua `kztek:outbox:wake`, và `tryAcquireZaloZnsQuota` khóa cứng `≤ 1` tin ZNS trả phí / `15 phút` trong `src/lib/zalo/notify.ts`.
   - Tích hợp mượt vào `src/lib/notification-queue.ts` & `src/lib/notifications.ts` mà không phá chữ ký hàm hiện có.
4. **Tìm Kiếm Toàn Văn Tiếng Việt Không Dấu (`src/lib/vietnamese-fts.ts` + `GET /api/search`):**
   - Khởi tạo lười `ensurePg17BackboneInitialized()`, tiền xử lý từ khóa `buildSafePrefixTsQuery` loại bỏ triệt để mọi toán tử `tsquery` / SQL độc hại, kết hợp khớp mã chính xác (`+100`), `ts_rank_cd` trên `idx_task_fts_vi_gin` / `idx_ticket_fts_vi_gin` (`* 10`) và `public.similarity` `pg_trgm` trên `idx_task_title_unaccent_trgm_gin` (`* 3`) bằng `Prisma.sql` tham số hóa 100%.
   - Cô lập chặt theo quyền dự án (`ADMIN` tra cứu toàn hệ thống + ticket chưa gán dự án; thành viên thường chỉ tra cứu dự án mình tham gia, trả `403 FORBIDDEN_PROJECT` nếu truyền `projectId` trái phép; không bao giờ lộ `internalNotes`).
5. **Trừu Tượng Hóa Lưu Trữ `IStorageAdapter` (`src/lib/storage-adapter.ts` + tích hợp `/api/upload` & `/api/upload/public`):**
   - Triển khai `LocalFsStorageAdapter` (mặc định `/public/uploads`, chặn cứng Path Traversal `StorageSecurityError` trên `..`, `\0`, `:`, gắn `/*turbopackIgnore: true*/`) và `S3MinioStorageAdapter` (ký chuẩn AWS Signature Version 4 `AWS4-HMAC-SHA256` thuần `node:crypto` cho `putObject`, `getObject`, `deleteObject`, `exists`, `createPresignedPutUrl`, `createPresignedGetUrl`, khớp 100% vector chuẩn tài liệu AWS S3).
6. **Kiểm Thử Đơn Vị `Vitest`, `/verify-pr` & Xuất Bản `CODE-GRAPH` v2.6:**
   - Viết mới `tests/unit/openapi-contracts.test.ts` (3 tests), `tests/unit/dualmode-bus-and-outbox.test.ts` (7 tests), `tests/unit/storage-sigv4-and-fts.test.ts` (4 tests) và nâng `tests/unit/api-auth-coverage.test.ts` lên `71/71` routes (`62` protected + `9` public).
   - Cập nhật `code-graph/CODE-GRAPH.md` lên **v2.6** và xuất thành công `CODE-GRAPH.docx` + `CODE-GRAPH.pdf`.

### VERIFICATION REPORT (`/verify-pr`)
Generated: 2026-12-04 22:30 | By: Senior Developer (L4)

| # | Kiểm tra | Kết quả | Ghi chú |
|---|---|---|---|
| 1 | Build | PASS | `npm run build` (Next.js 16.3.1 Turbopack) — exit 0, 42/42 static pages, 71 API routes |
| 2 | Lint / Type-check | PASS | `npx next typegen` & `npx tsc --noEmit` — 0 lỗi TypeScript |
| 3 | Test | PASS | `npx vitest run` — 12/12 suites PASS, 65/65 tests PASS (`2.06s`); `.NET 8 Avalonia.Headless` PASS |
| 4 | Security Quick Note | PASS | 100% route mới bọc `withApiAuth` (`71/71`), FTS dùng `Prisma.sql` tham số hóa + tiền lọc `projectId`, `LocalFsStorageAdapter` chặn Path Traversal; chuyển Bước 3.1 chạy `/security-audit-stride` |
| 5 | Diff Self-review | PASS | Tách import lười `@/lib/prisma` trong `realtime-bus.ts` & `durable-queue.ts`, giữ nguyên 100% chữ ký `bus.ts` & `notifications.ts`, không sửa `prisma/schema.prisma` |
| 6 | CODE-GRAPH & R1 Docs | PASS | `code-graph/CODE-GRAPH.md` v2.6 xuất đủ `.docx` + `.pdf` |

**Tổng kết:** READY FOR REVIEW

## Artifact
- `src/contracts/common.ts`
- `src/contracts/task-wbs.ts`
- `src/contracts/dependency.ts`
- `src/contracts/sync-merge.ts`
- `src/contracts/search-outbox.ts`
- `src/contracts/openapi-generator.ts`
- `src/contracts/index.ts`
- `scripts/generate-openapi.ts`
- `public/openapi.json`
- `package.json`
- `src/app/api/openapi/route.ts`
- `src/lib/realtime-bus.ts`
- `src/lib/bus.ts`
- `src/lib/durable-queue.ts`
- `src/lib/notification-queue.ts`
- `src/lib/notifications.ts`
- `src/lib/zalo/notify.ts`
- `src/lib/vietnamese-fts.ts`
- `src/app/api/search/route.ts`
- `src/lib/storage-adapter.ts`
- `src/app/api/upload/route.ts`
- `src/app/api/upload/public/route.ts`
- `tests/unit/openapi-contracts.test.ts`
- `tests/unit/dualmode-bus-and-outbox.test.ts`
- `tests/unit/storage-sigv4-and-fts.test.ts`
- `tests/unit/api-auth-coverage.test.ts`
- `code-graph/CODE-GRAPH.md` (+ `CODE-GRAPH.docx`, `CODE-GRAPH.pdf`)

## Quyết định quan trọng
- **DEC-2.2-01 (Tách nạp lười `@/lib/prisma` trong `realtime-bus.ts` và `durable-queue.ts`):** Vì `src/lib/prisma.ts` kiểm tra fail-fast `DATABASE_URL` ngay khi nạp module, việc nạp động `await import("@/lib/prisma")` chỉ khi thực thi truy vấn PostgreSQL giúp mọi tiến trình kiểm thử đơn vị (In-Memory / Mock Redis RESP) chạy độc lập 0 phụ thuộc biến môi trường DB và không mở kết nối ngầm treo Vitest.
- **DEC-2.2-02 (Phân quyền tìm kiếm tường minh `resolveSearchAccessibleProjects`):** Khác với `resolveBoardProjects(user, "ALL")` chỉ lấy dự án thành viên để giảm tải Kanban, `GET /api/search` cho phép `ADMIN` hệ thống tra cứu toàn bộ dự án + ticket chưa gán dự án khi tìm toàn cục, trong khi khóa chặt `MEMBER`/`VIEWER` chỉ trong dự án mình tham gia (`403 FORBIDDEN_PROJECT` nếu truyền `projectId` ngoài quyền) và loại bỏ hoàn toàn `internalNotes`.
- **DEC-2.2-03 (Chống cảnh báo quét thư mục của Turbopack trên `LocalFsStorageAdapter`):** Sử dụng chú thích `/*turbopackIgnore: true*/` tại `path.resolve` cho đường dẫn tệp tải lên động giúp `next build` không đóng gói nhầm thư mục `/public/uploads` vào server bundle.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn thành 100% cả Phase 2 (`Bước 2.1` + `Bước 2.2` của `PLAN-02`): schema & migration PG17 hợp nhất trên DB `WorkingManager`, động cơ `DAG` / `Rollup` / `Field-Level Merge` / `Delta Sync`, hợp đồng `src/contracts/*` + `public/openapi.json` + `GET /api/openapi` (`OpenAPI 3.1.0`), `IRealtimeBus` (`PG LISTEN/NOTIFY` ↔ `Redis RESP`), `TransactionalOutbox` (`SKIP LOCKED` + `DigestCoalescer 180s` + trần Zalo ZNS `15m`), `GET /api/search` FTS tiếng Việt không dấu, `IStorageAdapter` (`LocalFs` ↔ `S3/MinIO` AWS SigV4), cập nhật `CODE-GRAPH.md` v2.6 (+ `.docx`/`.pdf`) và vượt toàn bộ cổng kiểm chứng (`tsc = 0`, `next build = 0`, `Vitest 12/12 suites • 65/65 tests PASS`, `71/71` routes chuẩn `KS-02`).
- watch_out: (1) Tổng số API routes hiện tại là **`71` (`62` protected bọc `withApiAuth` + `9` public allowlist)** — đã khóa cứng trong `tests/unit/api-auth-coverage.test.ts`; (2) Không chạy lại `npx prisma generate` khi không đổi schema để tránh khóa `query_engine-windows.dll.node` trên Windows; (3) Khi kiểm toán STRIDE ở Bước 3.1, đối chiếu trực tiếp 5 trục trong Mục 5 `TDD-plan02`: định danh schema tường minh trong hàm `IMMUTABLE` `public.kz_immutable_unaccent`, tham số hóa `Prisma.sql` 100% trong `src/lib/vietnamese-fts.ts` & `src/lib/durable-queue.ts`, cô lập dự án `resolveSearchAccessibleProjects` / `resolveBoardProjects`, chống Cross-Project IDOR trên `dependencies` / `parentId`, và chống Path Traversal trên `LocalFsStorageAdapter`.
- next_inputs: Tech Lead (`tech-lead-exec`, Bước 3.1) đọc `code-graph/CODE-GRAPH.md` v2.6, `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md` (Mục 5), diff của 2 commit Bước 2.1 (`5b399c2`) & Bước 2.2 để thực hiện Code Review toàn diện + `/verify-pr` + `/security-audit-stride` và xuất bản `docs/tech/REVIEW-plan02-stride-audit-2026-12-04.md` (+ `.docx`, `.pdf`).

## Commit
- Hash: 5912f4a
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
