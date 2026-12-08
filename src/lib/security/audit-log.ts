import crypto from "node:crypto";
import { prisma } from "../prisma";
import type { Prisma } from "@/generated/prisma/client";

export const GENESIS_AUDIT_HASH =
  "GENESIS_00000000000000000000000000000000000000000000000000000000";

const AUDIT_CHAIN_LOCK_KEY = 927_311_001; // PG advisory lock key cho chuỗi băm tuần tự

export interface AuditHashInput {
  prevHash: string;
  actorId: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  payloadJson: unknown;
  createdAtIso: string;
}

export interface AppendAuditLogInput {
  actorId?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  payloadJson?: Record<string, unknown>;
}

/**
 * Chuẩn hóa JSON theo thứ tự khóa cố định (Canonical JSON) để SHA-256 nhất quán 100%.
 */
export function canonicalizeJson(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeJson(item)).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys
    .map((k) => `${JSON.stringify(k)}:${canonicalizeJson(obj[k])}`)
    .join(",")}}`;
}

/**
 * Tính mã băm SHA-256 cho một bản ghi SecurityAuditLog gắn liền với prevHash.
 */
export function computeAuditEntryHash(input: AuditHashInput): string {
  const canonicalPayload = canonicalizeJson(input.payloadJson ?? {});
  const preimage = [
    input.prevHash,
    input.actorId ?? "",
    input.action,
    input.resourceType,
    input.resourceId ?? "",
    canonicalPayload,
    input.createdAtIso,
  ].join("|");

  return crypto.createHash("sha256").update(preimage, "utf8").digest("hex");
}

export interface AuditChainEntryLike {
  sequenceNo: bigint | number;
  actorId: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  payloadJson: unknown;
  prevHash: string;
  entryHash: string;
  createdAt: Date | string;
}

/**
 * Hàm thuần kiểm chứng toàn vẹn chuỗi băm SHA-256 Hash Chain.
 */
export function verifyAuditHashChainEntries(entries: AuditChainEntryLike[]): {
  valid: boolean;
  checkedCount: number;
  brokenAtSequence?: number;
  latestHash: string | null;
} {
  let expectedPrevHash = GENESIS_AUDIT_HASH;
  let latestHash: string | null = null;

  for (const entry of entries) {
    const seqNum = Number(entry.sequenceNo);
    if (entry.prevHash !== expectedPrevHash) {
      return {
        valid: false,
        checkedCount: entries.length,
        brokenAtSequence: seqNum,
        latestHash,
      };
    }

    const createdAtIso =
      entry.createdAt instanceof Date
        ? entry.createdAt.toISOString()
        : new Date(entry.createdAt).toISOString();

    const recomputed = computeAuditEntryHash({
      prevHash: entry.prevHash,
      actorId: entry.actorId,
      action: entry.action,
      resourceType: entry.resourceType,
      resourceId: entry.resourceId,
      payloadJson: entry.payloadJson,
      createdAtIso,
    });

    if (recomputed !== entry.entryHash) {
      return {
        valid: false,
        checkedCount: entries.length,
        brokenAtSequence: seqNum,
        latestHash,
      };
    }

    expectedPrevHash = entry.entryHash;
    latestHash = entry.entryHash;
  }

  return {
    valid: true,
    checkedCount: entries.length,
    latestHash,
  };
}

/**
 * Ghi bản ghi SecurityAuditLog nối tiếp chuỗi băm SHA-256 trong transaction tuần tự PG17.
 * Tầng DB được bảo vệ bởi Trigger kz_prevent_audit_log_mutation() cấm UPDATE/DELETE/TRUNCATE.
 */
export async function appendAuditLog(input: AppendAuditLogInput) {
  return prisma.$transaction(async (tx) => {
    // Khóa tuần tự giao dịch để đảm bảo không 2 request nào lấy trùng prevHash
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${AUDIT_CHAIN_LOCK_KEY})`;

    const latest = await tx.securityAuditLog.findFirst({
      orderBy: { sequenceNo: "desc" },
      select: { entryHash: true },
    });

    const prevHash = latest?.entryHash ?? GENESIS_AUDIT_HASH;
    const createdAt = new Date();
    const payload = input.payloadJson ?? {};

    const entryHash = computeAuditEntryHash({
      prevHash,
      actorId: input.actorId ?? null,
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId ?? null,
      payloadJson: payload,
      createdAtIso: createdAt.toISOString(),
    });

    const created = await tx.securityAuditLog.create({
      data: {
        actorId: input.actorId ?? null,
        actorEmail: input.actorEmail ?? null,
        actorRole: input.actorRole ?? null,
        action: input.action,
        resourceType: input.resourceType,
        resourceId: input.resourceId ?? null,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent?.slice(0, 256) ?? null,
        payloadJson: payload as Prisma.InputJsonValue,
        prevHash,
        entryHash,
        createdAt,
      },
    });

    return {
      ...created,
      sequenceNo: Number(created.sequenceNo),
    };
  });
}

/**
 * Xác minh toàn bộ chuỗi băm SecurityAuditLog trong CSDL.
 */
export async function verifyAuditHashChain(limit = 5000) {
  const entries = await prisma.securityAuditLog.findMany({
    orderBy: { sequenceNo: "asc" },
    take: limit,
  });
  return verifyAuditHashChainEntries(entries);
}

export async function listSecurityAuditLogs(filters?: {
  action?: string;
  actorId?: string;
  resourceType?: string;
  limit?: number;
}) {
  const rows = await prisma.securityAuditLog.findMany({
    where: {
      ...(filters?.action ? { action: filters.action } : {}),
      ...(filters?.actorId ? { actorId: filters.actorId } : {}),
      ...(filters?.resourceType ? { resourceType: filters.resourceType } : {}),
    },
    orderBy: { sequenceNo: "desc" },
    take: Math.min(200, Math.max(1, filters?.limit ?? 50)),
  });

  return rows.map((row) => ({
    ...row,
    sequenceNo: Number(row.sequenceNo),
  }));
}
