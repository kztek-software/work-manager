import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withApiAuth } from "@/lib/api-guard";
import { parseBoardProjectsParam, resolveBoardProjects } from "@/lib/board-access";
import { TASK_INCLUDE } from "@/lib/task-activity";
import {
  encodeTaskCursor,
  parseOptionalTaskPagination,
  type TaskPositionCursor,
} from "@/lib/cursor-pagination";
import { getProjectPermissionsMap } from "@/lib/permissions-server";

// Các quyền Board cần biết theo từng dự án (gửi kèm projects[].permissions)
const BOARD_PERMISSION_KEYS = [
  "tasks.create",
  "tasks.edit",
  "tasks.move_status",
  "tasks.assign",
  "tasks.delete",
  "sprints.create",
];

/**
 * GET /api/board?projects=all|id1,id2,...
 * Dữ liệu Board Công Việc của NHIỀU dự án cùng lúc. Chỉ trả về dữ liệu của các dự án
 * mà user là thành viên (hoặc ADMIN hệ thống); id không có quyền bị loại bỏ phía server.
 * Hỗ trợ tùy chọn phân trang con trỏ (`cursor`, `limit`) & lọc `parentId`; khi KHÔNG truyền
 * `cursor`/`limit`, giữ nguyên 100% cấu trúc JSON gốc.
 */
export const GET = withApiAuth(async (req: NextRequest, _ctx, user) => {
  try {
    const searchParams = req.nextUrl.searchParams;
    const pagination = parseOptionalTaskPagination(searchParams);
    if (!pagination.ok) {
      return NextResponse.json(
        { error: pagination.error, code: "INVALID_PAGINATION" },
        { status: 400 }
      );
    }

    const rawParentId = searchParams.get("parentId");
    const parentFilter =
      rawParentId === null
        ? undefined
        : rawParentId === "root" || rawParentId.trim() === ""
          ? null
          : rawParentId.trim();

    const requested = parseBoardProjectsParam(searchParams.get("projects"));
    const access = await resolveBoardProjects(user, requested);
    const projectIds = access.map((a) => a.id);
    const roleByProject = new Map(access.map((a) => [a.id, a.role]));

    if (projectIds.length === 0) {
      if (!pagination.paginated) {
        return NextResponse.json({ projects: [], tasks: [], sprints: [], labels: [], members: [] });
      }
      return NextResponse.json({
        projects: [],
        tasks: [],
        sprints: [],
        labels: [],
        members: [],
        nextCursor: null,
        pageInfo: {
          nextCursor: null,
          hasMore: false,
          limit: pagination.limit,
        },
      });
    }

    return NextResponse.json(
      await loadBoardData(user, projectIds, roleByProject, {
        paginated: pagination.paginated,
        limit: pagination.paginated ? pagination.limit : undefined,
        cursor: pagination.paginated ? pagination.cursor : null,
        parentFilter,
      })
    );
  } catch (err: unknown) {
    if (err instanceof Response && err.status === 401) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("GET /api/board error:", err);
    return NextResponse.json({ error: "Lỗi tải Board công việc" }, { status: 500 });
  }
});

