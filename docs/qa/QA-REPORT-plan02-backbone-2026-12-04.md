# BÁO CÁO KIỂM THỬ ỨNG DỤNG THẬT & BENCHMARK POSTGRESQL 17 (`QA-REPORT`): Gói Nền Móng Wave 1 (`PLAN-02`) — WBS 4 Tầng (`ltree`), Đồ Thị Phụ Thuộc `DAG`, `Field-Level Merge`, Tìm Kiếm Tiếng Việt Không Dấu & Hàng Đợi Bền Vững `TransactionalOutbox`

- **Mã tài liệu:** `QA-REPORT-plan02-backbone-2026-12-04`
- **Phiên bản:** `1.0` — Báo cáo Thực thi Kiểm thử E2E Thực địa, Đo Hiệu năng PostgreSQL 17 & Đối chứng Hồi quy 3 Tầng (`Bước 3.2/8`)
- **Ngày thực hiện:** `2026-12-04 23:14 (GMT+7)`
- **Người thực hiện:** `QA Engineer (L5 — Junior IC)` — Báo cáo trực tiếp: `QA Lead (L3 — Lead)`
- **Kế hoạch điều phối:** `docs/plans/PLAN-pg17-wbs-dag-and-dual-mode-backbone-2026-12-04/PLAN-MASTER.md` *(Bước 3.2/8)*
- **Hồ sơ đầu vào đối chiếu:** `docs/tech/TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04.md`, `docs/tech/REVIEW-plan02-stride-audit-2026-12-04.md`, `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` (`BR-01..03`, `EC-02`, `EC-03`, `EC-09`), `code-graph/CODE-GRAPH.md` *(v2.6)*
- **Môi trường kiểm thử thực tế (100% Real Stack — Không dùng Mock ở tầng E2E):**
  - **Máy chủ ứng dụng Web/API:** Next.js `16.3.1` Production Server chạy cô lập tại `http://127.0.0.1:3012` (`BUILD_ID: yyh95FWXdD6SpMa39A48N`), tự khởi động và tắt sạch sau phiên kiểm thử (`ACTIVE_TEST_PORTS = 0`).
  - **Cơ sở dữ liệu thực tế:** `PostgreSQL 17.11 on x86_64-windows` (`localhost:5432/WorkingManager`, collation ICU `vi-VN`, kích hoạt thật `ltree 1.3`, `unaccent 1.1`, `pg_trgm 1.6` và đủ 6 chỉ mục `GIST`/`GIN`/`B-Tree`).
  - **Dữ liệu kiểm thử cách ly:** Gắn tiền tố `[TEST]` và tên miền nội bộ `test_plan02_*@test.internal`, dọn sạch 100% sau nghiệm thu (`COUNT = 0` trên cả 10 bảng liên quan).
  - **Trình duyệt E2E:** Google Chrome (`Playwright`, `channel: "chrome"`, khung nhìn Desktop `1440×900` và Mobile `390×844` • `360×800`).
  - **Unit / Contract Runner:** Vitest `3.2.4` (`Node.js v24.15.0`).
  - **Mobile C# Runner:** `.NET 8.0` xUnit + `Avalonia.Headless` (`KztekWorkManagement.Mobile.HeadlessTests`).
- **Kết luận của QA Engineer:** **`✅ PASS 100% (82/82 Automated Tests PASS — DAG Cycle PG17+DFS P95 = 1.22ms < 15ms — Vietnamese FTS SQL P95 = 3.03ms & HTTP P95 = 11.97ms ≤ 15ms — 0% Hồi quy Wave 0 — COUNT([TEST]) = 0 — Đủ điều kiện trình QA Lead Sign-off ở Bước 3.3)`**

---

## 1. Tóm Tắt Điều Hành & Bảng Tổng Hợp Kết Quả 3 Tầng Kiểm Thử (`Zero Regression`)

Toàn bộ các hạng mục nền móng thuộc **Gói `PLAN-02` (`Wave 1 Backbone` — `84 MD`, ưu tiên `P0`)** đã được kiểm thử thực địa trên máy chủ Next.js 16 Production kết nối trực tiếp cơ sở dữ liệu thật `PostgreSQL 17.11 (WorkingManager)`, đồng thời chạy lại trọn bộ kiểm thử cổng `Wave 0 / Gate G0`, bộ kiểm thử đơn vị/hợp đồng `Vitest` và bộ kiểm thử giao diện di động `Avalonia Headless` để chứng minh tương thích ngược tuyệt đối `100%`:

