import Link from "next/link";

export const metadata = {
  title: "How it works",
  description: "How the UBuild workspace and coordination service support construction projects in Kenya.",
};

const WORKSPACE_STEPS = [
  { number: "1", title: "Create a project", description: "Add the project name, location, and type to start a shared workspace." },
  { number: "2", title: "Set project access", description: "Invite team members and assign roles that control what they can see and do." },
  { number: "3", title: "Review project activity", description: "See recorded changes to the project, its membership, and invitations." },
];

const SERVICE_STEPS = [
  { number: "1", title: "Tell us about your build", description: "Share where you are in the process, the project location, and the support you need." },
  { number: "2", title: "Get a written quote", description: "We review the details and send a clear scope of work with pricing before anything starts." },
  { number: "3", title: "Your coordinator works on site", description: "A named coordinator supports planning, coordination, reporting, and documentation as agreed in your scope." },
  { number: "4", title: "Handover and close-out", description: "Receive the records and close-out documentation included in your engagement." },
];

function Steps({ steps }: { steps: { number: string; title: string; description: string }[] }) {
  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
      {steps.map((step) => (
        <article key={step.title} className="border border-[var(--border)] bg-[var(--bg)] p-6">
          <p className="font-heading text-4xl font-extrabold text-navy dark:text-white">{step.number}</p>
          <h3 className="mt-4 font-heading text-2xl font-bold leading-[1.2] text-[var(--text)]">{step.title}</h3>
          <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">{step.description}</p>
        </article>
      ))}
    </div>
  );
}

export default function HowItWorksPage() {
  return (
    <>
      <section className="bg-[#041C3D] py-16 text-white sm:py-20">
        <div className="site-container">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-white">How it works</p>
          <h1 className="mt-4 max-w-4xl font-heading text-5xl font-extrabold leading-[1.08] tracking-[-0.02em] sm:text-6xl">How UBuild works today.</h1>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-white">Use the workspace for project records and access, and work with a coordinator when you need hands-on support on site.</p>
        </div>
      </section>

      <section className="bg-[var(--bg)] py-16 sm:py-20">
        <div className="site-container">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">The workspace</p>
          <h2 className="mt-4 max-w-3xl font-heading text-4xl font-extrabold leading-[1.1] tracking-[-0.02em] text-[var(--text)]">Set up a shared project record.</h2>
          <div className="mt-10">
            <Steps steps={WORKSPACE_STEPS} />
          </div>
        </div>
      </section>

      <section className="bg-[var(--bg-alt)] py-16 sm:py-20">
        <div className="site-container">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">The coordination service</p>
          <h2 className="mt-4 max-w-3xl font-heading text-4xl font-extrabold leading-[1.1] tracking-[-0.02em] text-[var(--text)]">Add a coordinator when your project needs it.</h2>
          <div className="mt-10">
            <Steps steps={SERVICE_STEPS} />
          </div>
          <div className="mt-10 border border-amber bg-[var(--bg)] p-6">
            <p className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">Still in development</p>
            <p className="mt-3 text-base leading-relaxed text-[var(--text)]">Budget tracking, milestones, progress reports, approvals, and document uploads are not available in the workspace yet. Where needed, these can be handled by a coordinator as part of an agreed service.</p>
          </div>
        </div>
      </section>

      <section className="bg-[#062A59] py-16 text-white sm:py-20">
        <div className="site-container flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl">
            <h2 className="font-heading text-4xl font-extrabold leading-[1.1] tracking-[-0.02em]">Ready to start?</h2>
            <p className="mt-4 text-lg text-white">Create a workspace or talk to us about coordination support for your build.</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Link href="/contact" className="inline-flex items-center justify-center rounded-[2px] border border-amber bg-amber px-6 py-3.5 text-base font-semibold text-[#0D1B2E] hover:bg-[#FFC928]">Get in touch</Link>
            <Link href="/register" className="inline-flex items-center justify-center rounded-[2px] border border-white/70 px-6 py-3.5 text-base font-semibold text-white hover:border-amber hover:text-amber">Create a workspace</Link>
          </div>
        </div>
      </section>
    </>
  );
}
