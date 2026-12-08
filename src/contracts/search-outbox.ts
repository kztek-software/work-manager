import { z } from "zod";

export const SearchEntityTypeFilterSchema = z.enum(["TASK", "TICKET", "ALL"]);

export const VietnameseSearchQuerySchema = z.object({
  q: z.string().trim().max(120).default(""),
  projectId: z.string().trim().min(1).optional(),
  projects: z.string().trim().optional(),
  types: SearchEntityTypeFilterSchema.default("ALL"),
  includeCancelled: z
    .union([z.boolean(), z.enum(["true", "false"])])
    .transform((val) => val === true || val === "true")
    .default(false),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

/** Alias chuẩn OpenAPI 3.1 */
export const SearchQuerySchema = VietnameseSearchQuerySchema;

export const SearchHitDtoSchema = z.object({
  entityType: z.enum(["TASK", "TICKET"]),
  id: z.string(),
  projectId: z.string().nullable(),
  projectKey: z.string().nullable(),
  code: z.string(),
  title: z.string(),
  status: z.string(),
  priority: z.string(),
  type: z.string(),
  hierarchyLevel: z.number().int().min(1).max(3).nullable().optional(),
  assigneeId: z.string().nullable().optional(),
  score: z.number(),
  href: z.string(),
});

export const SearchResponseSchema = z.object({
  query: z.string(),
  hits: z.array(SearchHitDtoSchema),
  taskHits: z.array(SearchHitDtoSchema),
  ticketHits: z.array(SearchHitDtoSchema),
  total: z.number().int().min(0),
  tookMs: z.number().min(0),
});

export const OutboxStatusSchema = z.enum([
  "PENDING",
  "PROCESSING",
  "COMPLETED",
  "DEAD_LETTER",
]);

export const OutboxTopicSchema = z.enum([
  "NOTIFICATION_DISPATCH",
  "DIGEST_FLUSH",
  "REALTIME_RELAY",
  "WEBHOOK_OUTBOUND",
]);

export const OutboxAggregateTypeSchema = z.enum([
  "TASK",
  "TICKET",
  "COMMENT",
  "PROJECT",
]);

export const OutboxMessageSchema = z.object({
  id: z.string().min(1),
  topic: OutboxTopicSchema,
  aggregateType: OutboxAggregateTypeSchema,
  aggregateId: z.string().min(1),
  payload: z.record(z.string(), z.unknown()),
  status: OutboxStatusSchema.default("PENDING"),
  attempts: z.number().int().min(0).default(0),
  maxAttempts: z.number().int().min(1).default(5),
  nextRunAt: z.string(),
  lockedAt: z.string().nullable().optional(),
  lockedBy: z.string().nullable().optional(),
  coalesceKey: z.string().nullable().optional(),
  lastError: z.string().nullable().optional(),
  createdAt: z.string(),
  processedAt: z.string().nullable().optional(),
});

/** Alias chuẩn OpenAPI 3.1 */
export const OutboxJobSchema = OutboxMessageSchema;

export type SearchQuery = z.infer<typeof VietnameseSearchQuerySchema>;
export type SearchHitDto = z.infer<typeof SearchHitDtoSchema>;
export type SearchResponse = z.infer<typeof SearchResponseSchema>;
export type OutboxJobDto = z.infer<typeof OutboxMessageSchema>;
