import Image from "next/image";
import Link from "next/link";

export function WhoWeAre() {
  return (
    <section className="bg-[var(--bg)] py-20 sm:py-24">
      <div className="site-container grid gap-10 lg:grid-cols-2 lg:items-center">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">Who we are</p>
          <h2 className="mt-4 font-heading text-4xl font-extrabold leading-[1.1] tracking-[-0.02em] text-[var(--text)] sm:text-5xl">
            A project coordination firm and workspace for construction in Kenya.
          </h2>
          <p className="mt-6 text-lg leading-relaxed text-[var(--muted)]">
            UBuild combines coordinators on site with a workspace that records projects, team access, invitations, and activity. Property owners in Kenya and abroad get a clear view of who is involved and what has changed.
          </p>
          <Link href="/about" className="mt-8 inline-flex items-center justify-center rounded-[2px] border border-[var(--border)] px-6 py-3 text-base font-semibold text-[var(--text)] hover:border-navy hover:text-navy">
            Read more
          </Link>
        </div>
        <div>
          <div className="relative aspect-[16/10] overflow-hidden border border-[var(--border)]">
            <Image src="/images/about-site.jpg" alt="Construction site with structural work in progress" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="bg-[#062A59] px-6 py-6 text-white sm:px-8">
            <p className="font-heading text-3xl font-extrabold leading-none sm:text-4xl">From KES 15,000</p>
            <p className="mt-2 max-w-xl text-base text-white/80">for a one-time Project Review. Every engagement starts with a written quote.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
