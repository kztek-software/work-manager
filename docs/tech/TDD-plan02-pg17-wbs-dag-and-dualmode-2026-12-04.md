# TECHNICAL DESIGN DOCUMENT (TDD): Thực Thi Gói PLAN-02 (Wave 1 Backbone) — Lõi PostgreSQL 17 WBS 4 Tầng (`ltree`), Đồ Thị Phụ Thuộc `DAG`, Hòa Giải Cấp Trường, Hạ Tầng Kép `Dual-Mode Bus/Outbox`, `OpenAPI 3.1` & Tìm Kiếm Tiếng Việt Không Dấu

- **Mã tài liệu:** `TDD-plan02-pg17-wbs-dag-and-dualmode-2026-12-04`
- **Phiên bản:** `1.0` — Đặc tả Thực chiến Đóng băng Hợp đồng Dữ liệu & Hạ tầng Cho Wave 1 (`PLAN-02`)
- **Ngày ban hành:** `2026-12-04`
- **Người lập:** `Tech Lead (L3 — Lead)` — Báo cáo trực tiếp: `Engineering Manager (L2)`
- **Kế hoạch điều phối:** `docs/plans/PLAN-pg17-wbs-dag-and-dual-mode-backbone-2026-12-04/PLAN-MASTER.md` *(Bước 1.1)*
- **Hồ sơ tham chiếu gốc:**
  - `docs/planning/MASTER-PLAN-multi-app-roadmap-2026-12-03.md` *(`A1-FEAT-02: 46 MD` • `A1-FEAT-03: 38 MD` — Tổng `84 MD`, mức ưu tiên `P0`)*
  - `docs/specs/SPEC-feature-gap-and-epics-2026-12-03.md` *(`EPIC-01`, `EPIC-11`, `EPIC-12`, `BR-01..03`, `BR-08`, `EC-02`, `EC-03`, `EC-07`, `EC-09`)*
  - `docs/architecture/ADR-002-market-leader-product-roadmap.md` *(Mệnh lệnh `DEC-02`, Cổng `Gate G1`, Chốt ngắt mạch `KS-01`, `KS-02`, `KS-05`)*
  - `code-graph/CODE-GRAPH.md` *(v2.5.2)* & `_workspace/CONTEXT-HINTS.md`

---

## ASSUMPTIONS I'M MAKING

1. **Hợp nhất 100% Migration PostgreSQL 17 và `npx prisma generate` một lần duy nhất ở Bước 2.1:** Trên Windows 11, việc chạy `prisma generate` lặp lại ở nhiều bước liên tiếp khi có tiến trình Node/Vitest giữ tham chiếu `query_engine-windows.dll.node` (hoặc adapter client) dễ phát sinh lỗi khóa tệp `EPERM`. Do đó, Bước 2.1 thực thi trọn vẹn cả phần lược đồ của `A1-FEAT-03` (`Task` WBS, `Subtask` tầng 4, `TaskDependency`, `SyncTombstone`) lẫn phần lược đồ của `A1-FEAT-02` (`TransactionalOutbox`, hàm `kz_immutable_unaccent`, chỉ mục `GIST ltree` & `GIN FTS/trigram`), sau đó Bước 2.2 sử dụng trực tiếp bộ kiểu `@/generated/prisma` đã sinh sẵn.
2. **Giữ cột `Task.hierarchyPath` ở kiểu `String @default("")` trong Prisma 7 kết hợp chỉ mục biểu thức `GIST (("hierarchyPath"::ltree))` ở tầng SQL:** Trong Prisma ORM 7 (`^7.9.1`), nếu khai báo cột kiểu `Unsupported("ltree")` mà không có `@default(dbgenerated(...))`, Prisma Client sẽ loại bỏ hoàn toàn `prisma.task.create` và `prisma.task.update` khỏi bộ kiểu TypeScript, làm gãy ngay lập tức các API routes hiện hành. Kiểm chứng thực tế trên PostgreSQL 17.11 xác nhận biểu thức ép kiểu `''::ltree` hoàn toàn hợp lệ (`nlevel(''::ltree) = 0`), nên lưu `hierarchyPath String @default("")` kèm chỉ mục SQL `CREATE INDEX idx_task_hierarchy_path_gist ON "Task" USING GIST (("hierarchyPath"::ltree))` vừa giữ nguyên 100% API Prisma, vừa đạt tốc độ truy vấn cây con `O(log N) < 2ms`.
3. **Cơ chế tự khởi tạo an toàn (`Idempotent PG17 SQL Bootstrap`) song hành cùng `migration.sql`:** Hiện tại `Dockerfile` (`stage migrate`, dòng 55) và `.github/workflows/ci-gate-g0.yml` (dòng 128) đang đồng bộ CSDL bằng lệnh `npx prisma db push && npx tsx prisma/seed.ts`. Vì `prisma db push` chỉ đọc `prisma/schema.prisma` mà không tự chạy `migration.sql`, hệ thống trang bị thêm mô-đun `src/lib/pg17-bootstrap.ts` (`ensurePg17BackboneInitialized()`) được gọi tự động trong `prisma/seed.ts` và kiểm tra lười 1 lần (`lazy singleton`) trước truy vấn FTS/`ltree` để đảm bảo cả hai luồng (`prisma migrate deploy` lẫn `prisma db push`) đều có đủ extensions, hàm `kz_immutable_unaccent` và chỉ mục `GIST`/`GIN`.
4. **Không kéo thêm các gói SDK/Driver nặng hàng chục MB vào `package.json`:**
   - Bộ sinh `OpenAPI 3.1.0` tận dụng trực tiếp hàm gốc `z.toJSONSchema(schema, { target: "draft-2020-12" })` có sẵn trong `zod` `^4.4.3` đang cài trong dự án.
   - `PostgresListenNotifyBus` dùng trực tiếp gói `pg` `^8.23.1` sẵn có với đúng `01` kết nối `LISTEN` chuyên biệt (tách khỏi pool `max: 10` của `PrismaPg`).
   - `RedisPubSubBus` triển khai giao thức `RESP2/RESP3` chuẩn qua `node:net` / `node:tls` (hỗ trợ `redis://` và `rediss://`, `AUTH`, `SUBSCRIBE`, `PUBLISH`, tự kết nối lại) kèm giao diện `IRedisWireTransport` cho kiểm thử đơn vị — không cần cài thêm `ioredis` vào bản On-Premise mặc định.
   - `S3MinioStorageAdapter` ký trực tiếp chuẩn **AWS Signature Version 4 (`AWS4-HMAC-SHA256`)** bằng `node:crypto` + `fetch` gốc của Node 20 cho `PUT`, `GET`, `DELETE`, `HEAD` và `Presigned URL` mà không kéo `50+ MB` `@aws-sdk/client-s3`.
5. **Đồng bộ chốt kiểm thử bảo mật Zero-Trust (`tests/unit/api-auth-coverage.test.ts`):** Bài test cổng `KS-02` hiện đang chốt cứng tổng số `65` routes (`56` route bọc `withApiAuth` + `9` route công khai). Khi `PLAN-02` bổ sung **5 route nội bộ mới** (`dependencies`, `critical-path`, `sync/delta`, `openapi`, `search` — tất cả đều bọc `withApiAuth`), tổng số route tăng lên **`70` (`61` protected + `9` public)**; Bước 2.1 và Bước 2.2 phải cập nhật con số đối soát trong `tests/unit/api-auth-coverage.test.ts` tương ứng.

→ *Xác nhận lại ngay nếu cần điều chỉnh; thiết kế dưới đây khóa cứng toàn bộ hợp đồng dựa trên 5 giả định thực chứng này.*

---

## 1. Báo Cáo Kiểm Chứng Thực Địa PostgreSQL 17 & Phạm Vi Goals / Non-Goals

### 1.1. Kết Quả Kiểm Tra Thực Địa Trực Tiếp Trên CSDL `WorkingManager` (PostgreSQL 17.11)

Thực hiện quy tắc **Reverse Code-to-Doc (Rule R15.1)**, Tech Lead đã chạy truy vấn kiểm chứng không ghi đè (`Read-Only` & `BEGIN ... ROLLBACK`) trực tiếp trên phiên bản PostgreSQL đang vận hành tại `localhost:5432` của workspace:

| Hạng Mục Kiểm Chứng | Câu Lệnh / Phép Thử Thực Tế Đã Chạy | Kết Quả Thu Thập Chính Xác Trên PostgreSQL 17 | Kết Luận Kiến Trúc Cho Windows Local & `postgres:17-alpine` |
|---|---|---|---|
| **1. Phiên bản Engine & Quyền CSDL** | `SELECT version(), current_user, current_database(), rolsuper, has_database_privilege(..., 'CREATE')` | `PostgreSQL 17.11 on x86_64-windows, compiled by msvc-19.44.35229, 64-bit`; `db_user = kztek`; `db_name = WorkingManager`; `is_super = true`; `can_create_db = true`; `can_create_public = true`. | Hoạt động `100%` trên cả Windows PG17 local lẫn container `postgres:17-alpine` trong Docker & GitHub Actions CI (`kztek` / `kztek_ci` đều là chủ sở hữu DB `WorkingManager`). |
| **2. Kiểm tra 3 Extensions mục tiêu** | `SELECT name, default_version, installed_version, trusted FROM pg_available_extensions JOIN pg_available_extension_versions ...` | • `ltree`: `default_version = 1.3`, `trusted = true` — • `pg_trgm`: `default_version = 1.6`, `trusted = true` — • `unaccent`: `default_version = 1.1`, `trusted = true`. | Cả 3 tiện ích đều thuộc gói chuẩn `postgresql-contrib` đi kèm sẵn trong `postgres:17-alpine` và đều mang cờ **`trusted = true`** (cho phép `CREATE EXTENSION IF NOT EXISTS` ngay cả với tài khoản DB Owner không có quyền `SUPERUSER`). |
| **3. Kiểm chứng `ltree` với CUID, chuỗi rỗng & dấu gạch ngang** | Thử nghiệm ép kiểu `''::ltree`, `'cmvzb8h94000j1kk53t74dhxf'::ltree`, `'task-101.task_202'::ltree` và tạo chỉ mục `GIST (("hierarchyPath"::ltree))` trong giao dịch `ROLLBACK` | • `''::ltree` hợp lệ tuyệt đối (`nlevel = 0`) — • `'task-101.task_202'::ltree` hợp lệ trên `ltree 1.3` (`nlevel = 2`) — • Tạo chỉ mục `GIST (("hierarchyPath"::ltree))` trên bảng `"Task"` hiện hữu thành công `100%`. | Khẳng định phương án `hierarchyPath String @default("")` kết hợp hàm chuẩn hóa nhãn `sanitizeLtreeLabel(id)` và chỉ mục biểu thức `GIST` an toàn tuyệt đối cho mọi bản ghi mới/cũ. |
| **4. Kiểm chứng khử dấu Tiếng Việt (`đ/Đ` & nguyên âm tổ hợp)** | `SELECT unaccent('Sửa cổng barrier tòa nhà Đống Đa')` và hàm bọc `public.kz_immutable_unaccent(text)` + chỉ mục `GIN` | Trả về chính xác `"Sua cong barrier toa nha Dong Da"`, độ tương đồng `similarity('lap dat barrier', ...) = 0.667`; tạo đồng thời 2 chỉ mục `GIN` (`to_tsvector` + `gin_trgm_ops`) thành công `100%`. | Hàm SQL `public.kz_immutable_unaccent` khai báo `LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT` (kèm `translate(..., 'đĐ', 'dD')` phòng vệ đa hệ điều hành) cho phép PostgreSQL 17 nội tuyến hóa (inline) và đánh chỉ mục `GIN` chuẩn xác. |
| **5. Kiểm chứng sinh JSON Schema từ `Zod 4.4.3`** | `z.toJSONSchema(schema, { target: "draft-2020-12" })` | Hàm `z.toJSONSchema` có sẵn gốc trong `zod@4.4.3`, xuất chuẩn JSON Schema Draft `2020-12` khớp trực tiếp với đặc tả `OpenAPI 3.1.0`. | Loại bỏ hoàn toàn nhu cầu cài thêm thư viện ngoài (`zod-to-openapi`) vốn hay xung đột peer-dependency giữa Zod v3 và Zod v4. |

### 1.2. Mục Tiêu Trong Phạm Vi (`Goals`) & Ngoài Phạm Vi (`Non-Goals`) Của `PLAN-02`

