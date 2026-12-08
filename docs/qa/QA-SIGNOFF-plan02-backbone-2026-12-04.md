# KẾ HOẠCH KIỂM THỬ TỔNG THỂ & BIÊN BẢN NGHIỆM THU CHẤT LƯỢNG PHÁT HÀNH (`MASTER TEST PLAN & QA RELEASE SIGN-OFF`): Gói Nền Móng Wave 1 (`PLAN-02`) — Lõi PostgreSQL 17 WBS 4 Tầng (`ltree`), Đồ Thị Phụ Thuộc `DAG`, Hạ Tầng Kép `Dual-Mode Bus/Outbox`, Hợp Đồng `OpenAPI 3.1.0` & Tìm Kiếm Tiếng Việt Không Dấu

- **Mã tài liệu:** `QA-SIGNOFF-plan02-backbone-2026-12-04`
- **Phiên bản:** `1.0` — Biên bản Thẩm định Độc lập Chất lượng `P0` & Ký Duyệt Phát hành Gói Nền móng `Wave 1 Backbone` (`Bước 3.3/8`)
- **Ngày ký duyệt:** `2026-12-04 23:28 (GMT+7)`
- **Người thẩm định & ký duyệt:** `QA Lead (L3 — Lead)` — Báo cáo trực tiếp: `Engineering Manager (L2)`
- **Kế hoạch điều phối:** `docs/plans/PLAN-pg17-wbs-dag-and-dual-mode-backbone-2026-12-04/PLAN-MASTER.md` *(Bước 3.3/8)*
- **Hồ sơ chuẩn gốc & bằng chứng đầu vào đã thẩm định độc lập (`Two-Eyes Principle — Rule R4`):**
  1. Kế hoạch Tổng thể Đa Bề mặt & Quyết định Kiến trúc: `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` (`A1-FEAT-02`, `A1-FEAT-03`) & `docs/architecture/ADR-002-market-leader-product-roadmap.md` (`DEC-02`, `KS-01`, `KS-02`, `KS-05`)
  2. Đặc tả Nghiệp vụ & Kịch bản Biên: `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` (`EPIC-01`, `EPIC-11`, `EPIC-12`, `BR-01..03`, `BR-08`, `EC-02`, `EC-03`, `EC-09`)
  3. Thiết kế Kỹ thuật Chi tiết: `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md` (`Bước 1.1 — Tech Lead`)
  4. Báo cáo Code Review Cuối & Kiểm toán Bảo mật `/security-audit-stride`: `docs/tech/REVIEW-plan02-stride-audit-2026-12-04.md` (`Bước 3.1 — Tech Lead`: `OWASP 10/10 PASS`, `STRIDE 6/6 MITIGATED`, đã đóng sạch `TL-FIX-01..05`)
  5. Báo cáo Kiểm thử Thực địa & Đo Benchmark PostgreSQL 17 (`82/82 PASS`): `docs/qa/QA-REPORT-plan02-backbone-2026-12-04.md` (`Bước 3.2 — QA Engineer`)
- **Quyết định Quyền Phủ quyết (`Rule R5 — VETO Power`):** **KHÔNG KÍCH HOẠT VETO (`P0 = 0`, `P1 = 0`, `P2 = 0`, `Regression = 0.0%`, `COUNT([TEST]) = 0`)**
- **Phán quyết chính thức của QA Lead:** **`✅ GO / RELEASE SIGN-OFF APPROVED — ĐỦ ĐIỀU KIỆN BÀN GIAO SANG BƯỚC 3.4 (DEVOPS ENGINEER) & BƯỚC 3.5 (DEVOPS LEAD) ĐỂ MỞ KHÓA TOÀN DIỆN PLAN-03, PLAN-04, PLAN-05`**

---

## 1. Phạm Vi Nghiệm Thu Tổng Thể & Chiến Lược Kiểm Thử Đa Tầng (`Scope & Test Strategy`)

### 1.1. Phạm Vi Nghiệm Thu Gói `PLAN-02` (`In Scope` — `84 Man-Days`, Ưu Tiên `P0`)

