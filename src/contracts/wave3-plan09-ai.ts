import { z } from "zod";

export const AiSovereignModeSchema = z.enum([
  "LOCAL_ONLY",
  "HYBRID_CLOUD",
  "HEURISTIC_ONLY",
]);

export const AiStatusResponseSchema = z.object({
  mode: AiSovereignModeSchema,
  isLocalSovereign: z.boolean(),
  activeProvider: z.enum(["ollama-local", "cloud-llm", "local-heuristic"]),
  modelName: z.string(),
  circuitState: z.enum(["CLOSED", "OPEN", "HALF_OPEN"]),
  consecutiveFailures: z.number().int().min(0),
  egressStats: z.object({
    allowedLocalCalls: z.number().int().min(0),
    allowedCloudCalls: z.number().int().min(0),
    blockedEgressAttempts: z.number().int().min(0),
    externalBytesSent: z.number().int().min(0),
  }),
});

export const AiConfigUpdateSchema = z.object({
  mode: AiSovereignModeSchema,
});

export const WbsDecomposeRequestSchema = z.object({
  projectId: z.string().min(1).optional(),
  prompt: z.string().trim().min(5).max(4000),
  maxStories: z.number().int().min(1).max(8).default(3),
});

export const WbsTaskNodeSchema = z.object({
  title: z.string().min(2),
  type: z.enum(["TASK", "BUG"]),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
  estimatedHours: z.number().min(0.5).max(200),
  subtasks: z.array(z.string().min(1)).max(6),
});

export const WbsStoryNodeSchema = z.object({
  title: z.string().min(2),
  estimatedHours: z.number().min(1).max(500),
  tasks: z.array(WbsTaskNodeSchema).min(1).max(8),
});

export const WbsDecomposeResponseSchema = z.object({
  previewOnly: z.literal(true),
  epicTitle: z.string().min(2),
  summary: z.string(),
  totalEstimatedHours: z.number().min(1),
  stories: z.array(WbsStoryNodeSchema).min(1),
  provider: z.string(),
  fallbackUsed: z.boolean(),
});

export const SummarizeCommentsRequestSchema = z.object({
  taskId: z.string().min(1).optional(),
  comments: z
    .array(
      z.object({
        author: z.string().min(1),
        body: z.string().min(1),
        createdAt: z.string().optional(),
      })
    )
    .min(1)
    .max(200)
    .optional(),
});

export const SummarizeCommentsResponseSchema = z.object({
  summary: z.string(),
  decisions: z.array(z.string()),
  actionItems: z.array(
    z.object({
      title: z.string(),
      owner: z.string().nullable(),
    })
  ),
  commentCount: z.number().int().min(0),
  provider: z.string(),
  fallbackUsed: z.boolean(),
});

export const SprintRiskRequestSchema = z.object({
  projectId: z.string().min(1),
  sprintId: z.string().min(1).optional(),
});

export const SprintRiskResponseSchema = z.object({
  riskScore: z.number().min(0).max(100),
  riskLevel: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  metrics: z.object({
    totalTasks: z.number().int().min(0),
    doneTasks: z.number().int().min(0),
    overdueTasks: z.number().int().min(0),
    blockedTasks: z.number().int().min(0),
    completionRate: z.number().min(0).max(100),
  }),
  reasons: z.array(z.string()),
  recommendations: z.array(z.string()),
  provider: z.string(),
  fallbackUsed: z.boolean(),
});

export const NlFilterChipSchema = z.object({
  field: z.enum([
    "priority",
    "status",
    "assignee",
    "overdue",
    "dueRange",
    "type",
    "keyword",
  ]),
  operator: z.enum(["eq", "contains"]).default("eq"),
  value: z.string().min(1),
  label: z.string().min(1),
});

export const NlFilterRequestSchema = z.object({
  query: z.string().trim().min(1).max(300),
  projectId: z.string().min(1).optional(),
});

export const NlFilterResponseSchema = z.object({
  originalQuery: z.string(),
  chips: z.array(NlFilterChipSchema),
  confidence: z.number().min(0).max(1),
  provider: z.string(),
  fallbackUsed: z.boolean(),
});

export const VoiceToTaskRequestSchema = z.object({
  transcript: z.string().trim().min(2).max(2000).optional(),
  audioBase64: z.string().max(4_000_000).optional(),
  mimeType: z.string().max(64).optional(),
  projectId: z.string().min(1).optional(),
});

export const VoiceToTaskResponseSchema = z.object({
  previewOnly: z.literal(true),
  transcript: z.string(),
  taskDraft: z.object({
    title: z.string().min(2),
    description: z.string(),
    priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
    type: z.enum(["TASK", "BUG", "STORY"]),
    contactName: z.string().nullable(),
    contactPhone: z.string().nullable(),
    dueDateHint: z.string().nullable(),
    subtasks: z.array(z.string()),
  }),
  provider: z.string(),
  fallbackUsed: z.boolean(),
});

export const RagQueryRequestSchema = z.object({
  query: z.string().trim().min(2).max(1000),
  projectId: z.string().min(1).optional(),
  topK: z.number().int().min(1).max(20).default(5),
});

export const RagHitSchema = z.object({
  chunkId: z.string(),
  sourceType: z.string(),
  sourceId: z.string(),
  projectId: z.string().nullable(),
  title: z.string(),
  excerpt: z.string(),
  visibilityScope: z.string(),
  score: z.number(),
});

export const RagQueryResponseSchema = z.object({
  query: z.string(),
  answer: z.string(),
  citations: z.array(RagHitSchema),
  provider: z.string(),
  fallbackUsed: z.boolean(),
});

export const RagReindexRequestSchema = z.object({
  projectId: z.string().min(1).optional(),
  includePublicKb: z.boolean().default(true),
});

export const RagReindexResponseSchema = z.object({
  indexedChunks: z.number().int().min(0),
  sourcesProcessed: z.number().int().min(0),
});

export const PortalDeflectRequestSchema = z.object({
  title: z.string().trim().min(3).max(300),
  description: z.string().trim().max(2000).optional(),
  limit: z.number().int().min(1).max(5).default(3),
});

export const PortalDeflectResponseSchema = z.object({
  suggestions: z.array(
    z.object({
      id: z.string(),
      slug: z.string(),
      title: z.string(),
      summary: z.string(),
      category: z.string(),
      score: z.number(),
    })
  ),
  deflected: z.boolean(),
});

export const TriageTicketRequestSchema = z.object({
  ticketId: z.string().min(1).optional(),
  title: z.string().trim().min(3).max(300),
  description: z.string().trim().max(3000).default(""),
  projectId: z.string().min(1).optional(),
});

export const TriageTicketResponseSchema = z.object({
  duplicateDetected: z.boolean(),
  duplicates: z.array(
    z.object({
      ticketId: z.string(),
      trackingCode: z.string(),
      title: z.string(),
      status: z.string(),
      similarity: z.number().min(0).max(1),
    })
  ),
  suggestedPriority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
  suggestedAssignee: z
    .object({
      id: z.string(),
      name: z.string(),
      activeTaskCount: z.number().int().min(0),
    })
    .nullable(),
  provider: z.string(),
});

export type AiSovereignMode = z.infer<typeof AiSovereignModeSchema>;
export type WbsDecomposeResponse = z.infer<typeof WbsDecomposeResponseSchema>;
export type NlFilterChip = z.infer<typeof NlFilterChipSchema>;
export type RagHit = z.infer<typeof RagHitSchema>;