- **Mục tiêu bắt buộc đạt `100%` (`Goals — Wave 1 Backbone`):**
  1. **Lược đồ PostgreSQL 17 Hợp Nhất Tương Thích Ngược Tuyệt Đối (`0%` hồi quy UI):** Mở rộng `Task` (thêm `parentId`, `hierarchyLevel`, `hierarchyPath`, `estimatedHours`, `progressPercent`, `version`, `fieldUpdatedMap`), nâng cấp `Subtask` tầng 4 (thêm `assigneeId`, `dueDate`, `estimatedHours`), tạo mới `TaskDependency`, `TransactionalOutbox` và `SyncTombstone`, kích hoạt `ltree` + `unaccent` + `pg_trgm` mà không làm hỏng bất kỳ API nào trong số 65 routes hiện có.
  2. **Động cơ Đồ thị Phụ thuộc `DAG` & Cuộn Tiến Độ 4 Tầng (`A1-FEAT-03`):** Phát hiện mọi chu trình trực tiếp hoặc bắc cầu (`A → B → C → A`) trên cả đồ thị `TaskDependency` lẫn cây `parentId` bằng thuật toán `Directed DFS 3 màu O(V + E)` trong **`< 15ms`**, trả về `HTTP 422 CYCLE_DETECTED` kèm đường dẫn mã công việc tường minh (`["KZ-10", "KZ-12", "KZ-15", "KZ-10"]`); tính toán Đường găng (`Critical Path` — Forward/Backward Pass `totalFloat === 0`) và cờ `isBlocked`; tự động cuộn ngược `progressPercent`, `storyPoints`, `estimatedHours` lên cha (`Story → Epic`) **loại trừ hoàn toàn `status === "CANCELLED"` (`BR-01`, `BR-02`)**.
  3. **Kiểm soát Đồng thời Lạc quan Cấp Trường (`Field-Level Merge` — `EC-02`) & Đồng bộ Vi sai (`Delta Sync` — `KS-01`):** Tự động hợp nhất (`Auto-Merge 200 OK`) khi hai người dùng sửa hai trường khác nhau của cùng một Task trên phiên bản cũ, chỉ trả về **`HTTP 409 FIELD_CONFLICT`** khi đụng độ trực tiếp cùng trường; cung cấp `GET /api/sync/delta` và phân trang con trỏ tùy chọn (`cursor`, `limit`) trên `GET /api/projects/[projectId]/tasks` và `GET /api/board`.
  4. **Hợp đồng `OpenAPI 3.1`, Hạ tầng Kép Đa Chế Độ & Tìm kiếm Tiếng Việt Bỏ Dấu (`A1-FEAT-02` / `DEC-02`):** Xây dựng nguồn sự thật hợp đồng `src/contracts/*` xuất `GET /api/openapi` + `public/openapi.json`; triển khai `IRealtimeBus` (`PostgresListenNotifyBus` mặc định ↔ `RedisPubSubBus`), `IDurableJobQueue` trên `TransactionalOutbox` (`FOR UPDATE SKIP LOCKED` + `DigestCoalescer 180s` chống bão thông báo `EC-09`), `GET /api/search` tìm kiếm tiếng Việt có dấu/không dấu `< 15ms` tôn trọng phân quyền dự án, và `IStorageAdapter` (`LocalFsStorageAdapter` ↔ `S3MinioStorageAdapter` ký AWS SigV4 thuần `node:crypto`).

- **Ngoài phạm vi của `PLAN-02` (`Non-Goals` — Thuộc các gói kế tiếp của Wave 1..3):**
  1. **Không thay đổi giao diện người dùng (UI Components):** Việc dựng bảng lưới ảo hóa `KzVirtualTaskGrid 60fps` + `TaskInspectorDrawer` thuộc `PLAN-03`; nâng cấp trạm `/desktop` 3-Pane thuộc `PLAN-04`; tái cấu trúc Solution C# `.NET 8` Avalonia chuẩn `KztekComponentAvalonia` (Rule R9) thuộc `PLAN-05`.
  2. **Chưa triển khai các bảng thuộc Wave 2 & Wave 3:** Các bảng `TimeLog`, `Timesheet`, `WorkingCalendar`, `ProjectDoc`, `CustomFieldDefinition`, `AiDocumentChunk (pgvector)` và `SecurityAuditLog` sẽ triển khai ở `PLAN-06..11` theo đúng lộ trình `ADR-002`.

---

## 2. Kiến Trúc Tổng Thể & Thiết Kế Schema / Migration PostgreSQL 17 Hợp Nhất

![Hình 1: Kiến trúc lõi PostgreSQL 17 WBS 4 tầng (ltree), đồ thị phụ thuộc DAG (DFS < 15ms + Đường găng), cuộn tiến độ loại trừ CANCELLED và hòa giải cấp trường Field-Level Merge](images/plan02-pg17-wbs-dag-and-merge-engine.png)

### 2.1. Thiết Kế Chi Tiết Mở Rộng `prisma/schema.prisma` (Tương Thích Ngược 100%)

Toàn bộ thay đổi trên `prisma/schema.prisma` được áp dụng một lần tại **Bước 2.1**. Mọi cột bổ sung vào `Task` và `Subtask` đều có `@default(...)` hợp lệ hoặc cho phép `NULL` (`?`), đảm bảo mọi lệnh `prisma.task.create` / `update` hiện có trong toàn bộ kho mã tiếp tục biên dịch và chạy chính xác 100%:

```prisma
// ============================================================================
// CẬP NHẬT MODEL User (bổ sung quan hệ ngược cho Subtask.assignee & TaskDependency)
// ============================================================================
model User {
  // ... giữ nguyên toàn bộ các trường và quan hệ hiện hữu ...
  assignedSubtasks    Subtask[]        @relation("SubtaskAssignee")
  createdDependencies TaskDependency[] @relation("DependencyCreator")
}

// ============================================================================
// CẬP NHẬT MODEL Project (bổ sung quan hệ ngược cho TaskDependency & SyncTombstone)
// ============================================================================
model Project {
  // ... giữ nguyên toàn bộ các trường và quan hệ hiện hữu ...
  taskDependencies TaskDependency[]
  syncTombstones   SyncTombstone[]
}

// ============================================================================
// CẬP NHẬT MODEL Task — WBS Tầng 1..3 (EPIC / STORY / TASK) + Field-Level Merge
// ============================================================================
model Task {
  id              String    @id @default(cuid())
  projectId       String
  sprintId        String?
  parentId        String?   // Tự tham chiếu cha WBS (null = nút gốc)
  hierarchyLevel  Int       @default(3) // 1 = EPIC | 2 = STORY | 3 = TASK/BUG
  hierarchyPath   String    @default("") // Chuỗi chuẩn ltree: "epicId.storyId.taskId"
  number          Int
  title           String
  description     String?   @db.Text
  type            String    @default("TASK") // TASK | BUG | STORY | EPIC
  status          String    @default("TODO") // BACKLOG | TODO | IN_PROGRESS | IN_REVIEW | DONE | CANCELLED
  priority        String    @default("MEDIUM") // LOW | MEDIUM | HIGH | URGENT
  storyPoints     Int?
  estimatedHours  Float?    // Giờ công dự toán của đầu việc / tổng cuộn từ con
  progressPercent Float     @default(0) // Tiến độ hoàn thành 0..100 (tự cuộn theo BR-01)
  version         Int       @default(1) // Phiên bản khóa lạc quan tăng đơn điệu (EC-02)
  fieldUpdatedMap Json?     // Bản đồ { [fieldName]: lastModifiedVersion } phục vụ Auto-Merge
  position        Float     @default(0)
  assigneeId      String?
  creatorId       String
  contactName     String?   @db.VarChar(120)
  contactPhone    String?   @db.VarChar(50)
  dueDate         DateTime?
  startedAt       DateTime?
  completedAt     DateTime?
  cancelledAt     DateTime?
  cancelReason    String?   @db.Text
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  project         Project          @relation(fields: [projectId], references: [id], onDelete: Cascade, onUpdate: NoAction)
  sprint          Sprint?          @relation(fields: [sprintId], references: [id], onDelete: NoAction, onUpdate: NoAction)
  parent          Task?            @relation("TaskHierarchy", fields: [parentId], references: [id], onDelete: SetNull, onUpdate: NoAction)
  children        Task[]           @relation("TaskHierarchy")
  assignee        User?            @relation("TaskAssignee", fields: [assigneeId], references: [id], onDelete: NoAction, onUpdate: NoAction)
  creator         User             @relation("TaskCreator", fields: [creatorId], references: [id], onDelete: NoAction, onUpdate: NoAction)
  labels          TaskLabel[]
  comments        Comment[]
  activity        Activity[]
  subtasks        Subtask[]
  attachments     Attachment[]
  customerTicket  CustomerTicket?  @relation("TaskCustomerTicket")
  blockingEdges   TaskDependency[] @relation("BlockerTask") // Các cạnh mà Task này chặn việc khác
  blockedByEdges  TaskDependency[] @relation("BlockedTask") // Các cạnh mà Task này bị việc khác chặn

  @@unique([projectId, number])
  @@index([projectId, status])
  @@index([projectId, sprintId])
  @@index([projectId, dueDate])
  @@index([projectId, parentId])
  @@index([projectId, hierarchyPath])
  @@index([projectId, updatedAt, id])
  @@index([assigneeId])
  @@index([createdAt])
}

// ============================================================================
// CẬP NHẬT MODEL Subtask — Nâng cấp WBS Tầng 4 (Người nhận, Hạn chót, Giờ dự toán)
// ============================================================================
model Subtask {
  id             String    @id @default(cuid())
  taskId         String
  title          String
  done           Boolean   @default(false)
  assigneeId     String?
  dueDate        DateTime?
  estimatedHours Float?
  position       Float     @default(0)
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @default(now()) @updatedAt

  task     Task  @relation(fields: [taskId], references: [id], onDelete: Cascade, onUpdate: NoAction)
  assignee User? @relation("SubtaskAssignee", fields: [assigneeId], references: [id], onDelete: SetNull, onUpdate: NoAction)

  @@index([taskId])
  @@index([assigneeId])
}

// ============================================================================
// MODEL MỚI 1: TaskDependency — Đồ thị Phụ thuộc Có hướng Không Chu trình (DAG)
// ============================================================================
model TaskDependency {
  id            String   @id @default(cuid())
  projectId     String
  blockerTaskId String   // Đầu việc đứng trước (chặn)
  blockedTaskId String   // Đầu việc đứng sau (bị chặn)
  type          String   @default("FINISH_TO_START") // FINISH_TO_START | START_TO_START | FINISH_TO_FINISH | RELATES_TO
  lagDays       Int      @default(0) // Độ trễ cộng/trừ ngày (VD: +2 ngày chờ khô bê tông)
  createdById   String
  createdAt     DateTime @default(now())

  project     Project @relation(fields: [projectId], references: [id], onDelete: Cascade, onUpdate: NoAction)
  blockerTask Task    @relation("BlockerTask", fields: [blockerTaskId], references: [id], onDelete: Cascade, onUpdate: NoAction)
  blockedTask Task    @relation("BlockedTask", fields: [blockedTaskId], references: [id], onDelete: Cascade, onUpdate: NoAction)
  createdBy   User    @relation("DependencyCreator", fields: [createdById], references: [id], onDelete: NoAction, onUpdate: NoAction)

  @@unique([blockerTaskId, blockedTaskId])
  @@index([projectId])
  @@index([blockedTaskId])
  @@index([projectId, createdAt, id])
}

// ============================================================================
// MODEL MỚI 2: TransactionalOutbox — Hàng đợi Sự kiện Bền vững & Gom Bão 180s
// ============================================================================
model TransactionalOutbox {
  id            String    @id @default(cuid())
  topic         String    // NOTIFICATION_DISPATCH | DIGEST_FLUSH | REALTIME_RELAY | WEBHOOK_OUTBOUND
  aggregateType String    // TASK | TICKET | COMMENT | PROJECT
  aggregateId   String
  payload       Json
  status        String    @default("PENDING") // PENDING | PROCESSING | COMPLETED | DEAD_LETTER
  attempts      Int       @default(0)
  maxAttempts   Int       @default(5)
  nextRunAt     DateTime  @default(now())
  lockedAt      DateTime?
  lockedBy      String?
  coalesceKey   String?   // Khóa gom bão 180s (VD: "digest:userId:taskId:COMMENTED")
  lastError     String?   @db.Text
  createdAt     DateTime  @default(now())
  processedAt   DateTime?

  @@index([status, nextRunAt])
  @@index([coalesceKey, status])
  @@index([aggregateType, aggregateId])
}

// ============================================================================
// MODEL MỚI 3: SyncTombstone — Vết Xóa Vật Lý Phục Vụ GET /api/sync/delta
// ============================================================================
model SyncTombstone {
  id          String   @id @default(cuid())
  projectId   String
  entityType  String   // TASK | DEPENDENCY | SUBTASK | SPRINT | LABEL
  entityId    String
  deletedById String?
  deletedAt   DateTime @default(now())

  project Project @relation(fields: [projectId], references: [id], onDelete: Cascade, onUpdate: NoAction)

  @@index([projectId, deletedAt, id])
  @@index([entityType, entityId])
}
```

