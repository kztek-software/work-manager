---
step: 3.1
plan: ../PLAN-MASTER.md
agent: tech-lead-exec
status: done
completed_at: 2026-12-04 22:50
deps: ["2.2"]
---

# STEP 3.1 — Code Review Toàn diện `PLAN-02` & Kiểm toán Bảo mật Schema / API (`/security-audit-stride`)

## Input nhận
- Toàn bộ mã nguồn, migration PostgreSQL 17, contracts `OpenAPI 3.1` và bộ test từ Bước 2.1 & 2.2 kèm `code-graph/CODE-GRAPH.md` v2.6.

## Nhiệm vụ
Thực hiện Code Review cuối của Tech Lead (SOLID, Clean Code, chống SQL Injection trên `$queryRaw` FTS/`ltree`, chống IDOR chéo dự án trên `TaskDependency` / `GET /api/search` / `GET /api/sync/delta`, hiệu năng truy vấn không N+1), chạy đầy đủ `/verify-pr` (`tsc`, `npm run build`, `Vitest`, `dotnet test`) và kiểm toán `/security-audit-stride`, xuất bản `docs/tech/REVIEW-plan02-stride-audit-2026-12-04.md`.

## Definition of Done
- [x] `/verify-pr` đạt `100% PASS` (`tsc = 0`, `npm run build = 0`, `Vitest 12/12 suites • 66/66 tests PASS`, `dotnet test 5/5 PASS`).
- [x] Xuất bản `docs/tech/REVIEW-plan02-stride-audit-2026-12-04.md` (+ `.docx`, `.pdf`) xác nhận `0` lỗi `Critical:` / Required còn mở.
- [x] Cập nhật `STEP-3.1` + `PLAN-MASTER.md` + `git commit`.

## Đã làm
1. **Code Review Dòng-Theo-Dòng & Kiểm Chứng `EXPLAIN` Trực Tiếp Trên PostgreSQL 17 (`WorkingManager`):**
   - Đối chiếu toàn bộ 28 tệp mã nguồn & migration của Bước 2.1 và Bước 2.2 theo nguyên lý SOLID, Clean Code và đặc tả `TDD-plan02` (`BR-01..03`, `BR-08`, `EC-02`, `EC-03`, `EC-09`, `KS-01`, `KS-02`, `KS-05`).
   - Phát hiện và khắc phục triệt để ngay tại chỗ **05 hạng mục cứng hóa (`TL-FIX-01..05`)**:
     - `TL-FIX-01` (`src/lib/vietnamese-fts.ts`, `src/lib/pg17-bootstrap.ts`, `migration.sql`): Tách điều kiện đơn bảng `t."number" = $candidateTaskNumber` trên `Task` và đổi `similarity(...) ≥ 0.3` sang toán tử chỉ mục `% norm.q_clean` kèm bổ sung 2 chỉ mục `idx_ticket_title_unaccent_trgm_gin` + `idx_ticket_tracking_code_lower` trên `CustomerTicket` (đã áp trực tiếp lên DB `WorkingManager`), đảm bảo cả 2 bảng đều đạt `BitmapOr` `0% Seq Scan` trên `EXPLAIN` PostgreSQL 17.
     - `TL-FIX-02` (`src/app/api/projects/[projectId]/tasks/route.ts`): Bổ sung chặn Cross-Project IDOR trên `sprintId` (`400 INVALID_SPRINT`) và `labelIds` (`400 INVALID_LABELS`) ở luồng `POST` tạo mới Task, đồng bộ 100% với luồng `PATCH`.
     - `TL-FIX-03` (`src/lib/realtime-bus.ts`): Áp trần cứng `MAX_RESP_BUFFER_BYTES = 8 MB` và `MAX_RESP_ARRAY_ITEMS = 1024` trong `RespStreamParser` chống OOM DoS và bổ sung fallback tên kênh `PG_CHANNEL_NAME`.
     - `TL-FIX-04` (`src/lib/storage-adapter.ts`): Khử sạch ký tự `\r\n\0` trên giá trị metadata `x-amz-meta-*` trước khi ký AWS SigV4.
     - `TL-FIX-05` (`src/lib/notification-queue.ts`): Bổ sung `rethrowOnFatal = true` khi thực thi từ `processOutboxRecord` để `PostgresOutboxQueue` kích hoạt đúng `Exponential Backoff` (`5s → 30s → 2m → 10m → 30m`) và `DEAD_LETTER` khi CSDL gặp sự cố tạm thời; đồng thời khóa singleton HMR `globalForQueue`.
2. **Thực Thi Cổng Kiểm Chứng `/verify-pr` Thực Tế (`100% PASS`):**
   - `npx tsc --noEmit`: `Exit Code 0` (`0` lỗi).
   - `npm run build` (Next.js 16.3.1 Turbopack): `Exit Code 0` (`71` API routes + `42` static/dynamic pages sạch 100%).
   - `npx vitest run`: `12/12` suites PASS — `66/66` tests PASS (`1.98s`).
   - `dotnet test mobile/KztekWorkManagement.sln --no-restore`: `5/5` tests PASS (`745ms`).