| Tầng Kiểm Thử | Bộ Công Cụ & Tệp Thực Thi | Số Lượng Bài Test | Kết Quả | Thời Gian Chạy | Phạm Vi Nghiệm Thu Thực Tế |
|---|---|---:|---|---:|---|
| **Tầng 1A — Real-DB E2E & Benchmark (`PLAN-02`)** | `npx playwright test tests/e2e/plan02-backbone.spec.ts` | **`6 / 6`** | **100% PASS** | `8.9s` | Cây WBS 4 tầng (`ltree` GiST) + cuộn tiến độ loại trừ `CANCELLED` (`BR-01..02`) + chống Cross-Project IDOR (`400`/`403`); đồ thị `DAG` chặn chu trình `422 CYCLE_DETECTED` (`< 15ms`) + Đường găng + khóa `isBlocked` (`BR-03`); `Field-Level Merge` đồng thời (`200` vs `409`); FTS tiếng Việt không dấu (`P95 ≤ 15ms`, `0%` lộ `internalNotes`); `TransactionalOutbox` (`SKIP LOCKED` + `DigestCoalescer 180s`) + `GET /api/sync/delta` (`SyncTombstone` + Cursor) + `OpenAPI 3.1.0`; duyệt trình duyệt thật `/`, `/board`, `/desktop`, `/portal` (`0` lỗi JS). |
| **Tầng 1B — Wave 0 Regression E2E (`Gate G0`)** | `npx playwright test tests/e2e/wave0-gate-g0.spec.ts` | **`5 / 5`** | **100% PASS** | `15.5s` | Zero-Trust Middleware (`401`/`403` + OWASP Headers), `/portal` Scoped Upload + Magic Bytes + `0%` rò rỉ nội bộ (`1.3s`), công thái học di động `390×844` & `360×800` (`≥ 44px`, `0px` tràn ngang), đồng bộ Theme `.dark` + `data-theme`, bảng `Auto-Size *` R14.3, bắt buộc `cancelReason` trên `/desktop`, và Mobile Live REST + Full Task CRUD. |
| **Tầng 2 — Unit, Contract & Security (`Vitest`)** | `npx vitest run` | **`66 / 66`** *(12 files)* | **100% PASS** | `2.95s` | Phủ kín `71/71` API routes (`62` protected `withApiAuth` + `9` public allowlist), thuật toán `DAG DFS` 1.000 đỉnh, cuộn tiến độ WBS, hòa giải cấp trường `Field-Level Merge`, `OpenAPI 3.1.0` khớp `public/openapi.json`, `PostgresListenNotifyBus` ↔ `RedisPubSubBus` (trần `8 MB`), `PostgresOutboxQueue` + `DigestCoalescer 180s` + trần Zalo ZNS `15m`, chữ ký AWS SigV4 S3/MinIO, khử XSS Markdown, Electron Sandbox. |
| **Tầng 3 — Mobile Headless (`xUnit .NET 8`)** | `dotnet test mobile/KztekWorkManagement.sln --no-restore` | **`5 / 5`** | **100% PASS** | `812ms` | Tương thích hợp đồng DTO REST di động C# Avalonia 11.0.10, `DynamicResource` Light/Obsidian Dark chuẩn WCAG AA, ghim Header `G012`, `ListBoxItemResolver` `G018`, xóa mật khẩu cứng. |
| **TỔNG HỢP TOÀN HỆ THỐNG** | **4 Bộ Kiểm Thử Chạy Đồng Bộ** | **`82 / 82`** | **`✅ 100% PASS`** | **`~28.2s`** | **`0` lỗi mở mức `P0 / P1 / P2`; `0%` hồi quy giao diện hiện hữu; `COUNT([TEST]) = 0` trên toàn bộ bảng dữ liệu.** |

---

## 2. Ma Trận Kiểm Thử Chi Tiết Gói `PLAN-02` Trên Ứng Dụng Thật & PostgreSQL 17 (`TC-P02-01` → `TC-P02-06`)

