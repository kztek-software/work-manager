import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { PermissionsProvider } from "@/lib/permissions-context";
import { getUserPermissionContext } from "@/lib/permissions-server";
import { ProjectDocsWorkspace } from "@/components/docs/project-docs-workspace";

export const dynamic = "force-dynamic";

export default async function ProjectDocsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");

  const { projectId } = await params;

  const [projectRows, project] = await Promise.all([
    prisma.project.findMany({
      where: user.role === "ADMIN" ? undefined : { members: { some: { userId: user.id } } },
      select: { id: true, name: true, key: true, status: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.project.findFirst({
      where: { OR: [{ id: projectId }, { key: projectId }] },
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
  ]);

  if (!project) notFound();

  const [permCtx, tasks] = await Promise.all([
    getUserPermissionContext(user.id, project.id, user.role),
    prisma.task.findMany({
      where: { projectId: project.id, status: { not: "CANCELLED" } },
      select: { id: true, number: true, title: true, status: true },
      orderBy: { updatedAt: "desc" },
      take: 100,
    }),
  ]);

  const projectsForShell = projectRows.some((p) => p.id === project.id)
    ? projectRows
    : [{ id: project.id, name: project.name, key: project.key, status: project.status }, ...projectRows];

  return (
    <PermissionsProvider
      projectId={project.id}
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
          id: project.id,
          name: project.name,
          key: project.key,
          status: project.status,
          members: project.members.map((m) => ({
            id: m.id,
            role: m.role,
            user: m.user,
          })),
        }}
        projects={projectsForShell}
      >
        <ProjectDocsWorkspace
          projectId={project.id}
          projectKey={project.key}
          initialTasks={tasks}
        />
      </AppShell>
    </PermissionsProvider>
  );
}
