import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";

const createB2bOrgSchema = z.object({
  name: z.string().trim().min(2).max(160),
  code: z.string().trim().min(2).max(48).regex(/^[A-Za-z0-9_-]+$/),
  domain: z.string().trim().max(120).nullable().optional(),
  contactEmail: z.string().trim().email(),
  contactPhone: z.string().trim().max(32).nullable().optional(),
  slaTier: z.enum(["STANDARD", "GOLD", "ENTERPRISE"]).default("STANDARD"),
});

export const GET = withApiAuth(
  async () => {
    const organizations = await prisma.b2bOrganization.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        code: true,
        domain: true,
        contactEmail: true,
        contactPhone: true,
        slaTier: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { tickets: true } },
      },
    });
    return NextResponse.json({ organizations });
  },
  { requiredRole: "ADMIN" }
);

export const POST = withApiAuth(
  async (req: NextRequest) => {
    const body = await req.json().catch(() => null);
    const parsed = createB2bOrgSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Thông tin tổ chức B2B không hợp lệ", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const rawApiKey = `kz_b2b_${crypto.randomBytes(24).toString("hex")}`;
    const portalApiKeyHash = crypto.createHash("sha256").update(rawApiKey, "utf8").digest("hex");

    const organization = await prisma.b2bOrganization.create({
      data: {
        name: d.name,
        code: d.code.toUpperCase(),
        domain: d.domain ?? null,
        contactEmail: d.contactEmail,
        contactPhone: d.contactPhone ?? null,
        slaTier: d.slaTier,
        portalApiKeyHash,
      },
      select: {
        id: true,
        name: true,
        code: true,
        domain: true,
        contactEmail: true,
        contactPhone: true,
        slaTier: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        organization,
        // Chỉ trả khóa gốc duy nhất 1 lần lúc khởi tạo
        portalApiKey: rawApiKey,
      },
      { status: 201 }
    );
  },
  { requiredRole: "ADMIN" }
);