async function loadBoardData(
  user: { id: string; role: string },
  projectIds: string[],
  roleByProject: Map<string, string>,
  opts: {
    paginated: boolean;
    limit?: number;
    cursor?: TaskPositionCursor | null;
    parentFilter?: string | null;
  }
) {
  if (!opts.paginated) {
    const [projects, tasks, sprints, labels, members, tickets] = await Promise.all([
      prisma.project.findMany({
        where: { id: { in: projectIds } },
        orderBy: { createdAt: "asc" },
      }),
      prisma.task.findMany({
        where: {
          projectId: { in: projectIds },
          ...(opts.parentFilter !== undefined ? { parentId: opts.parentFilter } : {}),
        },
        include: TASK_INCLUDE,
        orderBy: { position: "asc" },
      }),
      prisma.sprint.findMany({
        where: { projectId: { in: projectIds } },
        orderBy: { createdAt: "asc" },
      }),
      prisma.label.findMany({
        where: { projectId: { in: projectIds } },
        orderBy: { name: "asc" },
      }),
      prisma.projectMember.findMany({
        where: { projectId: { in: projectIds } },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarColor: true,
              title: true,
              isActive: true,
              team: { select: { id: true, name: true, code: true, color: true } },
            },
          },
        },
      }),
      prisma.customerTicket.findMany({
        where: { convertedTask: { projectId: { in: projectIds } } },
        select: { convertedTaskId: true },
      }),
    ]);

    const permissionsByProject = await getProjectPermissionsMap(
      user,
      projects.map((p) => ({ id: p.id, ownerId: p.ownerId, role: roleByProject.get(p.id) ?? null })),
      BOARD_PERMISSION_KEYS
    );

    return {
      projects: projects.map((p) => ({
        ...p,
        currentRole: roleByProject.get(p.id) ?? "MEMBER",
        permissions: permissionsByProject.get(p.id) ?? [],
      })),
      tasks,
      sprints,
      labels,
      members,
      ticketTaskIds: tickets.map((t) => t.convertedTaskId),
    };
  }

  const limit = opts.limit ?? 100;
  const cursor = opts.cursor ?? null;

  const [projects, rawTasks, sprints, labels, members, tickets] = await Promise.all([
    prisma.project.findMany({
      where: { id: { in: projectIds } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.task.findMany({
      where: {
        projectId: { in: projectIds },
        ...(opts.parentFilter !== undefined ? { parentId: opts.parentFilter } : {}),
        ...(cursor
          ? {
              OR: [
                { position: { gt: cursor.p } },
                { position: cursor.p, id: { gt: cursor.id } },
              ],
            }
          : {}),
      },
      include: TASK_INCLUDE,
      orderBy: [{ position: "asc" }, { id: "asc" }],
      take: limit + 1,
    }),
    prisma.sprint.findMany({
      where: { projectId: { in: projectIds } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.label.findMany({
      where: { projectId: { in: projectIds } },
      orderBy: { name: "asc" },
    }),
    prisma.projectMember.findMany({
      where: { projectId: { in: projectIds } },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarColor: true,
            title: true,
            isActive: true,
            team: { select: { id: true, name: true, code: true, color: true } },
          },
        },
      },
    }),
    // Task liên kết Ticket khách hàng (Danh sách báo trước task không xóa được)
    prisma.customerTicket.findMany({
      where: { convertedTask: { projectId: { in: projectIds } } },
      select: { convertedTaskId: true },
    }),
  ]);

  const hasMore = rawTasks.length > limit;
  const tasks = hasMore ? rawTasks.slice(0, limit) : rawTasks;
  const lastRow = tasks[tasks.length - 1];
  const nextCursor =
    hasMore && lastRow ? encodeTaskCursor({ p: lastRow.position, id: lastRow.id }) : null;

  // Quyền thao tác theo từng dự án (Import, sửa hàng loạt…) — UI chỉ ẩn/hiện, server vẫn kiểm tra lại
  const permissionsByProject = await getProjectPermissionsMap(
    user,
    projects.map((p) => ({ id: p.id, ownerId: p.ownerId, role: roleByProject.get(p.id) ?? null })),
    BOARD_PERMISSION_KEYS
  );

  return {
    projects: projects.map((p) => ({
      ...p,
      currentRole: roleByProject.get(p.id) ?? "MEMBER",
      permissions: permissionsByProject.get(p.id) ?? [],
    })),
    tasks,
    sprints,
    labels,
    members,
    nextCursor,
    pageInfo: {
      nextCursor,
      hasMore,
      limit,
    },
    ticketTaskIds: tickets.map((t) => t.convertedTaskId),
  };
}
