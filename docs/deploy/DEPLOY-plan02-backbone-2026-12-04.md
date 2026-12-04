# BIÊN BẢN THẨM ĐỊNH AN TOÀN MIGRATION POSTGRESQL 17, ĐỐI SOÁT NGHIỆM THU CUỐI & QUYẾT ĐỊNH PHÊ DUYỆT PHÁT HÀNH GÓI NỀN MÓNG WAVE 1 (`PLAN-02`): Mở Khóa Toàn Diện `PLAN-03`, `PLAN-04` & `PLAN-05`

- **Mã tài liệu:** `DEPLOY-plan02-backbone-2026-12-04`
- **Phiên bản:** `1.0` — Biên bản Thẩm định Hạ tầng & Lược đồ CSDL Cuối (`Two-Eyes Principle — Rule R4`), Đóng sổ Gói `PLAN-02` & Cấp phép Mở khóa Giao diện `Wave 1` (`Bước 3.5/8`)
- **Phiên bản phần mềm:** `0.2.0-wave1-backbone` (`Next.js 16.3.1 Standalone` • `PostgreSQL 17.11 ICU vi-VN + ltree/unaccent/pg_trgm` • `Redis 7-alpine Optional` • `.NET 8.0 Avalonia 11.0.10`)
- **Ngày thẩm định & phê duyệt:** `2026-12-05`
- **Người thẩm định & ký duyệt cuối:** `DevOps Lead (L3 — Lead)` — Báo cáo trực tiếp: `Engineering Manager (L2)` & `CTO (L1)`
- **Kế hoạch điều phối đóng sổ:** `docs/plans/PLAN-pg17-wbs-dag-and-dual-mode-backbone-2026-12-04/PLAN-MASTER.md` (`PLAN-02` — `84 Man-Days`, mức ưu tiên `P0`)
- **Bộ hồ sơ căn cứ thẩm định độc lập (`Two-Eyes Verification Chain`):**
  1. Quyết định Kiến trúc Chiến lược & Chốt Ngắt Mạch của CTO: `docs/architecture/ADR-002-market-leader-product-roadmap.md` (`DEC-02`, `KS-01`, `KS-02`, `KS-05`, `KS-06`)
  2. Kế hoạch Thực thi Tổng thể Đa Ứng dụng: `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`A1-FEAT-02: 46 MD`, `A1-FEAT-03: 38 MD`, `DEP-01`)
  3. Thiết kế Kỹ thuật Chi tiết Gói `PLAN-02`: `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md` (`Bước 1.1` — `#7294985`)
  4. Mã nguồn Lõi Dữ liệu PG17, Hợp đồng `OpenAPI 3.1.0` & Hạ tầng Kép: `Bước 2.1` (`#5b399c2`) & `Bước 2.2` (`#e41d623`)
  5. Báo cáo Code Review Cuối & Kiểm toán Bảo mật `/security-audit-stride`: `docs/tech/REVIEW-plan02-stride-audit-2026-12-04.md` (`Bước 3.1` — `#0172ec7`)
  6. Báo cáo Kiểm thử Thực địa PostgreSQL 17 & Biên bản `QA Release Sign-off`: `docs/qa/QA-REPORT-plan02-backbone-2026-12-04.md` (`#7450050`) & `docs/qa/QA-SIGNOFF-plan02-backbone-2026-12-04.md` (`Bước 3.3` — `#ab38d00`)
  7. Hướng dẫn Vận hành Hạ tầng Kép `Dual-Mode`, Cổng CI 3 Tầng & Kịch bản `Safe SQL Rollback`: `docs/deploy/INFRA-plan02-dualmode-and-migration-2026-12-04.md` *(v1.1)* & `docs/SDLC-INDEX.md` (`Bước 3.4` — `#5456815`)
- **Quyết định Chính thức của DevOps Lead:** **`✅ APPROVED FOR PRODUCTION RELEASE — UNLOCKING WAVE 1 PACKAGES PLAN-03, PLAN-04 & PLAN-05`**

---

## 1. Tóm Tắt Điều Hành & Hội Đồng Nghiệm Thu Đóng Sổ Gói `PLAN-02` (`Wave 1 Backbone`)

Thực hiện nguyên tắc kiểm soát chéo bắt buộc **Two-Eyes Principle (`Rule R4`)** và quy chế quản trị đường găng tại **Mục 7.2 & 8.1 `MASTER-PLAN`** cùng **Mệnh lệnh `DEC-02` của `ADR-002`**, `DevOps Lead (L3)` đã tiến hành thẩm định độc lập toàn diện đối với gói nền móng **`PLAN-02` (`84 Man-Days` — `Sprint 1–2` của `Wave 1`)**, bao gồm: kiểm tra đối xứng từng đối tượng giữa kịch bản nâng cấp lược đồ PostgreSQL 17 (`UP Migration`) và kịch bản khôi phục nguyên tử (`DOWN Migration`), chạy thử nghiệm giao dịch `BEGIN ... ROLLBACK` trực tiếp trên cơ sở dữ liệu thật `PostgreSQL 17.11 (WorkingManager)`, xác minh cấu hình container kép (`Mode A: On-Premise 0-Redis` ↔ `Mode B: Cloud HA Redis 7 + S3/MinIO`), kiểm định cổng CI `82/82` bài kiểm thử tự động + khóa `0-drift` cho `public/openapi.json` (`OpenAPI 3.1.0`), và đối soát định lượng `100%` tiêu chí hoàn thành (`DoD`) của hai hạng mục `A1-FEAT-02` và `A1-FEAT-03`.

Kết quả thẩm định xác nhận **100% (`12/12`) chỉ tiêu nghiệm thu định lượng của gói `PLAN-02` đạt trạng thái `PASS` tuyệt đối**, toàn bộ `4/4` rủi ro vận hành chuyển tiếp từ `QA-SIGNOFF` (`RISK-P02-01 → RISK-P02-04`) và `2/2` điểm tinh chỉnh đối xứng chỉ mục/snapshot phát hiện ở vòng rà soát cuối của DevOps Lead (`DOL-FIX-01`, `DOL-FIX-02`) đều đã được khóa cứng đồng bộ trước khi ký xuất bản.

