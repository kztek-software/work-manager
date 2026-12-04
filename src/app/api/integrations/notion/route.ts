import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { withApiAuth } from "@/lib/api-guard";
import { hasPermission } from "@/lib/permissions-server";
import {
  testNotionConnection,
  getNotionDatabases,
  getNotionDatabaseTasks,
} from "@/lib/notion";

const notionRequestSchema = z.object({
  action: z.enum(["test", "databases", "tasks"]),
  apiKey: z.string().min(5, "API Key Notion không hợp lệ"),
  databaseId: z.string().optional(),
});

export const POST = withApiAuth(async (req: NextRequest, _ctx, user) => {
  try {
    if ((user.role || "").toUpperCase() === "VIEWER" || !(await hasPermission(user.role, "tasks.create"))) {
      return NextResponse.json(
        { error: "Tài khoản không có quyền kết nối và nhập công việc từ Notion", code: "FORBIDDEN" },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = notionRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Tham số không hợp lệ" },
        { status: 400 }
      );
    }

    const { action, apiKey, databaseId } = parsed.data;

    if (action === "test") {
      const result = await testNotionConnection(apiKey);
      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }
      return NextResponse.json(result);
    }

    if (action === "databases") {
      const result = await getNotionDatabases(apiKey);
      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }
      return NextResponse.json(result);
    }

    if (action === "tasks") {
      if (!databaseId) {
        return NextResponse.json(
          { error: "Vui lòng chọn Database để kiểm tra tasks" },
          { status: 400 }
        );
      }
      const result = await getNotionDatabaseTasks(apiKey, databaseId);
      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: "Action không hỗ trợ" }, { status: 400 });
  } catch (err: unknown) {
    console.error("POST /api/integrations/notion error:", err);
    return NextResponse.json({ error: "Lỗi máy chủ nội bộ" }, { status: 500 });
  }
});
