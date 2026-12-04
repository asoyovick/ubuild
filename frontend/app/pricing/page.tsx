import Link from "next/link";
import { PricingPackages } from "@/components/sections/PricingPackages";

export const metadata = {
  title: "Pricing",
  description: "Clear UBuild coordination packages with written quotes for construction projects in Kenya.",
};

export default function PricingPage() {
  return (
    <>
      <section className="bg-[#041C3D] py-16 text-white sm:py-20">
        <div className="site-container">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-amber">Pricing</p>
          <h1 className="mt-4 max-w-4xl font-heading text-5xl font-extrabold leading-[1.08] tracking-[-0.02em] sm:text-6xl">Clear starting points, confirmed in a written quote.</h1>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-white/82">Every engagement starts with a written scope and quote based on your project stage, location, and needs.</p>
        </div>
      </section>

      <section className="bg-[var(--bg)] py-16 sm:py-20">
        <div className="site-container">
          <PricingPackages />
        </div>
      </section>

      <section className="bg-[#062A59] py-16 text-white sm:py-20">
        <div className="site-container flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl">
            <h2 className="font-heading text-4xl font-extrabold leading-[1.1] tracking-[-0.02em]">Need a quote for your project?</h2>
            <p className="mt-4 text-lg text-white/80">Share your project details and we’ll confirm the right scope and price in writing.</p>
          </div>
          <Link href="/contact" className="inline-flex items-center justify-center rounded-[2px] border border-amber bg-amber px-6 py-3.5 text-base font-semibold text-[#0D1B2E] hover:bg-[#FFC928]">Request a quote</Link>
        </div>
      </section>
    </>
  );
}
