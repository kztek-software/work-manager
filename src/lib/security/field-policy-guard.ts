export interface PolicyUserContext {
  id: string;
  role: string; // ADMIN | MEMBER | VIEWER
  allowedProjectIds?: string[];
  projectRoles?: Record<string, string>; // { [projectId]: "OWNER" | "ADMIN" | "MEMBER" | "VIEWER" }
}

export interface AiWhereClauseOptions {
  portalPublicOnly?: boolean;
  projectId?: string;
}

export interface AiSqlWhereClause {
  sql: string;
  params: unknown[];
  allowedProjectIds: string[];
  isPortalPublicOnly: boolean;
  allowInternalTickets: boolean;
}

const FINANCIAL_KEYS = [
  "costRate",
  "budgetHours",
  "hourlyCostRate",
  "estimatedCost",
  "budgetSpent",
  "actualCost",
] as const;

/**
 * Kiểm tra quyền xem các trường tài chính nhạy cảm (US-012).
 * Chỉ trả về true cho ADMIN hệ thống hoặc OWNER của dự án.
 */
export function canViewFinancialFields(
  user: PolicyUserContext | null | undefined,
  projectRole?: string | null
): boolean {
  if (!user) return false;
  const sysRole = (user.role || "").toUpperCase();
  if (sysRole === "ADMIN") return true;
  if (projectRole && projectRole.toUpperCase() === "OWNER") return true;
  return false;
}

/**
 * Che số điện thoại chuẩn 0904***889 (giữ 4 chữ số đầu và 3 chữ số cuối).
 * Giữ nguyên cho ADMIN / OWNER nếu không bật cờ forceMask.
 */
export function maskPhone(
  phone: string | null | undefined,
  user?: PolicyUserContext | null,
  options?: { projectRole?: string | null; forceMask?: boolean }
): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  if (!trimmed) return null;

  if (!options?.forceMask && canViewFinancialFields(user, options?.projectRole)) {
    return trimmed;
  }

  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 7) {
    return `${trimmed.slice(0, 2)}***`;
  }
  const prefix = digits.slice(0, 4);
  const suffix = digits.slice(-3);
  return `${prefix}***${suffix}`;
}

export const maskPhoneNumber = maskPhone;

/**
 * Cắt bỏ hoàn toàn các trường tài chính (không trả null/0) và che SĐT theo vai trò (US-012).
 */
export function maskTaskForRole<T extends Record<string, unknown>>(
  task: T,
  user: PolicyUserContext | null | undefined,
  projectRole?: string | null
): T {
  const clone: Record<string, unknown> = { ...task };
  const canViewFinance = canViewFinancialFields(user, projectRole);

  if (!canViewFinance) {
    for (const key of FINANCIAL_KEYS) {
      if (key in clone) {
        delete clone[key];
      }
    }
  }

  if (typeof clone.contactPhone === "string") {
    clone.contactPhone = maskPhone(clone.contactPhone, user, { projectRole });
  }
  if (typeof clone.customerPhone === "string") {
    clone.customerPhone = maskPhone(clone.customerPhone, user, { projectRole });
  }

  return clone as T;
}

/**
 * Làm sạch phần tử Portfolio theo FieldPolicyGuard (dùng chung cho PLAN-11 Bước 2.2).
 */
export function sanitizePortfolioItem<T extends Record<string, unknown>>(
  item: T,
  user: PolicyUserContext | null | undefined,
  projectRole?: string | null
): T {
  const clone: Record<string, unknown> = { ...item };
  if (!canViewFinancialFields(user, projectRole)) {
    for (const key of FINANCIAL_KEYS) {
      if (key in clone) {
        delete clone[key];
      }
    }
  }
  return clone as T;
}

/**
 * Xây dựng mệnh đề tiền lọc SQL RBAC bắt buộc cho Hybrid RAG (EC-05 & BR-16).
 * Khóa cứng:
 * - Portal Public: CHỈ được đọc visibilityScope = 'PUBLIC_KB' AND isInternalOnly = false.
 * - Nội bộ: CHỈ được đọc chunk thuộc allowedProjectIds (hoặc PUBLIC_KB); không phải ADMIN/OWNER thì chặn isInternalOnly của TICKET.
 */
export function buildAiWhereClause(
  user: PolicyUserContext | null | undefined,
  opts: AiWhereClauseOptions = {}
): AiSqlWhereClause {
  if (opts.portalPublicOnly || !user) {
    return {
      sql: `"visibilityScope" = 'PUBLIC_KB' AND "isInternalOnly" = false`,
      params: [],
      allowedProjectIds: [],
      isPortalPublicOnly: true,
      allowInternalTickets: false,
    };
  }

  const isAdmin = (user.role || "").toUpperCase() === "ADMIN";
  const rawAllowed = Array.isArray(user.allowedProjectIds)
    ? Array.from(new Set(user.allowedProjectIds.filter(Boolean)))
    : [];

  // Nếu có yêu cầu lọc theo 1 projectId cụ thể, kiểm tra nghiêm ngặt user có quyền trong dự án đó không
  if (opts.projectId) {
    const requested = opts.projectId.trim();
    const isPermitted = isAdmin || rawAllowed.includes(requested);
    if (!isPermitted) {
      return {
        sql: `1 = 0`,
        params: [],
        allowedProjectIds: [],
        isPortalPublicOnly: false,
        allowInternalTickets: false,
      };
    }

    const projectRole = user.projectRoles?.[requested];
    const allowInternal = isAdmin || (projectRole?.toUpperCase() === "OWNER");
    const internalFilter = allowInternal
      ? ""
      : ` AND ("sourceType" <> 'TICKET' OR "isInternalOnly" = false)`;

    return {
      sql: `("projectId" = $1 OR "visibilityScope" = 'PUBLIC_KB')${internalFilter}`,
      params: [requested],
      allowedProjectIds: [requested],
      isPortalPublicOnly: false,
      allowInternalTickets: allowInternal,
    };
  }

  if (isAdmin) {
    return {
      sql: `TRUE`,
      params: [],
      allowedProjectIds: rawAllowed,
      isPortalPublicOnly: false,
      allowInternalTickets: true,
    };
  }

  if (rawAllowed.length === 0) {
    return {
      sql: `"visibilityScope" = 'PUBLIC_KB' AND "isInternalOnly" = false`,
      params: [],
      allowedProjectIds: [],
      isPortalPublicOnly: false,
      allowInternalTickets: false,
    };
  }

  return {
    sql: `(("projectId" = ANY($1::text[]) AND ("sourceType" <> 'TICKET' OR "isInternalOnly" = false)) OR ("visibilityScope" = 'PUBLIC_KB' AND "isInternalOnly" = false))`,
    params: [rawAllowed],
    allowedProjectIds: rawAllowed,
    isPortalPublicOnly: false,
    allowInternalTickets: false,
  };
}

export const FieldPolicyGuard = {
  canViewFinancialFields,
  maskPhone,
  maskPhoneNumber,
  maskTaskForRole,
  sanitizePortfolioItem,
  buildAiWhereClause,
};
