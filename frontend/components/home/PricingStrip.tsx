import Link from "next/link";

const PACKAGES = [
  { name: "Project Review", price: "from KES 15,000", period: "one-time" },
  { name: "Project Coordination", price: "from KES 45,000", period: "per month" },
  { name: "Full Project Management", price: "custom quote", period: "per project" },
];

export function PricingStrip() {
  return (
    <section className="bg-[var(--bg)] py-16 sm:py-20">
      <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-heading text-4xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-5xl">
              Pricing
            </h2>
            <p className="mt-4 max-w-none text-base leading-relaxed text-[var(--muted)]">
              Every engagement starts with a written quote.
            </p>
          </div>
          <Link href="/pricing" className="text-base font-semibold text-[var(--text)] underline-offset-4 hover:underline">
            View pricing details
          </Link>
        </div>
        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {PACKAGES.map((pkg) => (
            <div key={pkg.name} className="border border-[var(--border)] bg-[var(--surface)] p-6">
              <h3 className="font-heading text-xl font-bold leading-[1.1] text-[var(--text)]">{pkg.name}</h3>
              <p className="mt-4 text-2xl font-bold text-[var(--text)]">{pkg.price}</p>
              <p className="mt-1 text-base text-[var(--muted)]">{pkg.period}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
