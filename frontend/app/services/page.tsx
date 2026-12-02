import Image from "next/image";
import Link from "next/link";
import { StatusChip } from "@/components/ui/StatusChip";

export const metadata = {
  title: "Services",
  description:
    "UBuild services for owners building in Kenya: project planning, coordination, and a shared workspace for access and activity history.",
};

const SERVICES = [
  {
    title: "Project planning",
    description: "Define scope, priorities, and early decisions before construction work begins on site.",
    chips: ["coordinator"] as const,
    image: "/images/architect-plans.jpg",
    imageAlt: "Architectural plans laid out during project planning",
  },
  {
    title: "Budget and BOQ management",
    description: "Review quantities, quotations, and cost structure so spending decisions are clear.",
    chips: ["coordinator", "development"] as const,
    image: "/images/quantity-surveyor.jpg",
    imageAlt: "Quantity surveyor reviewing project costs",
  },
  {
    title: "Construction progress monitoring",
    description: "Weekly photo-backed site reports, milestone updates, and open issues from the ground.",
    chips: ["coordinator", "development"] as const,
    image: "/images/site-supervision.jpg",
    imageAlt: "Site supervisor reviewing construction progress",
  },
  {
    title: "Professional coordination",
    description: "Architects, engineers, quantity surveyors, contractors, and suppliers invited with the right role.",
    chips: ["workspace", "coordinator"] as const,
    image: "/images/construction-team.jpg",
    imageAlt: "Construction professionals coordinating on site",
  },
  {
    title: "Project documentation",
    description: "Keep important project files organized so the team can find the right record.",
    chips: ["development"] as const,
    image: "/images/blueprint-review.jpg",
    imageAlt: "Project team reviewing construction documents",
  },
  {
    title: "Approvals and change management",
    description: "Understand the cost and schedule impact before you say yes to a change.",
    chips: ["coordinator", "development"] as const,
    image: "/images/project-meeting.jpg",
    imageAlt: "Project team discussing a proposed change",
  },
  {
    title: "Project access and activity history",
    description: "See who has access to the project and review a record of changes to membership and invitations.",
    chips: ["workspace"] as const,
    image: "/images/planning.jpg",
    imageAlt: "Planning materials representing project records",
  },
];

export default function ServicesPage() {
  return (
    <>
      <section className="border-b border-[var(--border)] bg-[var(--bg)] py-16 sm:py-20">
        <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
          <div className="max-w-none">
            <h1 className="font-heading text-5xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-6xl">
              Services for owners building from a distance.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[var(--muted)] sm:text-lg">
              Some of this is software you use yourself, some is a coordinator on site, and each service shows which.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
          <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
            {SERVICES.map((service, index) => (
              <article key={service.title} className="grid gap-5 py-8 lg:grid-cols-[160px_1fr_auto] lg:items-start lg:gap-8">
                <div className="hidden lg:block">
                  {index < 4 ? (
                    <Image
                      src={service.image}
                      alt={service.imageAlt}
                      width={320}
                      height={200}
                      className="aspect-[16/10] w-full rounded-[3px] border border-[var(--border)] object-cover"
                    />
                  ) : (
                    <div className="aspect-[16/10] w-full rounded-[3px] border border-dashed border-[var(--border)] bg-[var(--surface-soft)]" aria-hidden="true" />
                  )}
                </div>
                <div className="max-w-none">
                  <h2 className="font-heading text-2xl font-bold leading-[1.1] text-[var(--text)]">{service.title}</h2>
                  <p className="mt-2 text-base leading-relaxed text-[var(--muted)] sm:text-base">{service.description}</p>
                </div>
                <div className="flex flex-wrap gap-2 lg:justify-end">
                  {service.chips.map((chip) => (
                    <StatusChip key={chip} kind={chip} />
                  ))}
                </div>
              </article>
            ))}
          </div>

        </div>
      </section>

      <section className="border-t border-[var(--border)] bg-[var(--surface-soft)] py-16 sm:py-20">
        <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
          <h2 className="font-heading text-3xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-4xl">
            Need help choosing the right support?
          </h2>
          <p className="mt-3 max-w-none text-base text-[var(--muted)]">
            Tell us where your project is and we’ll help you decide what to handle in the workspace and what needs a coordinator.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/contact" className="inline-flex items-center justify-center rounded-[3px] border border-amber bg-amber px-5 py-3 text-base font-semibold text-[#0D1B2E] hover:bg-[#e3a900]">
              Describe your project
            </Link>
            <Link href="/pricing" className="inline-flex items-center justify-center rounded-[3px] border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-base font-semibold text-[var(--text)] hover:border-[var(--text)]">
              See pricing
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