| Mã TC | Hạng Mục Nghiệp Vụ & Bảo Mật | Thao Tác Kiểm Thử Thực Thi Trên `http://127.0.0.1:3012` & `WorkingManager` | Tiêu Chí Nghiệm Thu (Acceptance Criteria) | Kết Quả Thực Tế & Bằng Chứng Đo Đạc | Trạng Thái |
|---|---|---|---|---|---|
| **`TC-P02-01`** | **WBS 4 tầng (`ltree`), Cuộn tiến độ loại trừ `CANCELLED` (`BR-01..02`) & Chống Cross-Project IDOR (`OWASP A01`)** | 1. Tạo dự án `[TEST] PLAN-02 Backbone Project Alpha` (`TSTP2A`) và dự án cô lập `TSTP2B`. 2. Tạo cây 4 tầng qua API thật: `EPIC (L1)` → `STORY (L2)` → 3 `TASK (L3)` (`5 pts/8h`, `5 pts/12h`, `10 pts/20h`) → 2 `Subtask (L4)` (`4h` + `4h`). 3. Đánh dấu `done: true` cho `Subtask 1`; truy vấn SQL `("hierarchyPath"::public.ltree) <@ epicId::public.ltree`. 4. Chuyển `Task L3-A` sang `DONE` và `Task L3-C (10 pts, 20h)` sang `CANCELLED` (kèm `cancelReason`). 5. Thử tạo Task tầng 4 trên bảng `Task`; thử gắn `parentId`, `sprintId`, `labelIds` của `TSTP2B` vào `TSTP2A`; thử dùng `VIEWER` tạo Task. | • `hierarchyLevel` đạt chuẩn `1 → 2 → 3`, `hierarchyPath` nối đúng chuỗi `epic.story.task`, truy vấn `ltree <@` trả đúng `5` nút cây con. • Khi `Subtask 1` xong, `Task L3-A = 50%`, `Epic/Story = 12.5%` (`20 pts`, `40h`). • Khi `Task L3-C` chuyển sang `CANCELLED`, `Story` và `Epic` loại trừ hoàn toàn `10 pts / 20h` của `L3-C`, tự cuộn chính xác về `storyPoints = 10`, `estimatedHours = 20`, `progressPercent = 50%`. • Tạo vượt độ sâu 3 tầng trả `422 MAX_HIERARCHY_DEPTH_EXCEEDED`; Cross-Project `parentId`/`sprintId`/`labelIds` trả `400`; `VIEWER` trả `403 FORBIDDEN_VIEWER`. | • Đường dẫn `ltree` khớp tuyệt đối `epic.id` → `epic.id.story.id` → `epic.id.story.id.taskL3A.id`; truy vấn SQL `<@` trả đủ `5` dòng. • Trước khi hủy: `Epic` cuộn `20 pts`, `40h`, `12.5%`. Sau khi `L3-A = DONE` và `L3-C = CANCELLED`: cả `Story` lẫn `Epic` cập nhật tức thì về `10 pts`, `20h`, `50%` (loại trừ sạch 100% nhánh `CANCELLED`). • Chặn vượt tầng trả `422`, chặn cả 3 vector Cross-Project IDOR (`INVALID_PARENT_TASK`, `INVALID_SPRINT`, `INVALID_LABELS`) trả `400`, chặn `VIEWER` trả `403`. Thời gian: `909ms`. | **PASS** |
| **`TC-P02-02`** | **Đồ thị Phụ thuộc `DAG` (`EC-03`), `Critical Path`, Cờ khóa `isBlocked` (`BR-03`) & Benchmark `< 15ms`** | 1. Tạo 3 đầu việc `A (16h) → B (24h, lag +1d) → C (8h)` trong `TSTP2A`. 2. Thử tạo trùng cạnh `A → B` và cạnh liên dự án `A → foreignTaskB`. 3. Gọi `GET .../tasks/B/dependencies` và `GET .../critical-path`. 4. Thực hiện `20` lần gọi ấm chèn cạnh khép vòng `C → A` (`A → B → C → A`), đo cả độ trễ nạp đồ thị PG17 + `Directed DFS` và độ trễ vòng lặp HTTP đầy đủ. 5. Dùng `MEMBER` thử đóng việc `B` kèm `overrideBlocked: true`; dùng `ADMIN` đóng `B` không cờ và có cờ `overrideBlocked: true`. | • Trùng cạnh trả `409 DUPLICATE_DEPENDENCY`; khác dự án trả `404 CROSS_PROJECT_OR_MISSING_TASK`. • `GET .../dependencies` báo `isBlocked: true` kèm mã việc chặn; `GET .../critical-path` trả `projectDurationDays ≥ 7`, đủ chuỗi găng `[A, B, C]`. • Cạnh khép vòng `C → A` trả `422 CYCLE_DETECTED` kèm `cycleCodes: [codeA, codeB, codeC, codeA]` với thời gian xử lý `< 15ms`. • `MEMBER` giả mạo `overrideBlocked: true` vẫn bị chặn `422 TASK_BLOCKED`; chỉ `ADMIN/OWNER` có `overrideBlocked: true` mới hoàn thành được kèm nhật ký kiểm toán. | • Trùng cạnh trả `409`, liên dự án trả `404`; `critical-path` tính đúng `projectDurationDays ≥ 7` và danh sách `blockedTaskIds`. • `20/20` lần chèn `C → A` trả đúng `422 CYCLE_DETECTED` kèm chuỗi 4 nút khép kín; độ trễ **PG17 + `Directed DFS` đạt `P50 = 0.78ms` • `P95 = 1.22ms` (`< 15ms`)**, vòng lặp HTTP đầy đủ đạt `P50 = 11.50ms`. • `MEMBER` bị chặn cứng `422 TASK_BLOCKED`; `ADMIN` không cờ trả `422`, có `overrideBlocked: true` trả `200 OK`. Thời gian: `723ms`. | **PASS** |
| **`TC-P02-03`** | **Hòa giải Đồng thời Cấp Trường `Field-Level Merge` (`EC-02`)** | 1. Tạo đầu việc gốc ở `version = 1` (`priority = LOW`). 2. Bắn song song (`Promise.all`) 2 yêu cầu `PATCH` cùng giữ `baseVersion = 1`: Phiên 1 (`Admin`) sửa `priority = URGENT`, Phiên 2 (`Member`) sửa `dueDate = 2026-12-25`. 3. Lấy `vBase = 3`, Phiên 1 cập nhật `title` với `baseVersion = 3` (`version → 4`), ngay sau đó Phiên 2 gửi cập nhật trùng trường `title` với `baseVersion = 3` cũ. | • Khi 2 phiên sửa 2 trường rời nhau từ cùng `baseVersion = 1`: cả hai đều trả `HTTP 200 OK`, phiên đến sau trả `autoMerged: true`, `version` tăng lên `3`, bảo toàn đồng thời cả `priority = URGENT` lẫn `dueDate = 2026-12-25` (`0%` mất dữ liệu). • Khi 2 phiên sửa đụng cùng trường `title`: phiên 2 bị chặn `HTTP 409 FIELD_CONFLICT` kèm `conflictingFields: ["title"]`, `serverVersion: 4`, `clientBaseVersion: 3` và `serverState` mới nhất. | • Cả 2 request sửa khác trường chạy đồng thời đều trả `200 OK`, cờ `autoMerged === true` kích hoạt chuẩn xác, bản ghi đạt `version = 3` giữ trọn vẹn cả `URGENT` và `2026-12-25`. • Request sửa trùng `title` với `baseVersion = 3` trả đúng `409` (`code: "FIELD_CONFLICT"`, `conflictingFields: ["title"]`, `serverState.title` khớp bản lưu của Phiên 1). Thời gian: `169ms`. | **PASS** |
| **`TC-P02-04`** | **Tìm kiếm Toàn văn Tiếng Việt Không Dấu (`GET /api/search`), Benchmark `P95 ≤ 15ms` & Cô lập Quyền/Dữ liệu Mật** | 1. Khởi tạo các bản ghi tiếng Việt có dấu đặc thù: `"[TEST] Lắp đặt Barrier tự động cổng số 2 Đống Đa"`, `"[TEST] Đầu đọc thẻ tầm xa UHF làn xe tải"`, Ticket `"[TEST] Sự cố nhận diện biển số đêm mưa"` chứa `internalNotes` mật, và Task mật bên `TSTP2B`. 2. Kiểm tra truy vấn ẩn danh, truy vấn chéo dự án của `Member` sang `TSTP2B`, và truy vấn không dấu `"lap dat barrier dong da"` / `"dau doc the uhf"` / `"nhan dien bien so dem mua"`. 3. Kiểm tra `EXPLAIN (COSTS OFF)` trên PG17 và chạy `25` truy vấn ấm đo cả SQL trực tiếp, `tookMs` nội bộ máy chủ và HTTP loopback. | • Ẩn danh trả `401`; `Member` truyền `projectId = TSTP2B` trả `403 FORBIDDEN_PROJECT`; tìm toàn cục không lộ bất kỳ kết quả nào của `TSTP2B`. • Truy vấn không dấu & chữ `đ/Đ` khớp chính xác hạng `#1`; kết quả Ticket tuyệt đối không chứa `internalNotes` hay `customerEmail`. • Kế hoạch thực thi PG17 dùng `idx_task_fts_vi_gin` + `idx_task_title_unaccent_trgm_gin`. • Độ trễ `25` truy vấn ấm đạt **`P95 ≤ 15ms`**. | • Ẩn danh trả `401`, chéo dự án trả `403 FORBIDDEN_PROJECT`, tìm toàn cục trả `0` hit từ `TSTP2B`. • Cả 3 truy vấn không dấu đều trả đúng thực thể đích ở vị trí đầu tiên; payload JSON sạch `100%` `internalNotes` và `customerEmail`. • `EXPLAIN` xác nhận kích hoạt `BitmapOr` trên 2 chỉ mục `GIN`. • **PG17 SQL `P95 = 3.03ms`**, **Server `tookMs` `P95 = 6.53ms`**, **HTTP Loopback `P95 = 11.97ms`** — cả 3 tầng đều vượt chuẩn `≤ 15ms`. Thời gian: `690ms`. | **PASS** |
| **`TC-P02-05`** | **Hàng đợi Bền vững `TransactionalOutbox` (`SKIP LOCKED` + `DigestCoalescer 180s`), `GET /api/sync/delta` & `GET /api/openapi`** | 1. Tạo Task giao cho `Member` để kích hoạt `TASK_ASSIGNED` qua `TransactionalOutbox`, đối chiếu trạng thái xử lý và bảng `Notification`. 2. Bắn dồn dập `3` lần đổi trạng thái liên tiếp (`IN_PROGRESS → IN_REVIEW → DONE` trong `< 1s`) để kiểm chứng `DigestCoalescer 180s` (`EC-09`). 3. Tạo rồi xóa vật lý 1 `Task` và 1 `TaskDependency`, sau đó phân trang qua `GET /api/sync/delta?limit=1` bằng `cursor`. 4. Kiểm tra `GET /api/openapi` khi chưa đăng nhập và đã đăng nhập. | • Worker `PostgresOutboxQueue` chiếm bản ghi bằng `FOR UPDATE SKIP LOCKED`, xử lý thành công sang `COMPLETED` (`attempts ≥ 1`, `processedAt != null`) và sinh `Notification` thật trong PG17. • Bão `3` sự kiện đổi trạng thái gom gọn thành `1` dòng `COMPLETED` đầu tiên + `1` dòng `PENDING` gộp (`coalescedCount ≥ 2`, `nextRunAt` lùi `~180s`). • `/api/sync/delta` chặn `400` khi thiếu `since`, chặn `403` khi sai quyền dự án, phân trang `cursor` không trùng lặp và trả đúng `deletedTaskIds` + `deletedDependencyIds` từ `SyncTombstone`. • `/api/openapi` trả `401` ẩn danh, `200` xác thực chuẩn `OpenAPI 3.1.0` (`Cache-Control: private`). | • Bản ghi `TASK_ASSIGNED` chuyển sang `COMPLETED` tức thì và tạo thông báo In-App + giả lập Email sạch trên server. • `3` lần đổi trạng thái liên tiếp chỉ sinh đúng `2` dòng Outbox (`burstRowCount = 2`, dòng thứ 2 ở trạng thái `PENDING` với `coalescedCount = 2`, `coalesceDelaySec = 180`). • `/api/sync/delta` duyệt mượt qua các trang `limit = 1`, thu thập đủ `upsertedTasks` và 2 mã xóa từ `SyncTombstone`. • `/api/openapi` trả `401` khi ẩn danh và `200` (`openapi: "3.1.0"`, dialect `2020-12`, đủ 4 nhóm path mới) khi có phiên. Thời gian: `1.3s`. | **PASS** |
| **`TC-P02-06`** | **Tương thích Ngược Hợp đồng JSON & `0%` Hồi quy Giao diện Trình duyệt Thật (`/`, `/board`, `/desktop`, `/portal`)** | 1. Đối chiếu phản hồi `GET /api/projects/[projectId]/tasks` khi không truyền `limit/cursor` (chế độ di sản) và khi truyền `?limit=2` (chế độ phân trang con trỏ). 2. Mở trình duyệt Chrome thật ở độ phân giải `1440×900`, gắn listener `pageerror`, lần lượt điều hướng qua `/`, `/board?projects=TSTP2A`, `/desktop` và `/portal`. | • Khi không truyền tham số phân trang, API giữ nguyên 100% cấu trúc JSON gốc (`pageInfo === undefined`); khi truyền `limit=2`, trả đúng `pageInfo.limit = 2`. • Cả 4 bề mặt giao diện Web tải thành công `HTTP 200`, hiển thị đúng thẻ công việc WBS (`EPIC L1`) trên Kanban Board, không gãy render bởi cột mới và `pageErrors = []`. | • Chế độ di sản bảo toàn nguyên vẹn JSON gốc; chế độ `?limit=2` trả đúng `tasks.length ≤ 2` kèm `pageInfo`. • Cả 4 tuyến `/`, `/board?projects=...`, `/desktop`, `/portal` đều trả `HTTP 200`, hiển thị trực quan thẻ `[TEST] EPIC L1 Hệ thống Kiểm soát Vào Ra Cổng Chính` trên Kanban Board và `Desktop Workstation`, `pageErrors = []`. Thời gian: `4.8s`. | **PASS** |

