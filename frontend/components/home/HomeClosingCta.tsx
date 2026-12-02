import Link from "next/link";

export function HomeClosingCta() {
  return (
    <section className="bg-amber py-16 sm:py-20">
      <div className="mx-auto flex max-w-none flex-col items-start gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div>
          <h2 className="font-heading text-4xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[#0D1B2E] sm:text-5xl">
            Planning a build in Kenya?
          </h2>
          <p className="mt-3 max-w-none text-base text-[#0D1B2E]/80">
            Start with a shared workspace, or ask for coordination support on site.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/register"
            className="inline-flex items-center justify-center rounded-[3px] border border-[#062A59] bg-[#062A59] px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-[#041C3E]"
          >
            Create an account
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center rounded-[3px] border border-[#0D1B2E]/25 bg-transparent px-5 py-3 text-base font-semibold text-[#0D1B2E] transition-colors hover:border-[#0D1B2E]/50"
          >
            Request a quote
          </Link>
        </div>
      </div>
    </section>
  );
}