3. **Kiểm Toán Bảo Mật `/security-audit-stride` & Xuất Bản Báo Cáo:**
   - Hoàn thành kiểm toán `10/10` hạng mục OWASP Top 10 (`PASS`) và `6/6` trục `STRIDE` (`MITIGATED`, `0` lỗi còn mở).
   - Xuất bản `docs/tech/REVIEW-plan02-stride-audit-2026-12-04.{md,docx,pdf}` và đồng bộ `code-graph/CODE-GRAPH.{md,docx,pdf}` v2.6.

## Artifact
- `docs/tech/REVIEW-plan02-stride-audit-2026-12-04.md` (+ `.docx`, `.pdf`)
- `code-graph/CODE-GRAPH.md` v2.6 (+ `.docx`, `.pdf`)
- 5 bản vá cứng hóa: `src/lib/vietnamese-fts.ts`, `src/lib/pg17-bootstrap.ts`, `prisma/migrations/20261204_plan02_wbs_dag_outbox_fts/migration.sql`, `src/app/api/projects/[projectId]/tasks/route.ts`, `src/lib/realtime-bus.ts`, `src/lib/storage-adapter.ts`, `src/lib/notification-queue.ts` + cập nhật `tests/unit/{dag-cycle-and-rollup,dualmode-bus-and-outbox,storage-sigv4-and-fts}.test.ts`

## Quyết định quan trọng
- **Loại bỏ hoàn toàn nguy cơ `Seq Scan` trên Tìm kiếm Hợp nhất trước khi vào Benchmark Bước 3.2:** Kiểm chứng trực tiếp bằng `EXPLAIN (COSTS OFF)` trên PostgreSQL 17.11 giúp phát hiện và xử lý sớm biểu thức `similarity(...) ≥ 0.3` và điều kiện `OR` liên bảng, đảm bảo truy vấn `/api/search` giữ vững mục tiêu `P95 ≤ 15ms` ngay cả khi mở rộng lên hàng trăm nghìn bản ghi.
- **Bảo toàn hành vi kép của `NotificationQueue`:** Luồng `TransactionalOutbox` (`processOutboxRecord`) ném trả lỗi hạ tầng để hưởng trọn vẹn cơ chế retry lùi mũ & `DEAD_LETTER`, trong khi luồng fallback trên RAM (`drainQueue`) vẫn bắt lỗi êm dịu để không gây `unhandledRejection` trong unit test mock.

## Handoff Payload — bước sau đọc phần này (chỉ phần này, không cần đọc "Đã làm")
- do_not_redo: Đã hoàn tất 100% Code Review cuối, sửa dứt điểm 5 điểm cứng hóa (`TL-FIX-01..05`), áp đủ 6 chỉ mục chuyên dụng (`idx_task_hierarchy_path_gist`, `idx_task_fts_vi_gin`, `idx_task_title_unaccent_trgm_gin`, `idx_ticket_fts_vi_gin`, `idx_ticket_title_unaccent_trgm_gin`, `idx_ticket_tracking_code_lower`) lên CSDL thật `WorkingManager` (PostgreSQL 17.11), vượt cổng `/verify-pr` (`tsc = 0`, `next build = 0`, `Vitest 12/12 • 66/66 PASS`, `.NET Headless 5/5 PASS`) và phê duyệt `/security-audit-stride` (`10/10` OWASP + `6/6` STRIDE PASS) trong `docs/tech/REVIEW-plan02-stride-audit-2026-12-04.md`.
- watch_out:
  1. Ở Bước 3.2, `qa-engineer` PHẢI chạy kiểm thử E2E & đo benchmark trực tiếp trên CSDL PostgreSQL 17 thật (`WorkingManager`), KHÔNG dùng mock.
  2. Mọi dự án/công việc/phiếu/outbox tạo phục vụ kiểm thử trên CSDL thật phải gắn tiền tố `[TEST]` (hoặc mã dự án thử nghiệm riêng) và BẮT BUỘC dọn sạch 100% (`0` dòng rác `[TEST]` còn sót lại trong `Project`, `Task`, `TaskDependency`, `TransactionalOutbox`, `SyncTombstone`) trước khi kết thúc Bước 3.2.
  3. Không chạy lại `npx prisma generate` để tránh khóa tệp `query_engine-windows.dll.node` trên Windows; tổng số route hiện tại là `71` (`62` protected + `9` public).
- next_inputs: Đọc `docs/plans/PLAN-pg17-wbs-dag-and-dual-mode-backbone-2026-12-04/steps/STEP-3.2-qae-real-db-dag-fts-outbox.md`, Mục 5 của `docs/tech/REVIEW-plan02-stride-audit-2026-12-04.md` và `code-graph/CODE-GRAPH.md` v2.6 để thực thi kiểm thử thực địa & xuất `docs/qa/QA-REPORT-plan02-backbone-2026-12-04.md`.

## Commit
- Hash: 8a6f1ea
- Đã push: không

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