| Cấp Thẩm Định Trong Chuỗi `WF-FEATURE` | Vai Trò & Thẩm Quyền | Mã Hồ Sơ & Commit Đối Chứng | Kết Quả Thẩm Định Độc Lập | Trạng Thái Ký Duyệt |
|---|---|---|---|---|
| **Tech Lead** | `L3 — Lead` *(Kiến trúc & Bảo mật)* | `REVIEW-plan02-stride-audit-2026-12-04` (`#0172ec7`) | `/verify-pr` xanh `100%` (`tsc = 0`, `next build = 0`); `OWASP Top 10` đạt `10/10 PASS`; `STRIDE` đạt `6/6 MITIGATED`; đóng sạch `TL-FIX-01..05`. | **`✅ APPROVED`** |
| **QA Engineer** | `L5 — Junior IC` *(Kiểm thử Thực địa)* | `QA-REPORT-plan02-backbone-2026-12-04` (`#7450050`) | `82/82` bài test tự động `PASS` trên PG17.11 thật; `DAG DFS P95 = 1.22ms (< 15ms)`; `VN FTS SQL P95 = 3.03ms / HTTP P95 = 11.97ms (≤ 15ms)`. | **`✅ VERIFIED`** |
| **QA Lead** | `L3 — Lead` *(Quyền `VETO` Rule R5)* | `QA-SIGNOFF-plan02-backbone-2026-12-04` (`#ab38d00`) | Kiểm toán SQL độc lập `108/108` Tasks hợp lệ `ltree`; `P0 = P1 = P2 = 0`; `COUNT([TEST]) = 0` trên 10 bảng; **không kích hoạt `VETO`**. | **`✅ GO / SIGN-OFF`** |
| **DevOps Engineer** | `L5 — Junior IC` *(IaC & Đường ống CI)* | `INFRA-plan02-dualmode-and-migration-2026-12-04` (`#5456815`) | Cấu hình `Dockerfile` + `docker-compose.yml` 2 chế độ (`Exit 0`), CI `ci-gate-g0.yml` kiểm định `OpenAPI 3.1.0` + `82` tests + kịch bản `DOWN SQL`. | **`✅ READY`** |
| **DevOps Lead** | `L3 — Lead` *(Phê duyệt Phát hành Cuối)* | `DEPLOY-plan02-backbone-2026-12-04` *(Biên bản này)* | Dry-run giao dịch `UP ↔ DOWN` trên PG17.11 đạt đối xứng `100%` (`0` mất dữ liệu, `0` tồn dư), đồng bộ `DOL-FIX-01/02`, duyệt phát hành Production. | **`✅ APPROVED`** |

![Hình 1: Chu trình hội tụ bằng chứng kiểm định 4 tầng, cổng thẩm định đối xứng Migration PG17 của DevOps Lead và mở khóa đồng bộ 3 gói giao diện Wave 1 (PLAN-03, PLAN-04, PLAN-05)](images/deploy-plan02-backbone-release-gate.png)
*Hình 1: Sơ đồ tổng thể cổng phê duyệt phát hành gói nền móng Wave 1 (PLAN-02 — Bước 3.5), xác nhận tính đối xứng 1-1 của kịch bản Migration PostgreSQL 17.11 và bàn giao hợp đồng OpenAPI 3.1.0 mở khóa song song PLAN-03, PLAN-04, PLAN-05.*

---

## 2. Thẩm Định Độc Lập `Two-Eyes` Của DevOps Lead Trên Migration PostgreSQL 17, Hạ Tầng Kép & An Ninh Đường Ống (`Rule R4`)

### 2.1. Ma Trận Kiểm Toán Đối Xứng 1-1 Giữa `UP Migration` Và `Safe Transactional DOWN Migration`

DevOps Lead đã đối chiếu trực tiếp từng dòng lệnh DDL giữa `prisma/migrations/20261204_plan02_wbs_dag_outbox_fts/migration.sql` (`219` dòng), mô-đun tự khởi tạo `src/lib/pg17-bootstrap.ts` (`184` dòng) và kịch bản `DOWN Migration` tại Mục 5.2 của `docs/deploy/INFRA-plan02-dualmode-and-migration-2026-12-04.md`. Trong quá trình rà soát chéo với `git diff prisma/schema.prisma`, DevOps Lead phát hiện **02 điểm tinh chỉnh đối xứng nhỏ** và đã đồng bộ trực tiếp vào `INFRA-plan02` phiên bản `1.1`:
1. **`DOL-FIX-01` (`Subtask_taskId_idx` Rollback Symmetry):** Tệp `migration.sql` (dòng `181`) tạo mới chỉ mục `"Subtask_taskId_idx"` trên bảng `"Subtask"` (chỉ mục này chưa tồn tại ở lược đồ `Wave 0`), nhưng bản thảo `v1.0` của `INFRA-plan02` mới gỡ `"Subtask_assigneeId_idx"`. Đã bổ sung tường minh `DROP INDEX IF EXISTS public."Subtask_taskId_idx";` vào Bước 2 của `DOWN Migration`.
2. **`DOL-FIX-02` (`_rollback_bak_plan02_subtask_wbs` & `fieldUpdatedMap` Snapshot):** Bổ sung bảng sao lưu dự phòng tự động `_rollback_bak_plan02_subtask_wbs` lưu vết các dòng `Subtask` có gán `assigneeId`, `dueDate`, `estimatedHours` hoặc `position ≠ 0` trước khi gỡ 6 cột mở rộng của tầng 4 WBS, đồng thời bổ sung điều kiện `OR "fieldUpdatedMap" IS NOT NULL` vào `_rollback_bak_plan02_task_wbs`.

Bảng dưới đây xác nhận **đối xứng `100%` (`1-1`) trên toàn bộ `30` đối tượng lược đồ** của gói `PLAN-02`:

