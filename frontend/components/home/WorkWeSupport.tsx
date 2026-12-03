const TYPES = ["New builds", "Renovations", "Multi-unit developments"];

export function WorkWeSupport() {
  return (
    <section className="bg-[var(--surface-soft)] py-16 sm:py-20">
      <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
        <h2 className="font-heading text-4xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-5xl">
          Work we support
        </h2>
        <div className="mt-8 flex flex-wrap gap-3">
          {TYPES.map((type) => (
            <span
              key={type}
              className="rounded-[3px] border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-base font-medium text-[var(--text)]"
            >
              {type}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
