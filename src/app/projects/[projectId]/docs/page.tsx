import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProjectDocsWorkspace } from "@/components/docs/project-docs-workspace";

export const dynamic = "force-dynamic";

export default async function ProjectDocsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  const project = await prisma.project.findFirst({
    where: { OR: [{ id: projectId }, { key: projectId }] },
    select: { id: true, key: true, name: true },
  });
  if (!project) notFound();

  const tasks = await prisma.task.findMany({
    where: { projectId: project.id, status: { not: "CANCELLED" } },
    select: { id: true, number: true, title: true, status: true },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });

  return (
    <ProjectDocsWorkspace
      projectId={project.id}
      projectKey={project.key}
      initialTasks={tasks}
    />
  );
}
