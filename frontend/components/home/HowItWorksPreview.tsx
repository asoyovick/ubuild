const STEPS = [
  { number: "1", title: "Tell us about your build", description: "Share your project location, stage, and the support you need." },
  { number: "2", title: "Get a written quote", description: "We review the details and send a clear scope and pricing before work starts." },
  { number: "3", title: "Your coordinator works on site", description: "A named coordinator supports planning, site coordination, and documentation." },
  { number: "4", title: "Handover and close-out", description: "Receive the records, updates, and close-out documentation agreed in your scope." },
];

export function HowItWorksPreview() {
  return (
    <section className="bg-[var(--bg-alt)] py-20 sm:py-24">
      <div className="site-container">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">How it works</p>
          <h2 className="mt-4 font-heading text-4xl font-extrabold leading-[1.1] tracking-[-0.02em] text-[var(--text)] sm:text-5xl">A clear process from first call to close-out.</h2>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {STEPS.map((step) => (
            <article key={step.number} className="border border-[var(--border)] bg-[var(--bg)] p-6">
              <p className="font-heading text-4xl font-extrabold text-navy">{step.number}</p>
              <h3 className="mt-4 font-heading text-2xl font-bold leading-[1.2] text-[var(--text)]">{step.title}</h3>
              <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">{step.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
