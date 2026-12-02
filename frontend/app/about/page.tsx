import Image from "next/image";
import Link from "next/link";

export const metadata = {
  title: "About",
  description:
    "UBuild gives property owners and construction teams in Kenya a shared workspace for project access and activity records.",
};

const PRINCIPLES = [
  {
    title: "Built for Kenya",
    description: "UBuild is designed for construction projects in Kenya, including owners managing builds from abroad.",
  },
  {
    title: "Access by role",
    description: "Project members get access based on their role, so the right people see the right information.",
  },
  {
    title: "A record of changes",
    description: "Important changes to projects, membership, and invitations are recorded in activity history.",
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="border-b border-[var(--border)] bg-[var(--bg)] py-16 sm:py-20">
        <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-end">
            <div className="max-w-none">
              <h1 className="font-heading text-5xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-6xl">
                Construction projects, organized in one workspace.
              </h1>
              <p className="mt-5 text-base leading-relaxed text-[var(--muted)] sm:text-lg">
                UBuild helps owners and teams keep project access, people, and activity in one place.
              </p>
            </div>
            <div className="relative overflow-hidden rounded-[3px] border border-[var(--border)]">
              <Image src="/images/about-site.jpg" alt="Construction site in progress" width={1200} height={800} className="aspect-[16/10] w-full object-cover" priority />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[var(--bg)] py-16 sm:py-20">
        <div className="mx-auto grid max-w-none gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="max-w-none">
            <h2 className="font-heading text-3xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-4xl">Why we exist</h2>
            <p className="mt-4 text-base leading-relaxed text-[var(--muted)]">
              Owners and teams make decisions from different places. A shared project record keeps people and information connected when a build is moving.
            </p>
          </div>
          <div className="max-w-none">
            <h2 className="font-heading text-3xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-4xl">Where we are</h2>
            <p className="mt-4 text-base leading-relaxed text-[var(--muted)]">
              The workspace supports project setup, role-based access, invitations, and activity records today. Budgeting, milestones, reports, and documents are in development.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-[var(--border)] bg-[var(--surface-soft)] py-16 sm:py-20">
        <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            {PRINCIPLES.map((item) => (
              <article key={item.title} className="border border-[var(--border)] bg-[var(--surface)] p-6">
                <h2 className="font-heading text-2xl font-bold leading-[1.1] text-[var(--text)]">{item.title}</h2>
                <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[var(--bg)] py-16 sm:py-20">
        <div className="mx-auto grid max-w-none gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1fr] lg:items-start lg:px-8">
          <div>
            <h2 className="font-heading text-3xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-4xl">The people behind UBuild</h2>
            <p className="mt-4 max-w-none text-base leading-relaxed text-[var(--muted)]">
              The team section is ready for real details. Until then, this placeholder makes the gap clear.
            </p>
            {/* TODO: Replace this placeholder with real team names, photos, roles, and registered business details supplied by the UBuild team. */}
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {[1, 2, 3].map((slot) => (
                <div key={slot} className="border border-dashed border-[var(--border)] bg-[var(--surface-soft)] p-5">
                  <div className="h-14 w-14 rounded-[3px] border border-dashed border-[var(--border)] bg-[var(--surface)]" aria-hidden="true" />
                  <p className="mt-4 text-base font-semibold text-[var(--text)]">Team member name</p>
                  <p className="mt-1 text-base text-[var(--muted)]">Role / photo / business detail to be supplied</p>
                </div>
              ))}
            </div>
          </div>
          <div className="relative overflow-hidden rounded-[3px] border border-[var(--border)]">
            <Image src="/images/completed-house.jpg" alt="Completed residential house" width={1200} height={900} className="aspect-[4/3] w-full object-cover" />
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--border)] bg-[var(--surface-soft)] py-16 sm:py-20">
        <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
          <h2 className="font-heading text-3xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-4xl">Want to work with UBuild?</h2>
          <p className="mt-3 max-w-none text-base text-[var(--muted)]">Tell us about your project and we’ll help you figure out the right next step.</p>
          <div className="mt-6">
            <Link href="/contact" className="inline-flex items-center justify-center rounded-[3px] border border-amber bg-amber px-5 py-3 text-base font-semibold text-[#0D1B2E] hover:bg-[#e3a900]">Contact UBuild</Link>
          </div>
        </div>
      </section>
    </>
  );
}