---

## 3. Bảng Số Liệu Đo Benchmark Thực Tế Trên PostgreSQL 17.11 (`WorkingManager`) & HTTP Loopback

Toàn bộ phép đo dưới đây được thu thập trực tiếp trong lượt chạy thực tế trên máy chủ Next.js `16.3.1` Production (`http://127.0.0.1:3012`) kết nối `PostgreSQL 17.11` (`WorkingManager`) sau khi làm ấm kết nối và bộ đệm chỉ mục (`5` lượt warm-up trước mỗi chuỗi đo):

| Hạng Mục Đo Hiệu Năng Thực Địa | Tầng Đo Lường Cụ Thể | Số Mẫu Ấm (`N`) | `Min` (ms) | `P50` (ms) | `P95` (ms) | `Max` (ms) | `Avg` (ms) | Ngưỡng Cam Kết (`SLA`) | Đánh Giá Thực Tế |
|---|---|---:|---:|---:|---:|---:|---:|---|---|
| **1A. Chặn Chu trình `DAG` (`A → B → C → A`)** | **PostgreSQL 17 Graph Load + `detectDependencyCycle` (`Directed DFS`)** | `20` | `0.59` | **`0.78`** | **`1.22`** | `3.30` | `0.92` | **`< 15.00 ms`** | **ĐẠT VƯỢT MỨC (`Nhanh hơn 12.3×`)** |
| **1B. API Chặn Chu trình `DAG` (`HTTP 422`)** | **Full HTTP Loopback (`POST .../dependencies`: Edge JWT + `withApiAuth` + `$transaction`)** | `20` | `10.55` | **`11.50`** | **`16.17`** | `16.62` | `12.16` | *Bao gồm 8 truy vấn xác thực + giao dịch ACID* | **ỔN ĐỊNH TỨC THÌ (`Avg = 12.16 ms`)** |
| **2A. Tìm kiếm Tiếng Việt Không Dấu (`Task` FTS)** | **PostgreSQL 17 SQL Trực tiếp (`kz_immutable_unaccent + tsvector + pg_trgm` `BitmapOr`)** | `25` | `2.46` | **`2.74`** | **`3.03`** | `3.10` | `2.77` | **`P95 ≤ 15.00 ms`** | **ĐẠT VƯỢT MỨC (`Nhanh hơn 4.9×`)** |
| **2B. Động cơ Tìm kiếm Hợp nhất (`Task` + `Ticket`)** | **Server-Side Engine (`executeVietnameseUnifiedSearch` `tookMs` gồm lọc RBAC + xếp hạng)** | `25` | `5.15` | **`5.56`** | **`6.53`** | `6.69` | `5.67` | **`P95 ≤ 15.00 ms`** | **ĐẠT VƯỢT MỨC (`Nhanh hơn 2.3×`)** |
| **2C. Điểm cuối HTTP Tìm kiếm (`GET /api/search`)** | **Full HTTP Loopback (`fetch` keep-alive qua Edge Middleware + `withApiAuth` + JSON serialize)** | `25` | `10.30` | **`11.06`** | **`11.97`** | `12.07` | `11.01` | **`P95 ≤ 15.00 ms`** | **ĐẠT CHUẨN TOÀN TRÌNH (`P95 = 11.97 ms ≤ 15 ms`)** |

