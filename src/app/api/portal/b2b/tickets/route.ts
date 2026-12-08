import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, createRateLimitResponse, getClientIp } from "@/lib/rate-limit";

function hashPortalApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey.trim(), "utf8").digest("hex");
}

/**
 * GET /api/portal/b2b/tickets (Public Allowlist #11)
 * Cổng doanh nghiệp B2B: xác thực `X-Portal-Api-Key` (SHA-256), cô lập nghiêm ngặt theo `b2bOrgId`,
 * cắt sạch 100% `internalNotes` và bình luận `isInternalOnly = true` (BR-16).
 */
export async function GET(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    const rl = checkRateLimit(`b2b_portal:${clientIp}`, {
      maxRequests: 60,
      windowMs: 60 * 1000,
    });
    if (!rl.success) {
      return createRateLimitResponse("Quá nhiều lượt truy cập B2B Portal. Vui lòng thử lại sau.", rl);
    }

    const rawApiKey = req.headers.get("x-portal-api-key")?.trim();
    if (!rawApiKey) {
      return NextResponse.json(
        { error: "Thiếu khóa xác thực tổ chức (X-Portal-Api-Key)", code: "MISSING_PORTAL_API_KEY" },
        { status: 401 }
      );
    }

    const apiKeyHash = hashPortalApiKey(rawApiKey);
    const org = await prisma.b2bOrganization.findUnique({
      where: { portalApiKeyHash: apiKeyHash },
      select: {
        id: true,
        name: true,
        code: true,
        slaTier: true,
        isActive: true,
      },
    });

    if (!org || !org.isActive) {
      return NextResponse.json(
        { error: "Khóa xác thực tổ chức B2B không hợp lệ hoặc đã bị vô hiệu hóa", code: "INVALID_PORTAL_API_KEY" },
        { status: 403 }
      );
    }

    const statusFilter = req.nextUrl.searchParams.get("status")?.trim().toUpperCase() || undefined;

    // Cô lập tuyệt đối theo b2bOrgId và KHÔNG chọn internalNotes (BR-16)
    const tickets = await prisma.customerTicket.findMany({
      where: {
        b2bOrgId: org.id,
        ...(statusFilter ? { status: statusFilter } : {}),
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        trackingCode: true,
        title: true,
        description: true,
        type: true,
        status: true,
        priority: true,
        customerName: true,
        customerEmail: true,
        customerPhone: true,
        customerCompany: true,
        resolutionNotes: true,
        resolvedAt: true,
        slaFirstResponseDueAt: true,
        slaResolutionDueAt: true,
        slaPausedAt: true,
        acceptancePdfUrl: true,
        csatRating: true,
        createdAt: true,
        updatedAt: true,
        project: { select: { id: true, name: true, key: true } },
        comments: {
          where: { isInternalOnly: false },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            authorName: true,
            isStaff: true,
            message: true,
            createdAt: true,
          },
        },
      },
    });

    return NextResponse.json({
      organization: {
        id: org.id,
        name: org.name,
        code: org.code,
        slaTier: org.slaTier,
      },
      tickets,
      total: tickets.length,
    });
  } catch (err) {
    console.error("GET /api/portal/b2b/tickets error:", err);
    return NextResponse.json({ error: "Lỗi máy chủ khi tải danh sách phiếu B2B" }, { status: 500 });
  }
}
