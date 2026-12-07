-- Safe Transactional DOWN Migration for Wave 2 (1:1 symmetric rollback to 0.3.0-wave1-gate-g1)
BEGIN;

DROP INDEX IF EXISTS "idx_public_kb_title_unaccent_trgm_gin";
DROP INDEX IF EXISTS "uq_ticket_magic_token_hash";
DROP INDEX IF EXISTS "idx_ticket_sla_active_due";
DROP INDEX IF EXISTS "idx_task_custom_fields_gin";
DROP INDEX IF EXISTS "uq_timelog_single_active_per_user";

ALTER TABLE "CustomerTicket"
  DROP CONSTRAINT IF EXISTS "CustomerTicket_b2bOrgId_fkey",
  DROP COLUMN IF EXISTS "magicTokenHash",
  DROP COLUMN IF EXISTS "b2bOrgId",
  DROP COLUMN IF EXISTS "csatComment",
  DROP COLUMN IF EXISTS "csatRating",
  DROP COLUMN IF EXISTS "acceptanceSignedAt",
  DROP COLUMN IF EXISTS "acceptancePdfUrl",
  DROP COLUMN IF EXISTS "slaBreachSentAt",
  DROP COLUMN IF EXISTS "slaWarningSentAt",
  DROP COLUMN IF EXISTS "slaAccumulatedPauseSec",
  DROP COLUMN IF EXISTS "slaPausedAt",
  DROP COLUMN IF EXISTS "slaResolutionDueAt",
  DROP COLUMN IF EXISTS "slaFirstRespondedAt",
  DROP COLUMN IF EXISTS "slaFirstResponseDueAt";

ALTER TABLE "Task"
  DROP CONSTRAINT IF EXISTS "Task_workflowStatusId_fkey",
  DROP COLUMN IF EXISTS "workflowStatusId",
  DROP COLUMN IF EXISTS "customFields",
  DROP COLUMN IF EXISTS "baselineDueAt",
  DROP COLUMN IF EXISTS "baselineStartAt";

ALTER TABLE "Project"
  DROP CONSTRAINT IF EXISTS "Project_workflowTemplateId_fkey",
  DROP COLUMN IF EXISTS "workflowTemplateId";

DROP TABLE IF EXISTS "PublicKbArticle";
DROP TABLE IF EXISTS "TicketCsatReview";
DROP TABLE IF EXISTS "B2bOrganization";
DROP TABLE IF EXISTS "UploadSession";
DROP TABLE IF EXISTS "WorkingCalendar";
DROP TABLE IF EXISTS "WorkflowStatus";
DROP TABLE IF EXISTS "WorkflowTemplate";
DROP TABLE IF EXISTS "CustomFieldDefinition";
DROP TABLE IF EXISTS "RecurringRule";
DROP TABLE IF EXISTS "DocTaskLink";
DROP TABLE IF EXISTS "ProjectDocRevision";
DROP TABLE IF EXISTS "ProjectDoc";
DROP TABLE IF EXISTS "TimeLog";
DROP TABLE IF EXISTS "TimesheetApproval";

COMMIT;
