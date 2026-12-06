import { requireAccountType } from "@/lib/authorization";
import { listBackendProjects } from "@/lib/backend-projects";
import { Card, CardBody } from "@/components/ui/Card";
import { ProjectCreateForm } from "@/components/dashboard/ProjectCreateForm";
import Link from "next/link";
import { PROJECT_ROLE_LABELS } from "@/lib/projects/types";
import { formatMoney } from "@/lib/workspace-client";

export const metadata = { title: "My construction projects" };

export default async function OwnerProjectsPage() {
  await requireAccountType("PROJECT_OWNER");
  const projects = await listBackendProjects();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)] sm:text-3xl">My construction projects</h1>
        <p className="mt-1 text-base text-[var(--muted)]">Manage your construction projects from planning to completion.</p>
        <p className="mt-2 text-sm text-[var(--muted)]">View project details, track progress, manage professionals, review costs, and make important decisions from one place.</p>
      </div>
      <ProjectCreateForm />
      {projects.length === 0 ? (
        <Card><CardBody className="py-8"><p className="text-base font-semibold text-[var(--text)]">No construction projects yet.</p><p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">Start by creating your project. Define what you want to build, establish your budget, and organize the professionals and resources needed to bring your plans to life.</p></CardBody></Card>
      ) : (
        <div className="space-y-4">
          {projects.map(({ membership, project }) => (
            <Link key={membership.id} href={`/dashboard/projects/${project.id}`} className="block rounded-lg border border-navy/10 bg-white p-5 hover:bg-[var(--bg-alt)]">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-lg font-bold text-[var(--text)]">{project.name}</h2>
                <span className="rounded-full bg-navy/10 px-2.5 py-0.5 text-sm font-bold text-navy dark:bg-white/10 dark:text-white">{PROJECT_ROLE_LABELS[membership.role as keyof typeof PROJECT_ROLE_LABELS] ?? membership.role}</span>
              </div>
              <p className="mt-1 text-base text-[var(--muted)]">{project.type} · {project.location}</p>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                <div><dt className="text-[var(--muted)]">Construction stage</dt><dd className="mt-1 font-medium text-[var(--text)]">{project.constructionStage?.replaceAll("_", " ") ?? "Not set"}</dd></div>
                <div><dt className="text-[var(--muted)]">Approved budget</dt><dd className="mt-1 font-medium text-[var(--text)]">{formatMoney(project.budgetCents ?? 0, project.currency || "KES")}</dd></div>
                <div><dt className="text-[var(--muted)]">Last updated</dt><dd className="mt-1 font-medium text-[var(--text)]">{new Date(project.updatedAt).toLocaleDateString("en-GB")}</dd></div>
              </dl>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
