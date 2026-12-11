import Link from "next/link";
import { requireAccountType } from "@/lib/authorization";
import { getVerificationApplication } from "@/lib/ubuild";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { RetryButton } from "@/components/dashboard/RetryButton";
import { VerificationReviewPanel } from "@/components/staff/VerificationReviewPanel";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Review verification" };

export default async function StaffVerificationDetailPage({
  params,
}: {
  params: Promise<{ submissionId: string }>;
}) {
  await requireAccountType("STAFF");
  const { submissionId } = await params;
  const result = await getVerificationApplication(submissionId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[var(--text)] sm:text-3xl">Review application</h1>
        <Link href="/staff/verifications" className="text-sm font-semibold text-[#f5b700] hover:underline">
          Back to queue
        </Link>
      </div>
      <Card>
        <CardHeader
          title="Application details"
          subtitle="Check the regulator register and record the decision. The audit trail is append-only."
        />
        <CardBody>
          {result.ok && result.data ? (
            <VerificationReviewPanel initial={result.data.verification} />
          ) : (
            <div className="space-y-3">
              <p className="text-base text-[var(--muted)]">
                {result.error || "We couldn't load this application."}
              </p>
              <RetryButton />
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
