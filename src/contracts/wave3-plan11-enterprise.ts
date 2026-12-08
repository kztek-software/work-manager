import { z } from "zod";

// ============================================================================
// 1. EXECUTIVE PORTFOLIO 100+ (BR-17) & EXPORT
// ============================================================================

export const HealthStatusSchema = z.enum(["GREEN", "AMBER", "RED"]);

export const PortfolioProjectItemSchema = z.object({
  id: z.string(),
  key: z.string(),
  name: z.string(),
  status: z.string(),
  color: z.string(),
  healthScore: z.number().min(0).max(100),
  healthStatus: HealthStatusSchema,
  healthOverride: HealthStatusSchema.nullable().optional(),
  progressScore: z.number().min(0).max(40),
  scheduleScore: z.number().min(0).max(30),
  slaBudgetScore: z.number().min(0).max(30),
  avgProgress: z.number().min(0).max(100),
  totalTasks: z.number().int().min(0),
  doneTasks: z.number().int().min(0),
  overdueTasks: z.number().int().min(0),
  blockedTasks: z.number().int().min(0),
  slaBreachedTickets: z.number().int().min(0),
  loggedHours: z.number().min(0),
  targetEndDate: z.string().nullable().optional(),
  // Financial fields stripped by FieldPolicyGuard for non-ADMIN/OWNER roles
  budgetHours: z.number().nullable().optional(),
  costRate: z.number().nullable().optional(),
  estimatedCost: z.number().nullable().optional(),
});

export const PortfolioSummaryResponseSchema = z.object({
  generatedAt: z.string(),
  durationMs: z.number().min(0),
  totals: z.object({
    totalProjects: z.number().int().min(0),
    greenCount: z.number().int().min(0),
    amberCount: z.number().int().min(0),
    redCount: z.number().int().min(0),
    avgHealthScore: z.number().min(0).max(100),
    totalTasks: z.number().int().min(0),
    overdueTasks: z.number().int().min(0),
    slaBreachedTickets: z.number().int().min(0),
  }),
  projects: z.array(PortfolioProjectItemSchema),
});

export const PortfolioExportFormatSchema = z.enum(["docx", "pdf", "xlsx"]);

// ============================================================================
// 2. COMPANY OKRs & PROJECT ROLLUP
// ============================================================================

export const OkrQuarterSchema = z.enum(["Q1", "Q2", "Q3", "Q4"]);
export const OkrStatusSchema = z.enum(["ON_TRACK", "AT_RISK", "BEHIND", "COMPLETED"]);
export const OkrMetricTypeSchema = z.enum(["PERCENT", "NUMBER", "CURRENCY", "PROJECT_ROLLUP"]);

export const CreateOkrKeyResultSchema = z.object({
  title: z.string().trim().min(2).max(200),
  metricType: OkrMetricTypeSchema.default("PERCENT"),
  startValue: z.number().default(0),
  targetValue: z.number().default(100),
  currentValue: z.number().default(0),
  unit: z.string().trim().max(24).default("%"),
  weight: z.number().positive().max(100).default(1),
});

export const CreateCompanyOkrSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(2000).optional(),
  quarter: OkrQuarterSchema,
  year: z.number().int().min(2020).max(2100),
  ownerId: z.string().min(1).optional(),
  keyResults: z.array(CreateOkrKeyResultSchema).max(20).optional(),
});

export const UpdateCompanyOkrSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  quarter: OkrQuarterSchema.optional(),
  year: z.number().int().min(2020).max(2100).optional(),
  status: OkrStatusSchema.optional(),
  keyResultUpdate: z
    .object({
      id: z.string().min(1),
      currentValue: z.number().optional(),
      targetValue: z.number().optional(),
      title: z.string().trim().min(2).max(200).optional(),
      weight: z.number().positive().max(100).optional(),
    })
    .optional(),
});

export const LinkOkrProjectSchema = z.object({
  keyResultId: z.string().min(1),
  projectId: z.string().min(1),
  weight: z.number().positive().max(100).default(1),
});

// ============================================================================
// 3. TOTP 2FA (RFC 6238)
// ============================================================================

export const TwoFactorSetupResponseSchema = z.object({
  secretBase32: z.string().min(16),
  otpauthUrl: z.string().startsWith("otpauth://totp/"),
  backupCodes: z.array(z.string()).length(8),
  isEnabled: z.boolean(),
});

export const TwoFactorVerifyRequestSchema = z.object({
  code: z.string().trim().min(6).max(16),
});

export const TwoFactorDisableRequestSchema = z.object({
  code: z.string().trim().min(6).max(16).optional(),
});

