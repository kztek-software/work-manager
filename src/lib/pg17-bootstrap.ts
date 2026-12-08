import pg from "pg";

/**
 * Kịch bản DDL/Extensions/Indexes PostgreSQL 17 Idempotent đảm bảo mọi môi trường
 * (dù đồng bộ bằng `prisma migrate deploy` hay `prisma db push` trong Docker/CI)
 * đều có đầy đủ tiện ích `ltree`, `unaccent`, `pg_trgm`, hàm `public.kz_immutable_unaccent`,
 * các ràng buộc CHECK và các chỉ mục biểu thức `GIST`/`GIN`.
 */
export const PG17_BACKBONE_BOOTSTRAP_SQL = `
CREATE EXTENSION IF NOT EXISTS ltree WITH SCHEMA public;
CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA public;
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;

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

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'Task'
  ) THEN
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
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'TaskDependency'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'chk_dependency_no_self_loop'
    ) THEN
      ALTER TABLE "TaskDependency"
        ADD CONSTRAINT "chk_dependency_no_self_loop"
        CHECK ("blockerTaskId" <> "blockedTaskId");
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'chk_dependency_valid_type'
    ) THEN
      ALTER TABLE "TaskDependency"
        ADD CONSTRAINT "chk_dependency_valid_type"
        CHECK ("type" IN ('FINISH_TO_START', 'START_TO_START', 'FINISH_TO_FINISH', 'RELATES_TO'));
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'TransactionalOutbox'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'chk_outbox_valid_status'
    ) THEN
      ALTER TABLE "TransactionalOutbox"
        ADD CONSTRAINT "chk_outbox_valid_status"
        CHECK ("status" IN ('PENDING', 'PROCESSING', 'COMPLETED', 'DEAD_LETTER'));
    END IF;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "idx_task_hierarchy_path_gist"
  ON "Task" USING GIST (("hierarchyPath"::public.ltree));

CREATE INDEX IF NOT EXISTS "idx_task_fts_vi_gin"
  ON "Task" USING GIN (
    (
      pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE("title", ''))), 'A') ||
      pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE("contactName", ''))), 'A') ||
      pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE("description", ''))), 'B')
    )
  );

CREATE INDEX IF NOT EXISTS "idx_task_title_unaccent_trgm_gin"
  ON "Task" USING GIN (
    (pg_catalog.lower(public.kz_immutable_unaccent(COALESCE("title", '')))) public.gin_trgm_ops
  );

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

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'TimeLog'
  ) THEN
    CREATE UNIQUE INDEX IF NOT EXISTS "uq_timelog_single_active_per_user"
      ON "TimeLog" ("userId")
      WHERE "endedAt" IS NULL;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'Task' AND column_name = 'customFields'
  ) THEN
    CREATE INDEX IF NOT EXISTS "idx_task_custom_fields_gin"
      ON "Task" USING GIN ("customFields" jsonb_path_ops);
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'CustomerTicket' AND column_name = 'slaResolutionDueAt'
  ) THEN
    CREATE INDEX IF NOT EXISTS "idx_ticket_sla_active_due"
      ON "CustomerTicket" ("slaResolutionDueAt")
      WHERE "status" NOT IN ('RESOLVED', 'CLOSED', 'REJECTED') AND "slaPausedAt" IS NULL;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'CustomerTicket' AND column_name = 'magicTokenHash'
  ) THEN
    CREATE UNIQUE INDEX IF NOT EXISTS "uq_ticket_magic_token_hash"
      ON "CustomerTicket" ("magicTokenHash")
      WHERE "magicTokenHash" IS NOT NULL;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'PublicKbArticle'
  ) THEN
    CREATE INDEX IF NOT EXISTS "idx_public_kb_title_unaccent_trgm_gin"
      ON "PublicKbArticle" USING GIN (
        (pg_catalog.lower(public.kz_immutable_unaccent(COALESCE("title", '')))) public.gin_trgm_ops
      );
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'AiDocumentChunk'
  ) THEN
    CREATE INDEX IF NOT EXISTS "idx_ai_chunk_search_gin"
      ON "AiDocumentChunk" USING GIN ("searchVector");
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'SecurityAuditLog'
  ) THEN
    CREATE OR REPLACE FUNCTION public.kz_prevent_audit_log_mutation()
    RETURNS TRIGGER AS $fn$
    BEGIN
      RAISE EXCEPTION 'SecurityAuditLog is append-only and immutable (operation % blocked)', TG_OP
        USING ERRCODE = '42501';
    END;
    $fn$ LANGUAGE plpgsql;

    IF NOT EXISTS (
      SELECT 1 FROM pg_trigger WHERE tgname = 'trg_security_audit_no_update_delete'
    ) THEN
      CREATE TRIGGER "trg_security_audit_no_update_delete"
        BEFORE UPDATE OR DELETE ON "SecurityAuditLog"
        FOR EACH ROW EXECUTE FUNCTION public.kz_prevent_audit_log_mutation();
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM pg_trigger WHERE tgname = 'trg_security_audit_no_truncate'
    ) THEN
      CREATE TRIGGER "trg_security_audit_no_truncate"
        BEFORE TRUNCATE ON "SecurityAuditLog"
        FOR EACH STATEMENT EXECUTE FUNCTION public.kz_prevent_audit_log_mutation();
    END IF;
  END IF;
END $$;
`;

const globalBootstrapState = globalThis as unknown as {
  __kzPg17BootstrapPromise?: Promise<boolean>;
};

export interface Pg17BootstrapOptions {
  force?: boolean;
  connectionString?: string;
}

/**
 * Khởi tạo lười 1 lần (Idempotent Singleton) các tiện ích & chỉ mục PostgreSQL 17.
 * Tự động bỏ qua trong môi trường unit test mock (NODE_ENV === "test") trừ khi `force: true`.
 */
export async function ensurePg17BackboneInitialized(
  options: Pg17BootstrapOptions = {}
): Promise<boolean> {
  const isTest = process.env.NODE_ENV === "test";
  if (isTest && !options.force && process.env.PG17_BOOTSTRAP_IN_TEST !== "true") {
    return false;
  }

  if (!options.force && globalBootstrapState.__kzPg17BootstrapPromise) {
    return globalBootstrapState.__kzPg17BootstrapPromise;
  }

  const connectionString = options.connectionString ?? process.env.DATABASE_URL;
  if (!connectionString || process.env.NEXT_PHASE === "phase-production-build") {
    return false;
  }

  const runBootstrap = async (): Promise<boolean> => {
    const client = new pg.Client({
      connectionString,
      connectionTimeoutMillis: 10_000,
    });
    try {
      await client.connect();
      await client.query(PG17_BACKBONE_BOOTSTRAP_SQL);
      return true;
    } catch (err) {
      globalBootstrapState.__kzPg17BootstrapPromise = undefined;
      console.error("[pg17-bootstrap] Không thể khởi tạo tiện ích/chỉ mục PostgreSQL 17:", err);
      throw err;
    } finally {
      await client.end().catch(() => undefined);
    }
  };

  const promise = runBootstrap();
  globalBootstrapState.__kzPg17BootstrapPromise = promise;
  return promise;
}

export function resetPg17BootstrapStateForTests(): void {
  globalBootstrapState.__kzPg17BootstrapPromise = undefined;
}
