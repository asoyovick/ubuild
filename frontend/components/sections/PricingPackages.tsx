import { Check } from "lucide-react";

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
      "Close-out documentation",
    ],
    highlighted: false,
  },
];

export function PricingPackages() {
  return (
    <div>
      <div className="grid gap-6 lg:grid-cols-3">
        {PACKAGES.map((pkg) => (
          <article key={pkg.name} className={`border bg-[var(--bg)] p-7 ${pkg.highlighted ? "border-t-4 border-t-amber border-x-[var(--border)] border-b-[var(--border)]" : "border-[var(--border)]"}`}>
            <h3 className="font-heading text-2xl font-bold text-[var(--text)]">{pkg.name}</h3>
            <p className="mt-4 font-heading text-4xl font-extrabold leading-none text-[var(--text)]">{pkg.price}</p>
            <p className="mt-1 text-sm font-medium uppercase tracking-[0.08em] text-[var(--muted)]">{pkg.period}</p>
            <p className="mt-4 text-base leading-relaxed text-[var(--muted)]">{pkg.description}</p>
            <ul className="mt-6 space-y-3">
              {pkg.features.map((feature) => (
                <li key={feature} className="flex items-start gap-3 text-base text-[var(--text)]">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-navy dark:text-white" aria-hidden="true" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      <p className="mt-8 max-w-4xl text-base leading-relaxed text-[var(--muted)]">
        These are starting points. The final price depends on scope, location, and project stage, and is confirmed in a written quote.
      </p>
      {/* TODO: Decide how workspace pricing should be presented once workspace plans are defined. */}
    </div>
  );
}
