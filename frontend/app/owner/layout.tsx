import { redirect } from "next/navigation";
import Link from "next/link";
import { requireAuthenticatedUser } from "@/lib/authorization";
import { listBackendProjects } from "@/lib/backend-projects";

const nav = [
  { href: "/owner/dashboard", label: "Overview" },
  { href: "/owner/projects", label: "Projects" },
  { href: "/owner/professionals", label: "Find Professionals" },
  { href: "/owner/opportunities", label: "Applications & Engagements" },
];

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAuthenticatedUser();
  if (user.accountType !== "PROJECT_OWNER") {
    redirect("/professional/dashboard");
  }
  const projects = await listBackendProjects();
  return (
    <div className="min-h-screen bg-pale">
      <div className="border-b border-navy/10 bg-white">
        <div className="mx-auto flex max-w-none flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">Project Owner</p>
            <h1 className="text-lg font-bold text-[var(--text)]">{user.name}</h1>
          </div>
          <form action={async () => { "use server"; redirect("/api/backend/auth/logout"); }}>
            <Link href="/dashboard/settings" className="mr-3 text-base font-semibold text-primary hover:underline">Settings</Link>
          </form>
        </div>
        <nav className="mx-auto flex max-w-none flex-wrap gap-2 px-4 pb-3 sm:px-6 lg:px-8" aria-label="Owner navigation">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-md border border-navy/15 bg-white px-3 py-1.5 text-base font-medium text-[var(--text)] hover:bg-[var(--bg-alt)]">
              {item.label}
            </Link>
          ))}
          {projects[0] && (
            <Link href={`/dashboard/projects/${projects[0].project.id}`} className="rounded-md bg-accent px-3 py-1.5 text-base font-semibold text-ink hover:bg-accent-dark">
              Open project workspace
            </Link>
          )}
        </nav>
      </div>
      <main className="mx-auto max-w-none px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
