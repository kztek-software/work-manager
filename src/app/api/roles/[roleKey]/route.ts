import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { ALL_PERMISSION_KEYS } from "@/lib/permissions";
import { invalidateRolePermissionsCache } from "@/lib/permissions-server";

const updateRoleSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  description: z.string().optional().nullable(),
  color: z.string().optional(),
  permissions: z.array(z.string()).optional(),
});

export const PATCH = withApiAuth<{ roleKey: string }>(
  async (req: NextRequest, { params }) => {
    const { roleKey } = await params;
    const key = roleKey.toUpperCase();

    if (key === "ADMIN" || key === "OWNER") {
      return NextResponse.json(
        { error: `Vai trò hệ thống cốt lõi (${key}) là bất biến và không thể hạ quyền` },
        { status: 403 }
      );
    }

    const roleDef = await prisma.roleDefinition.findUnique({ where: { key } });
    if (!roleDef) {
      return NextResponse.json({ error: "Không tìm thấy vai trò" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = updateRoleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const newPermissions = key === "ADMIN" ? ALL_PERMISSION_KEYS : parsed.data.permissions;

    const updated = await prisma.roleDefinition.update({
      where: { key },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.color ? { color: parsed.data.color } : {}),
        ...(newPermissions ? { permissions: JSON.stringify(newPermissions) } : {}),
      },
    });

    invalidateRolePermissionsCache();

    return NextResponse.json({
      role: {
        id: updated.id,
        key: updated.key,
        name: updated.name,
        description: updated.description,
        color: updated.color,
        isSystem: updated.isSystem,
        permissions: newPermissions ?? JSON.parse(updated.permissions),
      },
    });
  },
  { requiredPermission: "roles.manage" }
);

export const DELETE = withApiAuth<{ roleKey: string }>(
  async (_req: NextRequest, { params }) => {
    const { roleKey } = await params;
    const key = roleKey.toUpperCase();

    const roleDef = await prisma.roleDefinition.findUnique({ where: { key } });
    if (!roleDef) {
      return NextResponse.json({ error: "Không tìm thấy vai trò" }, { status: 404 });
    }

    if (roleDef.isSystem || key === "ADMIN" || key === "OWNER") {
      return NextResponse.json(
        { error: `Không thể xóa vai trò hệ thống mặc định (${roleDef.name})` },
        { status: 400 }
      );
    }

    await prisma.user.updateMany({
      where: { role: key },
      data: { role: "MEMBER" },
    });
    await prisma.projectMember.updateMany({
      where: { role: key },
      data: { role: "MEMBER" },
    });

    await prisma.roleDefinition.delete({ where: { key } });
    invalidateRolePermissionsCache();

    return NextResponse.json({ success: true });
  },
  { requiredPermission: "roles.manage" }
);
