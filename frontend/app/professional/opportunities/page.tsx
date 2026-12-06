import { requireAccountType } from "@/lib/authorization";
import { getMyApplications, getOpenOpportunities } from "@/lib/ubuild";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { RetryButton } from "@/components/dashboard/RetryButton";
import { OpportunityMarketplace } from "@/components/dashboard/OpportunityMarketplace";

export const metadata = { title: "Opportunities" };

export default async function ProfessionalOpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ stage?: string; q?: string }>;
}) {
  await requireAccountType("PROFESSIONAL");
  const { stage = "", q = "" } = await searchParams;
  const [opportunities, applications] = await Promise.all([
    getOpenOpportunities({ stage, query: q }),
    getMyApplications(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)] sm:text-3xl">Project Opportunities</h1>
        <p className="mt-1 text-base text-[var(--muted)]">Browse and apply for opportunities relevant to your professional profile. Applying does not create an engagement or payment rights.</p>
      </div>
      {!opportunities.ok || !opportunities.data ? (
        <Card><CardBody><p className="text-base text-[var(--muted)]">{opportunities.error}</p><div className="mt-4"><RetryButton /></div></CardBody></Card>
      ) : (
        <Card>
          <CardHeader title="Open opportunities" subtitle="Filter by stage and search to find relevant work." />
          <CardBody>
            <OpportunityMarketplace
              opportunities={opportunities.data.opportunities}
              myApplications={applications.ok ? applications.data?.applications ?? [] : []}
              stage={stage}
              query={q}
            />
          </CardBody>
        </Card>
      )}
    </div>
  );
}
