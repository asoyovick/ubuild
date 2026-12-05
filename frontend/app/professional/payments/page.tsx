import Link from "next/link";
import { requireAccountType } from "@/lib/authorization";
import { listBackendProjects } from "@/lib/backend-projects";
import { Card, CardBody } from "@/components/ui/Card";

export const metadata = { title: "Payments" };

export default async function ProfessionalPaymentsPage() {
  await requireAccountType("PROFESSIONAL");
  const projects = await listBackendProjects();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy sm:text-3xl">Payment Requests & History</h1>
        <p className="mt-1 text-base text-ink/60">Submit payment requests for approved engagements and view your payment history and financial records per project.</p>
      </div>
      {projects.length === 0 ? (
        <Card><CardBody><p className="text-base text-ink/65 dark:text-white">No project engagements found. Payment requests are available once you are engaged on a project.</p></CardBody></Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {projects.map(({ project }) => (
            <Card key={project.id}>
              <CardBody className="space-y-2">
                <h2 className="font-semibold text-navy dark:text-white">{project.name}</h2>
                <p className="text-base text-ink/65 dark:text-white">Submit and track payment requests, and view releases and payment history for this engagement.</p>
                <div className="flex flex-wrap gap-3 pt-1 text-base">
                  <Link href={`/dashboard/projects/${project.id}/payments`} className="font-semibold text-primary hover:underline dark:text-white">Payment requests</Link>
                  <Link href={`/dashboard/projects/${project.id}/financials`} className="font-semibold text-primary hover:underline dark:text-white">Financials & history</Link>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