### 2.2. Kịch Bản DDL Migration Hợp Nhất PostgreSQL 17 (`prisma/migrations/20261204000000_plan02_wbs_dag_outbox_fts/migration.sql`) & Kịch Bản Rollback An Toàn

Kịch bản SQL dưới đây được viết hoàn toàn **Idempotent (`IF NOT EXISTS` / `CREATE OR REPLACE`)** để chạy an toàn tuyệt đối cả khi áp dụng bằng `prisma migrate deploy`, cả khi chạy qua hàm tự khởi tạo `ensurePg17BackboneInitialized()` sau lệnh `prisma db push`:

```sql
-- ============================================================================
-- KỊCH BẢN UP MIGRATION HỢP NHẤT — PLAN-02 (PostgreSQL 17+)
-- Tương thích 100% Windows PostgreSQL 17.11 & Docker postgres:17-alpine
-- ============================================================================

-- 1. Kích hoạt 3 Extensions chuẩn (đều có cờ trusted = true trên PostgreSQL 17)
CREATE EXTENSION IF NOT EXISTS ltree WITH SCHEMA public;
CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA public;
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;

-- 2. Hàm IMMUTABLE bọc unaccent chuẩn tiếng Việt (không dùng mệnh đề SET để
--    PostgreSQL 17 Optimizer nội tuyến hóa 0-overhead, đồng thời định danh tường minh
--    schema pg_catalog / public chống hoàn toàn lỗ hổng thao túng search_path)
CREATE OR REPLACE FUNCTION public.kz_immutable_unaccent(input_text text)
RETURNS text
LANGUAGE sql
IMMUTABLE PARALLEL SAFE STRICT
AS $$
  SELECT pg_catalog.translate(
    public.unaccent('public.unaccent'::pg_catalog.regdictionary, input_text),
    'đĐ',
    'dD'
  );
$$;

-- 3. Mở rộng bảng "Task" (tương thích ngược 100%, không khóa đọc dài hạn)
ALTER TABLE "Task"
  ADD COLUMN IF NOT EXISTS "parentId" TEXT,
  ADD COLUMN IF NOT EXISTS "hierarchyLevel" INTEGER NOT NULL DEFAULT 3,
  ADD COLUMN IF NOT EXISTS "hierarchyPath" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "estimatedHours" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "progressPercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "version" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "fieldUpdatedMap" JSONB;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Task_parentId_fkey'
  ) THEN
    ALTER TABLE "Task"
      ADD CONSTRAINT "Task_parentId_fkey"
      FOREIGN KEY ("parentId") REFERENCES "Task"("id")
      ON DELETE SET NULL ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_task_hierarchy_level_range'
  ) THEN
    ALTER TABLE "Task"
      ADD CONSTRAINT "chk_task_hierarchy_level_range"
      CHECK ("hierarchyLevel" BETWEEN 1 AND 3);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_task_no_self_parent'
  ) THEN
    ALTER TABLE "Task"
      ADD CONSTRAINT "chk_task_no_self_parent"
      CHECK ("parentId" IS NULL OR "parentId" <> "id");
  END IF;
END $$;

-- Đồng bộ dữ liệu lịch sử cho các bản ghi Task sẵn có
UPDATE "Task"
SET
  "hierarchyLevel" = CASE
    WHEN "type" = 'EPIC' THEN 1
    WHEN "type" = 'STORY' THEN 2
    ELSE 3
  END,
  "hierarchyPath" = pg_catalog.regexp_replace("id", '[^A-Za-z0-9_-]', '_', 'g'),
  "progressPercent" = CASE WHEN "status" = 'DONE' THEN 100 ELSE 0 END
WHERE "hierarchyPath" = '';

-- 4. Mở rộng bảng "Subtask" (Tầng 4 WBS)
ALTER TABLE "Subtask"
  ADD COLUMN IF NOT EXISTS "assigneeId" TEXT,
  ADD COLUMN IF NOT EXISTS "dueDate" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "estimatedHours" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "position" DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Subtask_assigneeId_fkey'
  ) THEN
    ALTER TABLE "Subtask"
      ADD CONSTRAINT "Subtask_assigneeId_fkey"
      FOREIGN KEY ("assigneeId") REFERENCES "User"("id")
      ON DELETE SET NULL ON UPDATE NO ACTION;
  END IF;
END $$;

-- 5. Tạo bảng "TaskDependency" (Đồ thị DAG)
CREATE TABLE IF NOT EXISTS "TaskDependency" (
  "id" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "blockerTaskId" TEXT NOT NULL,
  "blockedTaskId" TEXT NOT NULL,
  "type" TEXT NOT NULL DEFAULT 'FINISH_TO_START',
  "lagDays" INTEGER NOT NULL DEFAULT 0,
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TaskDependency_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_dependency_no_self_loop" CHECK ("blockerTaskId" <> "blockedTaskId"),
  CONSTRAINT "chk_dependency_valid_type" CHECK (
    "type" IN ('FINISH_TO_START', 'START_TO_START', 'FINISH_TO_FINISH', 'RELATES_TO')
  ),
  CONSTRAINT "TaskDependency_projectId_fkey"
    FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT "TaskDependency_blockerTaskId_fkey"
    FOREIGN KEY ("blockerTaskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT "TaskDependency_blockedTaskId_fkey"
    FOREIGN KEY ("blockedTaskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT "TaskDependency_createdById_fkey"
    FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
);

CREATE UNIQUE INDEX IF NOT EXISTS "TaskDependency_blockerTaskId_blockedTaskId_key"
  ON "TaskDependency"("blockerTaskId", "blockedTaskId");
CREATE INDEX IF NOT EXISTS "TaskDependency_projectId_idx" ON "TaskDependency"("projectId");
CREATE INDEX IF NOT EXISTS "TaskDependency_blockedTaskId_idx" ON "TaskDependency"("blockedTaskId");
CREATE INDEX IF NOT EXISTS "TaskDependency_projectId_createdAt_id_idx"
  ON "TaskDependency"("projectId", "createdAt", "id");

-- 6. Tạo bảng "TransactionalOutbox" (Hàng đợi bền vững + DigestCoalescer 180s)
CREATE TABLE IF NOT EXISTS "TransactionalOutbox" (
  "id" TEXT NOT NULL,
  "topic" TEXT NOT NULL,
  "aggregateType" TEXT NOT NULL,
  "aggregateId" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "maxAttempts" INTEGER NOT NULL DEFAULT 5,
  "nextRunAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lockedAt" TIMESTAMP(3),
  "lockedBy" TEXT,
  "coalesceKey" TEXT,
  "lastError" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "processedAt" TIMESTAMP(3),
  CONSTRAINT "TransactionalOutbox_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_outbox_valid_status" CHECK (
    "status" IN ('PENDING', 'PROCESSING', 'COMPLETED', 'DEAD_LETTER')
  )
);

CREATE INDEX IF NOT EXISTS "TransactionalOutbox_status_nextRunAt_idx"
  ON "TransactionalOutbox"("status", "nextRunAt");
CREATE INDEX IF NOT EXISTS "TransactionalOutbox_coalesceKey_status_idx"
  ON "TransactionalOutbox"("coalesceKey", "status");
CREATE INDEX IF NOT EXISTS "TransactionalOutbox_aggregateType_aggregateId_idx"
  ON "TransactionalOutbox"("aggregateType", "aggregateId");

-- 7. Tạo bảng "SyncTombstone" (Phục vụ đồng bộ vi sai GET /api/sync/delta)
CREATE TABLE IF NOT EXISTS "SyncTombstone" (
  "id" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "entityType" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "deletedById" TEXT,
  "deletedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SyncTombstone_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SyncTombstone_projectId_fkey"
    FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE NO ACTION
);

CREATE INDEX IF NOT EXISTS "SyncTombstone_projectId_deletedAt_id_idx"
  ON "SyncTombstone"("projectId", "deletedAt", "id");
CREATE INDEX IF NOT EXISTS "SyncTombstone_entityType_entityId_idx"
  ON "SyncTombstone"("entityType", "entityId");

-- 8. Hệ thống Chỉ mục Tăng tốc WBS ltree, Delta Sync & Tìm kiếm Tiếng Việt Không dấu
CREATE INDEX IF NOT EXISTS "Task_projectId_parentId_idx" ON "Task"("projectId", "parentId");
CREATE INDEX IF NOT EXISTS "Task_projectId_hierarchyPath_idx" ON "Task"("projectId", "hierarchyPath");
CREATE INDEX IF NOT EXISTS "Task_projectId_updatedAt_id_idx" ON "Task"("projectId", "updatedAt", "id");
CREATE INDEX IF NOT EXISTS "Subtask_taskId_idx" ON "Subtask"("taskId");
CREATE INDEX IF NOT EXISTS "Subtask_assigneeId_idx" ON "Subtask"("assigneeId");

-- Chỉ mục GIST ltree giúp truy vấn cây con (<@) và tổ tiên (@>) đạt O(log N) < 2ms
CREATE INDEX IF NOT EXISTS "idx_task_hierarchy_path_gist"
  ON "Task" USING GIST (("hierarchyPath"::public.ltree));

-- Chỉ mục GIN Full-Text Search Tiếng Việt không dấu có đánh trọng số A (Tiêu đề/Liên hệ) và B (Mô tả)
CREATE INDEX IF NOT EXISTS "idx_task_fts_vi_gin"
  ON "Task" USING GIN (
    (
      pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent( COALESCE("title", '') )), 'A') ||
      pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent( COALESCE("contactName", '') )), 'A') ||
      pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent( COALESCE("description", '') )), 'B')
    )
  );

-- Chỉ mục GIN Trigram trên tiêu đề đã khử dấu để bắt gõ tắt / sai chính tả nhẹ (< 15ms)
CREATE INDEX IF NOT EXISTS "idx_task_title_unaccent_trgm_gin"
  ON "Task" USING GIN (
    (pg_catalog.lower(public.kz_immutable_unaccent(COALESCE("title", '')))) public.gin_trgm_ops
  );

-- Chỉ mục GIN FTS trên CustomerTicket hỗ trợ tìm kiếm hợp nhất liên đối tượng
CREATE INDEX IF NOT EXISTS "idx_ticket_fts_vi_gin"
  ON "CustomerTicket" USING GIN (
    (
      pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent( COALESCE("trackingCode", '') || ' ' || COALESCE("title", '') )), 'A') ||
      pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent( COALESCE("customerName", '') || ' ' || COALESCE("description", '') )), 'B')
    )
  );
```

**Kịch bản Rollback SQL chuẩn (Phục vụ Thẩm định DevOps Lead Bước 3.5):**
```sql
-- KỊCH BẢN DOWN / ROLLBACK KHẨN CẤP (CHỈ CHẠY KHI CẦN HẠ CẤP VỀ TRƯỚC PLAN-02)
DROP INDEX IF EXISTS "idx_ticket_fts_vi_gin";
DROP INDEX IF EXISTS "idx_task_title_unaccent_trgm_gin";
DROP INDEX IF EXISTS "idx_task_fts_vi_gin";
DROP INDEX IF EXISTS "idx_task_hierarchy_path_gist";
DROP TABLE IF EXISTS "SyncTombstone";
DROP TABLE IF EXISTS "TransactionalOutbox";
DROP TABLE IF EXISTS "TaskDependency";
ALTER TABLE "Subtask"
  DROP CONSTRAINT IF EXISTS "Subtask_assigneeId_fkey",
  DROP COLUMN IF EXISTS "assigneeId",
  DROP COLUMN IF EXISTS "dueDate",
  DROP COLUMN IF EXISTS "estimatedHours",
  DROP COLUMN IF EXISTS "position",
  DROP COLUMN IF EXISTS "createdAt",
  DROP COLUMN IF EXISTS "updatedAt";
ALTER TABLE "Task"
  DROP CONSTRAINT IF EXISTS "chk_task_no_self_parent",
  DROP CONSTRAINT IF EXISTS "chk_task_hierarchy_level_range",
  DROP CONSTRAINT IF EXISTS "Task_parentId_fkey",
  DROP COLUMN IF EXISTS "parentId",
  DROP COLUMN IF EXISTS "hierarchyLevel",
  DROP COLUMN IF EXISTS "hierarchyPath",
  DROP COLUMN IF EXISTS "estimatedHours",
  DROP COLUMN IF EXISTS "progressPercent",
  DROP COLUMN IF EXISTS "version",
  DROP COLUMN IF EXISTS "fieldUpdatedMap";
DROP FUNCTION IF EXISTS public.kz_immutable_unaccent(text);
```

