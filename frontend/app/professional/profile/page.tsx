import { requireAccountType } from "@/lib/authorization";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ProfessionalProfileForm } from "@/components/dashboard/ProfessionalProfileForm";

export const metadata = { title: "Professional Profile" };

export default async function ProfessionalProfilePage() {
  await requireAccountType("PROFESSIONAL");
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)] sm:text-3xl">Professional Profile</h1>
        <p className="mt-1 text-base text-[var(--muted)]">Manage your professional information, qualifications, verification details, and availability.</p>
      </div>
      <Card>
        <CardHeader title="Your profile" subtitle="Keep your category, disciplines, qualifications, and experience up to date for relevant opportunities." />
        <CardBody>
          <ProfessionalProfileForm />
        </CardBody>
      </Card>
    </div>
  );
}
