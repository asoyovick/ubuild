import Link from "next/link";
import { requireAccountType } from "@/lib/authorization";
import { listBackendProjects } from "@/lib/backend-projects";
import { Card, CardBody } from "@/components/ui/Card";

export const metadata = { title: "Applications & Engagements" };

export default async function OwnerOpportunitiesPage() {
  await requireAccountType("PROJECT_OWNER");
  const projects = await listBackendProjects();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)] sm:text-3xl">Applications & Engagements</h1>
        <p className="mt-1 text-base text-[var(--muted)]">Review professional applications, manage opportunities, and track active engagements from each project workspace.</p>
      </div>
      {projects.length === 0 ? (
        <Card><CardBody><p className="text-base text-[var(--muted)]">Create a project first to publish opportunities and review applications.</p><Link href="/owner/projects" className="mt-3 inline-block font-semibold text-primary hover:underline dark:text-amber">Go to projects</Link></CardBody></Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {projects.map(({ project }) => (
            <Card key={project.id}>
              <CardBody className="space-y-2">
                <h2 className="font-semibold text-[var(--text)]">{project.name}</h2>
                <p className="text-base text-[var(--muted)]">{project.location}</p>
                <div className="flex flex-wrap gap-3 pt-1 text-base">
                  <Link href={`/dashboard/projects/${project.id}/opportunities`} className="font-semibold text-primary hover:underline dark:text-amber">Opportunities & applications</Link>
                  <Link href={`/dashboard/projects/${project.id}/engagements`} className="font-semibold text-primary hover:underline dark:text-amber">Engagements</Link>
                  <Link href={`/dashboard/projects/${project.id}/payments`} className="font-semibold text-primary hover:underline dark:text-amber">Payment requests</Link>
                  <Link href={`/dashboard/projects/${project.id}/documents`} className="font-semibold text-primary hover:underline dark:text-amber">Deliverables & documents</Link>
                  <Link href={`/dashboard/projects/${project.id}/messages`} className="font-semibold text-primary hover:underline dark:text-amber">Communication</Link>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