---

## 3. Đặc Tả Thuật Toán Domain Engine & Hợp Đồng API Gói `A1-FEAT-03` (Bước 2.1)

### 3.1. Động Cơ Đồ Thị Phụ Thuộc Không Chu Trình `src/lib/dag-cycle-checker.ts` (`BR-03`, `EC-03`)

Mô-đun được thiết kế **100% thuần hàm (`Pure Functional Domain Engine`)** không phụ thuộc trực tiếp vào kết nối mạng hay Prisma, giúp kiểm thử đơn vị hàng chục nghìn đỉnh trong vài mili-giây và gọi trực tiếp bên trong `prisma.$transaction`:

```ts
// File: src/lib/dag-cycle-checker.ts

export const DEPENDENCY_TYPES = [
  "FINISH_TO_START",
  "START_TO_START",
  "FINISH_TO_FINISH",
  "RELATES_TO",
] as const;

export type DependencyType = (typeof DEPENDENCY_TYPES)[number];

export interface DagTaskNode {
  id: string;
  code: string; // Mã hiển thị chuẩn: `${projectKey}-${task.number}` (VD: "KZ-10")
  status: string;
  startedAt?: Date | string | null;
  dueDate?: Date | string | null;
  estimatedHours?: number | null;
}

export interface DagEdge {
  blockerTaskId: string;
  blockedTaskId: string;
  type: DependencyType;
  lagDays?: number;
}

export type CycleCheckResult =
  | { hasCycle: false }
  | {
      hasCycle: true;
      cycleTaskIds: string[];
      cycleCodes: string[]; // VD: ["KZ-10", "KZ-12", "KZ-15", "KZ-10"]
    };

export interface CriticalPathNodeMetric {
  taskId: string;
  code: string;
  durationDays: number;
  earliestStart: number;  // ES (ngày tương đối tính từ mốc 0 dự án)
  earliestFinish: number; // EF = ES + durationDays
  latestStart: number;    // LS = LF - durationDays
  latestFinish: number;   // LF
  totalFloat: number;     // LS - ES (=== 0 và thuộc chuỗi dài nhất => isCritical)
  isCritical: boolean;
}

export interface CriticalPathResult {
  projectDurationDays: number;
  criticalTaskIds: string[];
  criticalCodes: string[];
  metricsByTaskId: Record<string, CriticalPathNodeMetric>;
}
```

**Đặc tả chính xác 3 hàm thuật toán bắt buộc trong `src/lib/dag-cycle-checker.ts`:**

1. **`detectDependencyCycle(nodes, existingEdges, proposedEdge): CycleCheckResult`**
   - **Quy tắc phân loại cạnh có hướng:** Chỉ các cạnh phụ thuộc tiến độ (`FINISH_TO_START`, `START_TO_START`, `FINISH_TO_FINISH`) mới tạo cung có hướng `blockerTaskId → blockedTaskId` trên đồ thị `DAG`; cạnh thông tin tham khảo `RELATES_TO` không gây chặn tiến độ và bỏ qua kiểm tra chu trình (trừ ràng buộc cấm tự nối chính mình `blockerTaskId === blockedTaskId`).
   - **Kiểm tra tự nối tức thì:** Nếu `proposedEdge.blockerTaskId === proposedEdge.blockedTaskId`, trả ngay `{ hasCycle: true, cycleTaskIds: [id, id], cycleCodes: [code, code] }` trong `O(1)`.
   - **Thuật toán Duyệt Chiều Sâu Có Hướng (`Directed Reachability DFS` — `O(V + E)` `< 15ms`):**
     - Thêm cạnh ứng viên `u = proposedEdge.blockerTaskId → v = proposedEdge.blockedTaskId`. Chu trình xuất hiện **khi và chỉ khi** trên đồ thị hiện tại đã tồn tại đường đi có hướng từ `v` tới `u`.
     - Dựng danh sách kề `adj: Map<string, string[]>` cho các cạnh phụ thuộc tiến độ, khởi chạy DFS không đệ quy (hoặc đệ quy có mảng `parentPointer` + tập `visited`) xuất phát từ `v` tìm đường tới `u`.
     - Ngay khi chạm đỉnh `u`, truy vết ngược từ `u` về `v` qua `parentPointer` để dựng chính xác chu trình khép kín `[u, v, ..., u]` và ánh xạ sang mã công việc `[code(u), code(v), ..., code(u)]` (VD: `["KZ-10", "KZ-12", "KZ-15", "KZ-10"]`). Độ phức tạp thời gian `O(V + E)` trên dự án `5.000` công việc và `10.000` cạnh thực thi dưới **`1.5ms – 3ms`** trên V8 Node 20 (vượt xa ngưỡng `< 15ms`).

2. **`computeBlockedState(taskId, edges, tasksById): { isBlocked: boolean; activeBlockerIds: string[]; activeBlockerCodes: string[] }`**
   - Theo `BR-03`, xét mọi cạnh đi vào `blockedTaskId === taskId` có `type === "FINISH_TO_START"` (và `START_TO_START` nếu blocker chưa bắt đầu; mặc định chuẩn hóa theo yêu cầu: với cạnh chặn tiến độ `FINISH_TO_START`, một đầu việc bị đánh dấu `isBlocked = true` khi tồn tại ít nhất một `blocker` có **`blocker.status !== "DONE" && blocker.status !== "CANCELLED"`**; với `START_TO_START`, bị chặn khi `blocker.status === "BACKLOG" || blocker.status === "TODO"`).
   - Khi một đầu việc đang `isBlocked === true` mà nhân sự mang vai trò `MEMBER` gửi `PATCH` chuyển `status` sang `"DONE"`, `executeTaskPatch` từ chối với **`HTTP 422 TASK_BLOCKED`** trừ khi người thực hiện là `ADMIN` hệ thống hoặc `OWNER / ADMIN` của dự án truyền cờ `overrideBlocked: true` (ghi vết kiểm toán vào bảng `Activity`).

3. **`computeCriticalPath(nodes, edges): CriticalPathResult`**
   - **Bước 1 (Lọc & Tính thời lượng mỗi đỉnh):** Loại bỏ các đỉnh có `status === "CANCELLED"` (`BR-02`). Thời lượng `durationDays` của mỗi đỉnh tính theo thứ tự ưu tiên: (a) nếu có cả `startedAt` và `dueDate` hợp lệ: `Math.max(1, Math.ceil((due - start) / 86_400_000))`; (b) nếu có `estimatedHours`: `Math.max(1, Math.ceil(estimatedHours / 8))`; (c) mặc định `1` ngày.
   - **Bước 2 (Sắp xếp Tô-pô Kahn `O(V + E)`):** Chỉ xét các cạnh phụ thuộc tiến độ (`type !== "RELATES_TO"`) giữa các đỉnh chưa hủy. Nếu đồ thị dữ liệu cũ vô tình có chu trình, ném lỗi tường minh `DAG_CORRUPTED_CYCLE`.
   - **Bước 3 (Forward Pass — Tính `ES`, `EF`):** Duyệt theo thứ tự tô-pô: `ES(u) = 0` nếu không có tiền nhiệm; với mỗi cung `p → u` (độ trễ `lag = edge.lagDays ?? 0`):
     - `FINISH_TO_START`: `ES(u) = max(ES(u), EF(p) + lag)`
     - `START_TO_START`: `ES(u) = max(ES(u), ES(p) + lag)`
     - `FINISH_TO_FINISH`: `ES(u) = max(ES(u), EF(p) + lag - duration(u))`
     - Ràng buộc không âm: `ES(u) = Math.max(0, ES(u))`, `EF(u) = ES(u) + duration(u)`. Tổng thời lượng dự án `projectDurationDays = max_u EF(u)` (bằng `0` nếu dự án trống).
   - **Bước 4 (Backward Pass — Tính `LF`, `LS`, `totalFloat`):** Khởi tạo `LF(u) = projectDurationDays` cho mọi đỉnh, duyệt ngược thứ tự tô-pô:
     - Với cung `p → u`:
       - `FINISH_TO_START`: `LF(p) = min(LF(p), LS(u) - lag)`
       - `START_TO_START`: `LF(p) = min(LF(p), LS(u) - lag + duration(p))`
       - `FINISH_TO_FINISH`: `LF(p) = min(LF(p), LF(u) - lag)`
     - `LS(p) = LF(p) - duration(p)`, `totalFloat(p) = Math.round((LS(p) - ES(p)) * 1000) / 1000`.
     - Đỉnh thuộc Đường găng (`isCritical = true`) khi `projectDurationDays > 0` và `totalFloat === 0`.

---

### 3.2. Động Cơ Cuộn Tiến Độ 4 Tầng `src/lib/task-rollup.ts` (`BR-01`, `BR-02`)

```ts
// File: src/lib/task-rollup.ts

export function sanitizeLtreeLabel(rawId: string): string {
  return rawId.trim().replace(/[^A-Za-z0-9_-]/g, "_");
}

export function buildChildHierarchyPath(parentPath: string | null | undefined, taskId: string): string {
  const selfLabel = sanitizeLtreeLabel(taskId);
  const cleanParent = (parentPath ?? "").trim();
  return cleanParent ? `${cleanParent}.${selfLabel}` : selfLabel;
}

export function extractAncestorIdsFromPath(hierarchyPath: string, selfTaskId: string): string[] {
  if (!hierarchyPath) return [];
  // Trả về danh sách nhãn tổ tiên từ dưới lên trên (con gần nhất -> Story -> Epic gốc)
  const segments = hierarchyPath.split(".").filter(Boolean);
  const selfLabel = sanitizeLtreeLabel(selfTaskId);
  const withoutSelf = segments[segments.length - 1] === selfLabel ? segments.slice(0, -1) : segments;
  return withoutSelf.reverse();
}
```

**Quy tắc tính toán bất biến trong `computeNodeRollup` & `recomputeAncestorsRollup(tx, projectId, ancestorTaskIds)` (`BR-01` & `BR-02`):**
1. **Thứ tự cuộn từ dưới lên (`Bottom-Up`: `Task (Tầng 3) → Story (Tầng 2) → Epic (Tầng 1)`):**
   - Sắp xếp danh sách các nút cha cần tính lại theo độ sâu `hierarchyLevel` giảm dần (hoặc độ dài `hierarchyPath` giảm dần) để `Story` luôn được cập nhật xong trước khi `Epic` đọc giá trị mới của `Story`.
2. **Loại trừ tuyệt đối `status === "CANCELLED"` (`BR-01`, `BR-02`):**
   - Lọc tập phần tử con trực tiếp hợp lệ: `activeChildren = directChildren.filter(c => c.status !== "CANCELLED")`.
   - **Trường hợp nút không có phần tử con Task trực tiếp có `status !== "CANCELLED"`:**
     - Nếu nút có `Subtask` (Tầng 4): trọng số mỗi subtask lấy `sub.estimatedHours > 0 ? sub.estimatedHours : 1`; `progressPercent = (tổng trọng số subtask có done = true ÷ tổng trọng số mọi subtask) × 100` (nếu nút cha đã `status === "DONE"`, tiến độ = `100`; nếu `status === "CANCELLED"`, tiến độ = `0`).
     - Nếu không có cả `activeChildren` lẫn `Subtask`: `progressPercent = node.status === "DONE" ? 100 : 0` (theo đúng nguyên văn `BR-01`).
   - **Trường hợp nút cha (`Story` hoặc `Epic`) có `activeChildren.length > 0`:**
     - Trọng số `weight(child)` của mỗi con được xác định nhất quán: ưu tiên `child.storyPoints` (nếu `> 0`), tiếp theo `child.estimatedHours` (nếu `> 0`), mặc định bằng `1` nếu cả hai đều trống (`BR-01`).
     - Đóng góp tiến độ của mỗi con: nếu con là lá đạt `DONE` thì đóng góp `100% × weight(child)`; nếu con là nút trung gian (`Story` đã có `child.progressPercent` từ tầng dưới) thì đóng góp `(child.status === "DONE" ? 100 : child.progressPercent) × weight(child)` — nhờ vậy khi `1/2` Task dưới `Story` đạt `DONE`, cả `Story` (`50%`) lẫn `Epic` phía trên đều phản ánh chính xác tiến độ thực tế theo thời gian thực!
     - Cuộn tổng định lượng:
       - `rolledStoryPoints = sum(activeChildren.map(c => c.storyPoints ?? 0))` (chỉ ghi đè nếu tổng `> 0` hoặc giữ giá trị nhập tay khi con chưa ước lượng).
       - `rolledEstimatedHours = sum(activeChildren.map(c => c.estimatedHours ?? 0))` (làm tròn 2 chữ số thập phân).
       - `progressPercent = Math.round((weightedCompleted / totalWeight) * 10000) / 100` (làm tròn 2 chữ số thập phân trong miền `0..100`).

