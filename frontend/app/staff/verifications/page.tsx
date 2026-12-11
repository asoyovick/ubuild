import Link from "next/link";
import { requireAccountType } from "@/lib/authorization";
import { getVerificationQueue } from "@/lib/ubuild";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { RetryButton } from "@/components/dashboard/RetryButton";
import { formatMoment } from "@/lib/ubuild-shared";

export const metadata = { title: "Verification Queue" };

const STATUS_LABELS: Record<string, string> = {
  submitted: "Submitted",
  under_review: "Under review",
};

export default async function StaffVerificationsPage() {
  await requireAccountType("STAFF");
  const result = await getVerificationQueue();

  if (!result.ok || !result.data) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-[var(--text)] sm:text-3xl">Verification Queue</h1>
        <Card>
          <CardBody>
            <p className="text-base text-[var(--muted)]">
              {result.error || "We couldn't load the verification queue."}
            </p>
            <div className="mt-4">
              <RetryButton />
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  const applications = result.data.applications;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)] sm:text-3xl">Verification Queue</h1>
        <p className="mt-1 text-base text-[var(--muted)]">
          Applications waiting for a staff decision. Nothing here is approved automatically; each outcome must be
          recorded against a regulator check.
        </p>
      </div>
      <Card>
        <CardHeader
          title="Awaiting review"
          subtitle={`${applications.length} application${applications.length === 1 ? "" : "s"} in the queue.`}
        />
        <CardBody>
          {applications.length === 0 ? (
            <p className="text-base text-[var(--muted)]">
              There are no applications waiting for review right now.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {applications.map((application) => (
                <li key={application.submission.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--text)]">{application.applicantName}</p>
                    <p className="text-sm text-[var(--muted)]">
                      {application.applicantEmail} · {application.submission.category.replaceAll("_", " ")} ·{" "}
                      {application.submission.regulator}
                    </p>
                    <p className="text-xs text-[var(--muted)]">
                      Submitted {formatMoment(application.submittedAt)} · {application.documentCount} document
                      {application.documentCount === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-[rgba(245,183,0,0.18)] px-2.5 py-0.5 text-xs font-semibold text-[#f5d98a]">
                      {STATUS_LABELS[application.status] ?? application.status}
                    </span>
                    <Link
                      href={`/staff/verifications/${application.submission.id}`}
                      className="inline-flex rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-dark"
                    >
                      Review
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
