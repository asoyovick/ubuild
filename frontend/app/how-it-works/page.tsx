import Link from "next/link";

export const metadata = {
  title: "How it works",
  description:
    "How UBuild works today: set up a project workspace, manage access, review activity, and optionally work with a coordinator on site.",
};

const WORKSPACE_STEPS = [
  {
    number: "1",
    title: "Create a project",
    description: "Add the project name, location, and type to start a shared workspace.",
  },
  {
    number: "2",
    title: "Set project access",
    description: "Invite team members and assign roles that control what they can see and do.",
  },
  {
    number: "3",
    title: "Review project activity",
    description: "See recorded changes to the project, its membership, and invitations.",
  },
];

const SERVICE_STEPS = [
  {
    number: "1",
    title: "Tell us about your build",
    description: "Share where you are in the process, the project location, and the support you need.",
  },
  {
    number: "2",
    title: "Get a written scope and quote",
    description: "We review the details and send a clear scope of work with pricing before anything starts.",
  },
  {
    number: "3",
    title: "Your coordinator works on site",
    description: "Weekly photo-backed reports, budget and milestone tracking, and approvals handled with you.",
  },
  {
    number: "4",
    title: "Handover and close-out",
    description: "Wrap up open items, confirm completion, and hand over the project record.",
  },
];

export default function HowItWorksPage() {
  return (
    <>
      <section className="border-b border-[var(--border)] bg-[var(--bg)] py-16 sm:py-20">
        <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
          <div className="max-w-none">
            <h1 className="font-heading text-5xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-6xl">
              How UBuild works.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[var(--muted)] sm:text-lg">
              Use the workspace to manage project access and activity, and add a coordinator when you need support on site.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[var(--bg)] py-16 sm:py-20">
        <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
          <div className="max-w-none">
            <p className="text-base font-semibold text-[var(--muted)]">Live today</p>
            <h2 className="mt-2 font-heading text-3xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-4xl">The workspace</h2>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WORKSPACE_STEPS.map((step) => (
              <article key={step.number} className="border border-[var(--border)] bg-[var(--surface)] p-6">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[3px] bg-[#062A59] text-base font-bold text-white">{step.number}</span>
                <h3 className="mt-4 font-heading text-xl font-bold leading-[1.1] text-[var(--text)]">{step.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-[var(--muted)]">{step.description}</p>
              </article>
            ))}
          </div>
          <div className="mt-8">
            <Link href="/register" className="inline-flex items-center justify-center rounded-[3px] border border-amber bg-amber px-5 py-3 text-base font-semibold text-[#0D1B2E] hover:bg-[#e3a900]">
              Create an account
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--border)] bg-[var(--surface-soft)] py-16 sm:py-20">
        <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
          <div className="max-w-none">
            <p className="text-base font-semibold text-[var(--muted)]">Optional, starts with a written quote</p>
            <h2 className="mt-2 font-heading text-3xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-4xl">The coordination service</h2>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICE_STEPS.map((step) => (
              <article key={step.number} className="border border-[var(--border)] bg-[var(--surface)] p-6">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[3px] bg-[#062A59] text-base font-bold text-white">{step.number}</span>
                <h3 className="mt-4 font-heading text-xl font-bold leading-[1.1] text-[var(--text)]">{step.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-[var(--muted)]">{step.description}</p>
              </article>
            ))}
          </div>
          <div className="mt-8">
            <Link href="/contact" className="inline-flex items-center justify-center rounded-[3px] border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-base font-semibold text-[var(--text)] hover:border-[var(--text)]">
              Request a quote
            </Link>
          </div>

          <div className="mt-10 rounded-[3px] border border-amber bg-amber/10 p-5 sm:p-6">
            <p className="text-base leading-relaxed text-[var(--text)]">
              <span className="font-semibold">Still in development:</span> budget tracking, milestones, progress reports, approvals, and document uploads in the workspace. The coordinator covers these today.
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--border)] bg-[var(--surface-soft)] py-16 sm:py-20">
        <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
          <h2 className="font-heading text-3xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-4xl">Ready to start?</h2>
          <p className="mt-3 max-w-none text-base text-[var(--muted)]">Create a workspace for your project, or talk to us about coordination support.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/register" className="inline-flex items-center justify-center rounded-[3px] border border-amber bg-amber px-5 py-3 text-base font-semibold text-[#0D1B2E] hover:bg-[#e3a900]">Create an account</Link>
            <Link href="/contact" className="inline-flex items-center justify-center rounded-[3px] border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-base font-semibold text-[var(--text)] hover:border-[var(--text)]">Request a quote</Link>
          </div>
        </div>
      </section>
    </>
  );
}
