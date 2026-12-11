import { requireAccountType } from "@/lib/authorization";
import { getMyVerification } from "@/lib/ubuild";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { RetryButton } from "@/components/dashboard/RetryButton";
import { ProfessionalProfileForm } from "@/components/dashboard/ProfessionalProfileForm";
import { VerificationPanel } from "@/components/professional/VerificationPanel";

export const metadata = { title: "Professional Profile" };

export default async function ProfessionalProfilePage() {
  await requireAccountType("PROFESSIONAL");
  const verification = await getMyVerification();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)] sm:text-3xl">Professional Profile</h1>
        <p className="mt-1 text-base text-[var(--muted)]">Manage your professional information, qualifications, verification details, and availability.</p>
      </div>
      <Card>
        <CardHeader
          title="Verification"
          subtitle="Verification is required before clients can find, invite or engage you."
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
      <Card>
        <CardHeader title="Your profile" subtitle="Keep your category, disciplines, qualifications, and experience up to date for relevant opportunities." />
        <CardBody>
          <ProfessionalProfileForm />
        </CardBody>
      </Card>
    </div>
  );
}