---

### 3.3. Động Cơ Hòa Giải Xung Đột Cấp Trường `src/lib/field-merge.ts` (`EC-02`)

```ts
// File: src/lib/field-merge.ts

export const MERGEABLE_TASK_FIELDS = [
  "title",
  "description",
  "type",
  "status",
  "priority",
  "storyPoints",
  "estimatedHours",
  "parentId",
  "hierarchyLevel",
  "assigneeId",
  "sprintId",
  "contactName",
  "contactPhone",
  "dueDate",
  "startedAt",
  "cancelReason",
  "position",
  "labelIds",
] as const;

export type MergeableTaskField = (typeof MERGEABLE_TASK_FIELDS)[number];
export type FieldUpdatedMap = Partial<Record<MergeableTaskField, number>>;

export type FieldMergeResolution<TPatch extends Record<string, unknown>> =
  | {
      ok: true;
      autoMerged: boolean;
      nextVersion: number;
      nextFieldUpdatedMap: FieldUpdatedMap;
      changedFields: MergeableTaskField[];
    }
  | {
      ok: false;
      status: 409;
      code: "FIELD_CONFLICT";
      conflictingFields: MergeableTaskField[];
      serverVersion: number;
      clientBaseVersion: number;
      serverState: Record<string, unknown>;
      clientPatch: TPatch;
    };
```

**Thuật toán `resolveFieldLevelMerge` (`EC-02`) tích hợp vào `executeTaskPatch`:**
1. **Tương thích ngược tuyệt đối cho UI hiện tại:** `TASK_UPDATE_SCHEMA` nhận thêm `version: z.number().int().min(1).optional()` và `baseVersion: z.number().int().min(1).optional()`. Nếu client không gửi cả `version` lẫn `baseVersion`, hệ thống vẫn thực hiện cập nhật như cũ, đồng thời tăng `version = dbTask.version + 1` và đóng dấu phiên bản mới vào `fieldUpdatedMap` cho các trường thực sự thay đổi.
2. **Khi client gửi `clientBaseVersion` (`baseVersion ?? version`):**
   - Xác định tập `actuallyMutatedByClient`: các trường trong `clientPatch` có giá trị chuẩn hóa khác với trạng thái kỳ vọng hoặc thực sự khác giá trị đang lưu (đặc biệt: nếu cả client lẫn server đều đổi `status` sang cùng giá trị `"DONE"`, hai thay đổi hội tụ đồng nhất — **không coi là xung đột**).
   - Nếu `clientBaseVersion > dbTask.version`: trả `409 FIELD_CONFLICT` do phiên bản client không hợp lệ.
   - Nếu `clientBaseVersion === dbTask.version`: không có ghi đồng thời xen giữa → cho phép ghi ngay với `nextVersion = dbTask.version + 1` và cập nhật `fieldUpdatedMap[f] = nextVersion` cho mọi `f ∈ actuallyMutatedByClient`.
   - Nếu **`clientBaseVersion < dbTask.version`** (đã có người khác lưu lên server trong lúc client đang mở form hoặc ngoại tuyến):
     - Đọc `serverMap = (dbTask.fieldUpdatedMap ?? {}) as FieldUpdatedMap`.
     - Với mỗi trường `f` mà client gửi lên có giá trị chuẩn hóa **khác với `dbTask[f]` hiện tại**: kiểm tra xem `(serverMap[f] ?? 1) > clientBaseVersion` hay không.
       - *Chú ý an toàn dữ liệu cũ:* Nếu `dbTask.version > 1` nhưng `dbTask.fieldUpdatedMap` đang là `null` (trường hợp hiếm), coi `serverMap[f] = dbTask.version` để bảo vệ chống ghi đè mù.
     - Nếu `conflictingFields.length === 0` (VD: PM sửa `dueDate` ở `v5`, còn Kỹ sư gửi `status = "IN_PROGRESS"` dựa trên `baseVersion = 4`): **Tự động hợp nhất (`Auto-Merge 200 OK`)**, ghi chỉ các trường của client, tăng `version = dbTask.version + 1`, gộp `fieldUpdatedMap`, và trả kèm cờ `autoMerged: true` trong phản hồi.
     - Nếu `conflictingFields.length > 0` (VD: cả hai cùng sửa `description` khác nhau từ gốc `v4`): hủy ghi và trả **`HTTP 409 Conflict`**:
       ```json
       {
         "error": "Phát hiện xung đột chỉnh sửa đồng thời trên cùng trường dữ liệu",
         "code": "FIELD_CONFLICT",
         "conflictingFields": ["description"],
         "serverVersion": 5,
         "clientBaseVersion": 4,
         "serverState": { "id": "...", "version": 5, "description": "...", "dueDate": "..." },
         "clientPatch": { "description": "...", "baseVersion": 4 }
       }
       ```
   - **Khóa ghi nguyên tử ở tầng SQL:** Sử dụng điều kiện `WHERE id = taskId AND version = dbTask.version` bên trong giao dịch (nếu `count === 0` do 2 request chạm đúng cùng mili-giây, tự động nạp lại `dbTask` và chạy lại `resolveFieldLevelMerge` tối đa `3` vòng trước khi trả kết quả).

---

### 3.4. Đặc Tả Hợp Đồng API Mới & Nâng Cấp Thuộc Gói `A1-FEAT-03` (Bước 2.1)

Toàn bộ các route dưới đây bắt buộc xuất hằng số `export const GET/POST/PATCH/DELETE = withApiAuth(...)` (tuân thủ nghiêm ngặt `tests/unit/api-auth-coverage.test.ts` và chốt `KS-02`):

| Endpoint & Phương Thức | Quyền Hạn & Ràng Buộc Bảo Mật | Request Query / Body Chuẩn | Response Thành Công & Mã Lỗi Nghiệp Vụ |
|---|---|---|---|
| **`GET /api/projects/[projectId]/tasks/[taskId]/dependencies`** | `withApiAuth`; thành viên dự án hoặc `ADMIN` hệ thống (`requireProjectTaskAccess`). | Không có body. | `200 OK`: `{ blocking: DependencyDto[], blockedBy: DependencyDto[], isBlocked: boolean, activeBlockerCodes: string[] }`. Lỗi: `401`, `403`, `404`. |
| **`POST /api/projects/[projectId]/tasks/[taskId]/dependencies`** | `withApiAuth`; chặn cứng `VIEWER` (`403 FORBIDDEN_VIEWER`); cả `blockerTaskId` và `blockedTaskId` phải thuộc đúng `projectId` (chống IDOR chéo dự án). | `{ direction?: "BLOCKS" ∣ "BLOCKED_BY", targetTaskId: string, type?: "FINISH_TO_START" ∣ "START_TO_START" ∣ "FINISH_TO_FINISH" ∣ "RELATES_TO", lagDays?: number }` (hoặc truyền tường minh `blockerTaskId`, `blockedTaskId`). | `201 Created`: `{ dependency, isBlocked }`. Lỗi: **`422 CYCLE_DETECTED`** kèm `{ error, code: "CYCLE_DETECTED", cycleCodes: ["KZ-10", "KZ-12", "KZ-10"], cycleTaskIds }` • `409 DUPLICATE_DEPENDENCY` • `400` • `403`. |
| **`DELETE /api/projects/[projectId]/tasks/[taskId]/dependencies`** | `withApiAuth`; chặn `VIEWER`; kiểm tra cạnh thuộc `projectId` và gắn với `taskId`. | Query `?dependencyId=<id>` hoặc JSON body `{ dependencyId: string }`. Ghi đồng thời bản ghi `SyncTombstone(entityType="DEPENDENCY")` trong cùng `$transaction`. | `200 OK`: `{ ok: true, deletedId }`. Phát sự kiện `TASK_CHANGED` qua `publish(projectId, ...)`. |
| **`GET /api/projects/[projectId]/critical-path`** | `withApiAuth`; thành viên dự án hoặc `ADMIN` hệ thống. | Query tùy chọn `?sprintId=<id>` để tính đường găng riêng cho 1 Sprint hoặc toàn dự án. | `200 OK`: `{ projectDurationDays, criticalTaskIds, criticalCodes, metricsByTaskId, blockedTaskIds }`. |
| **`GET /api/sync/delta`** | `withApiAuth`; đối chiếu danh sách dự án qua `resolveBoardProjects(user, ...)` — tuyệt đối không lộ dữ liệu dự án ngoài quyền thành viên. | Query: `?projectId=<id>` (hoặc `projects=id1,id2`), `since=<ISO-8601>` (bắt buộc hợp lệ), `cursor=<opaqueBase64Url>` (tùy chọn), `limit=<1..500>` (mặc định `200`). | `200 OK`: `{ tasks: TaskDto[], dependencies: DependencyDto[], deletedTaskIds: string[], deletedDependencyIds: string[], nextCursor: string ∣ null, hasMore: boolean, serverTimestamp: string }`. |
| **`GET /api/projects/[projectId]/tasks`** & **`GET /api/board`** *(Nâng cấp tương thích ngược)* | `withApiAuth` giữ nguyên phân quyền hiện hữu. | Query tùy chọn mới: `?cursor=<opaqueBase64Url>&limit=<1..500>&parentId=<id∣root>`. **Quy tắc vàng:** Khi KHÔNG truyền `cursor` và KHÔNG truyền `limit`, trả về y nguyên cấu trúc JSON hiện tại để 100% UI cũ hoạt động không gãy. | Khi có `cursor` hoặc `limit`: giữ nguyên các khóa gốc (`tasks`, `projects`, `sprints`, ...) và bổ sung khối `pageInfo: { nextCursor: string ∣ null, hasMore: boolean, limit: number }` sắp xếp ổn định theo `(updatedAt ASC, id ASC)` hoặc `(position ASC, id ASC)`. |
| **`POST /api/projects/[projectId]/tasks`** & **`PATCH .../tasks/[taskId]`** *(Mở rộng WBS + Subtask Tầng 4)* | `withApiAuth`; chặn `VIEWER`. | Nhận thêm tùy chọn: `parentId`, `hierarchyLevel (1..3)`, `estimatedHours`, `version` / `baseVersion`, `overrideBlocked`; `subtasks` hỗ trợ thêm `assigneeId`, `dueDate`, `estimatedHours`. | Kiểm tra chu trình cây `parentId` + trần sâu `≤ 3` tầng (`422 MAX_HIERARCHY_DEPTH_EXCEEDED` / `422 HIERARCHY_CYCLE_DETECTED`), chạy `resolveFieldLevelMerge` (`409 FIELD_CONFLICT`) và gọi `recomputeAncestorsRollup` ngay trong cùng `$transaction`. |

**Chuẩn mã hóa Con trỏ Phân trang Ổn định (`Composite Opaque Cursor`):**
- Không dùng `OFFSET` (gây chậm tuyến tính `O(N)` và trượt dòng khi có bản ghi chèn mới).
- Chuỗi `cursor` được mã hóa `base64url(JSON.stringify({ t: updatedAt.toISOString(), id: row.id }))` (hoặc `{ p: row.position, id: row.id }` cho phân trang bảng việc).
- Điều kiện lọc tiếp nối trong PostgreSQL 17 sử dụng so sánh bộ giá trị chuẩn SQL tận dụng thẳng chỉ mục ghép `"Task_projectId_updatedAt_id_idx"`:
  `WHERE "projectId" = ANY($projectIds) AND ("updatedAt", "id") > ($cursorTime, $cursorId) ORDER BY "updatedAt" ASC, "id" ASC LIMIT ($limit + 1)`.

---

## 4. Đặc Tả Hạ Tầng Thích Ứng Kép (`Dual-Mode`), `OpenAPI 3.1`, Tìm Kiếm Tiếng Việt Không Dấu & `Storage Adapter` (`A1-FEAT-02` — Bước 2.2)

![Hình 2: Kiến trúc hạ tầng thích ứng kép Dual-Mode (PG LISTEN/NOTIFY và Redis Pub/Sub), TransactionalOutbox Digest 180s, OpenAPI 3.1, Vietnamese FTS và Storage Adapter](images/plan02-dualmode-bus-outbox-fts-storage.png)

### 4.1. Nguồn Sự Thật Hợp Đồng `src/contracts/*` & Bộ Sinh `OpenAPI 3.1.0` (`DEC-02`)

