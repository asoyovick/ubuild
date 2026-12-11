import { redirect } from "next/navigation";
import { requireAuthenticatedUser } from "@/lib/authorization";
import { listBackendProjects } from "@/lib/backend-projects";
import { countPendingInvitations } from "@/lib/owner-dashboard-data";
import { OwnerShell } from "@/components/owner/OwnerShell";

const sectionLinks = [
  { href: "/owner/professionals", label: "Find professionals" },
  { href: "/owner/opportunities", label: "Applications & engagements" },
];

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAuthenticatedUser();
  if (user.accountType !== "PROJECT_OWNER") {
    redirect(user.accountType === "STAFF" ? "/staff/verifications" : "/professional/dashboard");
  }
  const projects = await listBackendProjects();
  const pendingInvitations = await countPendingInvitations(projects);

  return (
    <OwnerShell
      userName={user.name}
      pendingInvitations={pendingInvitations}
      sectionLinks={sectionLinks}
    >
      {children}
    </OwnerShell>
  );
}