Gói **`PLAN-02` (`Wave 1 Backbone`)** là nền móng dữ liệu, thuật toán miền và hạ tầng thích ứng kép cho toàn bộ Làn sóng 1 (`Wave 1`), cung cấp hợp đồng dữ liệu khóa cứng cho `PLAN-03` (Web 60 FPS Grid & Peek Drawer), `PLAN-04` (Desktop 3-Pane Workstation) và `PLAN-05` (Native Mobile C# Avalonia chuẩn Rule R9):

| Nhóm Kiến Trúc Nghiệm Thu | Mã Hạng Mục Lộ Trình | Mô Tả Chi Tiết Các Cấu Phần Đã Kiểm Định Trong Phạm Vi Gói `PLAN-02` |
|---|---|---|
| **1. Lược đồ PostgreSQL 17 WBS 4 Tầng & Đồ thị Phụ thuộc `DAG`** | **`A1-FEAT-03`** (`38 MD` — `EPIC-01`, `EPIC-12`) | Mở rộng tương thích ngược `100%` trên `prisma/schema.prisma` và migration hợp nhất `20261204_plan02_wbs_dag_outbox_fts`: bổ sung `parentId`, `hierarchyLevel (1..3: EPIC / STORY / TASK)`, `hierarchyPath` (`ltree` có chỉ mục `GIST`), `estimatedHours`, `progressPercent`, `version`, `fieldUpdatedMap (JSONB)` trên `Task`; nâng cấp `Subtask` (Tầng 4 thêm `assigneeId`, `dueDate`, `estimatedHours`); tạo bảng `TaskDependency` và `SyncTombstone`; hiện thực hóa `dag-cycle-checker.ts` (`Directed DFS < 15ms`, `Critical Path`, `isBlocked`), `task-rollup.ts` (cuộn 4 tầng loại trừ `CANCELLED`), `field-merge.ts` (`EC-02`), `cursor-pagination.ts` và `GET /api/sync/delta`. |
| **2. Hợp đồng `OpenAPI 3.1.0`, Hạ tầng Kép `Dual-Mode` & Tìm kiếm Tiếng Việt Bỏ Dấu** | **`A1-FEAT-02`** (`46 MD` — `EPIC-12`, `EPIC-11`) | Xây dựng nguồn sự thật duy nhất `src/contracts/*` bằng Zod v4 xuất tự động `public/openapi.json` và `GET /api/openapi` (`OpenAPI 3.1.0`, `v2.6.0`, `8` nhóm đường dẫn, `21` lược đồ chuẩn Draft 2020-12); triển khai `IRealtimeBus` (`PostgresListenNotifyBus` mặc định cho On-Premise 1 máy chủ ↔ `RedisPubSubBus` RESP2/3 có trần `8 MB` cho Cloud HA Cluster); triển khai bảng `TransactionalOutbox` + `PostgresOutboxQueue` (`FOR UPDATE SKIP LOCKED` + `DigestCoalescer 180s` theo `EC-09` + trần Zalo ZNS `15 phút` theo `BR-08`); kích hoạt PostgreSQL 17 `unaccent + tsvector + pg_trgm` trên `GET /api/search` (`P95 ≤ 15ms`); trừu tượng hóa `IStorageAdapter` (`LocalFsStorageAdapter` ↔ `S3MinioStorageAdapter` ký AWS SigV4). |
| **3. Bảo toàn Tương thích Ngược `100%` & Cổng An ninh `Wave 0 / Gate G0`** | **`KS-02` & `Rule R14`** (`A1 → A5`) | Giữ nguyên `100%` cấu trúc phản hồi JSON di sản trên `GET /api/board` và `GET /api/projects/[projectId]/tasks` khi client chưa truyền `cursor`/`limit`; bọc `withApiAuth` kín `71/71` API routes (`62` protected + `9` public allowlist); bảo toàn `0%` hồi quy giao diện và `3` quy chuẩn UI/UX cứng (`Rule R14.1` Căn giữa dọc, `Rule R14.2` Phím tắt `<kbd>`, `Rule R14.3` Bảng `Auto-Size *`) đã đạt chuẩn tại `Gate G0`. |

### 1.2. Ngoài Phạm Vi Gói `PLAN-02` (`Out of Scope` — Đã Phân Bổ Rõ Cho Các Gói Kế Tiếp)

1. **Giao diện Web `KzVirtualTaskGrid 60 FPS`, `Kanban+ Swimlanes`, `Slide-Over Peek Drawer 560px` & Hộp thoại Hợp nhất Xung đột 2 Cột:** Thuộc phạm vi của **`PLAN-03`** (`A1-UI-02`, `A1-UI-03`, `A1-UX-02`) và `Wave 2` (`A1-UX-03`). Gói `PLAN-02` không sửa đổi giao diện người dùng nên bước `UX-UI Reflection` được miễn trừ hợp lệ theo đúng `CORE.md` §3, nhưng QA vẫn chạy kiểm tra trình duyệt thật trên `/`, `/board`, `/desktop`, `/portal` và bộ E2E `wave0-gate-g0.spec.ts` để chứng minh `0%` hồi quy hiển thị.
2. **Cấu hình `docker-compose.yml` đa profile (`onprem` mặc định & `cloud-ha` Redis), cập nhật `.github/workflows/ci-gate-g0.yml` và kịch bản SQL Rollback vận hành:** Thực thi ngay tại **Bước 3.4 (`devops-engineer`)** và thẩm định tại **Bước 3.5 (`devops-lead`)** của chính kế hoạch này sau khi có chữ ký `QA-SIGNOFF`.
3. **Kiểm thử tải phân tán đa bản sao (`k6` `500–1.000 CCU` sau Nginx):** Quy hoạch tại cổng hiệu năng của `Wave 2` sau khi hoàn tất giao diện lưới ảo hóa và trạm Desktop 3 khung.

### 1.3. Trạng Thái Phủ Các Tầng Kiểm Thử (`Test Levels Coverage`)

- [x] **Tầng 1 — Real-DB & Production Server End-to-End (`Playwright 1.65.2` + `PostgreSQL 17.11`):** **`11/11` kịch bản PASS `100%`** (`24.4s` tổng cộng: `6/6` kịch bản chuyên sâu `plan02-backbone.spec.ts` + `5/5` kịch bản hồi quy `wave0-gate-g0.spec.ts`) trên máy chủ `Next.js 16.3.1` Production (`http://127.0.0.1:3012`).
- [x] **Tầng 2 — Unit, Domain Algorithm, Contract & Security (`Vitest 3.2.4`):** **`12/12` tệp kiểm thử — `66/66` bài test PASS `100%`**, kiểm chứng thuật toán `DAG DFS` 1.000 đỉnh / 2.500 cạnh, cuộn tiến độ WBS 4 tầng, hòa giải cấp trường `Field-Level Merge`, khóa khớp `public/openapi.json`, `PostgresListenNotifyBus` ↔ `RedisPubSubBus`, `PostgresOutboxQueue` + `DigestCoalescer 180s`, chữ ký AWS SigV4 S3/MinIO và độ phủ `71/71` API routes.
- [x] **Tầng 3 — Native Mobile Headless Contract (`xUnit .NET 8` + `Avalonia.Headless`):** **`5/5` bài test PASS `100%`**, xác nhận không phát sinh lệch hợp đồng REST hay token giao diện di động C#.
- [x] **Tầng 4 — Performance & PostgreSQL 17 Query Plan Benchmark:** Đo thực tế có làm ấm kết nối (`warm-up`) trên `WorkingManager` kết hợp kiểm tra `EXPLAIN (COSTS OFF)` xác nhận `Index Scan` (`GIST`) và `BitmapOr` (`GIN` `0% Seq Scan`).
- [x] **Tầng 5 — Security Architecture Audit (`/security-audit-stride`):** Đạt **`10/10` hạng mục OWASP Top 10 `PASS`** và **`6/6` trục STRIDE `MITIGATED`**.

---

## 2. Ma Trận Đối Chiếu Nghiệm Thu Độc Lập Theo Hồ Sơ Gốc (`DoD & Business Rules Traceability Matrix`)

QA Lead đã đối chiếu từng tiêu chí hoàn thành đo lường được (`Measurable DoD`) trong `MASTER-PLAN-multi-app-roadmap-2026-12-03.md`, mệnh lệnh kiến trúc `DEC-02` (`ADR-002`) và các quy tắc nghiệp vụ / kịch bản biên trong `SPEC-feature-gap-and-epics-2026-12-03.md` với bằng chứng thực thi thực tế:

| Mã Yêu Cầu / Quy Tắc | Tiêu Chí Nghiệm Thu Gốc (`MASTER-PLAN` / `ADR-002` / `SPEC`) | Bằng Chứng Thực Nghiệm Đã Đối Chứng Độc Lập (`QA-REPORT` + `STRIDE` + `SQL Audit`) | Phán Quyết |
|---|---|---|---|
| **`A1-FEAT-03`** *(WBS 4 Tầng `ltree` & Cursor Sync)* | Mở rộng `Task` (`parentId`, `hierarchyLevel 1..3`, `hierarchyPath ltree` có chỉ mục `GIST`), nâng cấp `Subtask` tầng 4 (`assigneeId`, `dueDate`, `estimatedHours`), bổ sung `GET /api/sync/delta` + Cursor Pagination tương thích ngược 100%. | • Lược đồ Prisma & PG17 có đủ cột, ràng buộc `chk_task_hierarchy_level_range (1..3)` và chỉ mục `idx_task_hierarchy_path_gist`. • `TC-P02-01` kiểm chứng tạo cây `EPIC → STORY → TASK → Subtask`, truy vấn `("hierarchyPath"::public.ltree) <@ epicId::public.ltree` trả đúng `5` nút con, chặn tạo tầng 4 trên `Task` bằng `422 MAX_HIERARCHY_DEPTH_EXCEEDED`. • `TC-P02-05` & `TC-P02-06` xác nhận `/api/sync/delta` phân trang `cursor` chính xác kèm `SyncTombstone`, đồng thời `GET /api/projects/[projectId]/tasks` bảo toàn nguyên vẹn JSON cũ khi không truyền `limit`. | **`✅ PASS`** |
| **`A1-FEAT-02` & `DEC-02`** *(OpenAPI 3.1, Dual-Mode Seam & Storage)* | Chốt hợp đồng `src/contracts/*` xuất `openapi.json` chuẩn `OpenAPI 3.1`; hiện thực hóa 3 giao diện `IRealtimeBus`, `IDurableJobQueue`, `IStorageAdapter` vận hành mượt cả chế độ On-Premise đơn máy chủ (`PG LISTEN/NOTIFY + SKIP LOCKED + LocalFs`) và Cloud Cluster (`Redis + S3/MinIO`). | • Tệp `public/openapi.json` và `GET /api/openapi` xuất chuẩn `openapi: "3.1.0"` (`v2.6.0`, `8` paths, `21` schemas), khóa tự động bằng `openapi-contracts.test.ts` (`3/3 PASS`). • Kiểm chứng đủ 3 cặp adapter qua `dualmode-bus-and-outbox.test.ts` (`7/7 PASS`), `storage-sigv4-and-fts.test.ts` (`4/4 PASS`) và E2E thật `TC-P02-05` (`PostgresOutboxQueue` xử lý `TASK_ASSIGNED → COMPLETED` sinh bản ghi `Notification` thật trên PG17, `0%` mất tin khi khởi động lại worker). | **`✅ PASS`** |
| **`BR-01` & `BR-02`** *(Cuộn Tiến Độ Cha & Loại Trừ `CANCELLED`)* | Tiến độ và tổng ước lượng (`storyPoints`, `estimatedHours`, `progressPercent`) cuộn tự động xuyên suốt 4 tầng WBS; mọi nhánh có `status = "CANCELLED"` phải bị loại trừ hoàn toàn khỏi mẫu số tiến độ cha và khỏi tính toán Đường găng (`Critical Path`). | • Tại `TC-P02-01`: cây thử nghiệm gồm 3 Task con (`5 pts/8h`, `5 pts/12h`, `10 pts/20h` = tổng `20 pts/40h`). Khi `Task L3-A` hoàn thành (`DONE`) và `Task L3-C (10 pts, 20h)` chuyển sang `CANCELLED`, cả `Story` lẫn `Epic` tự động cuộn tức thì về `storyPoints = 10`, `estimatedHours = 20`, `progressPercent = 50%` (loại bỏ sạch `100%` trọng số của `L3-C`). • `dag-cycle-and-rollup.test.ts` xác nhận khi mọi việc con đều `CANCELLED`, tiến độ cha trả về `0%` an toàn (không chia cho `0`). | **`✅ PASS`** |
| **`BR-03`** *(Chặn Hoàn Thành Việc Đang `isBlocked`)* | Công việc có tiền nhiệm `FINISH_TO_START` chưa hoàn thành (`status ∉ {DONE, CANCELLED}`) mang cờ `isBlocked = true`; chặn cứng `MEMBER` chuyển sang `DONE` (`422`), chỉ cho phép `ADMIN / OWNER` ghi đè có kiểm toán. | • Tại `TC-P02-02`: khi `A` chưa xong, `GET .../tasks/B/dependencies` trả `isBlocked: true`; tài khoản `MEMBER` cố tình gửi `PATCH { status: "DONE", overrideBlocked: true }` vẫn bị chặn cứng bằng `HTTP 422 TASK_BLOCKED`; tài khoản `ADMIN` không truyền cờ trả `422`, khi truyền `overrideBlocked: true` trả `200 OK` và ghi nhật ký kiểm toán vào bảng `Activity`. | **`✅ PASS`** |
| **`BR-08` & `KS-05`** *(Trần Hạn Ngạch Zalo ZNS Trả Phí)* | Khóa cứng hạn ngạch gửi thông báo `Zalo ZNS` trả phí tối đa `≤ 1 tin / 15 phút` trên mỗi cặp người nhận và sự kiện để bảo vệ ngân sách vận hành. | • Được thực thi tại `tryAcquireZaloZnsQuota` (`src/lib/zalo/notify.ts`) kèm cơ chế tự thu gom khóa hết hạn khi vượt `2.000` mục, kiểm chứng tự động trong `dualmode-bus-and-outbox.test.ts` và thẩm định đạt chuẩn tại `REVIEW-plan02-stride-audit-2026-12-04.md` (Mục 2.1 #6). | **`✅ PASS`** |
| **`EC-02`** *(Hòa Giải Lạc Quan Cấp Trường `Field-Level Merge`)* | Hai người dùng cùng sửa 1 công việc từ cùng `baseVersion`: nếu sửa 2 trường rời nhau thì tự động gộp mượt (`200 OK`, `autoMerged: true`); chỉ khi sửa đụng cùng 1 trường mới trả `HTTP 409 FIELD_CONFLICT` kèm `conflictingFields` và `serverState`. | • Tại `TC-P02-03` (`Promise.all` đồng thời từ `baseVersion = 1`): Phiên 1 sửa `priority = URGENT`, Phiên 2 sửa `dueDate = 2026-12-25` → cả hai nhận `200 OK`, bản ghi lên `version = 3` bảo toàn trọn vẹn cả hai trường (`autoMerged = true`). Ngay sau đó 2 phiên cùng sửa `title` từ `baseVersion = 3` → phiên đến sau bị chặn chuẩn xác `HTTP 409 FIELD_CONFLICT` (`conflictingFields: ["title"]`, `serverVersion: 4`, đầy đủ `serverState`). | **`✅ PASS`** |
| **`EC-03`** *(Chặn Chu Trình Đồ Thị `DAG` `< 15ms`)* | Phát hiện tức thì mọi chu trình phụ thuộc khép kín (`A → B → C → A`), từ chối lưu bằng `HTTP 422 CYCLE_DETECTED` kèm danh sách mã việc tạo vòng lặp trong thời gian `< 15ms`. | • Tại `TC-P02-02` (`20` mẫu đo ấm trên PG17 + `Directed DFS` không đệ quy): `20/20` lần chèn cạnh khép vòng `C → A` đều bị chặn `HTTP 422 CYCLE_DETECTED` kèm `cycleCodes: [codeA, codeB, codeC, codeA]`, đạt **`P50 = 0.78ms` • `P95 = 1.22ms` (`< 15.00ms`, nhanh hơn ngưỡng 12.3 lần)**; kiểm thử đơn vị trên đồ thị `1.000` đỉnh / `2.500` cạnh đạt `< 2ms`. | **`✅ PASS`** |
| **`EC-09`** *(Gom Bão Thông Báo `DigestCoalescer 180s`)* | Khi một công việc phát sinh cập nhật dồn dập liên tiếp, hệ thống không bắn bão thông báo rời rạc mà gộp các biến động kế tiếp vào cửa sổ chờ `180 giây` trong `TransactionalOutbox`. | • Tại `TC-P02-05`: bắn liên tiếp `3` lần chuyển trạng thái (`IN_PROGRESS → IN_REVIEW → DONE` trong `< 1 giây`) chỉ sinh đúng `2` dòng trong `TransactionalOutbox`: dòng đầu tiên phát ngay (`COMPLETED`), dòng thứ hai giữ trạng thái `PENDING` gộp cả 2 biến động sau (`coalescedCount = 2`, `coalesceDelaySec = 180`). | **`✅ PASS`** |
| **`A1-FEAT-02` FTS** *(Tìm Kiếm Tiếng Việt Không Dấu `P95 ≤ 15ms`)* | Kích hoạt `unaccent + tsvector + pg_trgm` hỗ trợ tìm kiếm tiếng Việt bỏ dấu và chữ `đ/Đ` với độ trễ `P95 ≤ 15ms`, cô lập tuyệt đối quyền dự án và ẩn thông tin nhạy cảm của Ticket. | • Tại `TC-P02-04` (`25` mẫu đo ấm): truy vấn `"lap dat barrier dong da"`, `"dau doc the uhf"`, `"nhan dien bien so dem mua"` đều khớp hạng `#1`; `EXPLAIN` xác nhận `BitmapOr` trên chỉ mục `GIN` (`0% Seq Scan`); đạt **SQL `P95 = 3.03ms` • Server `tookMs` `P95 = 6.53ms` • HTTP `P95 = 11.97ms` (`≤ 15.00ms`)**; ẩn danh trả `401`, khác dự án trả `403`, JSON sạch `100%` `internalNotes` và `customerEmail`. | **`✅ PASS`** |

---

## 3. Kết Quả Thẩm Định Độc Lập Trực Tiếp Của QA Lead (`Independent Two-Eyes Verification — Rule R4`)

Tuân thủ nghiêm ngặt quy định của `.gemini/agents/qa-lead.md` (*"Sign-off là trách nhiệm của QA Lead, không ủy quyền qua lời báo cáo"*), bên cạnh việc đối chiếu chéo nhật ký thực thi của Bước 3.1 và Bước 3.2, QA Lead đã tự thực thi **3 phép kiểm chứng độc lập trực tiếp** tại phiên Bước 3.3 (`2026-12-04 23:27 GMT+7`):

### 3.1. Chạy Lại Độc Lập Bộ Kiểm Thử `Vitest` & `.NET 8 Mobile Headless`

1. **Bộ kiểm thử đơn vị, hợp đồng & bảo mật (`npx vitest run`):** Đạt **`12/12` test files PASS — `66/66` tests PASS** (`Exit Code = 0`), bao gồm:
   - `api-auth-coverage.test.ts` (`6/6`): Khóa chặt `71/71` API routes (`62` protected + `9` public allowlist).
   - `dag-cycle-and-rollup.test.ts` (`8/8`): Kiểm chứng thuật toán `Directed DFS`, `Critical Path`, cuộn 4 tầng loại trừ `CANCELLED` và chặn Cross-Project IDOR (`parentId`, `sprintId`, `labelIds`).
   - `field-level-merge.test.ts` (`8/8`): Kiểm chứng hòa giải đồng thời cấp trường (`EC-02`).
   - `dualmode-bus-and-outbox.test.ts` (`7/7`): Kiểm chứng `PostgresListenNotifyBus`, `RedisPubSubBus` (trần `8 MB`), `PostgresOutboxQueue`, `DigestCoalescer 180s` và hạn ngạch Zalo ZNS `15m`.
   - `openapi-contracts.test.ts` (`3/3`) & `storage-sigv4-and-fts.test.ts` (`4/4`): Khóa khớp `public/openapi.json` (`OpenAPI 3.1.0`) và chữ ký AWS SigV4 + lọc CRLF metadata S3.
   - Trọn bộ `30` bài kiểm thử an ninh & UI tokens của `Wave 0` (`task-lifecycle`, `electron-security`, `env-failfast`, `public-upload-security`, `wave0-ui-tokens-and-confirm`, `rich-markdown-xss`) đều xanh tuyệt đối `100%`.
2. **Bộ kiểm thử C# `.NET 8` Avalonia Headless (`dotnet test mobile/KztekWorkManagement.sln --no-restore`):** Đạt **`5/5` tests PASS** (`Failed: 0, Passed: 5, Skipped: 0, Duration: 1 s`), bảo đảm `0%` ảnh hưởng chéo sang ứng dụng di động hiện trường.

### 3.2. Kiểm Toán SQL Chỉ Đọc Trực Tiếp Trên `PostgreSQL 17.11 (WorkingManager)`

QA Lead đã kết nối chỉ đọc (`SELECT`) trực tiếp vào cơ sở dữ liệu thật `PostgreSQL 17.11 on x86_64-windows` (`WorkingManager`) lúc `2026-12-04 23:27:45 (GMT+7)` để kiểm tra độc lập hạ tầng CSDL, tính toàn vẹn của dữ liệu dự án hiện hữu và trạng thái vệ sinh dữ liệu `[TEST]`:

| Hạng Mục Kiểm Toán Trực Tiếp Trên `WorkingManager` | Biểu Thức Kiểm Chứng Thực Tế | Kết Quả Thu Thập Độc Lập Của QA Lead | Đánh Giá |
|---|---|---|---|
| **1. Tiện ích mở rộng PostgreSQL 17 (`pg_extension`)** | `extname IN ('ltree', 'unaccent', 'pg_trgm')` | Đang kích hoạt đủ **`3 / 3` extensions**: `ltree 1.3` • `pg_trgm 1.6` • `unaccent 1.1`. | **ĐẠT CHUẨN** |
| **2. Hàm chuẩn hóa bỏ dấu bất biến (`pg_proc`)** | `public.kz_immutable_unaccent` | Tồn tại chính xác với cờ `provolatile = 'i'` (`IMMUTABLE`), `proparallel = 's'` (`PARALLEL SAFE`), `prosecdef = false` (an toàn trước `search_path` injection). | **ĐẠT CHUẨN** |
| **3. Hệ thống chỉ mục chuyên dụng (`pg_indexes`)** | `GIST` + `GIN` + `B-Tree` biểu thức & tổ hợp đồng bộ | Đang hoạt động đủ **`10 / 10` chỉ mục trọng yếu**: 6 chỉ mục chuyên dụng (`idx_task_hierarchy_path_gist`, `idx_task_fts_vi_gin`, `idx_task_title_unaccent_trgm_gin`, `idx_ticket_fts_vi_gin`, `idx_ticket_title_unaccent_trgm_gin`, `idx_ticket_tracking_code_lower`) + 4 chỉ mục con trỏ/đồng bộ (`Task_projectId_updatedAt_id_idx`, `TaskDependency_projectId_createdAt_id_idx`, `TaskDependency_projectId_idx`, `SyncTombstone_projectId_deletedAt_id_idx`). | **ĐẠT CHUẨN** |
| **4. Ràng buộc toàn vẹn cấp CSDL (`pg_constraint`)** | `conname LIKE 'chk_%'` | Đang khóa cứng đủ **`5 / 5` `CHECK` constraints**: `chk_task_hierarchy_level_range (1..3)`, `chk_task_no_self_parent`, `chk_dependency_no_self_loop`, `chk_dependency_valid_type`, `chk_outbox_valid_status`. | **ĐẠT CHUẨN** |
| **5. Toàn vẹn 100% dữ liệu hiện hữu sau Migration** | Đối soát toàn bộ `108` công việc (`5` dự án, `11` subtasks, `1` ticket gốc) | • `total_tasks = 108` — **`valid_ltree_cast_count = 108 / 108` (`100%` ép kiểu `::public.ltree` hợp lệ)**; • `null_or_empty_path = 0`; • `invalid_level = 0`; • `invalid_version = 0`; • `invalid_progress = 0`. Không hỏng hoặc mồ côi bất kỳ bản ghi nào. | **TOÀN VẸN 100%** |
| **6. Vệ sinh dữ liệu kiểm thử `[TEST]` trên 10 bảng** | Quét `%[TEST]%`, `TSTG0/TSTP2A/TSTP2B`, `test_%@test.internal`, `Outbox`, `Tombstone` | **`0` dòng còn sót trên cả `10 / 10` bảng**: `test_projects = 0`, `test_tasks = 0`, `test_subtasks = 0`, `test_dependencies = 0`, `test_tickets = 0`, `total_outbox_rows = 0`, `total_tombstone_rows = 0`, `test_notifications = 0`, `test_attachments = 0`, `test_users = 0`. | **SẠCH TUYỆT ĐỐI (`COUNT = 0`)** |

---

## 4. Tổng Hợp Hiệu Năng PostgreSQL 17, Chỉ Số Chất Lượng & Quyết Định Không Kích Hoạt VETO (`Rule R5`)

### 4.1. Bảng Tổng Hợp Các Ngưỡng SLA Hiệu Năng & Độ Tin Cậy Đã Đạt

| Chỉ Số Hiệu Năng / Chất Lượng Cốt Lõi | Kết Quả Đo Thực Tế | Ngưỡng Cam Kết (`SLA / Gate`) | Biên Độ An Toàn & Nhận Định Của QA Lead |
|---|---:|---:|---|
| **Độ trễ dò chu trình `DAG` (`PG17 + Directed DFS`)** | **`P50 = 0.78 ms` • `P95 = 1.22 ms`** | **`< 15.00 ms`** | Vượt chuẩn **`12.3×`**, thuật toán lặp `O(V + E)` không tràn ngăn xếp. |
| **Độ trễ tìm kiếm tiếng Việt không dấu (SQL `BitmapOr`)** | **`P50 = 2.74 ms` • `P95 = 3.03 ms`** | **`P95 ≤ 15.00 ms`** | Vượt chuẩn **`4.9×`**, kích hoạt đồng thời `GIN tsvector` + `GIN pg_trgm` (`0% Seq Scan`). |
| **Độ trễ tìm kiếm hợp nhất phía máy chủ (`tookMs`)** | **`P50 = 5.56 ms` • `P95 = 6.53 ms`** | **`P95 ≤ 15.00 ms`** | Vượt chuẩn **`2.3×`** (gồm lọc quyền dự án RBAC + truy vấn song song `Task` & `Ticket`). |
| **Độ trễ toàn trình HTTP `GET /api/search`** | **`P50 = 11.06 ms` • `P95 = 11.97 ms`** | **`P95 ≤ 15.00 ms`** | Đạt chuẩn ngay cả khi tính trọn vòng xác thực JWT Edge + `withApiAuth` + tuần tự hóa JSON. |
| **Tỷ lệ vượt kiểm thử tự động toàn hệ thống** | **`100.0%` (`82 / 82` PASS)** | **`= 100.0%`** | `Playwright E2E 11/11` + `Vitest 66/66` + `.NET 8 Avalonia Headless 5/5`. |
| **Kho lỗi đang mở (`Open Defects`: `P0 / P1 / P2 / P3`)** | **`P0 = 0` • `P1 = 0` • `P2 = 0` • `P3 = 0`** | **`P0 = 0` & `P1 = 0`** *(Rule R5)* | Toàn bộ 5 điểm cần cứng hóa (`TL-FIX-01..05`) đã đóng sạch trước khi E2E chạy xanh `100%`. |
| **Tỷ lệ hồi quy so với `Wave 0 / Gate G0` (`Regression Rate`)** | **`0.0%` (`0 / 82`)** | **`= 0.0%`** | Giữ nguyên `100%` an ninh Zero-Trust, tương phản WCAG AA và 3 quy chuẩn UI/UX `Rule R14`. |

### 4.2. Phán Quyết Thực Thi Quyền Phủ Quyết (`Rule R5 — QA Lead VETO Evaluation`)

Căn cứ `CORE.md` §6 (`Rule R5`) và `.gemini/agents/qa-lead.md`: do kho lỗi mở ở mức **`P0 = 0`, `P1 = 0`, `P2 = 0`**, toàn bộ tiêu chí hiệu năng PostgreSQL 17 đều vượt ngưỡng cam kết với biên độ lớn, `108/108` bản ghi hiện hữu bảo toàn toàn vẹn `100%` và môi trường CSDL sạch tuyệt đối (`COUNT([TEST]) = 0`), **QA Lead quyết định KHÔNG KÍCH HOẠT QUYỀN VETO và chính thức cấp chữ ký `GO / RELEASE SIGN-OFF APPROVED`**.

---

## 5. Ma Trận Quản Trị Rủi Ro Chất Lượng & Yêu Cầu Bàn Giao Cho Khối DevOps (`Bước 3.4 & 3.5`)

| Mã Rủi Ro | Mô Tả Rủi Ro Vận Hành & Triển Khai Hạ Tầng | Mức Tác Động | Xác Suất | Biện Pháp Kiểm Soát Đã Có & Yêu Cầu Bắt Buộc Khi Bàn Giao Sang Bước 3.4 (`devops-engineer`) |
|---|---|---|---|---|
| **`RISK-P02-01`** | **Container PostgreSQL 17 trên CI hoặc máy chủ On-Premise mới thiếu khởi tạo 3 extensions (`ltree`, `unaccent`, `pg_trgm`):** Khiến câu lệnh migration tạo chỉ mục `GIST`/`GIN` hoặc hàm `kz_immutable_unaccent` báo lỗi thiếu kiểu dữ liệu. | **Cao** *(Chặn khởi chạy Migration)* | **Thấp** *(Cả 3 đều là `trusted extensions` có sẵn trong gói chuẩn `postgres:17`)* | Migration `20261204_plan02_wbs_dag_outbox_fts/migration.sql` và `ensurePg17BackboneInitialized` đã nhúng `CREATE EXTENSION IF NOT EXISTS`. **Yêu cầu Bước 3.4:** Giữ image chuẩn `postgres:17-alpine` / `postgres:17` trong `docker-compose.yml` và chạy thật `prisma migrate deploy` + `plan02-backbone.spec.ts` trong `.github/workflows/ci-gate-g0.yml`. |
| **`RISK-P02-02`** | **Cấu hình nhầm biến môi trường giữa chế độ `On-Premise Single-Server` và `Cloud HA Cluster`:** Ví dụ bật `REALTIME_ADAPTER=redis` nhưng không khởi chạy container Redis làm phát sinh cảnh báo kết nối lại. | **Trung bình** | **Thấp** | Mã nguồn đã mặc định an toàn về `postgres` (`PostgresListenNotifyBus` + `PostgresOutboxQueue` + `LocalFsStorageAdapter`) khi không khai báo `REDIS_URL` / `S3_ENDPOINT`. **Yêu cầu Bước 3.4:** Tách rõ profile mặc định (chỉ `postgres` + `app`, `0` phụ thuộc Redis) và `--profile cloud-ha` (thêm `redis:7-alpine` + mẫu biến `S3_*` trong `.env.example`), kiểm chứng `docker compose config` xanh cả 2 chế độ. |
| **`RISK-P02-03`** | **An toàn khôi phục khi cần hạ cấp phiên bản khẩn cấp (`Rollback Safety`) sau khi đã nâng cấp lược đồ PG17:** Việc xóa nhầm cột hoặc bảng nếu không có kịch bản Rollback chuẩn có thể ảnh hưởng dữ liệu mới sinh. | **Cao** | **Rất thấp** *(Migration chỉ cộng thêm cột có default hợp lệ, không sửa/xóa cột cũ)* | **Yêu cầu Bước 3.4 & Bước 3.5:** Soạn thảo đầy đủ kịch bản `Down / Rollback SQL` an toàn kèm quy trình sao lưu `pg_dump` trước khi nâng cấp trong `docs/deploy/INFRA-plan02-dualmode-and-migration-2026-12-04.md` để `DevOps Lead` thẩm định tại Bước 3.5. |
| **`RISK-P02-04`** | **Trôi lệch tệp đặc tả `public/openapi.json` khi các gói `PLAN-03..05` mở rộng thêm schema Zod:** Nếu sửa `src/contracts/*` mà quên chạy lại script sinh đặc tả. | **Trung bình** *(Lệch DTO giữa Web, Desktop và Mobile C#)* | **Rất thấp** | Đã có bài kiểm thử `tests/unit/openapi-contracts.test.ts` so khớp trực tiếp kết quả sinh động với `public/openapi.json`. **Yêu cầu Bước 3.4:** Đưa kiểm tra đồng bộ `openapi.json` vào cổng chặn tự động `.github/workflows/ci-gate-g0.yml`. |

---

## 6. Kiểm Chứng Tiêu Chí Đầu Vào / Đầu Ra & Khối Chữ Ký `QA Release Sign-off`

### 6.1. Danh Mục Kiểm Chứng Tiêu Chí Đầu Vào & Đầu Ra (`Entry & Exit Criteria`)

- **Tiêu chí Đầu vào (`Entry Criteria`):**
  - [x] Hoàn tất triển khai mã nguồn Bước 2.1 (`5b399c2`) & Bước 2.2 (`e41d623`), hoàn tất sửa cứng hóa `TL-FIX-01..05` và đạt `APPROVED` tại cổng `/verify-pr` + `/security-audit-stride` của Tech Lead (`Bước 3.1`).
  - [x] Hoàn tất kiểm thử thực địa và đo benchmark trên `Next.js 16.3.1` Production + `PostgreSQL 17.11 (WorkingManager)` bởi QA Engineer (`Bước 3.2`).
- **Tiêu chí Đầu ra (`Exit Criteria` — Cổng Nghiệm Thu Chất Lượng Gói `PLAN-02`):**
  - [x] **Kho lỗi mở bằng không tuyệt đối:** `P0 = 0`, `P1 = 0`, `P2 = 0`, `P3 = 0`.
  - [x] **Đạt `100%` kiểm thử tự động 3 tầng (`82/82 PASS`) và `0.0%` hồi quy** so với `Wave 0 / Gate G0`.
  - [x] **Đạt `100%` SLA hiệu năng PostgreSQL 17:** Chặn chu trình `DAG` `P95 = 1.22ms (< 15ms)`; Tìm kiếm tiếng Việt không dấu `SQL P95 = 3.03ms` & `HTTP P95 = 11.97ms (≤ 15ms)`.
  - [x] **Đạt `100%` an ninh kiến trúc:** `OWASP Top 10 (10/10 PASS)`, `STRIDE (6/6 MITIGATED)`, `withApiAuth` phủ kín `71/71` routes (`62` protected + `9` public allowlist).
  - [x] **Bảo toàn `100%` dữ liệu hiện hữu (`108/108` tasks hợp lệ `ltree`) và dọn sạch `100%` dữ liệu `[TEST]` (`COUNT = 0` trên cả 10 bảng).**

### 6.2. Biên Bản Ký Duyệt Phát Hành Chính Thức Của QA Lead (`Formal Release Sign-off Block`)

```text
================================================================================
BIÊN BẢN NGHIỆM THU CHẤT LƯỢNG & CẤP PHÉP PHÁT HÀNH (QA RELEASE SIGN-OFF)
================================================================================
Gói phát hành   : PLAN-02 — Wave 1 Backbone (PG17 WBS 4-Tier ltree, DAG Engine,
                  Field-Level Merge, Dual-Mode Bus/Outbox, OpenAPI 3.1 & VN FTS)
Mã biên bản     : QA-SIGNOFF-plan02-backbone-2026-12-04
Trạng thái Gate : [x] P0 = 0  |  [x] P1 = 0  |  [x] P2 = 0
                  [x] Automated Tests: 82/82 PASS (Playwright 11/11, Vitest 66/66, .NET 5/5)
                  [x] DAG Cycle PG17+DFS: P95 = 1.22ms (< 15ms SLA)
                  [x] Vietnamese FTS: SQL P95 = 3.03ms | HTTP P95 = 11.97ms (<= 15ms SLA)
                  [x] OWASP 10/10 PASS & STRIDE 6/6 MITIGATED (71/71 API Routes Guarded)
                  [x] Existing DB Integrity: 108/108 Tasks Valid ltree (0% Regression)
                  [x] Environment Hygiene: COUNT([TEST]) = 0 Across All 10 Tables
Quyền VETO (R5) : KHÔNG KÍCH HOẠT (Đạt tuyệt đối 100% tiêu chí DoD của A1-FEAT-02 & A1-FEAT-03)
Điều kiện đi kèm: DevOps Engineer (Bước 3.4) cấu hình docker-compose Dual-Mode profiles
                  (onprem mặc định & cloud-ha tùy chọn), bổ sung plan02-backbone.spec.ts
                  + kiểm tra openapi.json vào CI Gate, và viết SQL Rollback an toàn.
Phán quyết cuối : ✅ GO / RELEASE SIGN-OFF APPROVED
Người ký duyệt  : QA Lead (L3 — Lead, KZTEK Quality Assurance)
Thời điểm ký    : 2026-12-04 23:28 (GMT+7)
Bàn giao tới    : DevOps Engineer (L5 — Bước 3.4) -> DevOps Lead (L3 — Bước 3.5)
================================================================================
```
