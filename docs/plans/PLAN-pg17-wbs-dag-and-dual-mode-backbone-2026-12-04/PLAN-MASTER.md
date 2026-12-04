---
task: pg17-wbs-dag-and-dual-mode-backbone
created: 2026-12-04
updated: 2026-12-05
status: done
workflow: WF-FEATURE
priority: P0
---

# PLAN MASTER: Thực Thi Gói PLAN-02 (Wave 1 Backbone) — Lõi PostgreSQL 17 WBS 4 Tầng (`ltree`), Đồ Thị Phụ Thuộc `DAG`, Hạ Tầng Kép `Dual-Mode Bus/Outbox`, `OpenAPI 3.1` & Tìm Kiếm Tiếng Việt Bỏ Dấu

> File này CHỈ chứa tổng quan + trạng thái. Chi tiết từng bước (mô tả đầy đủ, Handoff Payload, artifact chi tiết) nằm ở `steps/STEP-[N.M]-[tên].md` tương ứng — xem cột "Step file" bên dưới.

## Mô tả
Triển khai trọn vẹn gói nền móng của **Wave 1 (`PLAN-02` — `84 MD`, mức ưu tiên `P0`)** bao phủ hai hạng mục lõi `A1-FEAT-02` và `A1-FEAT-03` trong `MASTER-PLAN-multi-app-roadmap-2026-12-03.md` và `ADR-002`, mở khóa toàn bộ hợp đồng dữ liệu và hạ tầng cho `PLAN-03` (Web 60fps Grid & Peek Drawer), `PLAN-04` (Desktop 3-Pane) và `PLAN-05` (Mobile Avalonia R9):
1. **Mở rộng Lõi PostgreSQL 17 WBS 4 Tầng (`ltree`), Đồ thị Phụ thuộc `DAG`, Hòa giải Xung đột Cấp Trường & Đồng bộ Vi sai (`A1-FEAT-03`):**
   - Mở rộng `prisma/schema.prisma` + Migration PostgreSQL 17 tương thích ngược 100%: `Task` thêm `parentId`, `hierarchyLevel (1..3: EPIC/STORY/TASK)`, `hierarchyPath` (`ltree` / chuẩn hóa đường dẫn có chỉ mục tăng tốc truy vấn cây con), `estimatedHours`, `progressPercent`, `version` (`@default(1)`), `fieldUpdatedMap` (`Json?`); nâng cấp `Subtask` (Tầng 4 bổ sung `assigneeId`, `dueDate`, `estimatedHours`); tạo bảng `TaskDependency` (`blockerTaskId`, `blockedTaskId`, `type: FINISH_TO_START | START_TO_START | FINISH_TO_FINISH | RELATES_TO`).
   - Xây dựng Domain Engine thuần hàm `src/lib/dag-cycle-checker.ts` (`Directed DFS < 15ms` chặn mọi chu trình `A → B → C → A` trả `HTTP 422 CYCLE_DETECTED` kèm chuỗi mã việc, tính `Critical Path` & cờ `isBlocked`, và `recomputeAncestorsRollup` tự cuộn tiến độ cha loại trừ `CANCELLED` theo `BR-01..03`).
   - Triển khai kiểm soát đồng thời lạc quan cấp trường `Field-Level Merge` (`version` + `fieldUpdatedMap` theo `EC-02`: tự gộp mượt khi 2 người sửa 2 trường khác nhau, chỉ trả `HTTP 409 FIELD_CONFLICT` khi đụng cùng 1 trường) kèm `GET /api/sync/delta` và Cursor Pagination trên API danh sách/board.
