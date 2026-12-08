-- Wave 2 Unified PostgreSQL 17 Migration (PLAN-06 + PLAN-07 + PLAN-08)
-- 100% additive & idempotent (Zero Data Loss, preserves 108 existing tasks)

-- ============================================================================
-- 1. CREATE 14 NEW WAVE 2 TABLES (ORDERED BY FOREIGN KEYS)
-- ============================================================================

CREATE TABLE IF NOT EXISTS "WorkflowTemplate" (
  "id" TEXT NOT NULL,
  "projectId" TEXT,
  "key" VARCHAR(64) NOT NULL,
  "name" VARCHAR(120) NOT NULL,
  "industry" VARCHAR(64) NOT NULL,
  "description" TEXT,
  "isSystem" BOOLEAN NOT NULL DEFAULT false,
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WorkflowTemplate_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "WorkflowStatus" (
  "id" TEXT NOT NULL,
  "templateId" TEXT NOT NULL,
  "key" VARCHAR(64) NOT NULL,
  "name" VARCHAR(120) NOT NULL,
  "color" VARCHAR(32) NOT NULL DEFAULT '#6366f1',
  "statusCategory" VARCHAR(24) NOT NULL,
  "position" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "isArchived" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "WorkflowStatus_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "TimesheetApproval" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "projectId" TEXT,
  "weekStartDate" DATE NOT NULL,
  "totalMinutes" INTEGER NOT NULL DEFAULT 0,
  "billableMinutes" INTEGER NOT NULL DEFAULT 0,
  "costRateSnapshot" DOUBLE PRECISION,
  "status" VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
  "isLocked" BOOLEAN NOT NULL DEFAULT false,
  "approvedById" TEXT,
  "approvedAt" TIMESTAMP(3),
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TimesheetApproval_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "TimeLog" (
  "id" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "taskId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "startedAt" TIMESTAMP(3) NOT NULL,
  "endedAt" TIMESTAMP(3),
  "durationSec" INTEGER NOT NULL DEFAULT 0,
  "note" TEXT,
  "source" VARCHAR(32) NOT NULL DEFAULT 'WEB',
  "isBillable" BOOLEAN NOT NULL DEFAULT true,
  "costRateSnapshot" DOUBLE PRECISION,
  "timesheetApprovalId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TimeLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ProjectDoc" (
  "id" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "parentDocId" TEXT,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "contentMarkdown" TEXT NOT NULL DEFAULT '',
  "isSop" BOOLEAN NOT NULL DEFAULT false,
  "isPublicKb" BOOLEAN NOT NULL DEFAULT false,
  "isArchived" BOOLEAN NOT NULL DEFAULT false,
  "version" INTEGER NOT NULL DEFAULT 1,
  "createdById" TEXT NOT NULL,
  "updatedById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProjectDoc_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ProjectDocRevision" (
  "id" TEXT NOT NULL,
  "docId" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "contentMarkdown" TEXT NOT NULL,
  "changeSummary" TEXT,
  "editedById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProjectDocRevision_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "DocTaskLink" (
  "id" TEXT NOT NULL,
  "docId" TEXT NOT NULL,
  "taskId" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "anchorKey" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DocTaskLink_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "RecurringRule" (
  "id" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "type" TEXT NOT NULL DEFAULT 'TASK',
  "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
  "assigneeId" TEXT,
  "cronExpr" VARCHAR(64) NOT NULL,
  "timezone" VARCHAR(40) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  "skipVnHolidays" BOOLEAN NOT NULL DEFAULT true,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "lastRunAt" TIMESTAMP(3),
  "nextRunAt" TIMESTAMP(3) NOT NULL,
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RecurringRule_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CustomFieldDefinition" (
  "id" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "key" VARCHAR(64) NOT NULL,
  "label" VARCHAR(120) NOT NULL,
  "fieldType" VARCHAR(24) NOT NULL,
  "optionsJson" JSONB,
  "isRequired" BOOLEAN NOT NULL DEFAULT false,
  "isArchived" BOOLEAN NOT NULL DEFAULT false,
  "position" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CustomFieldDefinition_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "WorkingCalendar" (
  "id" TEXT NOT NULL,
  "name" VARCHAR(120) NOT NULL,
  "projectId" TEXT,
  "timezone" VARCHAR(40) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  "workDaysJson" JSONB NOT NULL DEFAULT '[1,2,3,4,5]'::jsonb,
  "shiftsJson" JSONB NOT NULL DEFAULT '[{"start":"08:00","end":"12:00"},{"start":"13:30","end":"17:30"}]'::jsonb,
  "holidaysJson" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "slaTargetsJson" JSONB NOT NULL DEFAULT '{"URGENT":{"firstResponseMin":120,"resolutionMin":480},"HIGH":{"firstResponseMin":240,"resolutionMin":1440},"MEDIUM":{"firstResponseMin":480,"resolutionMin":2880},"LOW":{"firstResponseMin":1440,"resolutionMin":4320}}'::jsonb,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WorkingCalendar_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "UploadSession" (
  "id" TEXT NOT NULL,
  "idempotencyKey" VARCHAR(128) NOT NULL,
  "userId" TEXT,
  "projectId" TEXT,
  "taskId" TEXT,
  "ticketId" TEXT,
  "fileName" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "totalSizeBytes" INTEGER NOT NULL,
  "chunkSizeBytes" INTEGER NOT NULL DEFAULT 1048576,
  "totalChunks" INTEGER NOT NULL,
  "receivedChunksJson" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "status" VARCHAR(24) NOT NULL DEFAULT 'UPLOADING',
  "finalAttachmentId" TEXT,
  "metadataJson" JSONB,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UploadSession_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "B2bOrganization" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "domain" TEXT,
  "contactEmail" TEXT NOT NULL,
  "contactPhone" TEXT,
  "portalApiKeyHash" VARCHAR(64) NOT NULL,
  "slaTier" VARCHAR(24) NOT NULL DEFAULT 'STANDARD',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "B2bOrganization_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "TicketCsatReview" (
  "id" TEXT NOT NULL,
  "ticketId" TEXT NOT NULL,
  "rating" INTEGER NOT NULL,
  "comment" TEXT,
  "customerName" TEXT,
  "autoReopened" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TicketCsatReview_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chk_ticket_csat_rating_range" CHECK ("rating" >= 1 AND "rating" <= 5)
);

CREATE TABLE IF NOT EXISTS "PublicKbArticle" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "category" VARCHAR(64) NOT NULL,
  "title" TEXT NOT NULL,
  "summary" TEXT,
  "contentMarkdown" TEXT NOT NULL,
  "tagsJson" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "viewCount" INTEGER NOT NULL DEFAULT 0,
  "helpfulCount" INTEGER NOT NULL DEFAULT 0,
  "isPublished" BOOLEAN NOT NULL DEFAULT true,
  "authorId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PublicKbArticle_pkey" PRIMARY KEY ("id")
);

-- ============================================================================
-- 2. EXTEND EXISTING TABLES (100% NULLABLE / DEFAULT)
-- ============================================================================

ALTER TABLE "Project"
  ADD COLUMN IF NOT EXISTS "workflowTemplateId" TEXT;

ALTER TABLE "Task"
  ADD COLUMN IF NOT EXISTS "baselineStartAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "baselineDueAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "customFields" JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS "workflowStatusId" TEXT;

ALTER TABLE "CustomerTicket"
  ADD COLUMN IF NOT EXISTS "slaFirstResponseDueAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "slaResolutionDueAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "slaFirstRespondedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "slaPausedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "slaAccumulatedPauseSec" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "slaWarningSentAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "slaBreachSentAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "acceptancePdfUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "acceptanceSignedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "csatRating" INTEGER,
  ADD COLUMN IF NOT EXISTS "csatComment" TEXT,
  ADD COLUMN IF NOT EXISTS "b2bOrgId" TEXT,
  ADD COLUMN IF NOT EXISTS "magicTokenHash" VARCHAR(64);

-- ============================================================================
-- 3. UNIQUE & STANDARD INDEXES
-- ============================================================================

CREATE UNIQUE INDEX IF NOT EXISTS "WorkflowTemplate_key_key" ON "WorkflowTemplate"("key");
CREATE INDEX IF NOT EXISTS "WorkflowTemplate_projectId_idx" ON "WorkflowTemplate"("projectId");
CREATE INDEX IF NOT EXISTS "WorkflowTemplate_industry_idx" ON "WorkflowTemplate"("industry");

CREATE UNIQUE INDEX IF NOT EXISTS "WorkflowStatus_templateId_key_key" ON "WorkflowStatus"("templateId", "key");
CREATE INDEX IF NOT EXISTS "WorkflowStatus_templateId_position_idx" ON "WorkflowStatus"("templateId", "position");

CREATE UNIQUE INDEX IF NOT EXISTS "TimesheetApproval_userId_weekStartDate_key" ON "TimesheetApproval"("userId", "weekStartDate");
CREATE INDEX IF NOT EXISTS "TimesheetApproval_projectId_weekStartDate_idx" ON "TimesheetApproval"("projectId", "weekStartDate");
CREATE INDEX IF NOT EXISTS "TimesheetApproval_status_idx" ON "TimesheetApproval"("status");

CREATE INDEX IF NOT EXISTS "TimeLog_userId_startedAt_idx" ON "TimeLog"("userId", "startedAt");
CREATE INDEX IF NOT EXISTS "TimeLog_projectId_startedAt_idx" ON "TimeLog"("projectId", "startedAt");
CREATE INDEX IF NOT EXISTS "TimeLog_taskId_idx" ON "TimeLog"("taskId");
CREATE INDEX IF NOT EXISTS "TimeLog_timesheetApprovalId_idx" ON "TimeLog"("timesheetApprovalId");

CREATE UNIQUE INDEX IF NOT EXISTS "ProjectDoc_projectId_slug_key" ON "ProjectDoc"("projectId", "slug");
CREATE INDEX IF NOT EXISTS "ProjectDoc_projectId_parentDocId_idx" ON "ProjectDoc"("projectId", "parentDocId");
CREATE INDEX IF NOT EXISTS "ProjectDoc_projectId_isSop_idx" ON "ProjectDoc"("projectId", "isSop");

CREATE INDEX IF NOT EXISTS "ProjectDocRevision_docId_version_idx" ON "ProjectDocRevision"("docId", "version");

CREATE UNIQUE INDEX IF NOT EXISTS "DocTaskLink_docId_taskId_key" ON "DocTaskLink"("docId", "taskId");
CREATE INDEX IF NOT EXISTS "DocTaskLink_taskId_idx" ON "DocTaskLink"("taskId");
CREATE INDEX IF NOT EXISTS "DocTaskLink_projectId_idx" ON "DocTaskLink"("projectId");

CREATE INDEX IF NOT EXISTS "RecurringRule_projectId_isActive_idx" ON "RecurringRule"("projectId", "isActive");
CREATE INDEX IF NOT EXISTS "RecurringRule_isActive_nextRunAt_idx" ON "RecurringRule"("isActive", "nextRunAt");

CREATE UNIQUE INDEX IF NOT EXISTS "CustomFieldDefinition_projectId_key_key" ON "CustomFieldDefinition"("projectId", "key");
CREATE INDEX IF NOT EXISTS "CustomFieldDefinition_projectId_isArchived_idx" ON "CustomFieldDefinition"("projectId", "isArchived");

CREATE INDEX IF NOT EXISTS "WorkingCalendar_projectId_idx" ON "WorkingCalendar"("projectId");

CREATE UNIQUE INDEX IF NOT EXISTS "UploadSession_idempotencyKey_key" ON "UploadSession"("idempotencyKey");
CREATE INDEX IF NOT EXISTS "UploadSession_status_expiresAt_idx" ON "UploadSession"("status", "expiresAt");
CREATE INDEX IF NOT EXISTS "UploadSession_userId_idx" ON "UploadSession"("userId");

CREATE UNIQUE INDEX IF NOT EXISTS "B2bOrganization_code_key" ON "B2bOrganization"("code");
CREATE UNIQUE INDEX IF NOT EXISTS "B2bOrganization_portalApiKeyHash_key" ON "B2bOrganization"("portalApiKeyHash");

CREATE UNIQUE INDEX IF NOT EXISTS "TicketCsatReview_ticketId_key" ON "TicketCsatReview"("ticketId");

CREATE UNIQUE INDEX IF NOT EXISTS "PublicKbArticle_slug_key" ON "PublicKbArticle"("slug");
CREATE INDEX IF NOT EXISTS "PublicKbArticle_category_isPublished_idx" ON "PublicKbArticle"("category", "isPublished");

CREATE INDEX IF NOT EXISTS "CustomerTicket_b2bOrgId_idx" ON "CustomerTicket"("b2bOrgId");

-- ============================================================================
-- 4. FOREIGN KEY CONSTRAINTS (IDEMPOTENT)
-- ============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Project_workflowTemplateId_fkey') THEN
    ALTER TABLE "Project" ADD CONSTRAINT "Project_workflowTemplateId_fkey"
      FOREIGN KEY ("workflowTemplateId") REFERENCES "WorkflowTemplate"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Task_workflowStatusId_fkey') THEN
    ALTER TABLE "Task" ADD CONSTRAINT "Task_workflowStatusId_fkey"
      FOREIGN KEY ("workflowStatusId") REFERENCES "WorkflowStatus"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomerTicket_b2bOrgId_fkey') THEN
    ALTER TABLE "CustomerTicket" ADD CONSTRAINT "CustomerTicket_b2bOrgId_fkey"
      FOREIGN KEY ("b2bOrgId") REFERENCES "B2bOrganization"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'WorkflowTemplate_projectId_fkey') THEN
    ALTER TABLE "WorkflowTemplate" ADD CONSTRAINT "WorkflowTemplate_projectId_fkey"
      FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'WorkflowStatus_templateId_fkey') THEN
    ALTER TABLE "WorkflowStatus" ADD CONSTRAINT "WorkflowStatus_templateId_fkey"
      FOREIGN KEY ("templateId") REFERENCES "WorkflowTemplate"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TimesheetApproval_userId_fkey') THEN
    ALTER TABLE "TimesheetApproval" ADD CONSTRAINT "TimesheetApproval_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TimesheetApproval_approvedById_fkey') THEN
    ALTER TABLE "TimesheetApproval" ADD CONSTRAINT "TimesheetApproval_approvedById_fkey"
      FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TimesheetApproval_projectId_fkey') THEN
    ALTER TABLE "TimesheetApproval" ADD CONSTRAINT "TimesheetApproval_projectId_fkey"
      FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TimeLog_projectId_fkey') THEN
    ALTER TABLE "TimeLog" ADD CONSTRAINT "TimeLog_projectId_fkey"
      FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TimeLog_taskId_fkey') THEN
    ALTER TABLE "TimeLog" ADD CONSTRAINT "TimeLog_taskId_fkey"
      FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TimeLog_userId_fkey') THEN
    ALTER TABLE "TimeLog" ADD CONSTRAINT "TimeLog_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TimeLog_timesheetApprovalId_fkey') THEN
    ALTER TABLE "TimeLog" ADD CONSTRAINT "TimeLog_timesheetApprovalId_fkey"
      FOREIGN KEY ("timesheetApprovalId") REFERENCES "TimesheetApproval"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProjectDoc_projectId_fkey') THEN
    ALTER TABLE "ProjectDoc" ADD CONSTRAINT "ProjectDoc_projectId_fkey"
      FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProjectDoc_parentDocId_fkey') THEN
    ALTER TABLE "ProjectDoc" ADD CONSTRAINT "ProjectDoc_parentDocId_fkey"
      FOREIGN KEY ("parentDocId") REFERENCES "ProjectDoc"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProjectDoc_createdById_fkey') THEN
    ALTER TABLE "ProjectDoc" ADD CONSTRAINT "ProjectDoc_createdById_fkey"
      FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProjectDoc_updatedById_fkey') THEN
    ALTER TABLE "ProjectDoc" ADD CONSTRAINT "ProjectDoc_updatedById_fkey"
      FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProjectDocRevision_docId_fkey') THEN
    ALTER TABLE "ProjectDocRevision" ADD CONSTRAINT "ProjectDocRevision_docId_fkey"
      FOREIGN KEY ("docId") REFERENCES "ProjectDoc"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProjectDocRevision_editedById_fkey') THEN
    ALTER TABLE "ProjectDocRevision" ADD CONSTRAINT "ProjectDocRevision_editedById_fkey"
      FOREIGN KEY ("editedById") REFERENCES "User"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DocTaskLink_docId_fkey') THEN
    ALTER TABLE "DocTaskLink" ADD CONSTRAINT "DocTaskLink_docId_fkey"
      FOREIGN KEY ("docId") REFERENCES "ProjectDoc"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DocTaskLink_taskId_fkey') THEN
    ALTER TABLE "DocTaskLink" ADD CONSTRAINT "DocTaskLink_taskId_fkey"
      FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DocTaskLink_projectId_fkey') THEN
    ALTER TABLE "DocTaskLink" ADD CONSTRAINT "DocTaskLink_projectId_fkey"
      FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RecurringRule_projectId_fkey') THEN
    ALTER TABLE "RecurringRule" ADD CONSTRAINT "RecurringRule_projectId_fkey"
      FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RecurringRule_assigneeId_fkey') THEN
    ALTER TABLE "RecurringRule" ADD CONSTRAINT "RecurringRule_assigneeId_fkey"
      FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RecurringRule_createdById_fkey') THEN
    ALTER TABLE "RecurringRule" ADD CONSTRAINT "RecurringRule_createdById_fkey"
      FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CustomFieldDefinition_projectId_fkey') THEN
    ALTER TABLE "CustomFieldDefinition" ADD CONSTRAINT "CustomFieldDefinition_projectId_fkey"
      FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'WorkingCalendar_projectId_fkey') THEN
    ALTER TABLE "WorkingCalendar" ADD CONSTRAINT "WorkingCalendar_projectId_fkey"
      FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'UploadSession_userId_fkey') THEN
    ALTER TABLE "UploadSession" ADD CONSTRAINT "UploadSession_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'UploadSession_projectId_fkey') THEN
    ALTER TABLE "UploadSession" ADD CONSTRAINT "UploadSession_projectId_fkey"
      FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'UploadSession_taskId_fkey') THEN
    ALTER TABLE "UploadSession" ADD CONSTRAINT "UploadSession_taskId_fkey"
      FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'UploadSession_ticketId_fkey') THEN
    ALTER TABLE "UploadSession" ADD CONSTRAINT "UploadSession_ticketId_fkey"
      FOREIGN KEY ("ticketId") REFERENCES "CustomerTicket"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TicketCsatReview_ticketId_fkey') THEN
    ALTER TABLE "TicketCsatReview" ADD CONSTRAINT "TicketCsatReview_ticketId_fkey"
      FOREIGN KEY ("ticketId") REFERENCES "CustomerTicket"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PublicKbArticle_authorId_fkey') THEN
    ALTER TABLE "PublicKbArticle" ADD CONSTRAINT "PublicKbArticle_authorId_fkey"
      FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
  END IF;
