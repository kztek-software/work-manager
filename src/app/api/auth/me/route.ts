import { NextRequest, NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-guard";
import { getUserPermissionContext } from "@/lib/permissions-server";

export const GET = withApiAuth(
  async (req: NextRequest, _ctx, user) => {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");

    const permCtx = await getUserPermissionContext(user.id, projectId, user.role);

    return NextResponse.json({
      user,
      role: permCtx.role,
      projectRole: permCtx.projectRole,
      isAdmin: permCtx.isAdmin,
      isOwner: permCtx.isOwner,
      canCreateProject: permCtx.canCreateProject,
      permissions: permCtx.permissions,
    });
  },
  { allowMustChangePassword: true }
);
