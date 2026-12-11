import Link from "next/link";
import { requireAccountType } from "@/lib/authorization";
import { getMyApplications } from "@/lib/ubuild";
import { Card, CardBody } from "@/components/ui/Card";
import { RetryButton } from "@/components/dashboard/RetryButton";
import { formatDateTime, formatMoney, label } from "@/lib/workspace-client";
import type { OpportunityApplication } from "@/lib/ubuild-shared";

export const metadata = { title: "My Applications" };

export default async function ProfessionalApplicationsPage() {
  await requireAccountType("PROFESSIONAL");
  const result = await getMyApplications();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)] sm:text-3xl">Submitted Applications</h1>
        <p className="mt-1 text-base text-[var(--muted)]">Track the status of opportunities you have applied for.</p>
      </div>
      {!result.ok || !result.data ? (
        <Card><CardBody><p className="text-base text-[var(--muted)]">{result.error}</p><div className="mt-4"><RetryButton /></div></CardBody></Card>
      ) : result.data.applications.length === 0 ? (
        <Card><CardBody><p className="text-base text-[var(--muted)]">You haven&apos;t submitted any applications yet.</p><Link href="/professional/opportunities" className="mt-3 inline-block font-semibold text-[#f5b700] hover:underline">Browse opportunities</Link></CardBody></Card>
      ) : (
        <div className="space-y-4">
          {result.data.applications.map((application: OpportunityApplication) => (
            <Card key={application.id}>
              <CardBody className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[var(--text)]">Opportunity {application.opportunityId}</p>
                    <p className="text-sm text-[var(--muted)]">Submitted {formatDateTime(application.createdAt)} · Project {application.projectId}</p>
                  </div>
                  <span className="rounded bg-[rgba(190,214,245,0.10)] px-2 py-0.5 text-sm font-bold text-[#f2f6fb]">{label(application.status)}</span>
                </div>
                {application.proposedFeeCents > 0 && <p className="text-base text-[var(--muted)]">Proposed fee: {formatMoney(application.proposedFeeCents, application.currency || "KES")}</p>}
                {application.message && <p className="text-base text-[var(--muted)]">{application.message}</p>}
                <Link href={`/dashboard/projects/${application.projectId}`} className="inline-block text-base font-semibold text-[#f5b700] hover:underline">View project workspace</Link>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
