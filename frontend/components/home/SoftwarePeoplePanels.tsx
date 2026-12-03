const PANELS = [
  {
    title: "The workspace",
    description: "Software you use to keep the project record clear.",
    items: ["Project setup", "Role-based access", "Invitations", "Activity history"],
  },
  {
    title: "Coordination service",
    description: "People on site when you need hands-on support.",
    items: [
      "Planning, budgets and BOQ review",
      "Weekly photo-backed site reports",
      "Contractor and supplier liaison",
      "Approvals and change management",
    ],
  },
];

export function SoftwarePeoplePanels() {
  return (
    <section className="bg-[var(--bg)] py-16 sm:py-20">
      <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
        <h2 className="font-heading text-4xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-5xl">
          Software plus people on site
        </h2>
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {PANELS.map((panel) => (
            <div key={panel.title} className="border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
              <h3 className="font-heading text-2xl font-bold leading-[1.1] text-[var(--text)]">{panel.title}</h3>
              <p className="mt-2 text-base leading-relaxed text-[var(--muted)]">{panel.description}</p>
              <ul className="mt-6 space-y-3">
                {panel.items.map((item) => (
                  <li key={item} className="flex gap-3 text-base text-[var(--text)]">
                    <span className="mt-2 h-px w-4 shrink-0 bg-amber" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
