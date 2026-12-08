import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import {
  buildAcceptancePdfBuffer,
  storeAcceptancePdfAndNotifyZns,
} from "@/lib/acceptance-pdf";

const generatePdfBodySchema = z.object({
  signatureSha256: z.string().trim().max(128).nullable().optional(),
  photos: z
    .array(
      z.object({
        fileName: z.string().min(1),
        gpsLat: z.number().nullable().optional(),
        gpsLng: z.number().nullable().optional(),
        capturedAtIso: z.string().nullable().optional(),
        clockTampered: z.boolean().optional(),
      })
    )
    .optional(),
});

export const GET = withApiAuth<{ ticketId: string }>(async (_req, ctx) => {
  const { ticketId } = await ctx.params;
  const ticket = await prisma.customerTicket.findUnique({
    where: { id: ticketId },
    include: {
      project: { select: { name: true } },
    },
  });

  if (!ticket) {
    return NextResponse.json({ error: "Không tìm thấy phiếu hỗ trợ" }, { status: 404 });
  }

  const { pdfBuffer } = buildAcceptancePdfBuffer({
    trackingCode: ticket.trackingCode,
    title: ticket.title,
    projectName: ticket.project?.name,
    customerName: ticket.customerName,
    customerPhone: ticket.customerPhone,
    customerCompany: ticket.customerCompany,
    resolutionNotes: ticket.resolutionNotes,
    signedAt: ticket.acceptanceSignedAt ?? new Date(),
  });

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="bien-ban-${ticket.trackingCode}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
});

export const POST = withApiAuth<{ ticketId: string }>(async (req: NextRequest, ctx, user) => {
  if (user.role?.toUpperCase() === "VIEWER") {
    return NextResponse.json(
      { error: "Tài khoản VIEWER không có quyền phát hành Biên bản Nghiệm thu", code: "FORBIDDEN_VIEWER" },
      { status: 403 }
    );
  }

  const { ticketId } = await ctx.params;
  const ticket = await prisma.customerTicket.findUnique({
    where: { id: ticketId },
    include: {
      project: { select: { name: true } },
    },
  });

  if (!ticket) {
    return NextResponse.json({ error: "Không tìm thấy phiếu hỗ trợ" }, { status: 404 });
  }

  const rawBody = await req.json().catch(() => ({}));
  const parsed = generatePdfBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dữ liệu phát hành biên bản không hợp lệ", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const signedAt = new Date();
  const baseUrl = `${req.nextUrl.protocol}//${req.nextUrl.host}`;

  const dispatched = await storeAcceptancePdfAndNotifyZns({
    baseUrl,
    input: {
      trackingCode: ticket.trackingCode,
      title: ticket.title,
      projectName: ticket.project?.name,
      customerName: ticket.customerName,
      customerPhone: ticket.customerPhone,
      customerCompany: ticket.customerCompany,
      resolutionNotes: ticket.resolutionNotes,
      technicianName: user.name || user.email,
      signedAt,
      photos: parsed.data.photos,
      signatureSha256: parsed.data.signatureSha256 ?? null,
    },
  });

  await prisma.customerTicket.update({
    where: { id: ticket.id },
    data: {
      acceptancePdfUrl: dispatched.pdfUrl,
      acceptanceSignedAt: signedAt,
      magicTokenHash: dispatched.magicTokenHash,
    },
  });

  return NextResponse.json({
    ticketId: ticket.id,
    trackingCode: ticket.trackingCode,
    acceptancePdfUrl: dispatched.pdfUrl,
    documentSha256: dispatched.documentSha256,
    magicTrackingUrl: dispatched.magicTrackingUrl,
    znsDispatched: dispatched.znsDispatched,
    znsRateLimited: dispatched.znsRateLimited,
  });
});
