import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { prisma } from "@/lib/prisma";
import { RagQueryRequestSchema } from "@/contracts/wave3-plan09-ai";
import { queryHybridRag } from "@/lib/ai/hybrid-rag";

export const POST = withApiAuth(async (req, _ctx, user) => {
  const body = await req.json().catch(() => null);
  const parsed = RagQueryRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Truy vấn RAG không hợp lệ", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const memberships = await prisma.projectMember.findMany({
    where: { userId: user.id },
    select: { projectId: true, role: true },
  });

  const allowedProjectIds = memberships.map((m) => m.projectId);
  const projectRoles = Object.fromEntries(memberships.map((m) => [m.projectId, m.role]));

  const result = await queryHybridRag({
    query: parsed.data.query,
    projectId: parsed.data.projectId,
    topK: parsed.data.topK,
    user: {
      id: user.id,
      role: user.role,
      allowedProjectIds,
      projectRoles,
    },
  });

  return NextResponse.json(result);
});