2. **Hợp đồng `OpenAPI 3.1`, Hạ tầng Kép Đa Chế độ (`Dual-Mode Bus/Outbox`), Tìm kiếm Tiếng Việt Không Dấu & `Storage Adapter` (`A1-FEAT-02`):**
   - Xây dựng `src/contracts/*` bằng Zod làm nguồn sự thật duy nhất và endpoint/script xuất tự động `openapi.json` chuẩn `OpenAPI 3.1`.
   - Thiết kế `IRealtimeBus` (`src/lib/realtime-bus.ts`: hỗ trợ `PostgresListenNotifyBus` mặc định cho On-Premise 1 máy chủ không cần cài thêm dịch vụ ngoài ↔ `RedisPubSubBus` khi cấu hình `REDIS_URL` cho Cloud HA Cluster) thay thế in-memory `Map` đơn lẻ.
   - Xây dựng bảng `TransactionalOutbox` + `IDurableJobQueue` (`src/lib/durable-queue.ts`: worker bền vững PostgreSQL `FOR UPDATE SKIP LOCKED` kèm adapter mở rộng Redis/BullMQ và `DigestCoalescer` gom bão thông báo `180s` theo `EC-09`, không mất thông báo khi restart container).
   - Kích hoạt PostgreSQL 17 `unaccent + tsvector + pg_trgm` tìm kiếm toàn văn tiếng Việt không dấu (`GET /api/search` trả kết quả `P95 ≤ 15ms`) và trừu tượng hóa `IStorageAdapter` (`LocalFsStorageAdapter` ↔ `S3MinioStorageAdapter`).

