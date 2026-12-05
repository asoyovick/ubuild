import Link from "next/link";
import { StatusChip } from "@/components/ui/StatusChip";
import { PricingPackages } from "@/components/sections/PricingPackages";

export const metadata = {
  title: "Services",
  description: "Project planning, site coordination, approvals, and the UBuild workspace for construction projects in Kenya.",
};

type Band = {
  id: string;
  title: string;
  chips: readonly ("coordinator" | "live" | "invitations-live" | "workspace" | "development")[];
  items: string[];
  inDevelopment?: string[];
};

const BANDS: Band[] = [
  {
    id: "planning-budgeting",
    title: "Project planning and budgeting",
    chips: ["coordinator", "development"],
    items: [
      "Organize project requirements",
      "Prepare a preliminary budget",
      "Set construction milestones",
      "Structure quantities in a BOQ",
      "Review quotations",
      "Track approved spending",
    ],
  },
  {
    id: "site-coordination",
    title: "Site coordination and monitoring",
    chips: ["coordinator", "invitations-live"],
    items: [
      "Weekly photo-backed site reports",
      "Milestone updates and open-issue lists",
      "Coordination of architects, engineers, quantity surveyors, contractors and suppliers",
      "Contractor and supplier liaison",
      "Site visits and inspections (Full Project Management only)",
    ],
  },
  {
    id: "approvals-documents",
    title: "Approvals and documentation",
    chips: ["coordinator", "development"],
    items: [
      "Review proposed changes with their cost and schedule impact before approval",
      "Plans, quotations and records kept in one place",
      "Close-out documentation (Full Project Management only)",
    ],
  },
  {
    id: "workspace",
    title: "UBuild workspace",
    chips: ["live"],
    items: [
      "Create a project with name, location and type",
      "Role-based access",
      "Invitations with defined roles",
      "Activity history of changes to the project, team and invitations",
    ],
    inDevelopment: ["Budget tracking", "Milestones", "Progress reports", "Approvals", "Documents"],
  },
];

export default function ServicesPage() {
  return (
    <>
      <section className="bg-[#041C3D] py-16 text-white sm:py-20">
        <div className="site-container">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-white">Our services</p>
          <h1 className="mt-4 max-w-4xl font-heading text-5xl font-extrabold leading-[1.08] tracking-[-0.02em] sm:text-6xl">Everything UBuild offers.</h1>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-white">Coordinator-led services for construction projects in Kenya, and a workspace for the records that are live today.</p>
        </div>
      </section>

      {BANDS.map((band, i) => (
        <section key={band.id} id={band.id} className={`border-b border-[var(--border)] py-16 sm:py-20 ${i % 2 === 0 ? "bg-[var(--bg)]" : "bg-[var(--bg-alt)]"}`}>
          <div className="site-container grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
            <div>
              <div className="flex flex-wrap gap-2">
                {band.chips.map((chip) => <StatusChip key={chip} kind={chip} />)}
              </div>
              <h2 className="mt-5 font-heading text-4xl font-extrabold leading-[1.1] tracking-[-0.02em] text-[var(--text)]">{band.title}</h2>
            </div>
            <div>
              <ul className="space-y-3">
                {band.items.map((item) => (
                  <li key={item} className="flex gap-3 text-base leading-relaxed text-[var(--text)]">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              {band.inDevelopment ? (
                <div className="mt-8 border border-dashed border-[var(--border)] p-5">
                  <p className="text-sm font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">In development, not available yet</p>
                  <p className="mt-3 text-base text-[var(--muted)]">{band.inDevelopment.join(", ")}</p>
                </div>
              ) : null}
            </div>
          </div>
        </section>
      ))}

      <section id="pricing" className="bg-[var(--bg-alt)] py-16 sm:py-20">
        <div className="site-container">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">Pricing</p>
          <h2 className="mt-4 max-w-4xl font-heading text-4xl font-extrabold leading-[1.1] tracking-[-0.02em] text-[var(--text)] sm:text-5xl">Clear starting points, confirmed in a written quote.</h2>
          <div className="mt-12">
            <PricingPackages />
          </div>
        </div>
      </section>

      <section className="bg-[#062A59] py-16 text-white sm:py-20">
        <div className="site-container flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl">
            <h2 className="font-heading text-4xl font-extrabold leading-[1.1] tracking-[-0.02em]">Need help choosing the right service?</h2>
            <p className="mt-4 text-lg text-white">Tell us where your project is and we’ll recommend the right next step.</p>
          </div>
          <Link href="/contact" className="inline-flex items-center justify-center rounded-[2px] border border-amber bg-amber px-6 py-3.5 text-base font-semibold text-[#0D1B2E] hover:bg-[#FFC928]">Request a quote</Link>
        </div>
      </section>
    </>
  );
}
