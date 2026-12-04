import Link from "next/link";

export function ClosingBand() {
  return (
    <section className="bg-amber py-16 sm:py-20">
      <div className="site-container flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-3xl">
          <h2 className="font-heading text-4xl font-extrabold leading-[1.1] tracking-[-0.02em] text-[#0D1B2E] sm:text-5xl">Planning a build in Kenya?</h2>
          <p className="mt-4 text-lg text-[#0D1B2E]/80">Tell us about your project or create a workspace to start organizing your team and activity.</p>
        </div>
        <div className="flex flex-wrap gap-4">
          <Link href="/contact" className="inline-flex items-center justify-center rounded-[2px] border border-[#0D1B2E] bg-[#0D1B2E] px-6 py-3.5 text-base font-semibold text-white hover:bg-[#1a2f45]">
            Request a quote
          </Link>
          <Link href="/register" className="inline-flex items-center justify-center rounded-[2px] border border-[#0D1B2E] bg-transparent px-6 py-3.5 text-base font-semibold text-[#0D1B2E] hover:bg-[#0D1B2E]/5">
            Create an account
          </Link>
        </div>
      </div>
    </section>
  );
}
