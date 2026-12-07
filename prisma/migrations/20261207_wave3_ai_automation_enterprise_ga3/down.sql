-- ============================================================================
-- DOWN Migration: 20261207_wave3_ai_automation_enterprise_ga3
-- Cam ket: 1:1 doi xung, bao toan 100% 37 bang & du lieu Wave 0-2
-- ============================================================================
BEGIN;

-- 1. Go Trigger & Function bat bien truoc khi xoa bang SecurityAuditLog
DROP TRIGGER IF EXISTS "trg_security_audit_no_truncate" ON "SecurityAuditLog";
DROP TRIGGER IF EXISTS "trg_security_audit_no_update_delete" ON "SecurityAuditLog";
DROP FUNCTION IF EXISTS kz_prevent_audit_log_mutation();

-- 2. Xoa 11 bang Wave 3 theo thu tu nguoc phu thuoc FK
DROP TABLE IF EXISTS "DeviceRemoteWipeToken" CASCADE;
DROP TABLE IF EXISTS "CalendarSyncConnection" CASCADE;
DROP TABLE IF EXISTS "SecurityAuditLog" CASCADE;
DROP TABLE IF EXISTS "SsoProviderConfig" CASCADE;
DROP TABLE IF EXISTS "UserTwoFactor" CASCADE;
DROP TABLE IF EXISTS "OkrProjectLink" CASCADE;
DROP TABLE IF EXISTS "OkrKeyResult" CASCADE;
DROP TABLE IF EXISTS "CompanyOkr" CASCADE;
DROP TABLE IF EXISTS "AutomationExecutionLog" CASCADE;
DROP TABLE IF EXISTS "AutomationRule" CASCADE;
DROP TABLE IF EXISTS "AiDocumentChunk" CASCADE;

-- 3. Go 5 cot mo rong nullable tren Project & User
ALTER TABLE "User"
  DROP COLUMN IF EXISTS "hourlyCostRate";

ALTER TABLE "Project"
  DROP COLUMN IF EXISTS "healthOverride",
  DROP COLUMN IF EXISTS "targetEndDate",
  DROP COLUMN IF EXISTS "costRate",
  DROP COLUMN IF EXISTS "budgetHours";

COMMIT;
