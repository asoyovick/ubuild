import Link from "next/link";
import { Check } from "lucide-react";

export const metadata = {
  title: "Pricing",
  description:
    "Clear UBuild coordination packages with written quotes up front for construction projects in Kenya.",
};

const PACKAGES = [
  {
    name: "Project Review",
    price: "From KES 15,000",
    period: "one-time",
    description: "A structured review of your existing plans, budget, and next steps.",
    features: [
      "Plan and budget review",
      "Risk summary in plain language",
      "Recommended next steps",
      "One coordinator call",
    ],
    highlighted: false,
  },
  {
    name: "Project Coordination",
    price: "From KES 45,000",
    period: "per month",
    description: "Ongoing coordination for active builds, with regular verified updates.",
    features: [
      "Named project coordinator",
      "Weekly photo-backed reports",
      "Budget and milestone tracking",
      "Professional coordination",
      "Approval management",
    ],
    highlighted: true,
  },
  {
    name: "Full Project Management",
    price: "Custom quote",
    period: "per project",
    description: "End-to-end management from planning through handover.",
    features: [
      "Everything in Coordination",
      "BOQ and quotation management",
      "Site visits and inspections",
      "Contractor and supplier liaison",
      "Close-out documentation",
    ],
    highlighted: false,
  },
] as const;

export default function PricingPage() {
  return (
    <>
      <section className="border-b border-[var(--border)] bg-[var(--bg)] py-16 sm:py-20">
        <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
          <div className="max-w-none">
            <h1 className="font-heading text-5xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-6xl">
              Clear packages, quoted up front.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[var(--muted)] sm:text-lg">
              Every engagement starts with a written quote. Choose the level of coordination support your project needs.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[var(--bg)] py-16 sm:py-20">
        <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
          {/* TODO: Decide whether to add workspace/software pricing once workspace plans are defined. */}
          <div className="grid gap-6 lg:grid-cols-3">
            {PACKAGES.map((pkg) => (
              <article
                key={pkg.name}
                className={`flex flex-col border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 ${pkg.highlighted ? "border-t-4 border-t-amber" : ""}`}
              >
                <h2 className="font-heading text-2xl font-bold leading-[1.1] text-[var(--text)]">{pkg.name}</h2>
                <p className="mt-2 text-base leading-relaxed text-[var(--muted)]">{pkg.description}</p>
                <p className="mt-6">
                  <span className="text-2xl font-bold text-[var(--text)]">{pkg.price}</span>
                  <span className="ml-2 text-base text-[var(--muted)]">{pkg.period}</span>
                </p>
                <ul className="mt-6 flex-1 space-y-3">
                  {pkg.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-base text-[var(--text)]">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden="true" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-8">
                  <Link
                    href="/contact"
                    className={`inline-flex w-full items-center justify-center rounded-[3px] border px-5 py-3 text-base font-semibold transition-colors ${
                      pkg.highlighted
                        ? "border-amber bg-amber text-[#0D1B2E] hover:bg-[#e3a900]"
                        : "border-[var(--border)] text-[var(--text)] hover:border-[var(--text)]"
                    }`}
                  >
                    Request a quote
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <p className="mx-auto mt-10 max-w-none text-center text-base text-[var(--muted)]">
            All engagements include a written scope and quotation before work begins. Currency shown in KES; projects outside Kenya are quoted in local currency.
          </p>
        </div>
      </section>

      <section className="border-t border-[var(--border)] bg-[var(--surface-soft)] py-16 sm:py-20">
        <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
          <h2 className="font-heading text-3xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-4xl">Not sure which package fits?</h2>
          <p className="mt-3 max-w-none text-base text-[var(--muted)]">Tell us about your project and we’ll recommend the right level of support.</p>
          <div className="mt-6">
            <Link href="/contact" className="inline-flex items-center justify-center rounded-[3px] border border-amber bg-amber px-5 py-3 text-base font-semibold text-[#0D1B2E] hover:bg-[#e3a900]">Request a quote</Link>
          </div>
        </div>
      </section>
    </>
  );
}