Để khóa cứng hợp đồng kiểu dữ liệu giữa `A1/A2 Web`, `A3 Desktop` và `A4 Mobile C# .NET 8 Avalonia` (phục vụ sinh mã DTO C# tự động ở `PLAN-05`), toàn bộ lược đồ đầu vào / đầu ra cốt lõi được tập trung tại thư mục `src/contracts/`:

- **`src/contracts/common.ts`:** `PaginationQuerySchema`, `PageInfoSchema`, `ApiErrorSchema` (`{ error: string, code?: string }`).
- **`src/contracts/task-wbs.ts`:** `HierarchyLevelSchema` (`1 | 2 | 3`), `SubtaskTier4Schema` (`id`, `taskId`, `title`, `done`, `assigneeId`, `dueDate`, `estimatedHours`, `position`), `TaskWbsDtoSchema`, `CreateTaskWbsRequestSchema`, `PatchTaskWbsRequestSchema`.
- **`src/contracts/dependency.ts`:** `DependencyTypeSchema`, `CreateDependencyRequestSchema`, `TaskDependencyDtoSchema`, `CycleDetectedErrorSchema`, `CriticalPathResponseSchema`.
- **`src/contracts/sync-merge.ts`:** `FieldConflictErrorSchema` (`409`), `SyncDeltaQuerySchema`, `SyncDeltaResponseSchema`.
- **`src/contracts/search-outbox.ts`:** `VietnameseSearchQuerySchema`, `SearchHitDtoSchema`, `SearchResponseSchema`, `OutboxMessageSchema`.
- **`src/contracts/openapi-generator.ts`:**
  - Dùng trực tiếp `z.toJSONSchema(schema, { target: "draft-2020-12", unrepresentable: "any" })` của `zod@4.4.3`, gỡ bỏ thuộc tính `$schema` ở cấp từng component con và đóng gói thành tài liệu chuẩn **`openapi: "3.1.0"`** kèm `jsonSchemaDialect: "https://json-schema.org/draft/2020-12/schema"`, `components.securitySchemes` (`BearerAuth` JWT RFC 6750 + `SessionCookieAuth` `flowboard_session`) và đầy đủ định nghĩa `paths` cho các API lõi.
  - **Hai điểm xuất bản đồng bộ:**
    1. **API Runtime (`src/app/api/openapi/route.ts`):** Bọc `withApiAuth` (khớp tuyệt đối bài test cổng `KS-02` `api-auth-coverage.test.ts`), trả về đặc tả JSON kèm `Cache-Control: private, max-age=60`.
    2. **Tệp Tĩnh (`public/openapi.json` + script `npm run openapi:generate`):** Xuất tệp `public/openapi.json` được kiểm tra tính nhất quán ngay trong Vitest (`expect(generatedSpec).toEqual(savedPublicSpec)`) để trình sinh mã C# ở `PLAN-05` và CI ở Bước 3.4 đọc trực tiếp không cần bật server.

---

### 4.2. Kênh Sự Kiện Thời Gian Thực Kép `src/lib/realtime-bus.ts` (`IRealtimeBus`)

```ts
// File: src/lib/realtime-bus.ts
import type { BoardEvent } from "@/lib/bus";

export interface RealtimeEnvelope {
  originInstanceId: string; // UUIDv4 định danh tiến trình phát sự kiện để chống lặp (self-echo)
  projectId: string;
  event: BoardEvent;
}

export interface IRealtimeBus {
  readonly adapterName: "pg-listen-notify" | "redis-pubsub" | "in-memory";
  publish(projectId: string, event: Omit<BoardEvent, "at"> & { at?: number }): Promise<void>;
  subscribe(projectId: string, listener: (event: BoardEvent) => void): () => void;
  healthCheck(): Promise<{ ok: boolean; adapter: string; connected: boolean }>;
  dispose(): Promise<void>;
}
```

**Cơ chế vận hành chi tiết của 2 Adapter & Tích hợp tương thích ngược vào `src/lib/bus.ts`:**

1. **`PostgresListenNotifyBus` (Mặc định cho `ONPREM_SINGLE` — 0đ chi phí hạ tầng phụ trợ):**
   - Duy trì `localListeners: Map<string, Set<Listener>>` và hằng số `instanceId = crypto.randomUUID()`.
   - Khi có ít nhất 1 subscriber mở luồng SSE (`/api/board/stream`), khởi tạo **đúng 01 kết nối `pg.Client` riêng biệt** (đọc `process.env.DATABASE_URL`, **tách rời hoàn toàn khỏi `pg.Pool max=10` của `PrismaPg`** để không bao giờ gây nghẽn pool truy vấn API!) và thực thi `LISTEN kztek_realtime`.
   - Khi gọi `publish(projectId, partialEvent)`:
     - Bước A: Gửi ngay lập tức (`0ms`) tới các `localListeners` trên cùng tiến trình để giữ độ trễ nội bộ `< 1ms`.
     - Bước B: Đóng gói `envelope = JSON.stringify({ originInstanceId: this.instanceId, projectId, event: fullEvent })` (kiểm tra kích thước UTF-8 `< 7.500 bytes`, nếu lớn hơn thì rút gọn chỉ giữ `{ type, taskId, ticketId, actorId, at }` để không bao giờ vượt giới hạn `8.000 bytes` của PostgreSQL `NOTIFY`) và bắn bất đồng bộ `prisma.$executeRaw\`SELECT pg_notify('kztek_realtime', ${envelope})\`` (bắt lỗi êm dịu nếu đang chạy trong môi trường unit test mock Prisma).
   - Khi kết nối `LISTEN` nhận bản tin `notification` trên kênh `kztek_realtime`: giải mã JSON, **nếu `payload.originInstanceId === this.instanceId` thì bỏ qua ngay** (chống bắn đúp 2 lần cho cùng 1 client!), ngược lại chuyển tiếp tới `localListeners.get(payload.projectId)` trên các replica khác.
   - **Tự phục hồi (`Auto-Reconnect`) & Fallback Unit Test:** Nếu kết nối `pg.Client` bị ngắt do restart DB, tự động thử kết nối lại theo chu kỳ lùi mũ có nhiễu ngẫu nhiên (`500ms → 1s → 2s → 5s`, tối đa `15s`). Trong môi trường `NODE_ENV === "test"` không cấu hình `REALTIME_ENABLE_NETWORK_IN_TEST=true`, tự động vận hành ở chế độ `in-memory` thuần túy không mở socket ngầm làm treo Vitest.

2. **`RedisPubSubBus` (Kích hoạt tự động khi `REALTIME_ADAPTER=redis` hoặc `INFRA_PROFILE=CLUSTER` kèm `REDIS_URL`):**
   - Xây dựng lớp giao vận nhẹ `RespPubSubConnection` sử dụng trực tiếp `node:net` (cho `redis://`) và `node:tls` (cho `rediss://`): hỗ trợ phân tích khung giao thức `RESP2/RESP3` (Bulk Strings, Arrays, Simple Strings, Integers, Errors), xác thực `AUTH [username] password`, chọn DB `SELECT n`, duy trì nhịp tim `PING` mỗi `25s`, đăng ký kênh `SUBSCRIBE kztek:realtime` trên socket nhận chuyên biệt và gửi `PUBLISH kztek:realtime <envelope>` trên socket phát chuyên biệt.
   - Thiết kế kèm constructor nhận `transportFactory?: () => IRedisWireTransport` để bộ Vitest kiểm thử đầy đủ kịch bản phát/nhận chéo giữa 2 node `Instance A → Redis Broker → Instance B`, tự kết nối lại khi đứt socket và khử lặp `originInstanceId` 100%.

3. **Giữ nguyên 100% chữ ký hàm `publish` và `subscribe` trong `src/lib/bus.ts`:**
   - Toàn bộ 6 tệp hiện đang gọi `publish(projectId, { type: "TASK_CHANGED", ... })` (kiểu đồng bộ fire-and-forget `void`) và `/api/board/stream/route.ts` gọi `subscribe(projectId, cb)` đều tiếp tục dùng đúng chữ ký cũ mà không phải sửa từng tệp: bên trong `src/lib/bus.ts` ủy quyền thẳng sang singleton `getRealtimeBus()`.

---

### 4.3. Hàng Đợi Bền Vững `src/lib/durable-queue.ts` (`TransactionalOutbox` + `DigestCoalescer 180s` — `BR-08`, `EC-09`)

Để giải quyết triệt để hai điểm yếu kiến trúc của `NotificationQueue` trên RAM (`mất sạch thông báo khi redeploy container` và `bắn 50 email/Zalo rời rạc khi cập nhật liên tiếp trên cùng 1 Task`), hệ thống bổ sung tầng `IDurableJobQueue` neo trực tiếp vào bảng `TransactionalOutbox`:

```ts
// File: src/lib/durable-queue.ts
import type { Prisma } from "@/generated/prisma/client";

export type OutboxTxClient = Prisma.TransactionClient;

export interface EnqueueOutboxOptions {
  topic: "NOTIFICATION_DISPATCH" | "DIGEST_FLUSH" | "WEBHOOK_OUTBOUND";
  aggregateType: "TASK" | "TICKET" | "COMMENT" | "PROJECT";
  aggregateId: string;
  payload: Record<string, unknown>;
  coalesceKey?: string | null;   // Khóa gom bão (VD: `digest:${recipientKey}:${taskId}:${eventKind}`)
  coalesceWindowSec?: number;    // Mặc định 180 giây (3 phút) theo EC-09
  maxAttempts?: number;          // Mặc định 5 lần
  runAfter?: Date;
}

export interface IDurableJobQueue {
  enqueueInTransaction(tx: OutboxTxClient, item: EnqueueOutboxOptions): Promise<{ id: string; coalesced: boolean }>;
  enqueue(item: EnqueueOutboxOptions): Promise<{ id: string; coalesced: boolean }>;
  pollAndProcessBatch(batchSize?: number): Promise<{ processed: number; failed: number; deadLettered: number }>;
  startWorker(intervalMs?: number): void;
  stopWorker(): Promise<void>;
}
```

**Đặc tả 4 cơ chế cốt lõi của `PostgresOutboxQueue` & `DigestCoalescer`:**

1. **Ghi Nguyên Tử Cùng Giao Dịch CSDL (`Atomic Transactional Enqueue`):**
   - Khi tạo/sửa `Task`, thêm `Comment` hoặc tạo `Ticket`, nghiệp vụ có thể gọi `durableQueue.enqueueInTransaction(tx, ...)` ngay bên trong khối `prisma.$transaction` để bản ghi `TransactionalOutbox` được commit hoặc rollback đồng thời `100%` với dữ liệu gốc.
   - Với các hàm tiện ích cũ trong `src/lib/notifications.ts` (`notifyTaskAssigned`, `notifyTaskStatusChanged`, `notifyTaskComment`, `notifyTaskMention`, `sendNotification`), cập nhật cầu nối để ghi bền vững vào `TransactionalOutbox` trước rồi đánh thức worker xử lý ngay (`wakeWorker()`), đảm bảo phản hồi HTTP vẫn `< 5ms` nhưng nếu container tắt đột ngột lúc SMTP đang nghẽn thì khi bật lại thông báo vẫn được gửi đủ `100%`.

2. **Bộ Gom Chống Bão Thông Báo Cửa Sổ `180 Giây` (`DigestCoalescer` — `EC-09` & `BR-08`):**
   - Định nghĩa khóa gom chuẩn:
     - Bình luận / đổi trạng thái dồn dập trên cùng 1 Task: `coalesceKey = "task-burst:${projectId}:${taskId}:${job.type}"`.
     - Thao tác sửa hàng loạt (`batchOperationId` / `Bulk Edit`): `coalesceKey = "bulk:${actorId}:${projectId}:${batchId}"`.
   - **Logic gom ngay trong PostgreSQL:** Khi `enqueue` một sự kiện có `coalesceKey`:
     - Tìm bản ghi `TransactionalOutbox` đang ở trạng thái `status = 'PENDING'` có cùng `coalesceKey` và `createdAt >= now() - interval '180 seconds'`.
     - **Sự kiện đầu tiên trong cửa sổ (Chưa có bản ghi chờ):** Nếu là sự kiện đơn lẻ cần phản hồi nhanh (`TASK_ASSIGNED`), đặt `nextRunAt = now()` để gửi ngay lập tức, đồng thời mở khóa chắn nhịp cho các sự kiện lặp tiếp theo; nếu là sự kiện dễ gây bão (`TASK_COMMENT` liên tiếp hoặc `batchOperationId` có cờ `coalesceDelay = true` hoặc phát hiện vừa có thông báo cùng khóa đã gửi trong vòng `180s` gần nhất), đặt `nextRunAt = now() + 180s` và khởi tạo mảng `payload.events = [event1]`.
     - **Các sự kiện thứ `2..N` rơi vào trong cửa sổ `180 giây`:** Thay vì đẻ thêm `N` dòng Outbox gây bắn `N` Email/Zalo rời rạc, câu lệnh cập nhật gộp nguyên tử sự kiện mới vào mảng `payload.events` (`coalescedCount + 1`) của bản ghi `PENDING` đang chờ (hoặc tạo 1 bản ghi gộp duy nhất trì hoãn tới mốc hết cửa sổ `180s`). Khi đến hạn `nextRunAt`, Worker xuất **đúng 01 thông báo tổng hợp** (VD: *"Có 6 cập nhật/bình luận mới trên công việc KZ-102 trong 3 phút qua"*).
     - **Chốt cứng hạn ngạch Zalo ZNS trả phí (`BR-08` / `KS-05`):** Kiểm tra thêm bảng `ZaloMessageLog` / bộ nhớ khóa hạn ngạch để đảm bảo tối đa `≤ 1 tin ZNS / 15 phút` cho cùng cặp `(userId, taskId)`.

3. **Worker Polling Khóa Hàng An Toàn Đa Container (`SELECT ... FOR UPDATE SKIP LOCKED`):**
   - Mỗi chu kỳ quét (mặc định `2.000ms` khi rỗi, hoặc chạy tức thì `setImmediate` khi có `wakeWorker()`), Worker chiếm quyền xử lý tối đa `batchSize = 20` bản ghi bằng truy vấn nguyên tử PostgreSQL 17 (tự động giải phóng cả các job bị treo `PROCESSING` quá `5 phút` do container cũ crash):
     ```sql
     WITH claimed AS (
       SELECT "id"
       FROM "TransactionalOutbox"
       WHERE (
         ("status" = 'PENDING' AND "nextRunAt" <= NOW())
         OR ("status" = 'PROCESSING' AND "lockedAt" < NOW() - INTERVAL '5 minutes')
       )
       ORDER BY "nextRunAt" ASC
       FOR UPDATE SKIP LOCKED
       LIMIT $1
     )
     UPDATE "TransactionalOutbox" o
     SET
       "status" = 'PROCESSING',
       "lockedAt" = NOW(),
       "lockedBy" = $2,
       "attempts" = o."attempts" + 1
     FROM claimed
     WHERE o."id" = claimed."id"
     RETURNING o.*;
     ```
   - Nhờ `FOR UPDATE SKIP LOCKED`, khi chạy `2..N` container `app` song song ở chế độ Cluster hoặc On-Premise, hai container **không bao giờ lấy trùng cùng một thông báo** và không bao giờ chờ khóa lẫn nhau!

4. **Lùi Mũ Thử Lại (`Exponential Backoff`) & Hàng Đợi Thư Chết (`Dead-Letter Queue`):**
   - Nếu gửi thành công: cập nhật `status = 'COMPLETED'`, `processedAt = NOW()`, `lastError = NULL`.
   - Nếu gặp ngoại lệ mạng/SMTP:
     - Nếu `attempts >= maxAttempts` (mặc định `5`): chuyển sang `status = 'DEAD_LETTER'`, ghi chi tiết `lastError` để Admin tra cứu và phát cảnh báo log mức `ERROR`.
     - Nếu `attempts < maxAttempts`: trả về `status = 'PENDING'`, tính thời điểm thử lại lùi mũ `backoffSeconds = [5, 30, 120, 600, 1800][attempts - 1]` (`5s → 30s → 2m → 10m → 30m`) cộng nhiễu `±10% jitter`, gán `nextRunAt = NOW() + backoffSeconds`.

---

### 4.4. Động Cơ Tìm Kiếm Tiếng Việt Không Dấu `GET /api/search` (`unaccent + tsvector + pg_trgm`, `P95 ≤ 15ms`)

Endpoint `src/app/api/search/route.ts` cung cấp năng lực tìm kiếm hợp nhất tức thì cho `Command Palette (Ctrl+K)` trên Web/Desktop và thanh tìm kiếm trên Mobile:

1. **Hợp đồng Truy vấn & Rào chắn An ninh Chống Lộ Dữ liệu Chéo Dự án (`OWASP A01 / EC-05`):**
   - Bọc bắt buộc bởi `withApiAuth`.
   - Tham số đầu vào (`VietnameseSearchQuerySchema`):
     - `q`: chuỗi từ khóa `1..120` ký tự (tự động cắt khoảng trắng thừa; nếu `< 1` ký tự trả ngay `{ hits: [], tookMs: 0 }`).
     - `projectId` *(tùy chọn)*: lọc hẹp trong 1 dự án (hoặc danh sách `projects=id1,id2`).
     - `types` *(tùy chọn)*: `"TASK" | "TICKET" | "ALL"` (mặc định `"ALL"`).
     - `includeCancelled` *(tùy chọn)*: `"true" | "false"` (mặc định `"false"` — ẩn công việc đã hủy để kết quả sạch gọn, trừ khi người dùng bật tìm lưu trữ).
     - `limit` *(tùy chọn)*: `1..50` (mặc định `20`).
   - **Tiền lọc Quyền Dự Án Bắt Buộc (`Mandatory Pre-Filter`):**
     - Gọi `resolveBoardProjects(user, projectId ? [projectId] : "ALL")` (với `ADMIN` không truyền `projectId`, nếu truyền cờ `scope=system` thì cho phép tra cứu toàn hệ thống, mặc định tra cứu các dự án đang tham gia hoặc dự án được chỉ định hợp lệ).
     - Nếu `accessibleProjectIds.length === 0`, lập tức trả về `{ hits: [], total: 0, tookMs: 0 }` mà **tuyệt đối không chạy câu lệnh tìm kiếm toàn bảng**.
     - Với tài khoản `VIEWER` dự án, tuyệt đối không trả về trường `internalNotes` của `CustomerTicket` (`BR-16`, `EC-05`).

2. **Chiến lược Truy vấn Kết hợp `FTS Vector + Trigram + Mã Công Việc` (`< 15ms` trên `100.000` dòng):**
   - Chuẩn hóa từ khóa ở phía SQL bằng chính hàm `public.kz_immutable_unaccent($q)` để khớp `100%` với biểu thức của chỉ mục `idx_task_fts_vi_gin` và `idx_task_title_unaccent_trgm_gin` (PostgreSQL 17 sẽ chọn `Bitmap Index Scan` thay vì `Seq Scan`!):
   - Hỗ trợ **3 chế độ khớp thông minh trong 1 câu truy vấn tham số hóa (`$queryRaw` an toàn `100%` trước SQL Injection)**:
     - **Khớp chính xác Mã việc (`Exact Code Match`, VD: `"KZ-105"` hoặc `"105"`):** Điểm ưu tiên tuyệt đối `score = 100.0`.
     - **Khớp Từ khóa Tiền tố Không Dấu (`Prefix FTS Match`, VD: `"lap dat bar"` khớp `"Lắp đặt Barrier hầm B2"`):** Tách các từ đã khử dấu sạch ký tự đặc biệt thành biểu thức `to_tsquery('simple', 'lap:* & dat:* & bar:*')` đánh vào `idx_task_fts_vi_gin`, tính điểm `ts_rank_cd(doc_vector, prefix_tsquery) * 10`.
     - **Khớp Mờ Trigram (`Fuzzy Trigram Match`, VD: gõ nhầm nhẹ `"barie"` hoặc từ con):** Sử dụng toán tử `%` (`lower(public.kz_immutable_unaccent("title")) % lower(public.kz_immutable_unaccent($q))`) đánh vào `idx_task_title_unaccent_trgm_gin` cộng điểm `similarity(...) * 3`.

```sql
-- Truy vấn chuẩn hóa tham số an toàn trên PostgreSQL 17 (P95 <= 5..12ms ở 100k bản ghi)
WITH norm AS (
  SELECT
    pg_catalog.lower(public.kz_immutable_unaccent($1::text)) AS q_clean,
    $2::tsquery AS q_tsquery
)
SELECT
  t."id",
  t."projectId",
  p."key" AS "projectKey",
  t."number",
  (p."key" || '-' || t."number"::text) AS "code",
  t."title",
  t."type",
  t."status",
  t."priority",
  t."hierarchyLevel",
  t."assigneeId",
  (
    CASE WHEN pg_catalog.lower(p."key" || '-' || t."number"::text) = norm.q_clean THEN 100.0 ELSE 0.0 END
    + pg_catalog.ts_rank_cd(
        pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."title", ''))), 'A') ||
        pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."contactName", ''))), 'A') ||
        pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."description", ''))), 'B'),
        norm.q_tsquery
      ) * 10.0
    + public.similarity(pg_catalog.lower(public.kz_immutable_unaccent(COALESCE(t."title", ''))), norm.q_clean) * 3.0
  ) AS "score"
FROM "Task" t
JOIN "Project" p ON p."id" = t."projectId"
CROSS JOIN norm
WHERE
  t."projectId" = ANY($3::text[])
  AND ($4::boolean = true OR t."status" <> 'CANCELLED')
  AND (
    pg_catalog.lower(p."key" || '-' || t."number"::text) = norm.q_clean
    OR (
      pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."title", ''))), 'A') ||
      pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."contactName", ''))), 'A') ||
      pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."description", ''))), 'B')
    ) @@ norm.q_tsquery
    OR pg_catalog.lower(public.kz_immutable_unaccent(COALESCE(t."title", ''))) % norm.q_clean
  )
ORDER BY "score" DESC, t."updatedAt" DESC
LIMIT $5::int;
```

---

### 4.5. Trừu Tượng Hóa Lưu Trữ Tệp Đính Kèm `src/lib/storage-adapter.ts` (`IStorageAdapter`)

```ts
// File: src/lib/storage-adapter.ts

export interface PutObjectInput {
  key: string;             // Khóa chuẩn hóa tương đối (VD: "attachments/2026/12/uuid.png" hoặc "portal-quarantine/uuid.jpg")
  body: Buffer | Uint8Array;
  contentType: string;
  metadata?: Record<string, string>;
}

export interface StoredObjectResult {
  key: string;
  publicUrl: string;       // URL phục vụ client (VD: "/uploads/..." cho Local hoặc URL cổng/CDN cho S3)
  size: number;
  etag?: string;
}

export interface PresignedUrlOptions {
  key: string;
  method: "GET" | "PUT";
  expiresInSeconds?: number; // Mặc định 900s (15 phút), tối đa 3600s
  contentType?: string;
}

export interface IStorageAdapter {
  readonly driver: "local" | "s3";
  putObject(input: PutObjectInput): Promise<StoredObjectResult>;
  getObject(key: string): Promise<{ body: Buffer; contentType: string } | null>;
  deleteObject(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
  getSignedUrl(options: PresignedUrlOptions): Promise<string>;
}
```

**Đặc tả chi tiết 2 trình điều khiển lưu trữ:**

1. **`LocalFsStorageAdapter` (Mặc định khi `STORAGE_DRIVER=local` hoặc không đặt biến):**
   - Gốc lưu trữ mặc định: `path.resolve(process.cwd(), "public", "uploads")` (tương thích `100%` với volume Docker `uploads-data:/app/public/uploads` và cấu hình Nginx cô lập `/uploads/` đã nghiệm thu ở `Gate G0`).
   - **Chống Path Traversal tuyệt đối (`OWASP A01`):** Hàm `resolveSafeKeyPath(key)` loại bỏ dấu gạch chéo đầu, từ chối cứng mọi khóa chứa `..`, ký tự null `\0` hoặc dấu phân cách ổ đĩa `:`, sau đó kiểm tra `resolvedPath.startsWith(rootDir + path.sep)` trước khi đọc/ghi/xóa.
   - `getSignedUrl` ở chế độ Local trả về đường dẫn nội bộ `/uploads/<safeKey>` (hoặc đường dẫn kèm chữ ký HMAC-SHA256 ngắn hạn nếu yêu cầu tải trực tiếp).

2. **`S3MinioStorageAdapter` (Kích hoạt khi `STORAGE_DRIVER=s3` kèm `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION="us-east-1"`, `S3_FORCE_PATH_STYLE="true"`):**
   - **Không kéo SDK ngoài:** Triển khai bộ ký chuẩn **AWS Signature Version 4 (`AWS4-HMAC-SHA256`)** thuần `node:crypto` (`createHmac`, `createHash`) trong ~140 dòng mã sạch, sắc nét:
     - Chuẩn hóa đường dẫn URI theo RFC 3986 (`encodeRfc3986`), hỗ trợ cả `Path-Style` (`http://minio:9000/kztek-uploads/<key>` — chuẩn mặc định của MinIO On-Premise) lẫn `Virtual-Hosted-Style` (`https://<bucket>.s3.<region>.amazonaws.com/<key>`).
     - **Ký Header (`Authorization: AWS4-HMAC-SHA256 Credential=...`)** cho `putObject` (`PUT`), `getObject` (`GET`), `deleteObject` (`DELETE`) và `exists` (`HEAD`) gọi qua `fetch` gốc của Node 20 kèm `AbortSignal.timeout(30_000)`.
     - **Ký Query String (`getSignedUrl` — Presigned URL):** Tạo chuỗi tham số chuẩn `X-Amz-Algorithm=AWS4-HMAC-SHA256`, `X-Amz-Credential`, `X-Amz-Date`, `X-Amz-Expires`, `X-Amz-SignedHeaders=host` và `X-Amz-Signature` với `UNSIGNED-PAYLOAD`, sẵn sàng phục vụ tải lên/tải xuống trực tiếp tệp lớn ở `Wave 2` mà không làm nghẽn băng thông Node.js.
   - Tích hợp mượt vào `src/app/api/upload/route.ts` và `src/app/api/upload/public/route.ts` thông qua hàm nhà máy `getStorageAdapter()` trong khi vẫn giữ nguyên 100% bộ lọc `FORBIDDEN_EXTENSIONS` + kiểm định `Magic Bytes` + chặn `/JavaScript` trong PDF của `Wave 0`.

---

## 5. Mô Hình Đe Dọa Bảo Mật OWASP Top 10 & STRIDE (Chuẩn Bị Cho Cổng Kiểm Toán Bước 3.1)

| Nhóm Đe Dọa STRIDE / OWASP | Kịch Bản Tấn Công Tiềm Ẩn Trên Lõi `PLAN-02` | Biện Pháp Phòng Vệ Cứng Trong Thiết Kế Kỹ Thuật |
|---|---|---|
| **S — Spoofing & B — Broken Access Control (`OWASP A01`)** | 1. Người dùng gửi `GET /api/search?q=hop+dong` hoặc `GET /api/sync/delta?projectId=proj-vip` để dò dữ liệu dự án không phải thành viên. — 2. Gắn `parentId` hoặc `blockerTaskId` trỏ sang `Task` của một dự án khác (Cross-Project IDOR). — 3. Route mới quên bọc `withApiAuth`. | 1. Mọi truy vấn `/api/search` và `/api/sync/delta` đều gọi `resolveBoardProjects(user, ...)` lấy tập `accessibleProjectIds` phía server rồi ép cứng `WHERE "projectId" = ANY($accessibleProjectIds)`. — 2. Khi ghi `parentId` hoặc `TaskDependency`, xác minh cả 2 đầu việc có cùng `projectId` ngay trong `$transaction`. — 3. Đủ 5/5 route mới bọc `withApiAuth`; cập nhật `api-auth-coverage.test.ts` lên `70/70` routes. |
| **T — Tampering (`OWASP A04` — Data Integrity)** | 1. Hai thiết bị ghi đè mất dữ liệu của nhau (`Lost Update`). — 2. Nhân sự `MEMBER` tự ý đánh dấu `DONE` đầu việc đang có `isBlocked = true`. — 3. Thao túng `search_path` trên hàm `IMMUTABLE` dùng trong chỉ mục `GIN`. | 1. Khóa lạc quan cấp trường `version` + `fieldUpdatedMap` trả `409 FIELD_CONFLICT` khi đụng cùng trường. — 2. `executeTaskPatch` chặn `MEMBER` đóng việc đang bị chặn (`422 TASK_BLOCKED`, chỉ `ADMIN/OWNER` được phép override có ghi `Activity`). — 3. Hàm `public.kz_immutable_unaccent` định danh đầy đủ `pg_catalog.translate` và `public.unaccent('public.unaccent'::pg_catalog.regdictionary, ...)`. |
| **I — Information Disclosure (`OWASP A03` — SQL Injection)** | Truyền ký tự đặc biệt `'` • `&` • `!` • `:*` • `\` vào `GET /api/search?q=...` làm lỗi cú pháp `to_tsquery` hoặc tiêm mã SQL vào câu lệnh `$queryRaw`. | Toàn bộ từ khóa người dùng đi qua hàm tiền xử lý `buildSafePrefixTsQuery(q)` (chỉ trích xuất các từ chữ-số sau khi bỏ dấu để ghép `word:*`, không bao giờ nối chuỗi SQL thô) và truyền `100%` qua biến ràng buộc tham số `$1, $2, $3` của Prisma. |
| **D — Denial of Service (`OWASP A05` — Algorithmic & Notification DoS)** | 1. Tạo chu trình phụ thuộc vòng tròn `A → B → C → A` hoặc lồng cây sâu vô hạn gây treo CPU (`Infinite Loop`) khi tính `Rollup` / `Critical Path`. — 2. Sửa hàng loạt hoặc bình luận liên tiếp gây bão hàng trăm Email/Zalo ZNS. — 3. Ký tự `..` trong khóa lưu trữ làm ghi đè tệp hệ thống. | 1. Chặn cứng chu trình bằng `Directed DFS < 15ms` + ràng buộc SQL `CHECK ("hierarchyLevel" BETWEEN 1 AND 3)` & `CHECK ("blockerTaskId" <> "blockedTaskId")`. — 2. `DigestCoalescer 180s` gộp sự kiện trùng khóa ngay trong `TransactionalOutbox` + trần Zalo ZNS `15 phút`. — 3. Kiểm tra đường dẫn chuẩn hóa `startsWith(rootDir)` trên `LocalFsStorageAdapter`. |
| **E — Elevation of Privilege (`VIEWER` Role Bypass)** | Tài khoản `VIEWER` gọi `POST/DELETE .../dependencies` để phá vỡ đường găng dự án hoặc đọc được `internalNotes` của Ticket qua kết quả tìm kiếm `/api/search`. | Chặn cứng `VIEWER` (`403 FORBIDDEN_VIEWER`) trên toàn bộ API ghi `dependencies` / `tasks`; loại bỏ hoàn toàn cột `internalNotes` khỏi mệnh đề `SELECT` và biểu thức chỉ mục `idx_ticket_fts_vi_gin` khi người gọi không có quyền nội bộ. |

---

## 6. Phân Rã Công Việc Phase 2, Cô Lập Ranh Giới Tệp & Ma Trận Kiểm Thử `Vitest`

Để tuân thủ tuyệt đối quy trình **Session Isolation (`Rule R10`)** và triệt tiêu lỗi khóa `query_engine-windows.dll.node` trên Windows, hai bước thực thi của `senior-developer` chạy nối tiếp tuần tự (`Bước 2.1 → Bước 2.2`) với ranh giới tệp và tiêu chí kiểm thử rõ ràng như sau:

| Bước Thực Thi | Tác Tử Phụ Trách & Effort Dự Kiến | Danh Sách Tệp Tạo Mới / Cập Nhật Thuộc Phạm Vi Bước | Bộ Kiểm Thử Tự Động `Vitest` Bắt Buộc Xanh `100%` Trước Khi Đóng Bước |
|---|---|---|---|
| **Bước 2.1** (`A1-FEAT-03` + Unified PG17 Schema) | `senior-developer` *(Nền móng dữ liệu & thuật toán đồ thị)* | • `prisma/schema.prisma` + `prisma/migrations/20261204000000_plan02_wbs_dag_outbox_fts/migration.sql` + `src/generated/prisma/*` — • `src/lib/pg17-bootstrap.ts` & tích hợp vào `prisma/seed.ts` — • `src/lib/dag-cycle-checker.ts` • `src/lib/task-rollup.ts` • `src/lib/field-merge.ts` • `src/lib/cursor-pagination.ts` — • Cập nhật `src/lib/task-activity.ts`, `src/app/api/projects/[projectId]/tasks/route.ts`, `src/app/api/projects/[projectId]/tasks/[taskId]/route.ts`, `src/app/api/tasks/[taskId]/route.ts`, `src/app/api/projects/[projectId]/tasks/[taskId]/subtasks/**`, `src/app/api/board/route.ts` — • Tạo mới `src/app/api/projects/[projectId]/tasks/[taskId]/dependencies/route.ts`, `src/app/api/projects/[projectId]/critical-path/route.ts`, `src/app/api/sync/delta/route.ts` — • Cập nhật số lượng route trong `tests/unit/api-auth-coverage.test.ts` (`65 → 68` ở Bước 2.1). | 1. **`tests/unit/dag-and-rollup.test.ts`:** Kiểm thử chặn chu trình trực tiếp `A → A`, chu trình 2 đỉnh `A ↔ B`, chu trình bắc cầu 4 đỉnh `KZ-10 → KZ-12 → KZ-15 → KZ-10` (`422`), hiệu năng DFS trên đồ thị lớn `5.000` đỉnh / `10.000` cạnh đạt **`< 15ms`**, tính `Critical Path` (`ES/EF/LS/LF/totalFloat === 0`), cờ `isBlocked`, và cuộn tiến độ 4 tầng **loại trừ hoàn toàn `CANCELLED`** (`BR-01..03`). — 2. **`tests/unit/field-merge-and-delta.test.ts`:** Kiểm thử `Auto-Merge 200 OK` khi 2 người sửa 2 trường khác nhau, trả `409 FIELD_CONFLICT` khi sửa đụng cùng 1 trường, mã hóa/giải mã `cursor` và tương thích ngược `GET /api/board` khi không truyền `cursor`. |
| **Bước 2.2** (`A1-FEAT-02` + `CODE-GRAPH` v2.6) | `senior-developer` *(Hạ tầng kép, OpenAPI 3.1, FTS & Storage)* | • `src/contracts/{common,task-wbs,dependency,sync-merge,search-outbox,openapi-generator,index}.ts` — • `src/app/api/openapi/route.ts` + `public/openapi.json` + script `scripts/generate-openapi.ts` (`package.json`) — • `src/lib/realtime-bus.ts` + nâng cấp cầu nối `src/lib/bus.ts` — • `src/lib/durable-queue.ts` + tích hợp vào `src/lib/notifications.ts` & `src/lib/notification-queue.ts` — • `src/app/api/search/route.ts` — • `src/lib/storage-adapter.ts` + tích hợp vào `src/app/api/upload/route.ts` & `src/app/api/upload/public/route.ts` — • Cập nhật `tests/unit/api-auth-coverage.test.ts` (`68 → 70` routes: `61` protected + `9` public) — • Cập nhật `code-graph/CODE-GRAPH.md` v2.6 (+ `.docx`, `.pdf` theo Rule R1 & R3). | 1. **`tests/unit/openapi-contracts.test.ts`:** Xác nhận `openapi: "3.1.0"`, khớp tuyệt đối với `public/openapi.json` và kiểm định hợp lệ toàn bộ Zod schemas. — 2. **`tests/unit/dualmode-bus-and-outbox.test.ts`:** Kiểm thử `PostgresListenNotifyBus` & `RedisPubSubBus` (chống lặp `originInstanceId`, truyền sự kiện liên instance), `DigestCoalescer 180s` gom bão thông báo cùng khóa thành 1 bản tin, lùi mũ `Exponential Backoff` và chuyển `DEAD_LETTER` sau `maxAttempts`. — 3. **`tests/unit/fts-and-storage.test.ts`:** Kiểm thử xây dựng truy vấn FTS tiếng Việt không dấu an toàn, cô lập quyền dự án trên `/api/search`, chống Path Traversal trên `LocalFsStorageAdapter` và chữ ký chuẩn AWS Signature V4 (`Authorization` header + `Presigned URL` vector chuẩn) trên `S3MinioStorageAdapter`. |

---

## 7. Danh Mục Kiểm Tra Chốt Thiết Kế Của Tech Lead (Pre-Coding Gate Checklist)

- [x] Đã đọc `code-graph/CODE-GRAPH.md` v2.5.2, `_workspace/CONTEXT-HINTS.md` và mã nguồn thực tế trước khi thiết kế (Rule R2 & R15.1).
- [x] Đã kiểm chứng trực tiếp trên PostgreSQL 17.11 (`WorkingManager`) xác nhận `ltree (1.3)`, `unaccent (1.1)`, `pg_trgm (1.6)` đều khả dụng, có `trusted = true`, hỗ trợ `''::ltree` và hàm `public.kz_immutable_unaccent` chạy mượt trong chỉ mục `GIN`.
- [x] Thiết kế Prisma 7 giữ `hierarchyPath String @default("")` không dùng `Unsupported` thiếu default — bảo toàn `100%` kiểu `prisma.task.create` / `update` cho toàn bộ 65 routes hiện hữu.
- [x] Đảm bảo tương thích ngược `100%` trên `GET /api/board`, `GET /api/projects/[projectId]/tasks`, `PATCH` Task, `src/lib/bus.ts` và `src/lib/notifications.ts`.
- [x] Tuân thủ nghiêm ngặt quy chuẩn tài liệu KZTEK (Rule R1, R15, GOTCHAS G023, G024): 2 sơ đồ kiến trúc `.png` `300 DPI` kích thước `5.60" × 4.25"` (`≤ 5.8" × 5.5"`), không dùng thẻ ngắt dòng HTML hoặc gạch đứng thoát chuỗi trong bảng Markdown, không dùng ký hiệu LaTeX thô.
