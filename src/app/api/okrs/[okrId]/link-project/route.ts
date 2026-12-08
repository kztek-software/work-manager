import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { prisma } from "@/lib/prisma";
import {
  linkProjectToKeyResult,
  recalculateOkrRollup,
} from "@/lib/okr-service";
import { LinkOkrProjectSchema } from "@/contracts/wave3-plan11-enterprise";

export const POST = withApiAuth<{ okrId: string }>(
  async (req, ctx) => {
    const { okrId } = await ctx.params;
    const body = await req.json().catch(() => null);
    const parsed = LinkOkrProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu liên kết dự án OKR không hợp lệ", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    try {
      const okr = await linkProjectToKeyResult({
        okrId,
        keyResultId: parsed.data.keyResultId,
        projectId: parsed.data.projectId,
        weight: parsed.data.weight,
      });
      return NextResponse.json({ okr });
    } catch (err) {
      if (err instanceof Error && err.message === "KEY_RESULT_NOT_FOUND") {
        return NextResponse.json(
          { error: "Key Result không thuộc OKR này" },
          { status: 404 }
        );
      }
      return NextResponse.json(
        { error: "Không thể liên kết dự án vào OKR" },
        { status: 500 }
      );
    }
  },
  { requiredPermission: "portfolio.manage_okrs" }
);

export const DELETE = withApiAuth<{ okrId: string }>(
  async (req, ctx) => {
    const { okrId } = await ctx.params;
    const { searchParams } = new URL(req.url);
    const keyResultId = searchParams.get("keyResultId");
    const projectId = searchParams.get("projectId");
    if (!keyResultId || !projectId) {
      return NextResponse.json(
        { error: "Thiếu keyResultId hoặc projectId" },
        { status: 400 }
      );
    }

    await prisma.okrProjectLink.deleteMany({
      where: { keyResultId, projectId },
    });

    const okr = await recalculateOkrRollup(okrId);
    return NextResponse.json({ okr });
  },
  { requiredPermission: "portfolio.manage_okrs" }
);
