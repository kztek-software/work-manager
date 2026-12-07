import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { prisma } from "@/lib/prisma";
import { TriageTicketRequestSchema } from "@/contracts/wave3-plan09-ai";
import { detectDuplicateTicketsAndTriage } from "@/lib/ai/skills";

export const POST = withApiAuth(async (req, _ctx, user) => {
  const body = await req.json().catch(() => null);
  const parsed = TriageTicketRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dữ liệu phân loại phiếu không hợp lệ", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { ticketId, title, description, projectId } = parsed.data;

  if (projectId && user.role !== "ADMIN") {
    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: user.id } },
      select: { id: true },
    });
    if (!member) {
      return NextResponse.json({ error: "Không có quyền truy cập dự án" }, { status: 403 });
    }
  }

  const [existingTickets, members] = await Promise.all([
    prisma.customerTicket.findMany({
      where: {
        ...(projectId ? { projectId } : {}),
        ...(ticketId ? { id: { not: ticketId } } : {}),
        status: { notIn: ["CANCELLED"] },
      },
      orderBy: { createdAt: "desc" },
      take: 120,
      select: {
        id: true,
        trackingCode: true,
        title: true,
        description: true,
        status: true,
      },
    }),
    projectId
      ? prisma.projectMember.findMany({
          where: { projectId, role: { not: "VIEWER" } },
          select: {
            user: {
              select: {
                id: true,
                name: true,
                isActive: true,
                _count: {
                  select: {
                    assignedTasks: {
                      where: { status: { notIn: ["DONE", "CANCELLED"] } },
                    },
                  },
                },
              },
            },
          },
        })
      : Promise.resolve([]),
  ]);

  const candidates = members
    .filter((m) => m.user.isActive)
    .map((m) => ({
      id: m.user.id,
      name: m.user.name,
      activeTaskCount: m.user._count.assignedTasks,
    }));

  const result = detectDuplicateTicketsAndTriage({
    title,
    description,
    existingTickets,
    candidates,
    duplicateThreshold: 0.85,
  });

  return NextResponse.json(result);
});
