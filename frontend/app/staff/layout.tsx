import { redirect } from "next/navigation";
import { requireAuthenticatedUser } from "@/lib/authorization";
import { StaffShell } from "@/components/staff/StaffShell";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAuthenticatedUser();
  if (user.accountType !== "STAFF") {
    redirect(user.accountType === "PROJECT_OWNER" ? "/owner/dashboard" : "/professional/dashboard");
  }

  return <StaffShell userName={user.name}>{children}</StaffShell>;
}