| Nhóm Đối Tượng CSDL | Đối Tượng Tạo Mới / Mở Rộng Trong `UP Migration` (`migration.sql` + `pg17-bootstrap.ts`) | Lệnh Hoàn Trả Đối Xứng Trong `DOWN Migration` (`INFRA-plan02` v1.1 Mục 5.2) | Bảo Toàn Dữ Liệu Nghiệp Vụ Gốc | Kết Quả |
|---|---|---|---|---|
| **1. Tiện ích mở rộng PG17 (`3` Extensions)** | `ltree` (`1.3`), `unaccent` (`1.1`), `pg_trgm` (`1.6`) với `CREATE EXTENSION IF NOT EXISTS ... WITH SCHEMA public` (đều có `trusted = true`). | Giữ nguyên có chủ đích ở cấp hệ thống (`0 byte` chi phí lưu trữ) sau khi gỡ hàm/chỉ mục phụ thuộc nhằm tránh tác động chéo tới tiện ích hệ thống khác. | `100%` an toàn, không chạm bảng người dùng. | **`✅ ĐỐI XỨNG`** |
| **2. Hàm chuẩn hóa bỏ dấu (`1` Function)** | `CREATE OR REPLACE FUNCTION public.kz_immutable_unaccent(input_text text)` (`IMMUTABLE PARALLEL SAFE STRICT`, khóa tường minh `pg_catalog` & `public`). | `DROP FUNCTION IF EXISTS public.kz_immutable_unaccent(text);` (chạy ở Bước 6 sau khi đã gỡ toàn bộ các chỉ mục biểu thức `GIN` tham chiếu tới hàm). | Không ảnh hưởng bất kỳ cột văn bản gốc nào. | **`✅ 1:1 KHỚP`** |
| **3. Mở rộng bảng `"Task"` (`7` Cột + `3` Ràng buộc)** | • Cột: `parentId`, `hierarchyLevel (DEFAULT 3)`, `hierarchyPath (DEFAULT '')`, `estimatedHours`, `progressPercent (DEFAULT 0)`, `version (DEFAULT 1)`, `fieldUpdatedMap (JSONB)`. — • Ràng buộc: `Task_parentId_fkey`, `chk_task_hierarchy_level_range`, `chk_task_no_self_parent`. | • Bước 1: Chụp snapshot vào `_rollback_bak_plan02_task_wbs` (`DOL-FIX-02`). — • Bước 5: `DROP CONSTRAINT IF EXISTS` đủ `3/3` ràng buộc, sau đó `DROP COLUMN IF EXISTS` đủ `7/7` cột mới. | **Bảo toàn `100%` (`108/108` dòng `Task`)** và toàn bộ cột cũ (`title`, `status`, `startedAt`, `cancelledAt`, `contactName`...). | **`✅ 1:1 KHỚP`** |
| **4. Mở rộng bảng `"Subtask"` (`6` Cột + `1` Ràng buộc)** | • Cột: `assigneeId`, `dueDate`, `estimatedHours`, `position (DEFAULT 0)`, `createdAt`, `updatedAt`. — • Khóa ngoại: `Subtask_assigneeId_fkey` (`ON DELETE SET NULL`). | • Bước 1: Chụp snapshot vào `_rollback_bak_plan02_subtask_wbs` (`DOL-FIX-02`). — • Bước 4: `DROP CONSTRAINT IF EXISTS "Subtask_assigneeId_fkey"` và `DROP COLUMN IF EXISTS` đủ `6/6` cột mới. | **Bảo toàn `100%` (`11/11` dòng `Subtask`)** về đúng 4 cột chuẩn `Wave 0` (`id`, `taskId`, `title`, `done`). | **`✅ 1:1 KHỚP`** |
| **5. Ba bảng phụ trợ mới (`3` Tables + `3` CHECKs + `9` Indexes nội bảng)** | • `"TaskDependency"` (`chk_dependency_no_self_loop`, `chk_dependency_valid_type`, `4` FKs, `4` indexes). — • `"TransactionalOutbox"` (`chk_outbox_valid_status`, `3` indexes). — • `"SyncTombstone"` (`1` FK, `2` indexes). | • Bước 1: Chụp snapshot `_rollback_bak_plan02_dependencies` và `_rollback_bak_plan02_outbox_pending`. — • Bước 3: `DROP TABLE IF EXISTS` cho cả `3/3` bảng (không dùng `CASCADE` ngược lên bảng cha). | Tự động dọn sạch toàn bộ `3` bảng + `3` CHECKs + `9` chỉ mục nội bảng mà không chạm `Project`, `Task` hay `User`. | **`✅ 1:1 KHỚP`** |
| **6. Sáu chỉ mục chuyên dụng `GIST / GIN / Biểu thức` (`6` Indexes — gồm `TL-FIX-01`)** | `idx_task_hierarchy_path_gist` (`GIST ltree`), `idx_task_fts_vi_gin` (`GIN tsvector`), `idx_task_title_unaccent_trgm_gin` (`GIN trgm`), `idx_ticket_fts_vi_gin` (`GIN tsvector`), `idx_ticket_title_unaccent_trgm_gin` (`GIN trgm` — `TL-FIX-01`), `idx_ticket_tracking_code_lower` (`B-Tree lower` — `TL-FIX-01`). | Bước 2 gỡ tường minh đủ **`6/6` chỉ mục** bằng `DROP INDEX IF EXISTS public."idx_..."` theo thứ tự ngược trước khi gỡ cột `hierarchyPath` và hàm `kz_immutable_unaccent`. | Không khóa ghi dài hạn, không tác động dữ liệu gốc trên `Task` và `CustomerTicket`. | **`✅ 1:1 KHỚP`** |
| **7. Năm chỉ mục tổ hợp WBS & Delta Sync (`5` Indexes — gồm `DOL-FIX-01`)** | `Task_projectId_parentId_idx`, `Task_projectId_hierarchyPath_idx`, `Task_projectId_updatedAt_id_idx`, `Subtask_taskId_idx`, `Subtask_assigneeId_idx`. | Bước 2 gỡ tường minh đủ **`5/5` chỉ mục** bằng `DROP INDEX IF EXISTS` (đã bao gồm `public."Subtask_taskId_idx"` theo `DOL-FIX-01`). | Khôi phục danh mục `pg_indexes` về đúng trạng thái nguyên bản trước `PLAN-02` (`0` chỉ mục mồ côi). | **`✅ 1:1 KHỚP`** |
| **8. Trigger CSDL (`0` Triggers)** | `PLAN-02` chủ động không dùng PostgreSQL Trigger ẩn để tính cuộn WBS (xử lý tường minh trong `task-rollup.ts` bên trong `prisma.$transaction`), giữ `0` trigger mới. | Không phát sinh trigger mồ côi cần gỡ. *(Trigger chống xóa `SecurityAuditLog` thuộc phạm vi `PLAN-11` ở `Wave 3`).* | Minh bạch luồng thực thi, dễ kiểm thử đơn vị và không gây đệ quy trigger ngầm. | **`✅ ĐẠT CHUẨN`** |

### 2.2. Bằng Chứng Kiểm Chứng Thực Nghiệm Trực Tiếp Tại Bước 3.5 (`Live Transactional Dry-Run & Dual-Mode Audit`)

Không dừng ở đọc tĩnh văn bản SQL, tại Bước 3.5 (`2026-12-05 00:04 GMT+7`), DevOps Lead đã thực thi trực tiếp phép kiểm chứng giao dịch nguyên tử **`BEGIN → UP Migration (Idempotent Re-run) → DOWN Migration → Catalog & Row Count Audit → ROLLBACK`** ngay trên cơ sở dữ liệu thật `PostgreSQL 17.11 on x86_64-windows` (`WorkingManager`), kết hợp kiểm tra cấu hình container kép và hợp đồng `OpenAPI 3.1.0`:

