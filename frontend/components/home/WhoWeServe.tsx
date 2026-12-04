const GROUPS = [
  { title: "Owners abroad", description: "Keep visibility into your build in Kenya with clear updates, records, and defined access." },
  { title: "Owners in Kenya", description: "Coordinate decisions, site progress, and project records from planning through handover." },
  { title: "Multi-unit developers", description: "Manage coordination across units, phases, contractors, and project stakeholders." },
  { title: "Professional teams", description: "Architects, engineers, quantity surveyors, contractors, and suppliers invited to the project with the right role." },
];

export function WhoWeServe() {
  return (
    <section className="bg-[var(--bg)] py-20 sm:py-24">
      <div className="site-container">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">Who we serve</p>
          <h2 className="mt-4 font-heading text-4xl font-extrabold leading-[1.1] tracking-[-0.02em] text-[var(--text)] sm:text-5xl">Built for owners, developers, and project teams.</h2>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {GROUPS.map((group) => (
            <article key={group.title} className="border border-[var(--border)] bg-[var(--bg)] p-6">
              <h3 className="font-heading text-2xl font-bold leading-[1.2] text-[var(--text)]">{group.title}</h3>
              <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">{group.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