// ============================================================================
// 4. ENTERPRISE SSO (OIDC / SAML 2.0 / LDAP)
// ============================================================================

export const SsoProviderTypeSchema = z.enum(["OIDC", "SAML", "LDAP"]);

export const UpsertSsoProviderSchema = z.object({
  id: z.string().min(1).optional(),
  providerType: SsoProviderTypeSchema,
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/, "Slug chỉ cho phép chữ thường, số và dấu gạch ngang"),
  issuerUrl: z.string().trim().url(),
  clientId: z.string().trim().max(256).optional().nullable(),
  clientSecret: z.string().max(1024).optional().nullable(),
  metadataJson: z.record(z.string(), z.unknown()).default({}),
  defaultRole: z.enum(["ADMIN", "MEMBER", "VIEWER"]).default("MEMBER"),
  isEnabled: z.boolean().default(false),
});

export const SsoCallbackPayloadSchema = z.object({
  state: z.string().min(8).optional(),
  nonce: z.string().min(8).optional(),
  email: z.string().email().optional(),
  name: z.string().trim().min(1).max(120).optional(),
  externalId: z.string().min(1).optional(),
  samlAssertion: z.string().optional(),
  ldapUsername: z.string().optional(),
  ldapBindVerified: z.boolean().optional(),
});

// ============================================================================
// 5. SECURITY AUDIT LOG (SHA-256 HASH CHAIN)
// ============================================================================

export const SecurityAuditLogQuerySchema = z.object({
  action: z.string().trim().max(80).optional(),
  actorId: z.string().trim().max(64).optional(),
  resourceType: z.string().trim().max(48).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export const AuditChainVerifyResponseSchema = z.object({
  valid: z.boolean(),
  checkedCount: z.number().int().min(0),
  brokenAtSequence: z.number().int().optional(),
  latestHash: z.string().nullable(),
});

// ============================================================================
// 6. REMOTE WIPE (EC-11)
// ============================================================================

export const RemoteWipePlatformSchema = z.enum(["ANDROID", "IOS", "WINDOWS"]);

export const IssueRemoteWipeRequestSchema = z.object({
  userId: z.string().min(1),
  deviceId: z.string().trim().min(1).max(128).default("*"),
  platform: RemoteWipePlatformSchema.default("ANDROID"),
  reason: z.string().trim().min(3).max(500),
  deactivateAccount: z.boolean().default(true),
});

export const AcknowledgeRemoteWipeSchema = z.object({
  deviceId: z.string().trim().min(1).max(128),
  tokenId: z.string().min(1).optional(),
});

// ============================================================================
// 7. CALENDAR SYNC (GOOGLE / OUTLOOK / ICAL) & WEEKLY SLA BRIEFING
// ============================================================================

export const CalendarProviderSchema = z.enum(["GOOGLE", "OUTLOOK", "ICAL"]);
export const CalendarSyncDirectionSchema = z.enum(["ONE_WAY", "TWO_WAY"]);

export const UpsertCalendarSyncSchema = z.object({
  provider: CalendarProviderSchema,
  accountEmail: z.string().email().optional().nullable(),
  accessToken: z.string().max(4096).optional().nullable(),
  refreshToken: z.string().max(4096).optional().nullable(),
  syncDirection: CalendarSyncDirectionSchema.default("TWO_WAY"),
  isEnabled: z.boolean().default(true),
  regenerateIcalToken: z.boolean().default(false),
});

export const WeeklySlaBriefingResponseSchema = z.object({
  generatedAt: z.string(),
  periodDays: z.number().int().min(1),
  slaCompliancePercent: z.number().min(0).max(100),
  avgCsatRating: z.number().min(0).max(5).nullable(),
  csatResponseCount: z.number().int().min(0),
  atRiskProjects: z.array(
    z.object({
      id: z.string(),
      key: z.string(),
      name: z.string(),
      healthStatus: HealthStatusSchema,
      healthScore: z.number(),
      overdueTasks: z.number().int(),
      slaBreachedTickets: z.number().int(),
    })
  ),
  executiveSummary: z.string(),
  recommendations: z.array(z.string()),
  provider: z.string(),
});

export type HealthStatus = z.infer<typeof HealthStatusSchema>;
export type PortfolioProjectItem = z.infer<typeof PortfolioProjectItemSchema>;
export type PortfolioSummaryResponse = z.infer<typeof PortfolioSummaryResponseSchema>;
export type UpsertSsoProviderInput = z.infer<typeof UpsertSsoProviderSchema>;
export type IssueRemoteWipeInput = z.infer<typeof IssueRemoteWipeRequestSchema>;