| Hạng Mục Kiểm Toán Độc Lập Của DevOps Lead | Phép Đo / Lệnh Thực Thi Thực Tế Tại Bước 3.5 | Kết Quả Thu Được Thực Tế | Phán Quyết |
|---|---|---|---|
| **1. Tính lũy đẳng của `UP Migration` (`Idempotency`)** | Chạy lại toàn bộ `219` dòng `migration.sql` trên CSDL `WorkingManager` đang có sẵn dữ liệu và chỉ mục `PLAN-02` bên trong giao dịch kiểm thử. | Thực thi thành công `100%` (`UP_IDEMPOTENT_RERUN: PASS`), `0` lỗi trùng bảng/cột/ràng buộc/chỉ mục, không làm thay đổi phiên bản hay tiến độ các công việc hiện hữu. | **`✅ PASS`** |
| **2. Chạy thử `DOWN Migration` & Bảo toàn Dữ liệu Gốc** | Thực thi kịch bản `DOWN Migration` đầy đủ (đã gồm `DOL-FIX-01/02`) bên trong khối `BEGIN ... ROLLBACK` và đối chiếu số dòng trên `9` bảng cốt lõi trước/sau. | • Trước `DOWN`: `projects=5, tasks=108, subtasks=11, tickets=1, users=4, comments=8, activities=38, attachments=1, notifications=8`. — • Sau `DOWN`: **Khớp tuyệt đối `100%` (`5, 108, 11, 1, 4, 8, 38, 1, 8` — mất dữ liệu = `0` dòng)**. — • Tồn dư đối tượng `PLAN-02`: `leftover_tables = 0`, `leftover_task_cols = 0`, `leftover_subtask_cols = 0`, `leftover_indexes = 0`, `leftover_constraints = 0`, `leftover_functions = 0`; bảng `Subtask` quay về đúng `{id, taskId, title, done}`. — • Sau lệnh `ROLLBACK`: CSDL `WorkingManager` giữ nguyên `108/108` `ltree` hợp lệ, `6` chỉ mục chuyên dụng, `5` chỉ mục tổ hợp, `5` `CHECK` constraints và `0` bảng tạm còn sót. | **`✅ PASS`** |
| **3. Hạ tầng Kép `Dual-Mode` (`On-Premise` vs `Cloud HA`)** | Kiểm tra `Dockerfile` (4 tầng, `uid 1001 nextjs`, stage `migrate` có `pg17-bootstrap.ts` và không có `--accept-data-loss`) và chạy `docker compose config --quiet` trên cả 3 cấu hình (`default`, `--profile cloud-ha`, `--profile cloud-redis`). | • Cả 3 lệnh kiểm tra cấu hình đều trả **`Exit Code = 0`**. — • Chế độ mặc định chỉ chạy `db + migrate + app` (`0` phụ thuộc Redis, dùng `PostgresListenNotifyBus` + `PostgresOutboxQueue` + `LocalFs`). — • Chế độ `cloud-ha` bật `redis:7-alpine` cứng hóa `read_only: true`, `no-new-privileges:true`, giới hạn `mem_limit: 512m`, cổng khóa vào `127.0.0.1:6379` và hỗ trợ `REDIS_PASSWORD`. | **`✅ PASS`** |
| **4. Cổng CI 3 Tầng & Khóa Hợp Đồng `OpenAPI 3.1.0`** | Kiểm tra `.github/workflows/ci-gate-g0.yml` (`264` dòng) và xác minh trực tiếp cấu trúc `public/openapi.json`. | • `public/openapi.json` đạt chuẩn **`OpenAPI 3.1.0`** (`version: 2.6.0`, `8` nhóm đường dẫn, `21` lược đồ thành phần), khóa cứng `git diff --exit-code public/openapi.json` trên CI. — • Đường ống CI thực thi tự động `82` bài kiểm thử (`Vitest 66` + `Playwright PG17 11` + `.NET 8 Headless 5`) kèm kiểm toán danh mục `pg_extension` (`3/3`) và `pg_indexes` (`6/6`). | **`✅ PASS`** |
| **5. Bảo mật Kiến trúc (`STRIDE 6/6` & `OWASP 10/10`)** | Rà soát chéo biên bản `REVIEW-plan02-stride-audit-2026-12-04.md` và cơ chế kiểm soát khóa bí mật runtime (`AUTH_SECRET`, `ENCRYPTION_KEY`). | Đạt **`10/10` OWASP Top 10 `PASS`** và **`6/6` trục `STRIDE MITIGATED`**: `71/71` API routes qua cổng kiểm soát (`62` `withApiAuth` + `9` public allowlist), `0%` SQL/search_path/CRLF injection, trần `8 MB` chống tràn bộ đệm `RESP`, chữ ký chuẩn `AWS4-HMAC-SHA256` thuần `node:crypto` (`0` gói npm bên thứ ba mới). | **`✅ PASS`** |

---

## 3. Bảng Đối Soát Hoàn Thành `100%` Tiêu Chí Nghiệm Thu Định Lượng Của Gói `PLAN-02` (`A1-FEAT-02` + `A1-FEAT-03` + `DEC-02` + `KS-02/05`)

Bảng dưới đây đối chiếu toàn diện **12 chỉ tiêu nghiệm thu định lượng bắt buộc** của gói **`PLAN-02` (`84 Man-Days`)** quy định tại **Mục 2.2 & 8.1 `MASTER-PLAN-multi-app-roadmap-2026-12-03.md`**, **Mục 5.2 & 6.2 `ADR-002`** và **`SPEC-feature-gap-and-epics-2026-12-03.md`**:

