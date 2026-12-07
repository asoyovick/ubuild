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
        <h1 className="text-2xl font-bold text-navy sm:text-3xl">Applications & Engagements</h1>
        <p className="mt-1 text-base text-ink/60">Review professional applications, manage opportunities, and track active engagements from each project workspace.</p>
      </div>
      {projects.length === 0 ? (
        <Card><CardBody><p className="text-base text-ink/65 dark:text-white">Create a project first to publish opportunities and review applications.</p><Link href="/owner/projects" className="mt-3 inline-block font-semibold text-primary hover:underline dark:text-white">Go to projects</Link></CardBody></Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {projects.map(({ project }) => (
            <Card key={project.id}>
              <CardBody className="space-y-2">
                <h2 className="font-semibold text-navy dark:text-white">{project.name}</h2>
                <p className="text-base text-ink/60 dark:text-white">{project.location}</p>
                <div className="flex flex-wrap gap-3 pt-1 text-base">
                  <Link href={`/dashboard/projects/${project.id}/opportunities`} className="font-semibold text-primary hover:underline dark:text-white">Opportunities & applications</Link>
                  <Link href={`/dashboard/projects/${project.id}/engagements`} className="font-semibold text-primary hover:underline dark:text-white">Engagements</Link>
                  <Link href={`/dashboard/projects/${project.id}/payments`} className="font-semibold text-primary hover:underline dark:text-white">Payment requests</Link>
                  <Link href={`/dashboard/projects/${project.id}/documents`} className="font-semibold text-primary hover:underline dark:text-white">Deliverables & documents</Link>
                  <Link href={`/dashboard/projects/${project.id}/messages`} className="font-semibold text-primary hover:underline dark:text-white">Communication</Link>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
