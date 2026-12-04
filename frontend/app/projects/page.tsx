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
    alt: "Building foundation work on a construction site",
  },
  {
    title: "Renovations",
    description: "Alterations, extensions, and upgrades to existing properties.",
    image: "/images/progress1.jpg",
    alt: "Construction team reviewing renovation progress on site",
  },
  {
    title: "Multi-unit developments",
    description: "Apartments and other projects delivered across units or phases.",
    image: "/images/complete.jpg",
    alt: "Completed multi-storey building exterior",
  },
];

export default function ProjectsPage() {
  return (
    <>
      <section className="bg-[#041C3D] py-16 text-white sm:py-20">
        <div className="site-container">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-amber">Projects</p>
          <h1 className="mt-4 max-w-4xl font-heading text-5xl font-extrabold leading-[1.08] tracking-[-0.02em] sm:text-6xl">The work we support.</h1>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-white/82">UBuild supports owners and teams across new builds, renovations, and multi-unit developments in Kenya.</p>
        </div>
      </section>

      <section className="bg-[var(--bg)] py-16 sm:py-20">
        <div className="site-container">
          <div className="grid gap-6 md:grid-cols-3">
            {PROJECT_TYPES.map((item) => (
              <article key={item.title} className="border border-[var(--border)] bg-[var(--bg)]">
                <div className="relative aspect-[16/10] overflow-hidden border-b border-[var(--border)]">
                  <Image src={item.image} alt={item.alt} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
                </div>
                <div className="p-6">
                  <h2 className="font-heading text-2xl font-bold text-[var(--text)]">{item.title}</h2>
                  <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">{item.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#062A59] py-16 text-white sm:py-20">
        <div className="site-container flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl">
            <h2 className="font-heading text-4xl font-extrabold leading-[1.1] tracking-[-0.02em]">Planning a project in Kenya?</h2>
            <p className="mt-4 text-lg text-white/80">Tell us about your build and we’ll advise on the right level of support.</p>
          </div>
          <Link href="/contact" className="inline-flex items-center justify-center rounded-[2px] border border-amber bg-amber px-6 py-3.5 text-base font-semibold text-[#0D1B2E] hover:bg-[#FFC928]">Talk to us</Link>
        </div>
      </section>
    </>
  );
}