| Mã Chỉ Tiêu | Yêu Cầu Định Lượng Gốc Trong `MASTER-PLAN` / `ADR-002` / `SPEC` | Kết Quả Thực Tế Đã Kiểm Chứng | Hồ Sơ & Tệp Mã Nguồn Đối Chứng | Trạng Thái |
|---|---|---|---|---|
| **`P02-DOD-01`** *(`A1-FEAT-03` — WBS 4 Tầng `ltree`)* | Mở rộng tương thích ngược `100%` trên `Task` (`parentId`, `hierarchyLevel 1..3`, `hierarchyPath ltree` có chỉ mục `GIST`, `estimatedHours`, `progressPercent`) và `Subtask` tầng 4 (`assigneeId`, `dueDate`, `estimatedHours`). | **`100%` hoàn thành** — `108/108` công việc hiện hữu ép kiểu `::public.ltree` hợp lệ, truy vấn cây con `<@` kích hoạt `Index Scan` trên `idx_task_hierarchy_path_gist`, chặn vượt độ sâu bằng `422 MAX_HIERARCHY_DEPTH_EXCEEDED`. | `prisma/schema.prisma`, `migration.sql`, `src/lib/task-rollup.ts`, `TC-P02-01` (`QA-REPORT`). | **`✅ PASS`** |
| **`P02-DOD-02`** *(`A1-FEAT-03` & `EC-03` — Chặn Chu Trình `DAG < 15ms`)* | Xây dựng động cơ `Directed DFS` phát hiện tức thì mọi chu trình khép kín (`A → B → C → A`), từ chối lưu bằng `HTTP 422 CYCLE_DETECTED` kèm danh sách mã việc trong thời gian `< 15ms`. | **`P50 = 0.78ms` • `P95 = 1.22ms` (`< 15.00ms`, vượt chuẩn `12.3×`)** trên PG17 thật; đồ thị `1.000` đỉnh / `2.500` cạnh đạt `< 2ms`, trả chính xác mảng `cycleCodes`. | `src/lib/dag-cycle-checker.ts`, `dependencies/route.ts`, `critical-path/route.ts`, `TC-P02-02`. | **`✅ PASS`** |
| **`P02-DOD-03`** *(`BR-01`, `BR-02` & `BR-03` — Cuộn Tiến Độ & Cờ `isBlocked`)* | Tự động cuộn `storyPoints`, `estimatedHours`, `progressPercent` xuyên 4 tầng loại trừ hoàn toàn `status = "CANCELLED"`; chặn `MEMBER` đóng việc đang `isBlocked` (`422 TASK_BLOCKED`), cho phép `ADMIN/OWNER` override có ghi vết `Activity`. | **Sai số cuộn = `0.0%`** (loại bỏ sạch trọng số nhánh `CANCELLED`, trả `0%` an toàn khi mọi con bị hủy); `MEMBER` bị chặn `422` kể cả khi gửi cờ giả mạo, `ADMIN` override sinh nhật ký kiểm toán đầy đủ. | `src/lib/task-rollup.ts`, `tasks/[taskId]/route.ts`, `dag-cycle-and-rollup.test.ts` (`8/8 PASS`), `TC-P02-01 & 02`. | **`✅ PASS`** |
| **`P02-DOD-04`** *(`A1-FEAT-03` & `EC-02` — `Field-Level Merge`)* | Bổ sung `version` + `fieldUpdatedMap JSONB`: tự gộp mượt (`200 OK`, `autoMerged: true`) khi 2 người đồng thời sửa 2 trường khác nhau, chỉ trả `HTTP 409 FIELD_CONFLICT` kèm `conflictingFields` & `serverState` khi đụng cùng 1 trường. | **`100% PASS`** dưới kiểm thử cạnh tranh `Promise.all` trên PG17 thật: sửa khác trường tự hợp nhất lên `version = 3`; sửa trùng `title` trả chuẩn `409 FIELD_CONFLICT` (`serverVersion: 4`). | `src/lib/field-merge.ts`, `field-level-merge.test.ts` (`8/8 PASS`), `TC-P02-03`. | **`✅ PASS`** |
| **`P02-DOD-05`** *(`A1-FEAT-03` & `KS-01` — `Delta Sync` & Cursor Pagination)* | Xây dựng `GET /api/sync/delta` (kèm bảng vết xóa `SyncTombstone`) và phân trang con trỏ trên `/api/board` & `/api/projects/[projectId]/tasks` mà vẫn giữ `100%` JSON cũ khi không truyền `limit`. | **Độ phức tạp `O(limit)`** qua chỉ mục ghép `(projectId, updatedAt, id)`; phản hồi đầy đủ `upserts` + `tombstones` + `nextCursor`; `0.0%` hồi quy trên giao diện Web/Desktop/Mobile hiện hành. | `src/lib/cursor-pagination.ts`, `src/app/api/sync/delta/route.ts`, `board/route.ts`, `TC-P02-05 & 06`. | **`✅ PASS`** |
| **`P02-DOD-06`** *(`A1-FEAT-02` & `DEC-02` — Hợp Đồng `OpenAPI 3.1.0`)* | Xây dựng nguồn sự thật duy nhất `src/contracts/*` bằng Zod xuất tự động `public/openapi.json` và `/api/openapi` chuẩn `OpenAPI 3.1.0` sẵn sàng sinh DTO cho Squad 2 & Squad 3 (`DEP-01`). | Xuất chuẩn **`OpenAPI 3.1.0` (`v2.6.0`, `8` paths, `21` schemas JSON Schema 2020-12)**; khóa tự động `0` byte lệch bằng cả `openapi-contracts.test.ts` lẫn cổng CI. | `src/contracts/*`, `scripts/generate-openapi.ts`, `public/openapi.json`, `/api/openapi`. | **`✅ PASS`** |
| **`P02-DOD-07`** *(`A1-FEAT-02` & `DEC-02` — `Dual-Mode IRealtimeBus`)* | Thay thế `Map` đơn lẻ trong `src/lib/bus.ts` bằng `IRealtimeBus`: hỗ trợ `PostgresListenNotifyBus` (On-Premise 0-Redis, 1 kết nối `LISTEN`, gói `< 7.5 KB`) ↔ `RedisPubSubBus` (`RESP2/3`, trần `8 MB`, khử lặp `originInstanceId`). | Chuyển tiếp sự kiện liên tiến trình không rớt tin SSE, tự kết nối lại có backoff và thu dọn sạch bộ định thời `.unref()`; kiểm chứng `7/7` kịch bản đơn vị và tích hợp. | `src/lib/realtime-bus.ts`, `src/lib/bus.ts`, `dualmode-bus-and-outbox.test.ts`. | **`✅ PASS`** |
| **`P02-DOD-08`** *(`A1-FEAT-02`, `EC-09`, `BR-08` & `KS-05` — `TransactionalOutbox`)* | Bảng `TransactionalOutbox` + `IDurableJobQueue` (`FOR UPDATE SKIP LOCKED`, thu hồi khóa treo `5m`, lùi mũ `DEAD_LETTER`) kèm `DigestCoalescer 180s` gom bão thông báo và trần Zalo ZNS `≤ 1 tin / 15 phút`. | **`0%` mất thông báo khi khởi động lại worker/container**; bắn `3` cập nhật dồn dập trong `< 1s` tự gộp gọn vào cửa sổ chờ `180s` (`coalescedCount = 2`); khóa cứng hạn ngạch ZNS `15m`. | `src/lib/durable-queue.ts`, `src/lib/notification-queue.ts`, `src/lib/zalo/notify.ts`, `TC-P02-05`. | **`✅ PASS`** |
| **`P02-DOD-09`** *(`A1-FEAT-02` — Tìm Kiếm Tiếng Việt Không Dấu `≤ 15ms`)* | Kích hoạt PostgreSQL 17 `unaccent + tsvector + pg_trgm` hỗ trợ tìm kiếm tiếng Việt bỏ dấu và chữ `đ/Đ` trên `GET /api/search` với độ trễ `P95 ≤ 15ms`, cô lập RBAC dự án và che `internalNotes`. | **SQL `P95 = 3.03ms` • Server `tookMs P95 = 6.53ms` • HTTP `P95 = 11.97ms` (`≤ 15.00ms`)**; kế hoạch truy vấn `BitmapOr` `0% Seq Scan`; chặn `401/403` và sạch `100%` trường nhạy cảm. | `src/lib/vietnamese-fts.ts`, `src/app/api/search/route.ts`, `TC-P02-04`. | **`✅ PASS`** |
| **`P02-DOD-10`** *(`A1-FEAT-02` & `DEC-02` — `IStorageAdapter` Local ↔ S3/MinIO)* | Trừu tượng hóa lưu trữ tệp đính kèm qua `LocalFsStorageAdapter` (chống Path Traversal) và `S3MinioStorageAdapter` (ký chuẩn `AWS4-HMAC-SHA256`, Presigned URL, lọc CRLF metadata). | Khớp `100%` vector chữ ký chuẩn AWS SigV4 bằng `node:crypto` thuần; tích hợp xuyên suốt vào `/api/upload` và `/api/upload/public` giữ nguyên lớp kiểm định `Magic Bytes`. | `src/lib/storage-adapter.ts`, `storage-sigv4-and-fts.test.ts` (`4/4 PASS`). | **`✅ PASS`** |
| **`P02-DOD-11`** *(`KS-02` — An Ninh Zero-Trust & Không Lỗi Mở)* | Phủ `withApiAuth` trên `100%` API nội bộ mới và cũ; vượt kiểm toán `/security-audit-stride`; kho lỗi mở `P0 = P1 = P2 = 0`; môi trường CSDL sạch dữ liệu `[TEST]`. | **`71/71` API routes được kiểm soát chặt**; `OWASP 10/10 PASS`, `STRIDE 6/6 MITIGATED`; `82/82` bài test tự động xanh `100%`; `COUNT([TEST]) = 0` trên cả `10` bảng. | `api-auth-coverage.test.ts`, `REVIEW-plan02-stride-audit`, `QA-SIGNOFF-plan02-backbone`. | **`✅ PASS`** |
| **`P02-DOD-12`** *(`Rule R1, R3, R13, R15` & `KS-06` — Đồng Bộ Tài Liệu & `CODE-GRAPH`)* | Cập nhật `CODE-GRAPH.md`, đồng bộ `docs/SDLC-INDEX.md` giữ chuẩn thứ tự `01..17` và xuất đầy đủ `.docx` + `.pdf` đạt chuẩn cho toàn bộ hồ sơ của `PLAN-02`. | `CODE-GRAPH.md` nâng lên `v2.7`, `SDLC-INDEX.md` nâng lên `v1.2`, trọn bộ hồ sơ Bước `1.1 → 3.5` có đủ cặp `.docx` & `.pdf` sạch LaTeX thô và bảng biểu chuẩn. | `code-graph/CODE-GRAPH.md`, `docs/SDLC-INDEX.md`, `docs/deploy/*`. | **`✅ PASS`** |

