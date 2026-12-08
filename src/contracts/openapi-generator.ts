import { z } from "zod";
import { ApiErrorSchema, PageInfoSchema, PaginationQuerySchema } from "./common";
import {
  CreateTaskWbsRequestSchema,
  HierarchyLevelSchema,
  PatchTaskWbsRequestSchema,
  SubtaskTier4Schema,
  TaskWbsSchema,
} from "./task-wbs";
import {
  CreateDependencyRequestSchema,
  CriticalPathResponseSchema,
  CycleDetectedErrorSchema,
  DependencyTypeSchema,
  TaskDependencySchema,
} from "./dependency";
import {
  FieldConflictResponseSchema,
  FieldMergePatchSchema,
  SyncDeltaQuerySchema,
  SyncDeltaResponseSchema,
} from "./sync-merge";
import {
  OutboxJobSchema,
  SearchHitDtoSchema,
  SearchQuerySchema,
  SearchResponseSchema,
} from "./search-outbox";
import {
  BulkTaskRequestSchema,
  BulkTaskResponseSchema,
  CsvTaskRowSchema,
  ImportTasksRequestSchema,
  ImportTasksResponseSchema,
} from "./bulk-and-io";
import {
  WebPushSubscribeRequestSchema,
  WebPushSubscribeResponseSchema,
  WebPushUnsubscribeRequestSchema,
} from "./web-push";
import {
  CustomFieldDefinitionSchema,
  ExternalMigrationRequestSchema,
  ProjectDocSchema,
  RecurringRuleSchema,
  StartTimerRequestSchema,
  TimeLogSchema,
  TimesheetApprovalSchema,
  WorkflowTemplateSchema,
} from "./wave2-plan06";
import {
  B2bOrganizationSchema,
  CreateUploadSessionRequestSchema,
  CsatSubmitRequestSchema,
  CsatSubmitResponseSchema,
  GitWebhookResponseSchema,
  PublicKbArticleSchema,
  UploadSessionSchema,
  WorkingCalendarSchema,
} from "./wave2-plan07-08";
import {
  AiConfigUpdateSchema,
  AiSovereignModeSchema,
  AiStatusResponseSchema,
  NlFilterChipSchema,
  NlFilterRequestSchema,
  NlFilterResponseSchema,
  PortalDeflectRequestSchema,
  PortalDeflectResponseSchema,
  RagHitSchema,
  RagQueryRequestSchema,
  RagQueryResponseSchema,
  RagReindexRequestSchema,
  RagReindexResponseSchema,
  SprintRiskRequestSchema,
  SprintRiskResponseSchema,
  SummarizeCommentsRequestSchema,
  SummarizeCommentsResponseSchema,
  TriageTicketRequestSchema,
  TriageTicketResponseSchema,
  VoiceToTaskRequestSchema,
  VoiceToTaskResponseSchema,
  WbsDecomposeRequestSchema,
  WbsDecomposeResponseSchema,
} from "./wave3-plan09-ai";
import {
  AutomationActionSchema,
  AutomationConditionSchema,
  CreateAutomationRuleSchema,
  CreateRuleFromTemplateSchema,
  ExecuteAutomationSchema,
  UpdateAutomationRuleSchema,
} from "./wave3-plan10-automation";
import {
  AcknowledgeRemoteWipeSchema,
  AuditChainVerifyResponseSchema,
  CreateCompanyOkrSchema,
  IssueRemoteWipeRequestSchema,
  LinkOkrProjectSchema,
  PortfolioProjectItemSchema,
  PortfolioSummaryResponseSchema,
  SsoCallbackPayloadSchema,
  TwoFactorSetupResponseSchema,
  TwoFactorVerifyRequestSchema,
  UpdateCompanyOkrSchema,
  UpsertCalendarSyncSchema,
  UpsertSsoProviderSchema,
  WeeklySlaBriefingResponseSchema,
} from "./wave3-plan11-enterprise";

export interface OpenApi31Document {
  openapi: "3.1.0";
  jsonSchemaDialect: "https://json-schema.org/draft/2020-12/schema";
  info: {
    title: string;
    version: string;
    description: string;
  };
  servers: Array<{ url: string; description: string }>;
  security: Array<Record<string, string[]>>;
  components: {
    securitySchemes: Record<string, Record<string, unknown>>;
    schemas: Record<string, Record<string, unknown>>;
  };
  paths: Record<string, Record<string, unknown>>;
}

function toCleanJsonSchema(
  schema: z.ZodType,
  io: "input" | "output" = "output"
): Record<string, unknown> {
  const raw = z.toJSONSchema(schema, {
    target: "draft-2020-12",
    unrepresentable: "any",
    io,
  }) as Record<string, unknown>;

  const copy = { ...raw };
  delete copy.$schema;
  return copy;
}

/**
 * Xây dựng tài liệu đặc tả OpenAPI 3.1.0 chuẩn JSON Schema Draft 2020-12
 * từ nguồn sự thật duy nhất `src/contracts/*` (DEC-02 / PLAN-02).
 */