END $$;

-- ============================================================================
-- 5. PG17 SPECIALIZED PARTIAL & GIN INDEXES (BR-06, EC-12, SLA, PUBLIC KB)
-- ============================================================================

-- 1. BR-06: Single active TimeLog per user at DB engine level
CREATE UNIQUE INDEX IF NOT EXISTS "uq_timelog_single_active_per_user"
  ON "TimeLog" ("userId")
  WHERE "endedAt" IS NULL;

-- 2. EC-12: JSONB Custom Fields GIN index (jsonb_path_ops)
CREATE INDEX IF NOT EXISTS "idx_task_custom_fields_gin"
  ON "Task" USING GIN ("customFields" jsonb_path_ops);

-- 3. Active SLA lookup & Magic Tracking Token unique partial index
CREATE INDEX IF NOT EXISTS "idx_ticket_sla_active_due"
  ON "CustomerTicket" ("slaResolutionDueAt")
  WHERE "status" NOT IN ('RESOLVED', 'CLOSED', 'REJECTED') AND "slaPausedAt" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "uq_ticket_magic_token_hash"
  ON "CustomerTicket" ("magicTokenHash")
  WHERE "magicTokenHash" IS NOT NULL;

-- 4. Vietnamese unaccented trigram search on Public FAQ
CREATE INDEX IF NOT EXISTS "idx_public_kb_title_unaccent_trgm_gin"
  ON "PublicKbArticle" USING GIN (
    (pg_catalog.lower(public.kz_immutable_unaccent(COALESCE("title", '')))) public.gin_trgm_ops
  );
