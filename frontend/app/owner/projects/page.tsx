import { requireAccountType } from "@/lib/authorization";
import { listBackendProjects } from "@/lib/backend-projects";
import { Card, CardBody } from "@/components/ui/Card";
import { ProjectCreateForm } from "@/components/dashboard/ProjectCreateForm";
import Link from "next/link";
import { PROJECT_ROLE_LABELS } from "@/lib/projects/types";

export const metadata = { title: "Projects" };

export default async function OwnerProjectsPage() {
  await requireAccountType("PROJECT_OWNER");
  const projects = await listBackendProjects();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)] sm:text-3xl">Projects</h1>
        <p className="mt-1 text-base text-[var(--muted)]">Create and manage your construction projects.</p>
      </div>
      <ProjectCreateForm />
      {projects.length === 0 ? (
        <Card><CardBody><p className="text-base text-[var(--muted)]">No projects yet. Create your first project above.</p></CardBody></Card>
      ) : (
        <div className="space-y-4">
          {projects.map(({ membership, project }) => (
            <Link key={membership.id} href={`/dashboard/projects/${project.id}`} className="block rounded-lg border border-navy/10 bg-white p-5 hover:bg-pale">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-lg font-bold text-[var(--text)]">{project.name}</h2>
                <span className="rounded-full bg-navy/10 px-2.5 py-0.5 text-sm font-bold text-navy dark:bg-white/10 dark:text-white">{PROJECT_ROLE_LABELS[membership.role as keyof typeof PROJECT_ROLE_LABELS] ?? membership.role}</span>
              </div>
              <p className="mt-1 text-base text-[var(--muted)]">{project.type} · {project.location}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