export function buildOpenApi31Document(): OpenApi31Document {
  const schemas: Record<string, Record<string, unknown>> = {
    ApiError: toCleanJsonSchema(ApiErrorSchema),
    PaginationQuery: toCleanJsonSchema(PaginationQuerySchema, "input"),
    PageInfo: toCleanJsonSchema(PageInfoSchema),
    HierarchyLevel: toCleanJsonSchema(HierarchyLevelSchema),
    SubtaskTier4: toCleanJsonSchema(SubtaskTier4Schema),
    TaskWbs: toCleanJsonSchema(TaskWbsSchema),
    CreateTaskWbsRequest: toCleanJsonSchema(CreateTaskWbsRequestSchema, "input"),
    PatchTaskWbsRequest: toCleanJsonSchema(PatchTaskWbsRequestSchema, "input"),
    DependencyType: toCleanJsonSchema(DependencyTypeSchema),
    CreateDependencyRequest: toCleanJsonSchema(CreateDependencyRequestSchema, "input"),
    TaskDependency: toCleanJsonSchema(TaskDependencySchema),
    CycleDetectedError: toCleanJsonSchema(CycleDetectedErrorSchema),
    CriticalPathResponse: toCleanJsonSchema(CriticalPathResponseSchema),
    FieldMergePatch: toCleanJsonSchema(FieldMergePatchSchema, "input"),
    FieldConflictResponse: toCleanJsonSchema(FieldConflictResponseSchema),
    SyncDeltaQuery: toCleanJsonSchema(SyncDeltaQuerySchema, "input"),
    SyncDeltaResponse: toCleanJsonSchema(SyncDeltaResponseSchema),
    SearchQuery: toCleanJsonSchema(SearchQuerySchema, "input"),
    SearchHit: toCleanJsonSchema(SearchHitDtoSchema),
    SearchResponse: toCleanJsonSchema(SearchResponseSchema),
    OutboxJob: toCleanJsonSchema(OutboxJobSchema),
    BulkTaskRequest: toCleanJsonSchema(BulkTaskRequestSchema, "input"),
    BulkTaskResponse: toCleanJsonSchema(BulkTaskResponseSchema),
    CsvTaskRow: toCleanJsonSchema(CsvTaskRowSchema),
    ImportTasksRequest: toCleanJsonSchema(ImportTasksRequestSchema, "input"),
    ImportTasksResponse: toCleanJsonSchema(ImportTasksResponseSchema),
    WebPushSubscribeRequest: toCleanJsonSchema(WebPushSubscribeRequestSchema, "input"),
    WebPushUnsubscribeRequest: toCleanJsonSchema(WebPushUnsubscribeRequestSchema, "input"),
    WebPushSubscribeResponse: toCleanJsonSchema(WebPushSubscribeResponseSchema),
    TimeLog: toCleanJsonSchema(TimeLogSchema),
    StartTimerRequest: toCleanJsonSchema(StartTimerRequestSchema, "input"),
    TimesheetApproval: toCleanJsonSchema(TimesheetApprovalSchema),
    ProjectDoc: toCleanJsonSchema(ProjectDocSchema),
    CustomFieldDefinition: toCleanJsonSchema(CustomFieldDefinitionSchema),
    WorkflowTemplate: toCleanJsonSchema(WorkflowTemplateSchema),
    RecurringRule: toCleanJsonSchema(RecurringRuleSchema),
    ExternalMigrationRequest: toCleanJsonSchema(ExternalMigrationRequestSchema, "input"),
    WorkingCalendar: toCleanJsonSchema(WorkingCalendarSchema),
    CreateUploadSessionRequest: toCleanJsonSchema(CreateUploadSessionRequestSchema, "input"),
    UploadSession: toCleanJsonSchema(UploadSessionSchema),
    CsatSubmitRequest: toCleanJsonSchema(CsatSubmitRequestSchema, "input"),
    CsatSubmitResponse: toCleanJsonSchema(CsatSubmitResponseSchema),
    B2bOrganization: toCleanJsonSchema(B2bOrganizationSchema),
    PublicKbArticle: toCleanJsonSchema(PublicKbArticleSchema),
    GitWebhookResponse: toCleanJsonSchema(GitWebhookResponseSchema),
    // Wave 3 — PLAN-09 Sovereign AI Copilot & Hybrid RAG
    AiSovereignMode: toCleanJsonSchema(AiSovereignModeSchema),
    AiStatusResponse: toCleanJsonSchema(AiStatusResponseSchema),
    AiConfigUpdate: toCleanJsonSchema(AiConfigUpdateSchema, "input"),
    WbsDecomposeRequest: toCleanJsonSchema(WbsDecomposeRequestSchema, "input"),
    WbsDecomposeResponse: toCleanJsonSchema(WbsDecomposeResponseSchema),
    SummarizeCommentsRequest: toCleanJsonSchema(SummarizeCommentsRequestSchema, "input"),
    SummarizeCommentsResponse: toCleanJsonSchema(SummarizeCommentsResponseSchema),
    SprintRiskRequest: toCleanJsonSchema(SprintRiskRequestSchema, "input"),
    SprintRiskResponse: toCleanJsonSchema(SprintRiskResponseSchema),
    NlFilterChip: toCleanJsonSchema(NlFilterChipSchema),
    NlFilterRequest: toCleanJsonSchema(NlFilterRequestSchema, "input"),
    NlFilterResponse: toCleanJsonSchema(NlFilterResponseSchema),
    VoiceToTaskRequest: toCleanJsonSchema(VoiceToTaskRequestSchema, "input"),
    VoiceToTaskResponse: toCleanJsonSchema(VoiceToTaskResponseSchema),
    RagHit: toCleanJsonSchema(RagHitSchema),
    RagQueryRequest: toCleanJsonSchema(RagQueryRequestSchema, "input"),
    RagQueryResponse: toCleanJsonSchema(RagQueryResponseSchema),
    RagReindexRequest: toCleanJsonSchema(RagReindexRequestSchema, "input"),
    RagReindexResponse: toCleanJsonSchema(RagReindexResponseSchema),
    PortalDeflectRequest: toCleanJsonSchema(PortalDeflectRequestSchema, "input"),
    PortalDeflectResponse: toCleanJsonSchema(PortalDeflectResponseSchema),
    TriageTicketRequest: toCleanJsonSchema(TriageTicketRequestSchema, "input"),
    TriageTicketResponse: toCleanJsonSchema(TriageTicketResponseSchema),
    // Wave 3 — PLAN-10 No-Code Visual Automation
    AutomationCondition: toCleanJsonSchema(AutomationConditionSchema),
    AutomationAction: toCleanJsonSchema(AutomationActionSchema),
    CreateAutomationRule: toCleanJsonSchema(CreateAutomationRuleSchema, "input"),
    UpdateAutomationRule: toCleanJsonSchema(UpdateAutomationRuleSchema, "input"),
    ExecuteAutomation: toCleanJsonSchema(ExecuteAutomationSchema, "input"),
    CreateRuleFromTemplate: toCleanJsonSchema(CreateRuleFromTemplateSchema, "input"),
    // Wave 3 — PLAN-11 Executive Portfolio, OKRs & Zero-Trust ASVS L2
    PortfolioProjectItem: toCleanJsonSchema(PortfolioProjectItemSchema),
    PortfolioSummaryResponse: toCleanJsonSchema(PortfolioSummaryResponseSchema),
    CreateCompanyOkr: toCleanJsonSchema(CreateCompanyOkrSchema, "input"),
    UpdateCompanyOkr: toCleanJsonSchema(UpdateCompanyOkrSchema, "input"),
    LinkOkrProject: toCleanJsonSchema(LinkOkrProjectSchema, "input"),
    TwoFactorSetupResponse: toCleanJsonSchema(TwoFactorSetupResponseSchema),
    TwoFactorVerifyRequest: toCleanJsonSchema(TwoFactorVerifyRequestSchema, "input"),
    UpsertSsoProvider: toCleanJsonSchema(UpsertSsoProviderSchema, "input"),
    SsoCallbackPayload: toCleanJsonSchema(SsoCallbackPayloadSchema, "input"),
    AuditChainVerifyResponse: toCleanJsonSchema(AuditChainVerifyResponseSchema),
    IssueRemoteWipeRequest: toCleanJsonSchema(IssueRemoteWipeRequestSchema, "input"),
    AcknowledgeRemoteWipe: toCleanJsonSchema(AcknowledgeRemoteWipeSchema, "input"),
    UpsertCalendarSync: toCleanJsonSchema(UpsertCalendarSyncSchema, "input"),
    WeeklySlaBriefingResponse: toCleanJsonSchema(WeeklySlaBriefingResponseSchema),
  };

  return {
    openapi: "3.1.0",
    jsonSchemaDialect: "https://json-schema.org/draft/2020-12/schema",
    info: {
      title: "KZTEK Work Management — Work OS 3.0 GA API",
      version: "3.0.0",
      description:
        "Hợp đồng dữ liệu chuẩn OpenAPI 3.1.0 cho Work OS 3.0 GA (Web, Desktop Electron, C# .NET 8 Avalonia Mobile & WinForms): WBS 4 tầng (ltree), DAG, Field-Level Merge, Sovereign AI Copilot (BR-11/EC-05), No-Code Visual Automation (hopCount <= 3), Executive Portfolio/OKRs (BR-17), FieldPolicyGuard (US-012), TOTP 2FA, OIDC/SAML/LDAP SSO, Immutable AuditLog SHA-256 & Remote Wipe (EC-11).",
    },
    servers: [
      {
        url: "/",
        description: "KZTEK Work Management Server (On-Premise / Cloud Cluster)",
      },
    ],
    security: [{ BearerAuth: [] }, { SessionCookieAuth: [] }],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "RFC 6750 Bearer JWT dành cho C# Avalonia Mobile & tích hợp API",
        },
        SessionCookieAuth: {
          type: "apiKey",
          in: "cookie",
          name: "flowboard_session",
          description: "HttpOnly Session Cookie dành cho Web App & Desktop Shell",
        },
      },
      schemas,
    },
    paths: {
      "/api/openapi": {
        get: {
          operationId: "getOpenApiDocument",
          summary: "Xuất tài liệu đặc tả OpenAPI 3.1.0 hiện hành",
          tags: ["Contracts"],
          responses: {
            "200": {
              description: "Tài liệu đặc tả OpenAPI 3.1.0 JSON",
              content: {
                "application/json": {
                  schema: { type: "object" },
                },
              },
            },
            "401": {
              description: "Chưa xác thực",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiError" },
                },
              },
            },
          },
        },
      },
      "/api/projects/{projectId}/tasks": {
        get: {
          operationId: "listProjectTasks",
          summary: "Danh sách công việc dự án (hỗ trợ Cursor Pagination & lọc WBS parentId)",
          tags: ["Tasks & WBS"],
          parameters: [
            { name: "projectId", in: "path", required: true, schema: { type: "string" } },
            { name: "cursor", in: "query", required: false, schema: { type: "string" } },
            { name: "limit", in: "query", required: false, schema: { type: "integer", minimum: 1, maximum: 500 } },
            { name: "parentId", in: "query", required: false, schema: { type: "string" } },
          ],
          responses: {
            "200": {
              description: "Danh sách Task WBS kèm pageInfo khi truyền cursor/limit",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      tasks: { type: "array", items: { $ref: "#/components/schemas/TaskWbs" } },
                      pageInfo: { $ref: "#/components/schemas/PageInfo" },
                    },
                  },
                },
              },
            },
          },
        },
        post: {
          operationId: "createProjectTask",
          summary: "Tạo mới công việc WBS (EPIC / STORY / TASK) kèm Subtask tầng 4",
          tags: ["Tasks & WBS"],
          parameters: [
            { name: "projectId", in: "path", required: true, schema: { type: "string" } },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateTaskWbsRequest" },
              },
            },
          },
          responses: {
            "201": {
              description: "Tạo mới thành công",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      task: { $ref: "#/components/schemas/TaskWbs" },
                    },
                  },
                },
              },
            },
            "422": {
              description: "Vi phạm độ sâu WBS tối đa 3 tầng hoặc chu trình cha-con",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiError" },
                },
              },
            },
          },
        },
      },
      "/api/projects/{projectId}/tasks/{taskId}": {
        get: {
          operationId: "getProjectTaskDetail",
          summary: "Chi tiết công việc WBS kèm Subtask tầng 4, bình luận và đính kèm",
          tags: ["Tasks & WBS"],
          parameters: [
            { name: "projectId", in: "path", required: true, schema: { type: "string" } },
            { name: "taskId", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": {
              description: "Chi tiết công việc",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      task: { $ref: "#/components/schemas/TaskWbs" },
                    },
                  },
                },
              },
            },
          },
        },
        patch: {
          operationId: "patchProjectTask",
          summary: "Cập nhật công việc với hòa giải xung đột cấp trường Field-Level Merge (EC-02)",
          tags: ["Tasks & WBS"],
          parameters: [
            { name: "projectId", in: "path", required: true, schema: { type: "string" } },
            { name: "taskId", in: "path", required: true, schema: { type: "string" } },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/FieldMergePatch" },
              },
            },
          },
          responses: {
            "200": {
              description: "Cập nhật thành công (bao gồm Auto-Merge khi sửa khác trường)",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      task: { $ref: "#/components/schemas/TaskWbs" },
                      autoMerged: { type: "boolean" },
                    },
                  },
                },
              },
            },
            "409": {
              description: "Xung đột chỉnh sửa đồng thời trên cùng một trường dữ liệu",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/FieldConflictResponse" },
                },
              },
            },
            "422": {
              description: "Đầu việc đang bị chặn (TASK_BLOCKED) hoặc lỗi phân cấp WBS",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiError" },
                },
              },
            },
          },
        },
      },
      "/api/projects/{projectId}/tasks/{taskId}/dependencies": {
        get: {
          operationId: "listTaskDependencies",
          summary: "Danh sách các cạnh phụ thuộc chặn/bị chặn của một công việc",
          tags: ["DAG Dependencies"],
          parameters: [
            { name: "projectId", in: "path", required: true, schema: { type: "string" } },
            { name: "taskId", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": {
              description: "Danh sách cạnh DAG và trạng thái isBlocked",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      blocking: { type: "array", items: { $ref: "#/components/schemas/TaskDependency" } },
                      blockedBy: { type: "array", items: { $ref: "#/components/schemas/TaskDependency" } },
                      isBlocked: { type: "boolean" },
                      activeBlockerCodes: { type: "array", items: { type: "string" } },
                    },
                  },
                },
              },
            },
          },
        },
        post: {
          operationId: "createTaskDependency",
          summary: "Thêm cạnh phụ thuộc mới với kiểm tra chu trình Directed DFS < 15ms",
          tags: ["DAG Dependencies"],
          parameters: [
            { name: "projectId", in: "path", required: true, schema: { type: "string" } },
            { name: "taskId", in: "path", required: true, schema: { type: "string" } },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateDependencyRequest" },
              },
            },
          },
          responses: {
            "201": {
              description: "Tạo cạnh phụ thuộc thành công",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      dependency: { $ref: "#/components/schemas/TaskDependency" },
                      isBlocked: { type: "boolean" },
                    },
                  },
                },
              },
            },
            "422": {
              description: "Phát hiện chu trình phụ thuộc vòng tròn (CYCLE_DETECTED)",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/CycleDetectedError" },
                },
              },
            },
          },
        },
      },
      "/api/projects/{projectId}/tasks/{taskId}/dependencies/{depId}": {
        delete: {
          operationId: "deleteTaskDependencyById",
          summary: "Xóa cạnh phụ thuộc và ghi vết SyncTombstone",
          tags: ["DAG Dependencies"],
          parameters: [
            { name: "projectId", in: "path", required: true, schema: { type: "string" } },
            { name: "taskId", in: "path", required: true, schema: { type: "string" } },
            { name: "depId", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": {
              description: "Đã xóa cạnh phụ thuộc",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      ok: { type: "boolean" },
                      deletedId: { type: "string" },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/api/projects/{projectId}/critical-path": {
        get: {
          operationId: "getProjectCriticalPath",
          summary: "Tính toán Đường găng dự án / Sprint (Forward & Backward Pass totalFloat === 0)",
          tags: ["DAG Dependencies"],
          parameters: [
            { name: "projectId", in: "path", required: true, schema: { type: "string" } },
            { name: "sprintId", in: "query", required: false, schema: { type: "string" } },
          ],
          responses: {
            "200": {
              description: "Thông số Đường găng (ES/EF/LS/LF/totalFloat)",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/CriticalPathResponse" },
                },
              },
            },
          },
        },
      },
      "/api/sync/delta": {
        get: {
          operationId: "getSyncDelta",
          summary: "Đồng bộ vi sai (Delta Sync — KS-01) cho Web, Desktop và Mobile Avalonia",
          tags: ["Sync & Merge"],
          parameters: [
            { name: "since", in: "query", required: true, schema: { type: "string", format: "date-time" } },
            { name: "projectId", in: "query", required: false, schema: { type: "string" } },
            { name: "projects", in: "query", required: false, schema: { type: "string" } },
            { name: "cursor", in: "query", required: false, schema: { type: "string" } },
            { name: "limit", in: "query", required: false, schema: { type: "integer", minimum: 1, maximum: 500 } },
          ],
          responses: {
            "200": {
              description: "Gói cập nhật vi sai (upsertedTasks, upsertedDependencies, tombstones)",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/SyncDeltaResponse" },
                },
              },
            },
          },
        },
      },
      "/api/search": {
        get: {
          operationId: "searchVietnameseUnaccented",
          summary: "Tìm kiếm toàn văn tiếng Việt không dấu (unaccent + tsvector + pg_trgm, P95 <= 15ms)",
          tags: ["Search"],
          parameters: [
            { name: "q", in: "query", required: true, schema: { type: "string", maxLength: 120 } },
            { name: "projectId", in: "query", required: false, schema: { type: "string" } },
            { name: "projects", in: "query", required: false, schema: { type: "string" } },
            { name: "types", in: "query", required: false, schema: { type: "string", enum: ["TASK", "TICKET", "ALL"] } },
            { name: "includeCancelled", in: "query", required: false, schema: { type: "boolean" } },
            { name: "limit", in: "query", required: false, schema: { type: "integer", minimum: 1, maximum: 50 } },
          ],
          responses: {
            "200": {
              description: "Kết quả tìm kiếm hợp nhất Task & Ticket cô lập theo quyền dự án",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/SearchResponse" },
                },
              },
            },
          },
        },
      },
      "/api/projects/{projectId}/tasks/bulk": {
        post: {
          operationId: "bulkMutateProjectTasks",
          summary: "Cập nhật / Xóa / Hoàn tác hàng loạt công việc (Bulk Action + Undo 8s)",
          tags: ["Tasks & WBS"],
          parameters: [
            { name: "projectId", in: "path", required: true, schema: { type: "string" } },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/BulkTaskRequest" },
              },
            },
          },
          responses: {
            "200": {
              description: "Kết quả thao tác hàng loạt kèm snapshot trước sửa để Undo",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/BulkTaskResponse" },
                },
              },
            },
          },
        },
      },
      "/api/projects/{projectId}/tasks/export": {
        get: {
          operationId: "exportProjectTasks",
          summary: "Xuất danh sách công việc CSV UTF-8 BOM streaming hoặc Excel .xlsx (chống Formula Injection)",
          tags: ["Tasks & WBS"],
          parameters: [
            { name: "projectId", in: "path", required: true, schema: { type: "string" } },
            { name: "format", in: "query", required: false, schema: { type: "string", enum: ["csv", "xlsx"] } },
          ],
          responses: {
            "200": {
              description: "Luồng tệp CSV/XLSX tải xuống",
            },
          },
        },
      },
      "/api/projects/{projectId}/tasks/import": {
        post: {
          operationId: "importProjectTasks",
          summary: "Nhập công việc từ CSV (hỗ trợ Dry-Run kiểm định Zod, tối đa 5.000 dòng / 5 MB)",
          tags: ["Tasks & WBS"],
          parameters: [
            { name: "projectId", in: "path", required: true, schema: { type: "string" } },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ImportTasksRequest" },
              },
            },
          },
          responses: {
            "200": {
              description: "Kết quả kiểm định Dry-Run hoặc nhập thành công",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ImportTasksResponse" },
                },
              },
            },
          },
        },
      },
      "/api/push/web-subscribe": {
        post: {
          operationId: "subscribeWebPush",
          summary: "Đăng ký thiết bị nhận Web Push VAPID (kiểm định SSRF + TransactionalOutbox)",
          tags: ["Mobile PWA & Push"],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/WebPushSubscribeRequest" },
              },
            },
          },
          responses: {
            "201": {
              description: "Đã đăng ký thành công thiết bị nhận Web Push",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/WebPushSubscribeResponse" },
                },
              },
            },
          },
        },
        delete: {
          operationId: "unsubscribeWebPush",
          summary: "Hủy đăng ký thiết bị nhận Web Push VAPID",
          tags: ["Mobile PWA & Push"],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/WebPushUnsubscribeRequest" },
              },
            },
          },
          responses: {
            "200": {
              description: "Đã hủy đăng ký Web Push",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/WebPushSubscribeResponse" },
                },
              },
            },
          },
        },
      },
      "/api/time-logs/start": {
        post: {
          operationId: "startSingleSessionTimer",
          summary: "Bật đồng hồ TimeLog đơn phiên (BR-06, tự chốt phiên cũ & phát SSE TIMER_SWITCHED)",
          tags: ["TimeLog & Timesheet"],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/StartTimerRequest" },
              },
            },
          },
          responses: {
            "201": {
              description: "Phiên TimeLog mới đã được bật",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      timeLog: { $ref: "#/components/schemas/TimeLog" },
                      stoppedIds: { type: "array", items: { type: "string" } },
                    },
                  },
                },
              },
            },
            "423": {
              description: "Tuần đã bị khóa sổ Timesheet (BR-07)",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiError" },
                },
              },
            },
          },
        },
      },
      "/api/timesheets": {
        get: {
          operationId: "listWeeklyTimesheets",
          summary: "Danh sách bảng chấm công tuần (Weekly Timesheet)",
          tags: ["TimeLog & Timesheet"],
          responses: {
            "200": {
              description: "Danh sách TimesheetApproval",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      timesheets: { type: "array", items: { $ref: "#/components/schemas/TimesheetApproval" } },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/api/projects/{projectId}/docs": {
        get: {
          operationId: "listProjectDocs",
          summary: "Danh sách tài liệu tri thức dự án (ProjectDoc + SOP)",
          tags: ["Project Docs"],
          parameters: [
            { name: "projectId", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": {
              description: "Danh sách tài liệu dự án",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      docs: { type: "array", items: { $ref: "#/components/schemas/ProjectDoc" } },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/api/projects/{projectId}/custom-fields": {
        get: {
          operationId: "listProjectCustomFields",
          summary: "Danh sách định nghĩa trường động JSONB của dự án (EC-12)",
          tags: ["Custom Fields & Workflows"],
          parameters: [
            { name: "projectId", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": {
              description: "Danh sách CustomFieldDefinition",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      fields: { type: "array", items: { $ref: "#/components/schemas/CustomFieldDefinition" } },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/api/projects/{projectId}/workflows": {
        get: {
          operationId: "listProjectWorkflowTemplates",
          summary: "Danh sách 4 mẫu quy trình ngành chuẩn & quy trình dự án (BR-18)",
          tags: ["Custom Fields & Workflows"],
          parameters: [
            { name: "projectId", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": {
              description: "Danh sách WorkflowTemplate",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      templates: { type: "array", items: { $ref: "#/components/schemas/WorkflowTemplate" } },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/api/projects/{projectId}/recurring-rules": {
        get: {
          operationId: "listProjectRecurringRules",
          summary: "Danh sách quy tắc công việc lặp lại định kỳ (UTC+7 trừ ngày lễ VN)",
          tags: ["Recurring & Migration"],
          parameters: [
            { name: "projectId", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": {
              description: "Danh sách RecurringRule",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      rules: { type: "array", items: { $ref: "#/components/schemas/RecurringRule" } },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/api/projects/{projectId}/migrate-external": {
        post: {
          operationId: "migrateExternalTasks",
          summary: "Nhập di trú dữ liệu từ Jira, Trello, Asana sang dự án KZTEK",
          tags: ["Recurring & Migration"],
          parameters: [
            { name: "projectId", in: "path", required: true, schema: { type: "string" } },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ExternalMigrationRequest" },
              },
            },
          },
          responses: {
            "201": {
              description: "Nhập di trú thành công",
              content: {
                "application/json": {
                  schema: { type: "object" },
                },
              },
            },
          },
        },
      },
      "/api/working-calendars": {
        get: {
          operationId: "listWorkingCalendars",
          summary: "Danh sách lịch làm việc & ngày nghỉ lễ Việt Nam phục vụ động cơ SLA (EC-04)",
          tags: ["SLA & Customer Portal 2.0"],
          responses: {
            "200": {
              description: "Danh sách WorkingCalendar",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      calendars: { type: "array", items: { $ref: "#/components/schemas/WorkingCalendar" } },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/api/uploads/sessions": {
        post: {
          operationId: "createChunkedUploadSession",
          summary: "Khởi tạo phiên tải phân mảnh 1MB kèm Idempotency-Key 72h (EC-01)",
          tags: ["Chunked Resumable Upload"],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateUploadSessionRequest" },
              },
            },
          },
          responses: {
            "201": {
              description: "Phiên tải lên đã sẵn sàng hoặc tái sử dụng theo Idempotency-Key",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/UploadSession" },
                },
              },
            },
          },
        },
      },
      "/api/tickets/{ticketId}/acceptance-pdf": {
        post: {
          operationId: "generateAcceptancePdfAndSendZns",
          summary: "Kết xuất Biên bản Nghiệm thu PDF và đẩy Zalo ZNS tuân thủ trần 15 phút (BR-08)",
          tags: ["SLA & Customer Portal 2.0"],
          parameters: [
            { name: "ticketId", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": {
              description: "Đã xuất PDF và ghi nhận trạng thái Zalo ZNS",
              content: { "application/json": { schema: { type: "object" } } },
            },
          },
        },
      },
      "/api/tickets/track/{code}/csat": {
        post: {
          operationId: "submitTicketCsat",
          summary: "Khách hàng chấm CSAT 1–5 sao (<= 2 sao tự REOPEN mức URGENT < 2s — BR-15)",
          tags: ["SLA & Customer Portal 2.0"],
          security: [],
          parameters: [
            { name: "code", in: "path", required: true, schema: { type: "string" } },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CsatSubmitRequest" },
              },
            },
          },
          responses: {
            "201": {
              description: "Kết quả đánh giá CSAT & tự động mở lại nếu <= 2 sao",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/CsatSubmitResponse" },
                },
              },
            },
          },
        },
      },
      "/api/portal/b2b/tickets": {
        get: {
          operationId: "listB2bOrganizationTickets",
          summary: "Cổng B2B tra cứu toàn bộ phiếu theo tổ chức (X-Portal-Api-Key, 0% internalNotes — BR-16)",
          tags: ["SLA & Customer Portal 2.0"],
          security: [],
          responses: {
            "200": {
              description: "Danh sách phiếu thuộc tổ chức B2B đã cô lập tenant",
              content: { "application/json": { schema: { type: "object" } } },
            },
          },
        },
      },
      "/api/portal/faq": {
        get: {
          operationId: "listPublicFaqArticles",
          summary: "Kho tri thức công khai FAQ (chỉ bài viết isPublished = true)",
          tags: ["SLA & Customer Portal 2.0"],
          security: [],
          responses: {
            "200": {
              description: "Danh sách bài viết FAQ",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      articles: { type: "array", items: { $ref: "#/components/schemas/PublicKbArticle" } },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/api/webhooks/git/{provider}": {
        post: {
          operationId: "receiveGitPrWebhook",
          summary: "Webhook GitHub/GitLab PR Merged (Fail-Closed HMAC-SHA256) tự đóng Task [Closes KEY-N] (< 3s)",
          tags: ["Git DevOps Integration"],
          security: [],
          parameters: [
            { name: "provider", in: "path", required: true, schema: { type: "string", enum: ["github", "gitlab"] } },
          ],
          responses: {
            "200": {
              description: "Kết quả xử lý PR merged webhook",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/GitWebhookResponse" },
                },
              },
            },
          },
        },
      },
      "/api/ai/status": {
        get: {
          operationId: "getSovereignAiStatus",
          summary: "Trạng thái Sovereign AI Copilot (LOCAL_ONLY / HYBRID_CLOUD / HEURISTIC_ONLY & Egress Telemetry)",
          tags: ["Wave 3 — Sovereign AI (PLAN-09)"],
          responses: {
            "200": {
              description: "Trạng thái chủ quyền AI và Circuit Breaker",
              content: { "application/json": { schema: { $ref: "#/components/schemas/AiStatusResponse" } } },
            },
          },
        },
        put: {
          operationId: "updateSovereignAiMode",
          summary: "Cập nhật chế độ chủ quyền AI (chỉ ADMIN)",
          tags: ["Wave 3 — Sovereign AI (PLAN-09)"],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/AiConfigUpdate" } } },
          },
          responses: {
            "200": {
              description: "Trạng thái AI sau cập nhật",
              content: { "application/json": { schema: { $ref: "#/components/schemas/AiStatusResponse" } } },
            },
          },
        },
      },
      "/api/ai/wbs-decompose": {
        post: {
          operationId: "aiWbsDecompose",
          summary: "Bóc tách yêu cầu thành bản nháp WBS 4 tầng Human-in-the-Loop (BR-12)",
          tags: ["Wave 3 — Sovereign AI (PLAN-09)"],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/WbsDecomposeRequest" } } },
          },
          responses: {
            "200": {
              description: "Bản nháp cây WBS (previewOnly: true)",
              content: { "application/json": { schema: { $ref: "#/components/schemas/WbsDecomposeResponse" } } },
            },
          },
        },
      },
      "/api/ai/nl-filter": {
        post: {
          operationId: "aiNaturalLanguageFilter",
          summary: "Chuyển truy vấn tiếng Việt tự nhiên thành mảng Filter Chips (Ctrl+K)",
          tags: ["Wave 3 — Sovereign AI (PLAN-09)"],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/NlFilterRequest" } } },
          },
          responses: {
            "200": {
              description: "Danh sách Filter Chips",
              content: { "application/json": { schema: { $ref: "#/components/schemas/NlFilterResponse" } } },
            },
          },
        },
      },
      "/api/ai/voice-to-task": {
        post: {
          operationId: "aiVoiceToTask",
          summary: "Chuyển âm thanh / transcript hiện trường thành bản nháp Task (Faster-Whisper LAN)",
          tags: ["Wave 3 — Sovereign AI (PLAN-09)"],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/VoiceToTaskRequest" } } },
          },
          responses: {
            "200": {
              description: "Bản nháp Task (previewOnly: true)",
              content: { "application/json": { schema: { $ref: "#/components/schemas/VoiceToTaskResponse" } } },
            },
          },
        },
      },
      "/api/ai/rag/query": {
        post: {
          operationId: "aiHybridRagQuery",
          summary: "Truy vấn tri thức Hybrid RAG tiền lọc SQL RBAC bắt buộc (EC-05)",
          tags: ["Wave 3 — Sovereign AI (PLAN-09)"],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/RagQueryRequest" } } },
          },
          responses: {
            "200": {
              description: "Câu trả lời kèm trích dẫn đã lọc RBAC",
              content: { "application/json": { schema: { $ref: "#/components/schemas/RagQueryResponse" } } },
            },
          },
        },
      },
      "/api/portal/ai-deflect": {
        post: {
          operationId: "portalAiDeflect",
          summary: "Gợi ý bài viết FAQ công khai tức thì trên Customer Portal (Public rate-limit 15/min/IP, 0% internalNotes)",
          tags: ["Wave 3 — Sovereign AI (PLAN-09)"],
          security: [],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/PortalDeflectRequest" } } },
          },
          responses: {
            "200": {
              description: "Danh sách bài viết FAQ gợi ý",
              content: { "application/json": { schema: { $ref: "#/components/schemas/PortalDeflectResponse" } } },
            },
          },
        },
      },
      "/api/ai/triage-ticket": {
        post: {
          operationId: "aiTriageTicket",
          summary: "Phát hiện trùng lặp phiếu >= 85% và gợi ý phân công xử lý",
          tags: ["Wave 3 — Sovereign AI (PLAN-09)"],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/TriageTicketRequest" } } },
          },
          responses: {
            "200": {
              description: "Kết quả phân loại và cảnh báo trùng lặp",
              content: { "application/json": { schema: { $ref: "#/components/schemas/TriageTicketResponse" } } },
            },
          },
        },
      },
      "/api/automations": {
        get: {
          operationId: "listAutomationRules",
          summary: "Danh sách quy tắc No-Code Visual Automation & 12 mẫu sẵn có",
          tags: ["Wave 3 — No-Code Automation (PLAN-10)"],
          responses: {
            "200": { description: "Danh sách quy tắc & templates", content: { "application/json": { schema: { type: "object" } } } },
          },
        },
        post: {
          operationId: "createAutomationRule",
          summary: "Tạo quy tắc Automation mới (When-If-Then, maxHops <= 3)",
          tags: ["Wave 3 — No-Code Automation (PLAN-10)"],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/CreateAutomationRule" } } },
          },
          responses: {
            "201": { description: "Tạo thành công", content: { "application/json": { schema: { type: "object" } } } },
          },
        },
      },
      "/api/projects/{projectId}/automations/execute": {
        post: {
          operationId: "executeProjectAutomations",
          summary: "Thực thi quy tắc Automation theo sự kiện với Loop Guard hopCount <= 3",
          tags: ["Wave 3 — No-Code Automation (PLAN-10)"],
          parameters: [{ name: "projectId", in: "path", required: true, schema: { type: "string" } }],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/ExecuteAutomation" } } },
          },
          responses: {
            "200": { description: "Kết quả thực thi / LOOP_ABORTED", content: { "application/json": { schema: { type: "object" } } } },
          },
        },
      },
      "/api/portfolio/summary": {
        get: {
          operationId: "getPortfolioSummary",
          summary: "Tổng hợp sức khỏe 100+ dự án (BR-17 P95 < 120ms, lọc tài chính FieldPolicyGuard US-012)",
          tags: ["Wave 3 — Portfolio & Enterprise (PLAN-11)"],
          responses: {
            "200": {
              description: "Bảng tổng hợp Portfolio 100+ dự án",
              content: { "application/json": { schema: { $ref: "#/components/schemas/PortfolioSummaryResponse" } } },
            },
          },
        },
      },
      "/api/portfolio/export": {
        get: {
          operationId: "exportExecutivePortfolio",
          summary: "Xuất báo cáo giao ban 1 chạm (DOCX / PDF / XLSX thuần TypeScript)",
          tags: ["Wave 3 — Portfolio & Enterprise (PLAN-11)"],
          parameters: [
            { name: "format", in: "query", required: false, schema: { type: "string", enum: ["docx", "pdf", "xlsx"] } },
          ],
          responses: {
            "200": { description: "Tệp nhị phân báo cáo DOCX/PDF/XLSX" },
          },
        },
      },
      "/api/okrs": {
        get: {
          operationId: "listCompanyOkrs",
          summary: "Danh sách cây Company OKRs & tiến độ cuộn từ dự án liên kết",
          tags: ["Wave 3 — Portfolio & Enterprise (PLAN-11)"],
          responses: {
            "200": { description: "Danh sách OKRs", content: { "application/json": { schema: { type: "object" } } } },
          },
        },
        post: {
          operationId: "createCompanyOkr",
          summary: "Tạo mới Company OKR kèm Key Results",
          tags: ["Wave 3 — Portfolio & Enterprise (PLAN-11)"],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/CreateCompanyOkr" } } },
          },
          responses: {
            "201": { description: "Tạo thành công", content: { "application/json": { schema: { type: "object" } } } },
          },
        },
      },
      "/api/auth/2fa/setup": {
        post: {
          operationId: "setupTotpTwoFactor",
          summary: "Khởi tạo TOTP 2FA (RFC 6238, AES-256-GCM & 8 backup codes SHA-256)",
          tags: ["Wave 3 — Zero-Trust Security (ASVS L2)"],
          responses: {
            "200": {
              description: "URI otpauth:// và 8 mã dự phòng dùng 1 lần",
              content: { "application/json": { schema: { $ref: "#/components/schemas/TwoFactorSetupResponse" } } },
            },
          },
        },
      },
      "/api/auth/2fa/verify": {
        post: {
          operationId: "verifyTotpTwoFactor",
          summary: "Xác thực mã TOTP 6 chữ số (±30s) hoặc mã dự phòng để kích hoạt 2FA",
          tags: ["Wave 3 — Zero-Trust Security (ASVS L2)"],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/TwoFactorVerifyRequest" } } },
          },
          responses: {
            "200": { description: "Xác thực thành công", content: { "application/json": { schema: { type: "object" } } } },
          },
        },
      },
      "/api/auth/sso/{providerId}": {
        get: {
          operationId: "initiateSsoFlow",
          summary: "Khởi tạo luồng SSO OIDC/SAML/LDAP (trả state & nonce ký HMAC-SHA256 chống CSRF)",
          tags: ["Wave 3 — Zero-Trust Security (ASVS L2)"],
          security: [],
          parameters: [{ name: "providerId", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": { description: "Thông tin chuyển hướng SSO kèm state/nonce" },
          },
        },
        post: {
          operationId: "handleSsoCallback",
          summary: "Xác thực callback SSO Fail-Closed (bắt buộc state HMAC cho OIDC/SAML/LDAP, rate-limit 10/min/IP)",
          tags: ["Wave 3 — Zero-Trust Security (ASVS L2)"],
          security: [],
          parameters: [{ name: "providerId", in: "path", required: true, schema: { type: "string" } }],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/SsoCallbackPayload" } } },
          },
          responses: {
            "200": { description: "Đăng nhập SSO thành công" },
            "401": { description: "Xác thực SSO thất bại (Fail-Closed)" },
          },
        },
      },
      "/api/security/audit-logs/verify": {
        get: {
          operationId: "verifyAuditHashChain",
          summary: "Xác minh toàn vẹn chuỗi băm SHA-256 SecurityAuditLog (bảo vệ bởi PG17 Trigger 42501)",
          tags: ["Wave 3 — Zero-Trust Security (ASVS L2)"],
          responses: {
            "200": {
              description: "Kết quả kiểm chứng chuỗi băm SHA-256",
              content: { "application/json": { schema: { $ref: "#/components/schemas/AuditChainVerifyResponse" } } },
            },
          },
        },
      },
      "/api/security/remote-wipe": {
        post: {
          operationId: "issueDeviceRemoteWipe",
          summary: "Phát lệnh Remote Wipe thu hồi thiết bị & trả 403 ACCOUNT_DEACTIVATED (EC-11, chỉ ADMIN)",
          tags: ["Wave 3 — Zero-Trust Security (ASVS L2)"],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/IssueRemoteWipeRequest" } } },
          },
          responses: {
            "201": { description: "Đã phát lệnh Remote Wipe & ghi AuditLog" },
          },
        },
        patch: {
          operationId: "acknowledgeDeviceRemoteWipe",
          summary: "Thiết bị xác nhận đã xóa sạch SQLite & bộ đệm ảnh cục bộ",
          tags: ["Wave 3 — Zero-Trust Security (ASVS L2)"],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/AcknowledgeRemoteWipe" } } },
          },
          responses: {
            "200": { description: "Đã ghi nhận EXECUTED" },
          },
        },
      },
      "/api/calendar/ical": {
        get: {
          operationId: "getSignedIcalFeed",
          summary: "Nguồn cấp iCalendar RFC 5545 (.ics) ký bằng icalFeedTokenHash cho Google/Outlook Calendar",
          tags: ["Wave 3 — Portfolio & Enterprise (PLAN-11)"],
          security: [],
          parameters: [{ name: "token", in: "query", required: true, schema: { type: "string" } }],
          responses: {
            "200": { description: "Nội dung text/calendar (.ics)" },
          },
        },
      },
      "/api/reports/weekly-sla-briefing": {
        get: {
          operationId: "getWeeklySlaBriefing",
          summary: "Bản tin tổng hợp SLA / CSAT / Dự án rủi ro hàng tuần qua Sovereign AI",
          tags: ["Wave 3 — Portfolio & Enterprise (PLAN-11)"],
          responses: {
            "200": {
              description: "Bản tin tổng hợp SLA tuần",
              content: { "application/json": { schema: { $ref: "#/components/schemas/WeeklySlaBriefingResponse" } } },
            },
          },
        },
      },
    },
  };
}
