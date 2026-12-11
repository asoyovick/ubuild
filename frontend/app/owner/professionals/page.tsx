import { requireAccountType } from "@/lib/authorization";
import { getProfessionalDirectory } from "@/lib/ubuild";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { RetryButton } from "@/components/dashboard/RetryButton";
import { ProfessionalFinder } from "@/components/dashboard/ProfessionalFinder";

export const metadata = { title: "Find Professionals" };

export default async function OwnerProfessionalsPage() {
  await requireAccountType("PROJECT_OWNER");
  const result = await getProfessionalDirectory();
  if (!result.ok || !result.data) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-[var(--text)] sm:text-3xl">Find Professionals</h1>
        <Card><CardBody><p className="text-base text-[var(--muted)]">{result.error}</p><div className="mt-4"><RetryButton /></div></CardBody></Card>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)] sm:text-3xl">Find Professionals</h1>
        <p className="mt-1 text-base text-[var(--muted)]">Search and review professionals for your construction projects, then engage them through project opportunities and engagements.</p>
      </div>
      <Card>
        <CardHeader title="Professional directory" subtitle="Ranked by suitability, qualifications, and platform history." />
        <CardBody>
          <ProfessionalFinder professionals={result.data.professionals} stages={result.data.stages} />
        </CardBody>
      </Card>
    </div>
  );
}
