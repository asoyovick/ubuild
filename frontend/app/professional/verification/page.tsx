import Link from "next/link";
import type { Metadata } from "next";
import { requireAccountType } from "@/lib/authorization";
import { getMyVerification } from "@/lib/ubuild";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { RetryButton } from "@/components/dashboard/RetryButton";
import { VerificationPanel } from "@/components/professional/VerificationPanel";

export const metadata: Metadata = { title: "Professional Verification" };

export default async function ProfessionalVerificationPage() {
  await requireAccountType("PROFESSIONAL");
  const verification = await getMyVerification();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)] sm:text-3xl">Verification</h1>
        <p className="mt-1 max-w-3xl text-base text-[var(--muted)]">
          A new professional account starts unverified. Submit your regulator registration so UBuild staff can
          confirm it before clients can find, invite or engage you. Your registration number and documents stay
          private.
        </p>
      </div>

      <Card>
        <CardHeader
          title="Your verification"
          subtitle="Only UBuild verification staff can change this status, and only after checking the regulator register."
        />
        <CardBody>
          {verification.ok && verification.data ? (
            <VerificationPanel initial={verification.data.verification} />
          ) : (
            <div className="space-y-3">
              <p className="text-base text-[var(--muted)]">
                {verification.error || "We couldn't load your verification status."}
              </p>
              <RetryButton />
            </div>
          )}
        </CardBody>
      </Card>

      <p className="text-sm text-[var(--muted)]">
        You can come back to this page at any time.{" "}
        <Link
          href="/professional/dashboard"
          className="font-semibold text-[#f5b700] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]"
        >
          Go to your dashboard
        </Link>
      </p>
    </div>
  );
}