---

## 4. Runbook Triển Khai Production Không Gián Đoạn (`Zero-Downtime Production Cutover Runbook — Rule R15`)

Quy trình dưới đây được chuẩn hóa chi tiết theo tiêu chí **Recipient Persona (`Rule R15.3 & R15.11`)**: bất kỳ kỹ sư vận hành hệ thống hoặc quản trị viên mới nhận ca trực nào cũng có thể tự thực thi nâng cấp lên bản `0.2.0-wave1-backbone` mà không gây gián đoạn phiên làm việc hiện tại của người dùng (`Zero-Downtime DDL` nhờ mọi cột mới đều có `DEFAULT` hằng số hoặc `NULL` được PostgreSQL 17 ghi tức thì vào danh mục siêu dữ liệu `pg_attribute` trong `< 5ms` không cần viết lại trang dữ liệu bảng).

### 4.1. Giai Đoạn 1 — Kiểm Tra Tiền Triển Khai & Sao Lưu Nhị Phân Nén `pg_dump -Fc` (`Mandatory Pre-Flight`)

Thực thi tại cửa sổ bảo trì tiêu chuẩn từ thư mục triển khai gốc (`/opt/kztek-work-manager` hoặc `/srv/kztek-work`):

```bash
# 1. Kiểm tra dung lượng đĩa trống (yêu cầu còn trống tối thiểu >= 25% phân vùng CSDL & Sao lưu)
df -h /opt/kztek-work-manager /var/lib/docker

# 2. Xác nhận tệp .env phân quyền 600 và đã khai báo đủ khóa bắt buộc (>= 32 ký tự) + biến Dual-Mode
chmod 600 .env
grep -E '^(IMAGE_TAG|POSTGRES_DB|POSTGRES_USER|DATABASE_URL|AUTH_SECRET|ENCRYPTION_KEY|INFRA_PROFILE|REALTIME_ADAPTER|OUTBOX_ADAPTER|STORAGE_DRIVER)=' .env | cut -d= -f1

# 3. Ghi lại thẻ ảnh đang chạy ổn định trước khi nâng cấp để phục vụ Rollback < 90s nếu cần
grep '^IMAGE_TAG=' .env > /opt/kztek-backups/previous_image_tag.env

# 4. Tạo bản sao lưu nhị phân nén chuẩn PostgreSQL 17 (-Fc hỗ trợ pg_restore chọn lọc song song)
mkdir -p /opt/kztek-backups
BACKUP_FILE="/opt/kztek-backups/WorkingManager_pre_plan02_$(date +%Y%m%d_%H%M%S).dump"
docker exec kztek-work-management-db sh -c \
  'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner --no-acl' > "${BACKUP_FILE}"

# 5. Xác minh tính toàn vẹn mục lục của tệp sao lưu vừa tạo (bắt buộc > 0 đối tượng, Exit Code = 0)
docker exec -i kztek-work-management-db pg_restore --list < "${BACKUP_FILE}" | head -n 20
ls -lh "${BACKUP_FILE}"
```

### 4.2. Giai Đoạn 2 — Nâng Cấp Lược Đồ PostgreSQL 17 Idempotent & Cắt Chuyển Ứng Dụng

Do toàn bộ thay đổi lược đồ của `PLAN-02` tương thích ngược `100%` với mã nguồn `Wave 0` đang chạy, kỹ sư vận hành áp dụng trước kịch bản `UP Migration` và cập nhật thống kê `ANALYZE` trong khi phiên bản cũ vẫn đang phục vụ bình thường, sau đó mới cắt chuyển container `app`:

```bash
# 1. Thực thi kịch bản UP Migration hợp nhất với cờ dừng ngay nếu có lỗi (ON_ERROR_STOP=1)
docker exec -i kztek-work-management-db sh -c \
  'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
  < prisma/migrations/20261204_plan02_wbs_dag_outbox_fts/migration.sql

# 2. Cập nhật tức thì bảng thống kê của bộ tối ưu hóa PG17 để kích hoạt GIST ltree & GIN BitmapOr
docker exec kztek-work-management-db sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "ANALYZE \"Task\", \"Subtask\", \"TaskDependency\", \"CustomerTicket\", \"TransactionalOutbox\", \"SyncTombstone\";"'

# 3A. Nếu triển khai Chế độ A (On-Premise Single-Server — Mặc định, 0 phụ thuộc Redis):
docker compose config --quiet
docker compose pull migrate app
docker compose up -d

# 3B. Hoặc nếu triển khai Chế độ B (Cloud HA Multi-Replica Cluster — Bật kèm Redis 7 + S3/MinIO):
# docker compose --profile cloud-ha config --quiet
# docker compose --profile cloud-ha pull redis migrate app
# docker compose --profile cloud-ha up -d
```

### 4.3. Giai Đoạn 3 — Sáu Phép Kiểm Tra Khói Sau Cắt Chuyển (`Post-Deploy Smoke Checks ≤ 5 Phút`)

Ngay khi lệnh `docker compose up -d` hoàn tất, thực thi đủ 6 phép kiểm tra dưới đây và chỉ đóng ca triển khai khi cả **6/6 bước đều xanh**:

