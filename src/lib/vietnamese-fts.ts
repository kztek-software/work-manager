import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { SessionUser } from "@/lib/auth";
import { parseBoardProjectsParam, resolveBoardProjects } from "@/lib/board-access";
import { ensurePg17BackboneInitialized } from "@/lib/pg17-bootstrap";
import type { SearchHitDto, SearchResponse } from "@/contracts/search-outbox";

const MAX_TSQUERY_TOKENS = 12;
const MAX_TOKEN_LENGTH = 40;

/**
 * Khử dấu tiếng Việt đồng nhất với hàm SQL `public.kz_immutable_unaccent`:
 * tách dấu tổ hợp Unicode NFD và chuyển `đ/Đ -> d/D`.
 */
export function stripVietnameseAccents(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

/**
 * Chuyển chuỗi tìm kiếm thô của người dùng thành biểu thức `to_tsquery('simple', ...)`
 * an toàn tuyệt đối 100%: chỉ trích xuất các từ chữ-số `[a-z0-9]+` đã bỏ dấu rồi ghép `word:*`.
 * Mọi ký tự đặc biệt (`'`, `&`, `|`, `!`, `:`, `*`, `\`, ngoặc...) đều bị loại bỏ triệt để.
 */
export function buildSafePrefixTsQuery(rawQuery: string): string | null {
  const unaccented = stripVietnameseAccents(rawQuery).toLowerCase().trim();
  if (!unaccented) return null;

  const tokens = (unaccented.match(/[a-z0-9]+/g) ?? [])
    .map((tok) => tok.slice(0, MAX_TOKEN_LENGTH))
    .filter(Boolean)
    .slice(0, MAX_TSQUERY_TOKENS);

  if (tokens.length === 0) return null;
  return tokens.map((tok) => `${tok}:*`).join(" & ");
}

export interface ResolveSearchAccessResult {
  forbidden: boolean;
  projectIds: string[];
  allowUnassignedTickets: boolean;
}

/**
 * Giải quyết tập dự án hợp lệ cho truy vấn tìm kiếm (OWASP A01):
 * - Tài khoản `ADMIN` hệ thống: xem tất cả dự án (hoặc dự án được lọc tường minh) + ticket chưa gán dự án.
 * - Thành viên thông thường (`MEMBER`, `VIEWER`, custom role): CHỈ xem dự án mình tham gia;
 *   nếu truyền tường minh `projectId` không thuộc quyền -> trả `forbidden: true` (HTTP 403).
 */
export async function resolveSearchAccessibleProjects(
  user: SessionUser,
  params: { projectId?: string; projects?: string }
): Promise<ResolveSearchAccessResult> {
  const isAdmin = (user.role || "").toUpperCase() === "ADMIN";
  const singleProjectId = params.projectId?.trim();

  if (singleProjectId) {
    const allowed = await resolveBoardProjects(user, [singleProjectId]);
    if (allowed.length === 0) {
      return {
        forbidden: !isAdmin,
        projectIds: [],
        allowUnassignedTickets: false,
      };
    }
    return {
      forbidden: false,
      projectIds: allowed.map((p) => p.id),
      allowUnassignedTickets: false,
    };
  }

  if (params.projects && params.projects.trim() && params.projects.trim().toLowerCase() !== "all") {
    const parsed = parseBoardProjectsParam(params.projects);
    const allowed = await resolveBoardProjects(user, parsed);
    return {
      forbidden: false,
      projectIds: allowed.map((p) => p.id),
      allowUnassignedTickets: false,
    };
  }

  if (isAdmin) {
    const allProjects = await prisma.project.findMany({
      select: { id: true },
      orderBy: { createdAt: "asc" },
    });
    return {
      forbidden: false,
      projectIds: allProjects.map((p) => p.id),
      allowUnassignedTickets: true,
    };
  }

  const memberProjects = await prisma.project.findMany({
    where: { members: { some: { userId: user.id } } },
    select: { id: true },
    orderBy: { createdAt: "asc" },
  });

  return {
    forbidden: false,
    projectIds: memberProjects.map((p) => p.id),
    allowUnassignedTickets: false,
  };
}

interface RawTaskSearchRow {
  id: string;
  projectId: string;
  projectKey: string;
  number: number;
  code: string;
  title: string;
  type: string;
  status: string;
  priority: string;
  hierarchyLevel: number;
  assigneeId: string | null;
  score: number;
}

interface RawTicketSearchRow {
  id: string;
  projectId: string | null;
  projectKey: string | null;
  trackingCode: string;
  title: string;
  type: string;
  status: string;
  priority: string;
  score: number;
}

export interface ExecuteSearchOptions {
  q: string;
  projectId?: string;
  projects?: string;
  types?: "TASK" | "TICKET" | "ALL";
  includeCancelled?: boolean;
  limit?: number;
}

export type UnifiedSearchOutcome =
  | { ok: false; status: 403; code: "FORBIDDEN_PROJECT"; error: string }
  | { ok: true; data: SearchResponse };

export async function executeVietnameseUnifiedSearch(
  user: SessionUser,
  options: ExecuteSearchOptions
): Promise<UnifiedSearchOutcome> {
  const startedAt = performance.now();
  const cleanRawQuery = (options.q ?? "").trim().slice(0, 120);
  const limit = Math.max(1, Math.min(50, options.limit ?? 20));
  const entityFilter = options.types ?? "ALL";
  const includeCancelled = Boolean(options.includeCancelled);

  if (!cleanRawQuery) {
    return {
      ok: true,
      data: {
        query: "",
        hits: [],
        taskHits: [],
        ticketHits: [],
        total: 0,
        tookMs: 0,
      },
    };
  }

  const prefixTsQuery = buildSafePrefixTsQuery(cleanRawQuery);
  if (!prefixTsQuery) {
    return {
      ok: true,
      data: {
        query: cleanRawQuery,
        hits: [],
        taskHits: [],
        ticketHits: [],
        total: 0,
        tookMs: Math.round((performance.now() - startedAt) * 100) / 100,
      },
    };
  }

  const access = await resolveSearchAccessibleProjects(user, {
    projectId: options.projectId,
    projects: options.projects,
  });

  if (access.forbidden) {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN_PROJECT",
      error: "Không có quyền tìm kiếm dữ liệu trong dự án này",
    };
  }

  if (access.projectIds.length === 0 && !access.allowUnassignedTickets) {
    return {
      ok: true,
      data: {
        query: cleanRawQuery,
        hits: [],
        taskHits: [],
        ticketHits: [],
        total: 0,
        tookMs: Math.round((performance.now() - startedAt) * 100) / 100,
      },
    };
  }

  // Khởi tạo lười 1 lần extensions/indexes cho cả môi trường chạy `prisma db push`
  await ensurePg17BackboneInitialized();

  // Tách số hiệu Task ứng viên (VD: "KZ-205" hoặc "205" -> 205) để điều kiện OR trên bảng Task
  // giữ nguyên 100% đơn bảng (single-table predicate), kích hoạt BitmapOr trên GIN/B-Tree không quét tuần tự
  const codeNumMatch = cleanRawQuery.match(/^(?:[a-z0-9_-]+-)?(\d{1,9})$/i);
  const candidateTaskNumber = codeNumMatch ? Number(codeNumMatch[1]) : -1;

  const shouldSearchTasks =
    (entityFilter === "ALL" || entityFilter === "TASK") && access.projectIds.length > 0;
  const shouldSearchTickets =
    (entityFilter === "ALL" || entityFilter === "TICKET") &&
    (access.projectIds.length > 0 || access.allowUnassignedTickets);

  const [taskRows, ticketRows] = await Promise.all([
    shouldSearchTasks
      ? prisma.$queryRaw<RawTaskSearchRow[]>(Prisma.sql`
          WITH norm AS (
            SELECT
              pg_catalog.lower(public.kz_immutable_unaccent(${cleanRawQuery}::text)) AS q_clean,
              pg_catalog.to_tsquery('simple', ${prefixTsQuery}::text) AS q_prefix,
              pg_catalog.plainto_tsquery('simple', public.kz_immutable_unaccent(${cleanRawQuery}::text)) AS q_plain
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
              CASE
                WHEN pg_catalog.lower(p."key" || '-' || t."number"::text) = norm.q_clean
                  OR t."number"::text = norm.q_clean
                THEN 100.0
                ELSE 0.0
              END
              + pg_catalog.ts_rank_cd(
                  pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."title", ''))), 'A') ||
                  pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."contactName", ''))), 'A') ||
                  pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."description", ''))), 'B'),
                  norm.q_prefix
                ) * 10.0
              + public.similarity(
                  pg_catalog.lower(public.kz_immutable_unaccent(COALESCE(t."title", ''))),
                  norm.q_clean
                ) * 3.0
            )::double precision AS "score"
          FROM "Task" t
          JOIN "Project" p ON p."id" = t."projectId"
          CROSS JOIN norm
          WHERE
            t."projectId" = ANY(${access.projectIds}::text[])
            AND (${includeCancelled}::boolean = true OR t."status" <> 'CANCELLED')
            AND (
              (${candidateTaskNumber}::int > 0 AND t."number" = ${candidateTaskNumber}::int)
              OR (
                pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."title", ''))), 'A') ||
                pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."contactName", ''))), 'A') ||
                pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."description", ''))), 'B')
              ) @@ norm.q_prefix
              OR (
                pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."title", ''))), 'A') ||
                pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."contactName", ''))), 'A') ||
                pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(t."description", ''))), 'B')
              ) @@ norm.q_plain
              OR pg_catalog.lower(public.kz_immutable_unaccent(COALESCE(t."title", ''))) % norm.q_clean
            )
          ORDER BY "score" DESC, t."updatedAt" DESC
          LIMIT ${limit}::int;
        `)
      : Promise.resolve([] as RawTaskSearchRow[]),

    shouldSearchTickets
      ? prisma.$queryRaw<RawTicketSearchRow[]>(Prisma.sql`
          WITH norm AS (
            SELECT
              pg_catalog.lower(public.kz_immutable_unaccent(${cleanRawQuery}::text)) AS q_clean,
              pg_catalog.to_tsquery('simple', ${prefixTsQuery}::text) AS q_prefix,
              pg_catalog.plainto_tsquery('simple', public.kz_immutable_unaccent(${cleanRawQuery}::text)) AS q_plain
          )
          SELECT
            ct."id",
            ct."projectId",
            p."key" AS "projectKey",
            ct."trackingCode",
            ct."title",
            ct."type",
            ct."status",
            ct."priority",
            (
              CASE
                WHEN pg_catalog.lower(ct."trackingCode") = norm.q_clean THEN 100.0
                ELSE 0.0
              END
              + pg_catalog.ts_rank_cd(
                  pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(ct."trackingCode", '') || ' ' || COALESCE(ct."title", ''))), 'A') ||
                  pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(ct."customerName", '') || ' ' || COALESCE(ct."description", ''))), 'B'),
                  norm.q_prefix
                ) * 10.0
              + public.similarity(
                  pg_catalog.lower(public.kz_immutable_unaccent(COALESCE(ct."title", ''))),
                  norm.q_clean
                ) * 3.0
            )::double precision AS "score"
          FROM "CustomerTicket" ct
          LEFT JOIN "Project" p ON p."id" = ct."projectId"
          CROSS JOIN norm
          WHERE
            (
              ct."projectId" = ANY(${access.projectIds}::text[])
              OR (${access.allowUnassignedTickets}::boolean = true AND ct."projectId" IS NULL)
            )
            AND (
              pg_catalog.lower(ct."trackingCode") = norm.q_clean
              OR (
                pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(ct."trackingCode", '') || ' ' || COALESCE(ct."title", ''))), 'A') ||
                pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(ct."customerName", '') || ' ' || COALESCE(ct."description", ''))), 'B')
              ) @@ norm.q_prefix
              OR (
                pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(ct."trackingCode", '') || ' ' || COALESCE(ct."title", ''))), 'A') ||
                pg_catalog.setweight(pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent(COALESCE(ct."customerName", '') || ' ' || COALESCE(ct."description", ''))), 'B')
              ) @@ norm.q_plain
              OR pg_catalog.lower(public.kz_immutable_unaccent(COALESCE(ct."title", ''))) % norm.q_clean
            )
          ORDER BY "score" DESC, ct."updatedAt" DESC
          LIMIT ${limit}::int;
        `)
      : Promise.resolve([] as RawTicketSearchRow[]),
  ]);

  const taskHits: SearchHitDto[] = taskRows.map((row) => ({
    entityType: "TASK",
    id: row.id,
    projectId: row.projectId,
    projectKey: row.projectKey,
    code: row.code,
    title: row.title,
    status: row.status,
    priority: row.priority,
    type: row.type,
    hierarchyLevel: Number(row.hierarchyLevel),
    assigneeId: row.assigneeId,
    score: Math.round(Number(row.score) * 1000) / 1000,
    href: `/projects/${row.projectId}/board?taskId=${row.id}`,
  }));

  const ticketHits: SearchHitDto[] = ticketRows.map((row) => ({
    entityType: "TICKET",
    id: row.id,
    projectId: row.projectId,
    projectKey: row.projectKey,
    code: row.trackingCode,
    title: row.title,
    status: row.status,
    priority: row.priority,
    type: row.type,
    hierarchyLevel: null,
    assigneeId: null,
    score: Math.round(Number(row.score) * 1000) / 1000,
    href: row.projectId
      ? `/projects/${row.projectId}/tickets?ticketId=${row.id}`
      : `/tickets?ticketId=${row.id}`,
  }));

  const combined = [...taskHits, ...ticketHits]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  const tookMs = Math.round((performance.now() - startedAt) * 100) / 100;

  return {
    ok: true,
    data: {
      query: cleanRawQuery,
      hits: combined,
      taskHits,
      ticketHits,
      total: combined.length,
      tookMs,
    },
  };
}