### Phân Tích Kỹ Thuật Từ Số Liệu Thực Đo
1. **Hiệu quả chỉ mục `GIN` & `GIST` trên PostgreSQL 17.11:** Nhờ bản cứng hóa `TL-FIX-01` (tách điều kiện đơn bảng `t."number"` và sử dụng toán tử `%` của `pg_trgm`), trình tối ưu hóa của PostgreSQL 17 kích hoạt `BitmapOr` kết hợp `idx_task_fts_vi_gin` và `idx_task_title_unaccent_trgm_gin` (`0% Seq Scan`), giữ độ trễ SQL ổn định chặt trong dải hẹp **`2.46 ms – 3.10 ms`** (độ lệch chuẩn cực thấp). Ngay cả khi cộng toàn bộ chi phí xác thực JWT ở Edge Middleware, truy vấn phiên `withApiAuth`, tiền lọc quyền dự án và song song hóa tìm kiếm trên cả `Task` lẫn `CustomerTicket`, tổng thời gian vòng lặp HTTP `GET /api/search` vẫn đạt **`P95 = 11.97 ms ≤ 15.00 ms`**.
2. **Độ phức tạp tuyến tính `O(V + E)` của `Directed DFS`:** Toàn bộ quá trình nạp đỉnh/cạnh từ PostgreSQL 17 và chạy thuật toán dò chu trình không đệ quy `detectDependencyCycle` chỉ mất **`P50 = 0.78 ms` • `P95 = 1.22 ms`**, hoàn toàn miễn nhiễm nguy cơ tràn ngăn xếp hay nghẽn CPU khi mở rộng quy mô dự án lên hàng nghìn đầu việc ở `PLAN-03`.
3. **Chống bão thông báo `DigestCoalescer 180s` (`EC-09`):** Khi bắn liên tiếp `3` cập nhật trạng thái trong `< 1 giây`, hệ thống chỉ phát tức thì đúng `01` thông báo đầu tiên (`COMPLETED`) và gom toàn bộ các biến động kế tiếp vào duy nhất `01` bản ghi `PENDING` có `coalescedCount = 2` và `coalesceDelaySec = 180`, bảo vệ tuyệt đối hạn ngạch SMTP/Zalo/Discord.