## Nguồn yêu cầu
- Yêu cầu gốc: Triển khai gói tiếp theo `PLAN-02` (`Wave 1 Backbone`) sau khi vượt Cổng `Gate G0` (`PLAN-01`).
- Hồ sơ gốc đã duyệt: `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`A1-FEAT-02`, `A1-FEAT-03`), `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` (`EPIC-01`, `EPIC-11`, `EPIC-12`, `BR-01..03`, `EC-02`, `EC-03`, `EC-09`), `docs/architecture/ADR-002-market-leader-product-roadmap.md` (`DEC-02`).
- Workflow: `WF-FEATURE` (Backend, DB Schema & Infrastructure — bỏ qua `UX-UI Reflection` vì không thay đổi giao diện theo `CORE.md` §3; bắt buộc chạy `/security-audit-stride` do thay đổi DB Schema).
- Agent chain: `TECH LEAD (TDD)` → `SENIOR DEV (PG17 Schema, ltree, DAG, Merge & Delta Sync)` → `SENIOR DEV (OpenAPI 3.1, Dual-Mode Bus/Outbox, Vietnamese FTS & Storage)` → `TECH LEAD (Review + STRIDE)` → `QA ENGINEER (Real-DB & API Benchmark)` → `QA LEAD (Sign-off)` → `DEVOPS ENGINEER (Dual-Mode Compose & CI)` → `DEVOPS LEAD (Release Approval)`

## Phases & Steps

> **Session isolation (GEMINI.md §16.5):** Mỗi bước ⬜/🔄 chạy tách session qua `invoke_subagent`, tự cập nhật step file, xuất DOCX/PDF (Rule R1), commit đúng các file thuộc bước đó (KHÔNG `git add -A`, KHÔNG `git push`), rồi cập nhật đúng 1 dòng status ở bảng dưới đây. *(Lưu ý Windows Prisma Engine Lock: Bước 2.1 chạy migration & `prisma generate` hợp nhất trước, sau đó Bước 2.2 nối tiếp ngay trên bộ kiểu Prisma mới sinh để triệt tiêu 100% lỗi khóa file `query_engine-windows.dll.node`).*

### Phase 1: Thiết kế Kỹ thuật Chi tiết (`TDD`) & Schema PostgreSQL 17 Hợp Nhất
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 1.1 | Thiết kế TDD cho Migration PostgreSQL 17 hợp nhất (`ltree`, `TaskDependency`, `TransactionalOutbox`, `unaccent + tsvector`), thuật toán `DAG DFS` / `Rollup` / `Field-Level Merge`, giao diện `Dual-Mode Bus/Queue/Storage` & `OpenAPI 3.1` | `tech-lead-exec` | ✅ | `steps/STEP-1.1-tl-plan02-backbone-tdd.md` | 2026-12-04 21:40 |

### Phase 2: Triển khai Lõi Dữ liệu PostgreSQL 17 & Hạ tầng Kép Đa Chế độ
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 2.1 | Thực thi Migration PG17 hợp nhất + `A1-FEAT-03`: Mở rộng `prisma/schema.prisma`, viết `dag-cycle-checker.ts` (`DFS < 15ms`, `Critical Path`, `recomputeAncestorsRollup` loại trừ `CANCELLED`), API Dependencies, `Field-Level Merge` (`EC-02`), `GET /api/sync/delta` & Cursor Pagination + `Vitest` suite | `senior-developer` | ✅ | `steps/STEP-2.1-sd-pg17-ltree-dag-and-sync.md` | 2026-12-04 22:05 |
| 2.2 | Thực thi `A1-FEAT-02` + Cập nhật `CODE-GRAPH`: Xây `src/contracts/*` + xuất `openapi.json` (`OpenAPI 3.1`), `IRealtimeBus` (`PG LISTEN/NOTIFY` ↔ `Redis`), `TransactionalOutbox` + `IDurableJobQueue` (`SKIP LOCKED` + `DigestCoalescer 180s`), `GET /api/search` FTS tiếng Việt không dấu (`< 15ms`), `IStorageAdapter` (`Local` ↔ `S3/MinIO`) + `Vitest` & `CODE-GRAPH` | `senior-developer` | ✅ | `steps/STEP-2.2-sd-dualmode-bus-outbox-fts.md` | 2026-12-04 22:30 |

### Phase 3: Kiểm toán Bảo mật Schema, Kiểm thử Hiệu năng Thực tế & Phê duyệt Lõi Wave 1
| # | Bước | Agent | Status | Step file | Hoàn thành lúc |
|---|------|-------|--------|-----------|-----------------|
| 3.1 | Code review toàn diện + chạy `/verify-pr` (`tsc = 0`, `npm run build`, `Vitest`, `dotnet test`) + kiểm toán `/security-audit-stride` cho DB Schema, FTS, Sync & Outbox | `tech-lead-exec` | ✅ | `steps/STEP-3.1-tl-review-and-schema-stride.md` | 2026-12-04 22:50 |
| 3.2 | Chạy ứng dụng thật với PostgreSQL 17: kiểm thử E2E & đo benchmark chặn vòng lặp `DAG` (`HTTP 422 < 15ms`), cuộn tiến độ 4 tầng, `Field-Level Merge` đồng thời, FTS tiếng Việt bỏ dấu (`P95 ≤ 15ms`), bền vững `TransactionalOutbox`, tương thích ngược `0%` hồi quy UI & dọn sạch `[TEST]` | `qa-engineer` | ✅ | `steps/STEP-3.2-qae-real-db-dag-fts-outbox.md` | 2026-12-04 23:20 |
| 3.3 | Thẩm định kết quả kiểm thử P0 (toàn vẹn dữ liệu, hiệu năng PG17, `0%` hồi quy) & ký **QA Release Sign-off** cho `PLAN-02` | `qa-lead` | ✅ | `steps/STEP-3.3-qal-plan02-signoff.md` | 2026-12-04 23:31 |
| 3.4 | Nâng cấp `docker-compose.yml` hỗ trợ 2 profile (`onprem-pg` mặc định & `cloud-redis` tùy chọn), cập nhật `.github/workflows/ci-gate-g0.yml` kiểm tra migration/extensions PG17 + `openapi.json` & cập nhật `docs/SDLC-INDEX.md` | `devops-engineer` | ✅ | `steps/STEP-3.4-doe-dualmode-compose-and-ci.md` | 2026-12-04 23:49 |
| 3.5 | Thẩm định an toàn Migration PostgreSQL 17, Rollback SQL & ký phê duyệt nghiệm thu `PLAN-02` mở khóa toàn diện cho `PLAN-03`, `PLAN-04`, `PLAN-05` | `devops-lead` | ✅ | `steps/STEP-3.5-dol-plan02-release-approval.md` | 2026-12-05 00:10 |

## Artifacts dự kiến (tổng)
- [x] `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md` (+ `.docx`, `.pdf`)
- [x] `prisma/schema.prisma`, `prisma/migrations/20261204_plan02_wbs_dag_outbox_fts/migration.sql`
- [x] `src/lib/dag-cycle-checker.ts`, `src/lib/task-rollup.ts`, `src/lib/field-merge.ts`, API Dependencies & `GET /api/sync/delta`
- [x] `src/contracts/*`, `public/openapi.json` (hoặc `/api/openapi`), `src/lib/realtime-bus.ts`, `src/lib/durable-queue.ts`, `src/lib/storage-adapter.ts`, `src/app/api/search/route.ts`
- [x] `code-graph/CODE-GRAPH.md` v2.7 (+ `.docx`, `.pdf`) & `docs/tech/REVIEW-plan02-stride-audit-2026-12-04.md` (+ `.docx`, `.pdf`)
- [x] `docs/qa/QA-REPORT-plan02-backbone-2026-12-04.md` & `docs/qa/QA-SIGNOFF-plan02-backbone-2026-12-04.md` (+ `.docx`, `.pdf`)
- [x] `docker-compose.yml` (Dual-Mode profiles), `.github/workflows/ci-gate-g0.yml`, `docs/SDLC-INDEX.md` & `docs/deploy/DEPLOY-plan02-backbone-2026-12-04.md` (+ `.docx`, `.pdf`)

## Blockers
Không có

## Quyết định / Ghi chú tổng
- **Tương thích ngược tuyệt đối 100% với UI hiện tại:** Mọi cột mới trên `Task` và `Subtask` đều có giá trị mặc định hợp lệ (`hierarchyLevel = 3`, `version = 1`, `progressPercent = 0`) hoặc nullable (`parentId = null`) để toàn bộ giao diện Web/Mobile/Desktop hiện hành tiếp tục chạy mượt `0%` lỗi trước khi `PLAN-03..05` nâng cấp UI.
- **Chống khóa tệp Prisma Engine trên Windows:** Bước 2.1 thực thi trọn vẹn migration PostgreSQL 17 hợp nhất và chạy `npx prisma generate` một lần sạch sẽ trước khi chuyển sang Bước 2.2.
- **Quy tắc R1 & R3:** Mọi file `.md` tạo/sửa xuất `.docx`/`.pdf` qua `scripts/md_to_docx_kztek.py`; cập nhật đầy đủ `code-graph/CODE-GRAPH.md` + `.pdf`.

## Lịch sử cập nhật
| Ngày | Cập nhật | Agent |
|------|----------|-------|
| 2026-12-04 | User xác nhận `ok`, khởi tạo `PLAN-MASTER.md` và 8 step files cho gói `PLAN-02` (`Wave 1 Backbone`) | task-planner |
| 2026-12-04 | Hoàn thành Bước 1.1: Kiểm chứng thực địa PostgreSQL 17.11 (`ltree`, `unaccent`, `pg_trgm`) & xuất bản `TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04` (`.md`, `.docx`, `.pdf` + 2 sơ đồ 300 DPI) | tech-lead-exec |
| 2026-12-04 | Hoàn thành Bước 2.1: Áp dụng Migration PG17 hợp nhất lên `WorkingManager` + `prisma generate`, triển khai `dag-cycle-checker.ts`, `task-rollup.ts`, `field-merge.ts`, `cursor-pagination.ts`, 4 API routes mới (`dependencies`, `critical-path`, `sync/delta`) & `51/51` Vitest PASS (`tsc = 0`) | senior-developer |
| 2026-12-04 | Hoàn thành Bước 2.2: Triển khai `src/contracts/*` + `public/openapi.json` & `GET /api/openapi` (`OpenAPI 3.1.0`), `IRealtimeBus` (`PG LISTEN/NOTIFY` ↔ `Redis RESP`), `TransactionalOutbox` (`SKIP LOCKED` + `DigestCoalescer 180s`), `GET /api/search` FTS tiếng Việt không dấu, `IStorageAdapter` (`LocalFs` ↔ `S3/MinIO` AWS SigV4), cập nhật `CODE-GRAPH.md` v2.6 (+ `.docx`/`.pdf`) & `65/65` Vitest PASS (`next build = 0`) | senior-developer |
| 2026-12-04 | Hoàn thành Bước 3.1: Code review toàn diện + sửa dứt điểm 5 điểm cứng hóa (`TL-FIX-01..05`: `BitmapOr` `0% Seq Scan` FTS PG17, chặn Cross-Project IDOR `sprintId`/`labelIds`, trần `8 MB` `RespStreamParser`, khử CRLF metadata S3, `rethrowOnFatal` Outbox retry), vượt `/verify-pr` (`tsc = 0`, `next build = 0`, `Vitest 66/66 PASS`, `.NET Headless 5/5 PASS`) & xuất bản `REVIEW-plan02-stride-audit-2026-12-04` (`10/10` OWASP + `6/6` STRIDE PASS) | tech-lead-exec |
| 2026-12-04 | Hoàn thành Bước 3.2: Viết & chạy `tests/e2e/plan02-backbone.spec.ts` trên Next.js 16 Production + `PostgreSQL 17.11 (WorkingManager)` đạt `82/82` tests PASS (`Playwright 11/11` + `Vitest 66/66` + `.NET Headless 5/5`), đo thực tế `DAG PG17+DFS P95 = 1.22ms (< 15ms)` & `Vietnamese FTS SQL P95 = 3.03ms / HTTP P95 = 11.97ms (≤ 15ms)`, `0%` hồi quy Wave 0, hậu kiểm `COUNT([TEST]) = 0` & xuất bản `QA-REPORT-plan02-backbone-2026-12-04` (`.md`, `.docx`, `.pdf`) | qa-engineer |
| 2026-12-04 | Hoàn thành Bước 3.3: Thẩm định độc lập (`Vitest 66/66 PASS`, `.NET Headless 5/5 PASS`, SQL Audit trực tiếp trên `PostgreSQL 17.11 WorkingManager`: `108/108` tasks toàn vẹn `ltree`, đủ 3 extensions + 10 indexes + 5 `CHECK` constraints, `COUNT([TEST]) = 0`, `P0 = P1 = P2 = 0`) & ký xuất bản `QA-SIGNOFF-plan02-backbone-2026-12-04` (`GO / RELEASE SIGN-OFF APPROVED`, `.md`, `.docx`, `.pdf`) | qa-lead |
| 2026-12-04 | Hoàn thành Bước 3.4: Nâng cấp `Dockerfile` (`pg17-bootstrap.ts` stage `migrate`), `docker-compose.yml` & `.env.example` hỗ trợ Dual-Mode (`On-Premise` mặc định `0` Redis & `--profile cloud-ha` / `cloud-redis` `redis:7-alpine`, `docker compose config` Exit `0` cả 2 chế độ), nâng cấp `.github/workflows/ci-gate-g0.yml` (`OpenAPI 3.1.0` 0-drift + `PG17` catalog audit + `82` tests gồm `plan02-backbone.spec.ts`), xuất bản `INFRA-plan02-dualmode-and-migration-2026-12-04` (kèm sơ đồ 300 DPI & `Safe Transactional DOWN Migration`), cập nhật `SDLC-INDEX` v1.1 & `CODE-GRAPH` v2.7 (+ `.docx`, `.pdf`) | devops-engineer |
| 2026-12-05 | Hoàn thành Bước 3.5 & Đóng sổ `PLAN-02` (`DONE`): Thẩm định `Two-Eyes` đối xứng `1-1` `UP ↔ DOWN` trên `PostgreSQL 17.11 WorkingManager` (`BEGIN ... ROLLBACK` dry-run `0` mất dữ liệu, `0` tồn dư, đồng bộ `DOL-FIX-01/02` vào `INFRA-plan02` v1.1), kiểm chứng `Dual-Mode Compose` (`Exit 0`) & `OpenAPI 3.1.0` (`0-drift`), đối soát đạt `100%` (`12/12`) DoD của `A1-FEAT-02` & `A1-FEAT-03`, cập nhật `SDLC-INDEX` v1.2 và ký xuất bản `DEPLOY-plan02-backbone-2026-12-04` (`APPROVED FOR PRODUCTION RELEASE` — mở khóa `PLAN-03`, `PLAN-04`, `PLAN-05`, đủ `.md`, `.docx`, `.pdf`) | devops-lead |

---
**Status icons:** ⬜ Todo | 🔄 In Progress | ✅ Done | 🛑 Blocked | ⏭️ Skipped
**Cách đọc nhanh:** đọc MASTER trước → nếu cần chi tiết bước cụ thể mới mở step file tương ứng.
