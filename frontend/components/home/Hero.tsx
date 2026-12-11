import Image from "next/image";
import Link from "next/link";

const SHORTCUTS = [
  { label: "Planning and budgeting", href: "/services#planning-budgeting" },
  { label: "Site coordination", href: "/services#site-coordination" },
  { label: "Approvals and documents", href: "/services#approvals-documents" },
  { label: "UBuild workspace", href: "/services#workspace" },
];

export function Hero() {
  return (
    <section className="relative flex min-h-[calc(100dvh-72px)] flex-col overflow-hidden bg-[#041C3D] text-white">
      <div className="absolute inset-0">
        <Image src="/images/hero-construction.jpg" alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-[#041C3D]/80" />
        <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(rgba(255,255,255,0.16)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.16)_1px,transparent_1px)] [background-size:48px_48px]" />
        <div className="absolute -top-24 right-0 h-96 w-96 rounded-full bg-amber/20 blur-3xl" />
      </div>

      <div className="site-container relative flex flex-1 flex-col pb-0 pt-20 sm:pt-24 lg:pt-28">
        <div className="mt-8 max-w-4xl pb-16 sm:mt-10 sm:pb-20 lg:mt-12 lg:pb-24">
          <h1 className="font-heading text-5xl font-extrabold leading-[1.08] tracking-[-0.03em] text-white sm:text-6xl lg:text-7xl">
            Build in Kenya with clarity and control.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/85 sm:text-xl">
            UBuild combines on-site coordination with a shared project workspace, so owners and their teams always know who is involved, what has changed, and what comes next.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/register" className="inline-flex items-center justify-center rounded-[2px] border border-amber bg-amber px-6 py-3.5 text-base font-semibold text-[#0D1B2E] transition-colors hover:bg-[#FFC928]">
              Create your workspace
            </Link>
            <Link href="/how-it-works" className="inline-flex items-center justify-center rounded-[2px] border border-white/70 bg-transparent px-6 py-3.5 text-base font-semibold text-white transition-colors hover:border-amber hover:text-amber">
              See how it works
            </Link>
          </div>
        </div>

        <div className="mt-auto grid border-t border-white/15 sm:grid-cols-2 xl:grid-cols-4">
          {SHORTCUTS.map((item) => (
            <Link key={item.href} href={item.href} className="group border-b border-white/10 px-0 py-5 pr-6 text-left transition-colors hover:bg-white/5 sm:border-r sm:border-b-0 sm:px-5 sm:last:border-r-0 xl:border-b-0">
              <span className="flex items-center justify-between gap-4 text-base font-semibold text-white">
                {item.label}
                <span aria-hidden="true" className="text-white transition-transform group-hover:translate-x-1">→</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
