import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { PermissionsProvider } from "@/lib/permissions-context";
import { getUserPermissionContext } from "@/lib/permissions-server";
import { WeeklyTimesheetView } from "@/components/timesheet/weekly-timesheet-view";

export const dynamic = "force-dynamic";

export default async function TimesheetPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");

  const projectRows = await prisma.project.findMany({
    where: user.role === "ADMIN" ? undefined : { members: { some: { userId: user.id } } },
    select: { id: true, name: true, key: true, status: true },
    orderBy: { createdAt: "asc" },
  });

  if (projectRows.length === 0) redirect("/welcome");

  const cookieStore = await cookies();
  const cookieProjectId = cookieStore.get("flowboard_active_project")?.value;
  const matched = cookieProjectId
    ? projectRows.find((p) => p.id === cookieProjectId)
    : null;
  const contextProjectId = matched ? matched.id : projectRows[0].id;

  const [contextProject, permCtx, firstTask] = await Promise.all([
    prisma.project.findUnique({
      where: { id: contextProjectId },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatarColor: true,
                title: true,
                team: { select: { id: true, name: true, code: true, color: true } },
              },
            },
          },
        },
      },
    }),
    getUserPermissionContext(user.id, contextProjectId, user.role),
    prisma.task.findFirst({
      where: { projectId: contextProjectId, status: { not: "CANCELLED" } },
      select: { id: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  if (!contextProject) redirect("/");

  return (
    <PermissionsProvider
      projectId={contextProject.id}
      initialPermissions={permCtx.permissions}
      initialRole={permCtx.role}
      initialProjectRole={permCtx.projectRole}
      initialIsAdmin={permCtx.isAdmin}
      initialIsOwner={permCtx.isOwner}
      initialCanCreateProject={permCtx.canCreateProject}
    >
      <AppShell
        user={user}
        project={{
          id: contextProject.id,
          name: contextProject.name,
          key: contextProject.key,
          status: contextProject.status,
          members: contextProject.members.map((m) => ({
            id: m.id,
            role: m.role,
            user: m.user,
          })),
        }}
        projects={projectRows}
      >
        <WeeklyTimesheetView
          projectId={contextProject.id}
          canApprove={permCtx.isAdmin || permCtx.isOwner}
          defaultTaskId={firstTask?.id}
        />
      </AppShell>
    </PermissionsProvider>
  );
}
