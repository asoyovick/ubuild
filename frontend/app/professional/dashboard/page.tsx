import Link from "next/link";
import { requireAccountType } from "@/lib/authorization";
import { getMyApplications, getOpenOpportunities } from "@/lib/ubuild";
import { Card, CardBody } from "@/components/ui/Card";

export const metadata = { title: "Professional Dashboard" };

export default async function ProfessionalDashboardPage() {
  const user = await requireAccountType("PROFESSIONAL");
  const [apps, opps] = await Promise.all([getMyApplications(), getOpenOpportunities({})]);
  const applicationCount = apps.ok ? (apps.data?.applications?.length ?? 0) : 0;
  const openCount = opps.ok ? (opps.data?.opportunities?.length ?? 0) : 0;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold text-navy sm:text-3xl">Professional Dashboard</h1>
        <p className="mt-1 text-sm text-ink/60">Welcome, {user.name}. Manage your profile, discover opportunities, track applications, engagements, deliverables, and payments.</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardBody><p className="text-xs font-semibold uppercase tracking-wide text-ink/50 dark:text-white">Open opportunities</p><p className="mt-1 text-2xl font-bold text-navy dark:text-white">{openCount}</p><Link href="/professional/opportunities" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline dark:text-white">Browse opportunities</Link></CardBody></Card>
        <Card><CardBody><p className="text-xs font-semibold uppercase tracking-wide text-ink/50 dark:text-white">My applications</p><p className="mt-1 text-2xl font-bold text-navy dark:text-white">{applicationCount}</p><Link href="/professional/applications" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline dark:text-white">Track applications</Link></CardBody></Card>
        <Card><CardBody><p className="text-xs font-semibold uppercase tracking-wide text-ink/50 dark:text-white">Profile</p><p className="mt-1 text-sm font-semibold text-navy dark:text-white">Qualifications & verification</p><Link href="/professional/profile" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline dark:text-white">Edit profile</Link></CardBody></Card>
        <Card><CardBody><p className="text-xs font-semibold uppercase tracking-wide text-ink/50 dark:text-white">Payments</p><p className="mt-1 text-sm font-semibold text-navy dark:text-white">Requests & history</p><Link href="/professional/payments" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline dark:text-white">View payments</Link></CardBody></Card>
      </div>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card><CardBody className="space-y-2"><h2 className="font-semibold text-navy dark:text-white">Active engagements</h2><p className="text-sm text-ink/65 dark:text-white">View and manage engagements you have been selected for, submit progress and deliverables, and communicate with clients through project workspaces.</p><Link href="/professional/engagements" className="inline-block text-sm font-semibold text-primary hover:underline dark:text-white">Manage engagements</Link></CardBody></Card>
        <Card><CardBody className="space-y-2"><h2 className="font-semibold text-navy dark:text-white">Ratings & reviews</h2><p className="text-sm text-ink/65 dark:text-white">Client ratings are recorded against completed UBuild engagements and reflected on your professional profile.</p><Link href="/professional/profile" className="inline-block text-sm font-semibold text-primary hover:underline dark:text-white">View profile & reputation</Link></CardBody></Card>
      </section>
    </div>
  );
}
