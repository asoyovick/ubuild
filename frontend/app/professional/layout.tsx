import { redirect } from "next/navigation";
import { requireAuthenticatedUser } from "@/lib/authorization";
import { listBackendProjects } from "@/lib/backend-projects";
import { countPendingInvitations } from "@/lib/owner-dashboard-data";
import { ProfessionalShell } from "@/components/professional/ProfessionalShell";

export default async function ProfessionalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAuthenticatedUser();
  if (user.accountType !== "PROFESSIONAL") {
    redirect(user.accountType === "STAFF" ? "/staff/verifications" : "/owner/dashboard");
  }
  const projects = await listBackendProjects();
  const pendingInvitations = await countPendingInvitations(projects);

  return (
    <ProfessionalShell userName={user.name} pendingInvitations={pendingInvitations}>
      {children}
    </ProfessionalShell>
  );
}
