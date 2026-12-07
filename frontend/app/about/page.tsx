import Image from "next/image";
import Link from "next/link";

export const metadata = {
  title: "About",
  description: "UBuild is a construction project coordination firm and workspace for property owners and teams in Kenya.",
};

const PRINCIPLES = [
  { title: "Built for Kenya", description: "UBuild is designed for construction projects in Kenya, including owners managing builds from abroad." },
  { title: "Access by role", description: "Project members get access based on their role, so the right people see the right information." },
  { title: "A record of changes", description: "Important changes to projects, membership, and invitations are recorded in activity history." },
];

const STEPS = [
  { number: "1", title: "Tell us about your build", description: "Share your project stage, location, and the support you need." },
  { number: "2", title: "Get a written quote", description: "We confirm scope and pricing in writing before work starts." },
  { number: "3", title: "Your coordinator works on site", description: "A named coordinator supports the work agreed in your scope." },
  { number: "4", title: "Handover and close-out", description: "You receive the records and close-out outputs included in your engagement." },
];

export default function AboutPage() {
  return (
    <>
      <section className="bg-[#041C3D] py-16 text-white sm:py-20">
        <div className="site-container">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-white">About us</p>
          <h1 className="mt-4 max-w-5xl font-heading text-5xl font-extrabold leading-[1.08] tracking-[-0.02em] sm:text-6xl">Construction projects, organized in one workspace.</h1>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-white">UBuild supports property owners and construction teams in Kenya with coordination on site and a workspace for access and activity records.</p>
        </div>
      </section>

      <section className="bg-[var(--bg)] py-16 sm:py-20">
        <div className="site-container grid gap-6 lg:grid-cols-2">
          <article className="border border-[var(--border)] bg-[var(--bg)] p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">Why we exist</p>
            <h2 className="mt-4 font-heading text-3xl font-bold text-[var(--text)]">Clarity for construction projects</h2>
            <p className="mt-4 text-base leading-relaxed text-[var(--muted)]">Construction projects involve many people, decisions, and records. UBuild brings coordination and project visibility together so owners and teams can understand who has access, what is happening, and what has changed.</p>
          </article>
          <article className="border border-[var(--border)] bg-[var(--bg)] p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">Where we are</p>
            <h2 className="mt-4 font-heading text-3xl font-bold text-[var(--text)]">Based in Nairobi, Kenya</h2>
            <p className="mt-4 text-base leading-relaxed text-[var(--muted)]">We serve property owners across Kenya and abroad. Whether you are on site or managing a build from another country, UBuild helps keep project coordination and records clear.</p>
          </article>
        </div>
      </section>

      <section className="bg-[var(--bg-alt)] py-16 sm:py-20">
        <div className="site-container">
          <div className="grid gap-6 md:grid-cols-3">
            {PRINCIPLES.map((item) => (
              <article key={item.title} className="border border-[var(--border)] bg-[var(--bg)] p-6">
                <h2 className="font-heading text-2xl font-bold text-[var(--text)]">{item.title}</h2>
                <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-we-work" className="bg-[var(--bg)] py-16 sm:py-20">
        <div className="site-container">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">How we work</p>
          <h2 className="mt-4 max-w-3xl font-heading text-4xl font-extrabold leading-[1.1] tracking-[-0.02em] text-[var(--text)]">A clear process from first call to close-out.</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {STEPS.map((step) => (
              <article key={step.number} className="border border-[var(--border)] bg-[var(--bg-alt)] p-6">
                <p className="font-heading text-4xl font-extrabold text-navy dark:text-white">{step.number}</p>
                <h3 className="mt-4 font-heading text-2xl font-bold leading-[1.2] text-[var(--text)]">{step.title}</h3>
                <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[var(--bg-alt)] py-16 sm:py-20">
        <div className="site-container grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
          <div className="relative aspect-[16/10] overflow-hidden border border-[var(--border)]">
            <Image src="/images/completed-house.jpg" alt="Completed residential property exterior" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="border border-dashed border-[var(--border)] bg-[var(--bg)] p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">Placeholder</p>
            <h2 className="mt-4 font-heading text-3xl font-bold text-[var(--text)]">The people behind UBuild</h2>
            <p className="mt-4 text-base leading-relaxed text-[var(--muted)]">This section is reserved for real team information.</p>
            {/* TODO: Add real team names, photos, roles, and registered business details. */}
            <p className="mt-4 text-sm text-[var(--muted)]">TODO: Add real names, photos, roles, and registered business details before publishing this section as final.</p>
          </div>
        </div>
      </section>

      <section className="bg-[#062A59] py-16 text-white sm:py-20">
        <div className="site-container flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl">
            <h2 className="font-heading text-4xl font-extrabold leading-[1.1] tracking-[-0.02em]">Want to work with UBuild?</h2>
            <p className="mt-4 text-lg text-white">Tell us about your project and we’ll help you choose the right next step.</p>
          </div>
          <Link href="/contact" className="inline-flex items-center justify-center rounded-[2px] border border-amber bg-amber px-6 py-3.5 text-base font-semibold text-[#0D1B2E] hover:bg-[#FFC928]">Contact us</Link>
        </div>
      </section>
    </>
  );
}
