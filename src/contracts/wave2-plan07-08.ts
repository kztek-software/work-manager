import { z } from "zod";

export const WorkShiftSchema = z.object({
  start: z.string().regex(/^\d{2}:\d{2}$/),
  end: z.string().regex(/^\d{2}:\d{2}$/),
});

export const SlaTargetSchema = z.object({
  firstResponseMin: z.number().int().min(1),
  resolutionMin: z.number().int().min(1),
});

export const WorkingCalendarSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(120),
  projectId: z.string().nullable().optional(),
  timezone: z.string().default("Asia/Ho_Chi_Minh"),
  workDaysJson: z.array(z.number().int().min(0).max(6)),
  shiftsJson: z.array(WorkShiftSchema),
  holidaysJson: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  slaTargetsJson: z.record(z.string(), SlaTargetSchema),
});

export const CreateUploadSessionRequestSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(120),
  totalSizeBytes: z.number().int().min(1).max(100 * 1024 * 1024),
  chunkSizeBytes: z.number().int().min(64 * 1024).max(5 * 1024 * 1024).default(1_048_576),
  projectId: z.string().nullable().optional(),
  taskId: z.string().nullable().optional(),
  ticketId: z.string().nullable().optional(),
  metadataJson: z.record(z.string(), z.unknown()).nullable().optional(),
});

export const UploadSessionSchema = z.object({
  id: z.string(),
  idempotencyKey: z.string(),
  fileName: z.string(),
  mimeType: z.string(),
  totalSizeBytes: z.number().int().min(1),
  chunkSizeBytes: z.number().int().min(1),
  totalChunks: z.number().int().min(1),
  receivedChunks: z.array(z.number().int().min(0)),
  missingChunks: z.array(z.number().int().min(0)),
  progressPercent: z.number().int().min(0).max(100),
  status: z.enum(["UPLOADING", "COMPLETED", "EXPIRED", "FAILED"]),
  finalAttachmentId: z.string().nullable().optional(),
  expiresAt: z.string().datetime(),
});

export const CsatSubmitRequestSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).nullable().optional(),
  customerName: z.string().trim().max(120).nullable().optional(),
  magicToken: z.string().trim().max(128).nullable().optional(),
});

export const CsatSubmitResponseSchema = z.object({
  reviewId: z.string(),
  ticketId: z.string(),
  trackingCode: z.string(),
  rating: z.number().int().min(1).max(5),
  autoReopened: z.boolean(),
  reopenedTaskId: z.string().nullable(),
  ticketStatus: z.string(),
  ticketPriority: z.string(),
  elapsedMs: z.number().int().min(0),
});

export const B2bOrganizationSchema = z.object({
  id: z.string(),
  name: z.string(),
  code: z.string(),
  domain: z.string().nullable().optional(),
  contactEmail: z.string().email(),
  contactPhone: z.string().nullable().optional(),
  slaTier: z.enum(["STANDARD", "GOLD", "ENTERPRISE"]),
  isActive: z.boolean(),
});

export const PublicKbArticleSchema = z.object({
  id: z.string(),
  slug: z.string(),
  category: z.string(),
  title: z.string(),
  summary: z.string().nullable().optional(),
  contentMarkdown: z.string(),
  tagsJson: z.array(z.string()),
  viewCount: z.number().int().min(0),
  helpfulCount: z.number().int().min(0),
  isPublished: z.boolean(),
});

export const GitWebhookResponseSchema = z.object({
  processed: z.boolean(),
  provider: z.enum(["github", "gitlab"]),
  prNumber: z.number().int().optional(),
  closedTaskKeys: z.array(z.string()),
  syncedTicketIds: z.array(z.string()),
  elapsedMs: z.number().int().min(0),
});