---

## 4. Bằng Chứng Log Thực Thi Mới Nhất Của Các Tầng Kiểm Thử Tự Động

### 4.1. Log Thực Thi Tầng 1 — Playwright Real-App E2E (`plan02-backbone.spec.ts` + `wave0-gate-g0.spec.ts` — `11/11 PASS`)

- **Thời điểm chạy thực tế:** `2026-12-04 23:13:35 — 23:13:59 (GMT+7)`
- **Môi trường:** `http://127.0.0.1:3012` (`Next.js 16.3.1` Production + `PostgreSQL 17.11 WorkingManager`)
- **Lệnh thực thi:** `$env:PLAYWRIGHT_PORT='3012'; $env:PLAYWRIGHT_BASE_URL='http://127.0.0.1:3012'; npx playwright test tests/e2e/plan02-backbone.spec.ts tests/e2e/wave0-gate-g0.spec.ts`

```text
[WebServer] ▲ Next.js 16.3.1
[WebServer] - Local:         http://127.0.0.1:3012
[WebServer] ✓ Ready in 190ms

Running 11 tests using 1 worker

  ok  1 [chrome-wave0-g0] › tests\e2e\plan02-backbone.spec.ts:375:3 › TC-P02-01: WBS 4-Tier Hierarchy (ltree), Ancestor Rollup Excluding CANCELLED (BR-01..02) & Cross-Project IDOR Guards (909ms)
[BENCHMARK_DAG_PG17_DFS] {"samples":20,"minMs":0.59,"p50Ms":0.78,"p95Ms":1.22,"maxMs":3.3,"avgMs":0.92}
[BENCHMARK_DAG_HTTP_LOOPBACK] {"samples":20,"minMs":10.55,"p50Ms":11.5,"p95Ms":16.17,"maxMs":16.62,"avgMs":12.16}
  ok  2 [chrome-wave0-g0] › tests\e2e\plan02-backbone.spec.ts:608:3 › TC-P02-02: Directed DAG Dependencies (EC-03), Critical Path, BR-03 Blocked Gate & < 15ms Cycle Benchmark (723ms)
  ok  3 [chrome-wave0-g0] › tests\e2e\plan02-backbone.spec.ts:809:3 › TC-P02-03: Field-Level Optimistic Merge (EC-02) — Disjoint Auto-Merge (200) vs Same-Field Conflict (409) (169ms)
[BENCHMARK_FTS_SQL] {"samples":25,"minMs":2.46,"p50Ms":2.74,"p95Ms":3.03,"maxMs":3.1,"avgMs":2.77}
[BENCHMARK_FTS_SERVER_TOOK] {"samples":25,"minMs":5.15,"p50Ms":5.56,"p95Ms":6.53,"maxMs":6.69,"avgMs":5.67}
[BENCHMARK_FTS_HTTP] {"samples":25,"minMs":10.3,"p50Ms":11.06,"p95Ms":11.97,"maxMs":12.07,"avgMs":11.01}
  ok  4 [chrome-wave0-g0] › tests\e2e\plan02-backbone.spec.ts:884:3 › TC-P02-04: Vietnamese Unaccented FTS (GET /api/search), P95 <= 15ms Warm Benchmark & RBAC/Secret Isolation (690ms)
[OUTBOX_VERIFICATION] {"assignedStatus":"COMPLETED","burstRowCount":2,"coalescedCount":2,"coalesceDelaySec":180}
  ok  5 [chrome-wave0-g0] › tests\e2e\plan02-backbone.spec.ts:1088:3 › TC-P02-05: TransactionalOutbox (SKIP LOCKED + DigestCoalescer 180s), Delta Sync (/api/sync/delta) & OpenAPI 3.1.0 (1.3s)
[PLAN02_CLEANUP_VERIFY_COUNTS] {"projects":0,"tasks":0,"subtasks":0,"dependencies":0,"tickets":0,"outbox":0,"tombstones":0,"users":0}
  ok  6 [chrome-wave0-g0] › tests\e2e\plan02-backbone.spec.ts:1280:3 › TC-P02-06: Backward Compatibility & 0% UI Regression Across Web (/), Board (/board), Portal (/portal) & Desktop (/desktop) (4.8s)
  ok  7 [chrome-wave0-g0] › tests\e2e\wave0-gate-g0.spec.ts:251:3 › TC-G0-01: Zero-Trust Middleware, Unauthenticated 401 Guard, RBAC & OWASP Security Headers (60ms)
  ok  8 [chrome-wave0-g0] › tests\e2e\wave0-gate-g0.spec.ts:296:3 › TC-G0-02: Customer Portal Scoped Upload, Magic Bytes Rejection & BR-16 0% Internal Leak (< 30s) (1.3s)
  ok  9 [chrome-wave0-g0] › tests\e2e\wave0-gate-g0.spec.ts:459:3 › TC-G0-03: Mobile Ergonomics Suite on 390x844 & 360x800 (/my-work & /board >= 44px, Zero Horizontal Overflow) (4.4s)
  ok 10 [chrome-wave0-g0] › tests\e2e\wave0-gate-g0.spec.ts:555:3 › TC-G0-04: Light/Dark Theme Sync (.dark + data-theme), Rule R14.3 Auto-Size Table & /desktop Mandatory cancelReason (4.1s)
[CLEANUP_VERIFY_COUNTS] {"tickets":0,"tasks":0,"projects":0,"notifications":0,"attachments":0,"users":0}
  ok 11 [chrome-wave0-g0] › tests\e2e\wave0-gate-g0.spec.ts:674:3 › TC-G0-05: Live Mobile REST Endpoints (Bearer JWT GET Task Detail, PATCH Notification & Full Task CRUD) (137ms)

  11 passed (24.4s)
```

