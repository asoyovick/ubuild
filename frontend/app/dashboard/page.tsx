import { redirect } from "next/navigation";
import { requireAuthenticatedUser, dashboardPathFor } from "@/lib/authorization";

export const metadata = { title: "Dashboard" };

export default async function DashboardOverviewPage() {
  const user = await requireAuthenticatedUser();
  redirect(dashboardPathFor(user));
}