```bash
# Smoke 1: Xác nhận container app đạt trạng thái "healthy" (Node 20 fetch) & migrate thoát Exit 0
docker compose ps
docker inspect --format='{{.State.Health.Status}}' kztek-work-management

# Smoke 2: Xác nhận điểm cuối sức khỏe kết nối thông suốt tới PostgreSQL 17
curl -fsS http://127.0.0.1:3000/api/health
# Kỳ vọng: {"status":"ok","database":"connected",...}

# Smoke 3: Kiểm toán danh mục PG17 xác nhận đủ 3 extensions, 5 CHECKs, 6 chỉ mục GIST/GIN & 0 task rỗng ltree
docker exec kztek-work-management-db sh -c 'psql -tA -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "
  SELECT
    (SELECT COUNT(*) FROM pg_extension WHERE extname IN (\x27ltree\x27,\x27unaccent\x27,\x27pg_trgm\x27)),
    (SELECT COUNT(*) FROM pg_constraint WHERE conname LIKE \x27chk_%\x27),
    (SELECT COUNT(*) FROM pg_indexes WHERE schemaname = \x27public\x27 AND indexname LIKE \x27idx_%\x27),
    (SELECT COUNT(*) FROM \"Task\" WHERE \"hierarchyPath\" = \x27\x27);
"'
# Kỳ vọng chính xác: 3|5|6|0

# Smoke 4: Xác nhận cổng Zero-Trust từ chối truy cập ẩn danh bằng HTTP 401 kèm Security Headers
curl -i -s http://127.0.0.1:3000/api/search?q=barrier | head -n 10
curl -i -s http://127.0.0.1:3000/api/sync/delta?projectId=probe | head -n 10
curl -i -s http://127.0.0.1:3000/api/openapi | head -n 10

# Smoke 5: Kiểm tra hàng đợi bền vững TransactionalOutbox không có bản ghi kẹt DEAD_LETTER bất thường
docker exec kztek-work-management-db sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT status, COUNT(*) FROM \"TransactionalOutbox\" GROUP BY status;"'

# Smoke 6: Kiểm tra 50 dòng nhật ký khởi động container sạch hoàn toàn cảnh báo FATAL / UnhandledRejection
docker logs --tail=50 kztek-work-management
```

---

## 5. Ngưỡng Kích Hoạt Rollback Tự Động (`Rollback Triggers`), Quy Trình Khôi Phục 2 Cấp Độ (`Rule R6`) & Giám Sát SLO

Tuân thủ nghiêm ngặt **Rule R6 (`Mitigate trước, fix root cause sau`)**, kỹ sư trực vận hành **không được tự ý gỡ lỗi trực tiếp trên máy chủ Production** khi chạm bất kỳ ngưỡng cảnh báo nào dưới đây mà phải kích hoạt ngay quy trình quay lui chuẩn:

### 5.1. Bảng Ngưỡng Kích Hoạt Rollback & Phân Loại Mức Độ Sự Cố (`48h Post-Release Watch`)

| Chỉ Số Giám Sát (`SLI`) | Ngưỡng Vận Hành Bình Thường (`SLO`) | Ngưỡng Kích Hoạt Rollback Tức Thì (`Trigger`) | Cấp Sự Cố & Chuỗi Escalation | Hành Động Ứng Phó Bắt Buộc |
|---|---|---|---|---|
| **Trạng thái sức khỏe `/api/health`** | `200 OK` (`< 150ms`), `Uptime ≥ 99.9%` | Container chuyển sang `unhealthy` (`3` lần lỗi liên tiếp trong `45s`) hoặc trả `503` | **`SEV1`** → Page ngay **DOL + EM + CTO** (`≤ 5 phút`) | Kích hoạt ngay **Rollback Cấp độ 1 (`< 90 giây`)** hạ thẻ ảnh `app` về bản ổn định trước đó. |
| **Tỷ lệ lỗi máy chủ (`HTTP 5xx`)** | `< 0.2%` tổng lưu lượng API | Vượt **`> 1.0%`** liên tục trong cửa sổ `5 phút` trên `/api/tasks`, `/api/board`, `/api/search` | **`SEV2`** → Page ngay **DOL + EM** (`≤ 15 phút`) | Kích hoạt **Rollback Cấp độ 1 (`< 90 giây`)**, trích xuất log container để điều tra trên Staging. |
| **Độ trễ tìm kiếm FTS & Đồ thị `DAG`** | `P95 ≤ 15ms` (trên tập chuẩn) | Độ trễ `P95 > 120ms` kèm khóa chờ CSDL (`pg_stat_activity` `wait_event_type = Lock`) | **`SEV2`** → Báo cáo **DOL + Tech Lead** | Chạy `ANALYZE` lại bảng liên quan; nếu không hạ trong `3 phút` → chuyển về bản `app` liền trước. |
| **Hàng đợi `TransactionalOutbox`** | `DEAD_LETTER = 0`, độ trễ phát `< 5s` (ngoài cửa sổ gộp `180s`) | Phát sinh `> 10` bản ghi `DEAD_LETTER` liên tiếp hoặc tồn đọng `PENDING` quá `15 phút` | **`SEV3`** → Xử lý bởi **DOE + DOL** | Kiểm tra kết nối SMTP / Zalo OA / Redis; các bản ghi vẫn nằm an toàn trên đĩa PG17 nên `0%` mất tin. |

### 5.2. Tóm Tắt Thực Thi Rollback 2 Cấp Độ Đã Kiểm Chứng (`RTO < 90s`, `RPO = 0 Byte`)

1. **Cấp độ 1 — Quay lui tầng ứng dụng `0-DDL` trong `< 90 giây` (Mặc định cho `99%` tình huống ứng dụng):**
   Khôi phục giá trị `IMAGE_TAG` từ `/opt/kztek-backups/previous_image_tag.env` vào `.env` và chạy `docker compose up -d --no-deps app`. Bản `Wave 0` hoạt động trơn tru `100%` trên lược đồ PostgreSQL 17 đã mở rộng mà không cần can thiệp CSDL.
2. **Cấp độ 2 — Hoàn trả nguyên trạng lược đồ bằng `Safe Transactional DOWN Migration` (Chỉ chạy khi có lệnh bằng văn bản của DevOps Lead):**
   Thực thi khối SQL giao dịch nguyên tử tại **Mục 5.2 của `docs/deploy/INFRA-plan02-dualmode-and-migration-2026-12-04.md` *(v1.1)***: tự động chụp `4` bảng lưu trữ dự phòng `_rollback_bak_plan02_*` (`task_wbs`, `subtask_wbs`, `dependencies`, `outbox_pending`), gỡ sạch `11` chỉ mục + `3` bảng phụ trợ + `13` cột mở rộng + `1` hàm trong một khối `BEGIN ... COMMIT` duy nhất với cam kết đã kiểm chứng thực tế **mất dữ liệu gốc = `0` dòng**. Trong trường hợp thảm họa phần cứng cực đoan, khôi phục từ tệp `${BACKUP_FILE}` bằng `pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists`.

