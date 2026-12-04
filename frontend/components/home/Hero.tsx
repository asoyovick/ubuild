"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

const SLOGANS = ["Plan | Budget | Approve", "Coordinate | Monitor | Report", "Invite | Assign | Track"];

const SHORTCUTS = [
  { label: "Planning and budgeting", href: "/services#planning-budgeting" },
  { label: "Site coordination", href: "/services#site-coordination" },
  { label: "Approvals and documents", href: "/services#approvals-documents" },
  { label: "UBuild workspace", href: "/services#workspace" },
];

export function Hero() {
  const [index, setIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % SLOGANS.length), 3000);
    return () => window.clearInterval(id);
  }, [reduceMotion]);

  const slogan = reduceMotion ? SLOGANS[0] : SLOGANS[index];

  return (
    <section className="relative overflow-hidden bg-[#041C3D] text-white">
      <div className="absolute inset-0">
        <Image src="/images/hero-construction.jpg" alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-[#041C3D]/80" />
        <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(rgba(255,255,255,0.16)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.16)_1px,transparent_1px)] [background-size:48px_48px]" />
        <div className="absolute -top-24 right-0 h-96 w-96 rounded-full bg-amber/20 blur-3xl" />
      </div>

      <div className="site-container relative pb-0 pt-20 sm:pt-24 lg:pt-28">
        <div className="max-w-4xl pb-16 sm:pb-20 lg:pb-24">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-amber">Construction coordination in Kenya</p>
          <h1 className="mt-5 font-heading text-5xl font-extrabold leading-[1.08] tracking-[-0.03em] text-white sm:text-6xl lg:text-7xl">
            Build in Kenya with clarity and control.
          </h1>
          <p className="mt-6 min-h-8 text-xl font-medium text-amber sm:text-2xl" aria-hidden="true">
            {slogan}
          </p>
          <p className="mt-6 max-w-3xl text-lg leading-relaxed text-white/84 sm:text-xl">
            Project coordination for property owners in Kenya and abroad: a team on site, and a workspace that records who can see what and what changed.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/contact" className="inline-flex items-center justify-center rounded-[2px] border border-amber bg-amber px-6 py-3.5 text-base font-semibold text-[#0D1B2E] hover:bg-[#FFC928]">
              Get in touch
            </Link>
            <Link href="/register" className="inline-flex items-center justify-center rounded-[2px] border border-white/70 bg-transparent px-6 py-3.5 text-base font-semibold text-white hover:border-amber hover:text-amber">
              Create a workspace
            </Link>
          </div>
        </div>

        <div className="grid border-t border-white/15 sm:grid-cols-2 xl:grid-cols-4">
          {SHORTCUTS.map((item) => (
            <Link key={item.href} href={item.href} className="group border-b border-white/10 px-0 py-5 pr-6 text-left transition-colors hover:bg-white/5 sm:border-r sm:border-b-0 sm:px-5 sm:last:border-r-0 xl:border-b-0">
              <span className="block text-sm font-semibold uppercase tracking-[0.1em] text-white/55">Service</span>
              <span className="mt-2 flex items-center justify-between gap-4 text-base font-semibold text-white">
                {item.label}
                <span aria-hidden="true" className="text-amber transition-transform group-hover:translate-x-1">→</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