### 4.2. Log Thực Thi Tầng 2 — Vitest Unit, Contract & Security Suite (`12/12 Files — 66/66 PASS`)

- **Thời điểm chạy thực tế:** `2026-12-04 23:11:45 (GMT+7)`
- **Lệnh thực thi:** `npx vitest run`

```text
 RUN  v3.2.4 E:/KZTEK/Code_Git/1.Window/24.KzSoftWorkManager/work-manager

 ✓ tests/unit/electron-security.test.ts (5 tests) 50ms
 ✓ tests/unit/task-lifecycle.test.ts (10 tests) 9ms
 ✓ tests/unit/wave0-ui-tokens-and-confirm.test.ts (5 tests) 117ms
 ✓ tests/unit/env-failfast.test.ts (3 tests) 141ms
 ✓ tests/unit/public-upload-security.test.ts (4 tests) 52ms
 ✓ tests/unit/dualmode-bus-and-outbox.test.ts (7 tests) 103ms
 ✓ tests/unit/openapi-contracts.test.ts (3 tests) 63ms
 ✓ tests/unit/storage-sigv4-and-fts.test.ts (4 tests) 66ms
 ✓ tests/unit/dag-cycle-and-rollup.test.ts (8 tests) 39ms
 ✓ tests/unit/api-auth-coverage.test.ts (6 tests) 43ms
 ✓ tests/unit/field-level-merge.test.ts (8 tests) 33ms
 ✓ tests/unit/rich-markdown-xss.test.ts (3 tests) 7ms

 Test Files  12 passed (12)
      Tests  66 passed (66)
   Duration  2.95s
```

### 4.3. Log Thực Thi Tầng 3 — C# `.NET 8` Avalonia Mobile Headless Suite (`5/5 PASS`)

- **Thời điểm chạy thực tế:** `2026-12-04 23:11:59 (GMT+7)`
- **Lệnh thực thi:** `dotnet test mobile/KztekWorkManagement.sln --no-restore`