---

## 6. Quyết Định Phê Duyệt Cuối Cùng Đóng Sổ `PLAN-02` & Mở Khóa Toàn Diện `PLAN-03`, `PLAN-04`, `PLAN-05`

### 6.1. Bàn Giao Hợp Đồng Kỹ Thuật Mở Khóa Đồng Bộ 3 Gói Giao Diện Của `Wave 1` (`DEP-01 Fulfilled`)

Việc hoàn tất và phê duyệt phát hành gói **`PLAN-02` (`Wave 1 Backbone` — `84 Man-Days`)** đã giải phóng hoàn toàn mắt xích đường găng số 2 của toàn chương trình (`Zero-Float Critical Chain` Mục 7.2 `MASTER-PLAN`), chính thức bàn giao bộ nền móng dữ liệu và hợp đồng khóa cứng cho **3 gói thực thi song song tiếp theo của `Wave 1` (`Sprint 1 → Sprint 4`)**:

| Mã Gói Được Mở Khóa | Tên Kế Hoạch & Ngân Sách (`MASTER-PLAN`) | Squad Tiếp Nhận | Tài Sản Nền Móng Từ `PLAN-02` Được Bàn Giao Trực Tiếp Để Sử Dụng Ngay |
|---|---|---|---|
| **`PLAN-03`** | `PLAN-web-60fps-views-drawer-and-pwa` (**`106 MD`** • `Sprint 1–4`) | **Squad 2 + Squad 4** | • Đặc tả `public/openapi.json` (`OpenAPI 3.1.0`) & `src/contracts/*` dùng chung kiểu TypeScript. — • API phân cấp WBS 4 tầng (`parentId`, `hierarchyLevel`, `hierarchyPath`), `POST/DELETE .../dependencies`, `GET .../critical-path`, cờ `isBlocked`, `Field-Level Merge` (`version` + `409 FIELD_CONFLICT`) cho `KzVirtualTaskGrid 60 FPS` và `TaskInspectorDrawer 560px`. — • Điểm cuối `GET /api/sync/delta` + `GET /api/search` (`≤ 15ms`) cho `Normalized Client Store + IndexedDB < 50ms` và hộp tìm kiếm `Ctrl+K`. |
| **`PLAN-04`** | `PLAN-desktop-3pane-ide-sync-and-parity` (**`42 MD`** • `Sprint 2–4`) | **Squad 3 + Squad 2** | • Kênh sự kiện thời gian thực đa chế độ `IRealtimeBus` (`PostgresListenNotifyBus` ↔ `RedisPubSubBus`) và `GET /api/sync/delta` đảm bảo đồng bộ tức thì `0.0%` độ lệch dữ liệu giữa `/board` và trạm làm việc `/desktop` `3-Pane Multi-Tab IDE`. |
| **`PLAN-05`** | `PLAN-avalonia-r9-foundation-and-ticket-sync` (**`88 MD`** • `Sprint 1–4`) | **Squad 3 + Squad 1** | • Tệp `public/openapi.json` (`OpenAPI 3.1.0`) sẵn sàng để tự sinh bộ DTO C# (`TaskItem`, `SubtaskItem`, `TaskDependencyDto`, `DeltaSyncResponse`) cho Solution 4 projects `.NET 8` chuẩn **`100% KztekComponentAvalonia` (`Rule R9`)**. — • Hạ tầng bền vững `TransactionalOutbox` + `DigestCoalescer 180s` + `IStorageAdapter` phục vụ đồng bộ 2 chiều `CustomerTicket ↔ Task`. |

### 6.2. Khối Chữ Ký Phê Duyệt Phát Hành Chính Thức Của DevOps Lead (`Formal Production Release Approval`)

```text
================================================================================
QUYẾT ĐỊNH PHÊ DUYỆT PHÁT HÀNH PRODUCTION & MỞ KHÓA CÁC GÓI GIAO DIỆN WAVE 1
================================================================================
Hệ sinh thái        : KZTEK Work Management — Lộ trình KZTEK Work OS 3.0
Gói nghiệm thu đóng : PLAN-02 — Wave 1 Backbone (84 Man-Days | Priority: P0)
                      (Bao phủ trọn vẹn A1-FEAT-02 [46 MD] & A1-FEAT-03 [38 MD])
Mã biên bản         : DEPLOY-plan02-backbone-2026-12-04 (Phiên bản 1.0)
Kết quả Thẩm định   : [x] Migration PG17 Idempotency & 1:1 Rollback Symmetry : 100% PASS
                      [x] Live PG17.11 BEGIN..ROLLBACK Dry-Run Data Loss     : 0 ROWS LOST
                      [x] Dual-Mode Compose (On-Prem 0-Redis & Cloud HA)     : EXIT CODE 0
                      [x] OpenAPI 3.1.0 Spec (8 Paths, 21 Schemas) Drift     : 0 BYTES DRIFT
                      [x] Automated 3-Tier CI Suite (PW 11 + Vitest 66 + C#5): 82/82 PASS
                      [x] DAG Cycle P95 = 1.22ms | VN FTS SQL P95 = 3.03ms   : <= 15ms SLA
                      [x] Security Audit (OWASP 10/10 & STRIDE 6/6, 71/71)   : 100% PASS
                      [x] QA Lead Sign-off (P0=0, P1=0, P2=0, [TEST]=0)      : GO APPROVED
                      [x] SDLC 17-Doc Index (v1.2) & CODE-GRAPH (v2.7)       : SYNCED (R13)
Quyết định cuối     : ✅ APPROVED FOR PRODUCTION RELEASE —
                      UNLOCKING WAVE 1 PACKAGES PLAN-03, PLAN-04 & PLAN-05
Người phê duyệt     : DevOps Lead (L3 — Lead, KZTEK Infrastructure & DevSecOps)
Thời điểm ký duyệt  : 2026-12-05 00:08 (GMT+7)
Báo cáo điều hành   : Engineering Manager (L2) & CTO (L1) — Đóng sổ PLAN-02 (DONE)
================================================================================
```

### 6.3. Lịch Sử Cập Nhật (`Revision History`)

| Phiên Bản | Ngày Ban Hành | Tác Giả & Vai Trò | Nội Dung Cập Nhật Chi Tiết |
|---|---|---|---|
| `1.0` | `2026-12-05` | `DevOps Lead (L3)` | Thẩm định độc lập `Two-Eyes` đối xứng `1-1` kịch bản Migration PostgreSQL 17.11 (`BEGIN ... ROLLBACK` dry-run `0` mất dữ liệu, đồng bộ `DOL-FIX-01/02`), kiểm toán cấu hình `Dual-Mode` + cổng CI `82` tests + `OpenAPI 3.1.0`, đối soát đạt `100%` (`12/12`) chỉ tiêu DoD của `PLAN-02` và ký phê duyệt phát hành mở khóa `PLAN-03`, `PLAN-04`, `PLAN-05`. |
