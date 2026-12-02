const ITEMS = ["Budget tracking", "Milestones", "Progress reports", "Approvals", "Documents"];

export function ComingNext() {
  return (
    <section className="bg-[var(--surface-soft)] py-16 sm:py-20">
      <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
        <h2 className="font-heading text-4xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-5xl">
          Coming to the workspace next
        </h2>
        <p className="mt-4 max-w-none text-base leading-relaxed text-[var(--muted)]">
          These features are in development and not available in the workspace yet.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {ITEMS.map((item) => (
            <div
              key={item}
              className="rounded-[3px] border border-dashed border-[var(--border)] bg-[var(--surface)] px-4 py-5 text-base font-semibold text-[var(--text)]"
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
