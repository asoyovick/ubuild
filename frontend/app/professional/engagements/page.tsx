import Link from "next/link";
import { requireAccountType } from "@/lib/authorization";
import { listBackendProjects } from "@/lib/backend-projects";
import { Card, CardBody } from "@/components/ui/Card";

export const metadata = { title: "Engagements" };

export default async function ProfessionalEngagementsPage() {
  await requireAccountType("PROFESSIONAL");
  const projects = await listBackendProjects();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)] sm:text-3xl">Active Engagements</h1>
        <p className="mt-1 text-base text-[var(--muted)]">Manage your project engagements, submit work progress and deliverables, and communicate with clients in the relevant project workspaces.</p>
      </div>
      {projects.length === 0 ? (
        <Card><CardBody><p className="text-base text-[var(--muted)]">You don&apos;t have any active project engagements yet. Apply to opportunities to be selected by a project owner.</p><Link href="/professional/opportunities" className="mt-3 inline-block font-semibold text-primary hover:underline dark:text-amber">Browse opportunities</Link></CardBody></Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {projects.map(({ project, membership }) => (
            <Card key={project.id}>
              <CardBody className="space-y-2">
                <h2 className="font-semibold text-[var(--text)]">{project.name}</h2>
                <p className="text-base text-[var(--muted)]">Role: {membership.role}</p>
                <div className="flex flex-wrap gap-3 pt-1 text-base">
                  <Link href={`/dashboard/projects/${project.id}/engagements`} className="font-semibold text-primary hover:underline dark:text-amber">Engagements</Link>
                  <Link href={`/dashboard/projects/${project.id}/documents`} className="font-semibold text-primary hover:underline dark:text-amber">Deliverables & documents</Link>
                  <Link href={`/dashboard/projects/${project.id}/reports`} className="font-semibold text-primary hover:underline dark:text-amber">Progress reports</Link>
                  <Link href={`/dashboard/projects/${project.id}/messages`} className="font-semibold text-primary hover:underline dark:text-amber">Client communication</Link>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
