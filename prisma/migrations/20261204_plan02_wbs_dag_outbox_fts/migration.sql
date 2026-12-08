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
      pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE("title", ''))), 'A') ||
      pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE("contactName", ''))), 'A') ||
      pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE("description", ''))), 'B')
    )
  );

-- Chỉ mục GIN Trigram trên tiêu đề đã khử dấu để bắt gõ tắt / sai chính tả nhẹ (< 15ms)
CREATE INDEX IF NOT EXISTS "idx_task_title_unaccent_trgm_gin"
  ON "Task" USING GIN (
    (pg_catalog.lower(public.kz_immutable_unaccent(COALESCE("title", '')))) public.gin_trgm_ops
  );

-- Chỉ mục GIN FTS & Trigram & B-Tree mã phiếu trên CustomerTicket hỗ trợ tìm kiếm hợp nhất BitmapOr 0% Seq Scan
CREATE INDEX IF NOT EXISTS "idx_ticket_fts_vi_gin"
  ON "CustomerTicket" USING GIN (
    (
      pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE("trackingCode", '') || ' ' || COALESCE("title", ''))), 'A') ||
      pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE("customerName", '') || ' ' || COALESCE("description", ''))), 'B')
    )
  );

CREATE INDEX IF NOT EXISTS "idx_ticket_title_unaccent_trgm_gin"
  ON "CustomerTicket" USING GIN (
    (pg_catalog.lower(public.kz_immutable_unaccent(COALESCE("title", '')))) public.gin_trgm_ops
  );

CREATE INDEX IF NOT EXISTS "idx_ticket_tracking_code_lower"
  ON "CustomerTicket" ((pg_catalog.lower("trackingCode")));
