import Link from "next/link";
import { requireAccountType } from "@/lib/authorization";
import { listBackendProjects, getBackendDashboard } from "@/lib/backend-projects";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { PROJECT_ROLE_LABELS } from "@/lib/projects/types";

export const metadata = { title: "Owner Dashboard" };

export default async function OwnerDashboardPage() {
  const user = await requireAccountType("PROJECT_OWNER");
  const [projects, dash] = await Promise.all([listBackendProjects(), getBackendDashboard()]);
  const data = dash.ok ? dash.data : null;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold text-[var(--text)] sm:text-3xl">Project Owner Dashboard</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Welcome, {user.name}. Manage your construction projects, professionals, engagements, budgets, and approvals.</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardBody><p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Projects</p><p className="mt-1 text-2xl font-bold text-[var(--text)]">{projects.length}</p><Link href="/owner/projects" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline dark:text-amber">Create & manage</Link></CardBody></Card>
        <Card><CardBody><p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Pending approvals</p><p className="mt-1 text-2xl font-bold text-[var(--text)]">{data?.projects.reduce((s, p) => s + (p.summary.pendingApprovals ?? 0), 0) ?? 0}</p><p className="mt-2 text-sm text-[var(--muted)]">Review in project workspaces</p></CardBody></Card>
        <Card><CardBody><p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Professionals</p><p className="mt-1 text-sm font-semibold text-[var(--text)]">Find and review</p><Link href="/owner/professionals" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline dark:text-amber">Browse professionals</Link></CardBody></Card>
        <Card><CardBody><p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Applications & engagements</p><p className="mt-1 text-sm font-semibold text-[var(--text)]">Opportunities pipeline</p><Link href="/owner/opportunities" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline dark:text-amber">Review applications</Link></CardBody></Card>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--text)]">Your projects</h2>
          <Link href="/owner/projects" className="text-sm font-semibold text-primary hover:underline dark:text-amber">View all</Link>
        </div>
        {projects.length === 0 ? (
          <Card><CardBody><p className="text-sm text-[var(--muted)]">No projects yet. Create a project to start managing construction work, professionals, budgets, and payments.</p><Link href="/owner/projects" className="mt-3 inline-block rounded bg-accent px-4 py-2 text-sm font-semibold text-[#0D1B2E]">Create project</Link></CardBody></Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {projects.slice(0, 6).map(({ project, membership }) => (
              <Card key={project.id}>
                <CardHeader title={project.name} subtitle={`${project.type} · ${project.location}`} action={<span className="rounded-full bg-navy/10 px-3 py-1 text-xs font-bold text-navy dark:bg-white/10 dark:text-white">{PROJECT_ROLE_LABELS[membership.role as keyof typeof PROJECT_ROLE_LABELS] ?? membership.role}</span>} />
                <CardBody className="space-y-2 text-sm text-[var(--muted)]">
                  <p>Monitor progress, deliverables, documents, budgets, approvals, and communication in the project workspace.</p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <Link href={`/dashboard/projects/${project.id}`} className="font-semibold text-primary hover:underline dark:text-amber">Open workspace</Link>
                    <Link href={`/dashboard/projects/${project.id}/opportunities`} className="font-semibold text-primary hover:underline dark:text-amber">Opportunities</Link>
                    <Link href={`/dashboard/projects/${project.id}/engagements`} className="font-semibold text-primary hover:underline dark:text-amber">Engagements</Link>
                    <Link href={`/dashboard/projects/${project.id}/funds`} className="font-semibold text-primary hover:underline dark:text-amber">Budget & funds</Link>
                    <Link href={`/dashboard/projects/${project.id}/payments`} className="font-semibold text-primary hover:underline dark:text-amber">Payment requests</Link>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
