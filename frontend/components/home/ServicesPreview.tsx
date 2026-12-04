import Image from "next/image";
import Link from "next/link";
import { StatusChip } from "@/components/ui/StatusChip";

const CARDS = [
  {
    title: "Project planning and budgeting",
    chip: "coordinator" as const,
    description: "Organize requirements, preliminary budgets, milestones, quantities, and quotations before work moves forward.",
    image: "/images/architect-plans.jpg",
    alt: "Architectural plans and drawings on a table",
    href: "/services#planning-budgeting",
  },
  {
    title: "Site coordination and monitoring",
    chip: "coordinator" as const,
    description: "Keep site activity, reports, issues, and professional coordination moving with a named coordinator.",
    image: "/images/site-supervision.jpg",
    alt: "Construction professional reviewing work on site",
    href: "/services#site-coordination",
  },
  {
    title: "Approvals and documentation",
    chip: "coordinator" as const,
    description: "Review proposed changes with cost and schedule impact, and keep records in one place.",
    image: "/images/project-meeting.jpg",
    alt: "Project team reviewing documents during a meeting",
    href: "/services#approvals-documents",
  },
  {
    title: "UBuild workspace",
    chip: "workspace" as const,
    description: "Create projects, manage role-based access, send invitations, and review recorded activity.",
    image: "/images/construction-team.jpg",
    alt: "Construction team discussing a project on site",
    href: "/services#workspace",
  },
];

export function ServicesPreview() {
  return (
    <section className="bg-[var(--bg-alt)] py-20 sm:py-24">
      <div className="site-container">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">Our services</p>
          <h2 className="mt-4 font-heading text-4xl font-extrabold leading-[1.1] tracking-[-0.02em] text-[var(--text)] sm:text-5xl">Services for planning, coordination, and project records.</h2>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {CARDS.map((card) => (
            <article key={card.title} className="flex flex-col border border-[var(--border)] bg-[var(--bg)]">
              <div className="relative aspect-[16/10] overflow-hidden border-b border-[var(--border)]">
                <Image src={card.image} alt={card.alt} fill sizes="(min-width: 1280px) 25vw, (min-width: 768px) 50vw, 100vw" className="object-cover" />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <StatusChip kind={card.chip} />
                <h3 className="mt-4 font-heading text-2xl font-bold leading-[1.2] text-[var(--text)]">{card.title}</h3>
                <p className="mt-3 flex-1 text-base leading-relaxed text-[var(--muted)]">{card.description}</p>
                <Link href={card.href} className="mt-6 text-base font-semibold text-[var(--text)] underline decoration-amber decoration-2 underline-offset-4 hover:text-navy">
                  Learn more
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
