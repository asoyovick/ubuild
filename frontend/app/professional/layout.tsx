import { redirect } from "next/navigation";
import Link from "next/link";
import { requireAuthenticatedUser } from "@/lib/authorization";

const nav = [
  { href: "/professional/dashboard", label: "Overview" },
  { href: "/professional/profile", label: "Profile" },
  { href: "/professional/opportunities", label: "Opportunities" },
  { href: "/professional/applications", label: "Applications" },
  { href: "/professional/engagements", label: "Engagements" },
  { href: "/professional/payments", label: "Payments" },
];

export default async function ProfessionalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAuthenticatedUser();
  if (user.accountType !== "PROFESSIONAL") {
    redirect("/owner/dashboard");
  }
  return (
    <div className="min-h-screen bg-pale">
      <div className="border-b border-navy/10 bg-white">
        <div className="mx-auto flex max-w-none flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">Professional</p>
            <h1 className="text-lg font-bold text-[var(--text)]">{user.name}</h1>
          </div>
          <div className="text-base"><Link href="/dashboard/settings" className="font-semibold text-primary hover:underline">Settings</Link></div>
        </div>
        <nav className="mx-auto flex max-w-none flex-wrap gap-2 px-4 pb-3 sm:px-6 lg:px-8" aria-label="Professional navigation">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-md border border-navy/15 bg-white px-3 py-1.5 text-base font-medium text-[var(--text)] hover:bg-[var(--bg-alt)]">
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <main className="mx-auto max-w-none px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
