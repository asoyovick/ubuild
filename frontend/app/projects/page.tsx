import Image from "next/image";
import Link from "next/link";

export const metadata = {
  title: "Projects",
  description: "Construction work UBuild supports in Kenya: new builds, renovations, and multi-unit developments.",
};

const PROJECT_TYPES = [
  {
    title: "New builds",
    description: "Residential and commercial construction from site preparation to handover.",
    image: "/images/foundation.jpg",
    imageAlt: "Building foundation under construction",
  },
  {
    title: "Renovations",
    description: "Alterations, extensions, and upgrades to existing properties.",
    image: "/images/progress1.jpg",
    imageAlt: "Construction professionals reviewing renovation progress",
  },
  {
    title: "Multi-unit developments",
    description: "Apartments and other projects delivered across units or phases.",
    image: "/images/complete.jpg",
    imageAlt: "Completed multi-storey building",
  },
];

export default function ProjectsPage() {
  return (
    <>
      <section className="border-b border-[var(--border)] bg-[var(--bg)] py-16 sm:py-20">
        <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
          <div className="max-w-none">
            <h1 className="font-heading text-5xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-6xl">
              The construction work we support.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[var(--muted)] sm:text-lg">
              UBuild supports owners and teams managing construction projects across Kenya.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[var(--bg)] py-16 sm:py-20">
        <div className="mx-auto grid max-w-none gap-6 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
          {PROJECT_TYPES.map((type) => (
            <article key={type.title} className="border border-[var(--border)] bg-[var(--surface)]">
              <Image src={type.image} alt={type.imageAlt} width={800} height={500} className="aspect-[16/10] w-full border-b border-[var(--border)] object-cover" />
              <div className="p-6">
                <h2 className="font-heading text-2xl font-bold leading-[1.1] text-[var(--text)]">{type.title}</h2>
                <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">{type.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="border-t border-[var(--border)] bg-[var(--surface-soft)] py-16 sm:py-20">
        <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
          <h2 className="font-heading text-3xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-4xl">Have a project in mind?</h2>
          <p className="mt-3 max-w-none text-base text-[var(--muted)]">Tell us about your project’s location, scope, and stage of work.</p>
          <div className="mt-6">
            <Link href="/contact" className="inline-flex items-center justify-center rounded-[3px] border border-amber bg-amber px-5 py-3 text-base font-semibold text-[#0D1B2E] hover:bg-[#e3a900]">Contact UBuild</Link>
          </div>
        </div>
      </section>
    </>
  );
}