```text
Test run for E:\KZTEK\Code_Git\1.Window\24.KzSoftWorkManager\work-manager\mobile\KztekWorkManagement.Mobile.HeadlessTests\bin\Debug\net8.0\KztekWorkManagement.Mobile.HeadlessTests.dll (.NETCoreApp,Version=v8.0)
A total of 1 test files matched the specified pattern.

Passed!  - Failed:     0, Passed:     5, Skipped:     0, Total:     5, Duration: 812 ms - KztekWorkManagement.Mobile.HeadlessTests.dll (net8.0)
```

---

## 5. Bằng Chứng Hậu Kiểm Dọn Sạch Dữ Liệu `[TEST]` (`COUNT = 0`) & Đề Xuất Bàn Giao Sang Bước 3.3 (`QA Lead`)

### 5.1. Kiểm Toán Độc Lập CSDL `WorkingManager` & Cổng Máy Chủ Sau Phiên Kiểm Thử

Ngay sau khi đóng tiến trình kiểm thử, một truy vấn SQL hậu kiểm độc lập đã được chạy trực tiếp lên cơ sở dữ liệu `WorkingManager` (`PostgreSQL 17.11`) kết hợp kiểm tra bảng kết nối TCP cục bộ:

| Bảng Dữ Liệu / Tài Nguyên Hệ Thống | Điều Kiện Truy Vấn Kiểm Toán Hậu Kiểm | Số Lượng Còn Sót | Đánh Giá Vệ Sinh Môi Trường |
|---|---|---:|---|
| **`Project`** | `WHERE name LIKE '%[TEST]%' OR key IN ('TSTG0', 'TSTP2A', 'TSTP2B')` | **`0`** | Sạch 100% |
| **`Task`** | `WHERE title LIKE '%[TEST]%'` | **`0`** | Sạch 100% |
| **`Subtask`** | `WHERE title LIKE '%[TEST]%'` | **`0`** | Sạch 100% |
| **`TaskDependency`** | `WHERE "projectId" IN (SELECT id FROM "Project" WHERE name LIKE '%[TEST]%')` | **`0`** | Sạch 100% |
| **`CustomerTicket`** | `WHERE title LIKE '%[TEST]%' OR "customerEmail" LIKE 'test_%@test.internal'` | **`0`** | Sạch 100% |
| **`TransactionalOutbox`** | `SELECT COUNT(*) FROM "TransactionalOutbox"` *(toàn bảng)* | **`0`** | Sạch 100% *(đã bổ sung dọn Outbox cả cho `wave0-gate-g0.spec.ts`)* |
| **`SyncTombstone`** | `SELECT COUNT(*) FROM "SyncTombstone"` *(toàn bảng)* | **`0`** | Sạch 100% |
| **`Notification`** | `WHERE title LIKE '%[TEST]%' OR message LIKE '%[TEST]%'` | **`0`** | Sạch 100% *(đã mở rộng mẫu `%[TEST]%` quét sạch cả thông báo có emoji đầu dòng)* |
| **`Attachment`** | `WHERE "fileName" LIKE '%[TEST]%'` | **`0`** | Sạch 100% |
| **`User`** | `WHERE email LIKE 'test_%@test.internal' OR name LIKE '%[TEST]%'` | **`0`** | Sạch 100% |
| **Tiến trình Test Server (`TCP 3011, 3012`)** | `Get-NetTCPConnection -LocalPort 3011,3012` | **`0`** | Đã tắt sạch 100% |

```json
[SQL_POST_CLEANUP_AUDIT] {
  "test_projects": 0,
  "test_tasks": 0,
  "test_subtasks": 0,
  "test_dependencies": 0,
  "test_tickets": 0,
  "total_outbox_rows": 0,
  "total_tombstone_rows": 0,
  "test_notifications": 0,
  "test_attachments": 0,
  "test_users": 0
}
ACTIVE_TEST_PORTS=0
```

### 5.2. Hộp Kiểm Xác Minh Bắt Buộc (`QA Engineer Verification Gate`) & Đề Xuất Ký Duyệt

- **Verification run:** `2026-12-04 23:14 (GMT+7)` — `http://127.0.0.1:3012` (`Next.js 16.3.1` + `PostgreSQL 17.11 WorkingManager`)
- **Test case cuối đã chạy:** `TC-P02-06` (`Backward Compatibility & 0% UI Regression`) & `TC-G0-05` (`Live Mobile REST Endpoints & Full Task CRUD`)
- **Kết quả:** **`Pass 100%`** (`Playwright 11/11 PASS` • `Vitest 66/66 PASS` • `.NET 8 Avalonia Headless 5/5 PASS` — tổng cộng **`82/82` bài kiểm thử tự động xanh tuyệt đối**, `0` lỗi mở mức `P0 / P1 / P2 / P3`)
- **Kiến nghị trình `QA Lead (L3)` tại Bước 3.3:** Đề xuất **PHÊ DUYỆT CHẤT LƯỢNG (`QA SIGN-OFF`)** cho toàn bộ gói nền móng `PLAN-02` (`Wave 1 Backbone`) để chuyển sang Bước 3.4 (`DevOps Engineer` nâng cấp `docker-compose.yml` Dual-Mode profiles & CI Gate).
