"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { NAV_LINKS } from "@/lib/data";

function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2" aria-label="UBuild home">
      <span
        className="inline-flex h-8 w-8 items-center justify-center rounded-[3px] border border-amber bg-amber text-[13px] font-extrabold text-[#0D1B2E]"
        aria-hidden="true"
      >
        U
      </span>
      <span className={`font-heading text-xl font-extrabold tracking-[-0.02em] ${dark ? "text-white" : "text-[var(--text)]"}`}>
        U<span className={dark ? "text-amber" : "text-[#062A59]"}>BUILD</span>
      </span>
    </Link>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const dark = pathname === "/";

  const navClasses = dark
    ? "absolute inset-x-0 top-0 z-50 bg-navy/90 text-white backdrop-blur-sm lg:bg-transparent lg:backdrop-blur-0"
    : "sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--bg)]/95 text-[var(--text)] backdrop-blur-sm";

  const linkClass = (href: string) => {
    const active = pathname === href;
    const base = "relative py-2 text-sm font-medium transition-colors";
    const color = active
      ? dark ? "text-white" : "text-[var(--text)]"
      : dark ? "text-white/80 hover:text-white" : "text-[var(--muted)] hover:text-[var(--text)]";
    return `${base} ${color}`;
  };

  return (
    <header className={navClasses}>
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
      >
        <Logo dark={dark} />

        <ul className="hidden items-center gap-7 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={linkClass(link.href)}
                >
                  {link.label}
                  {active && <span className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-amber" aria-hidden="true" />}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/login"
            className={`inline-flex items-center justify-center rounded-[3px] border px-4 py-2 text-sm font-semibold transition-colors ${
              dark
                ? "border-white/40 text-white hover:border-white hover:bg-white/10"
                : "border-[var(--border)] text-[var(--text)] hover:border-[var(--text)]"
            }`}
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center justify-center rounded-[3px] border border-amber bg-amber px-4 py-2 text-sm font-semibold text-[#0D1B2E] transition-colors hover:bg-[#e3a900]"
          >
            Create account
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          aria-label={open ? "Close menu" : "Open menu"}
          className={`rounded-[3px] p-2 lg:hidden ${dark ? "text-white" : "text-[var(--text)]"}`}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {open && (
        <div id="mobile-navigation" className="border-t border-white/10 bg-navy text-white lg:hidden">
          <ul className="space-y-1 px-4 py-4 sm:px-6">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`block rounded-[3px] px-3 py-2.5 text-sm font-medium ${
                      active ? "bg-white/10 text-amber" : "text-white/85 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
            <li className="grid grid-cols-2 gap-2 pt-3">
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="rounded-[3px] border border-white/35 px-3 py-2.5 text-center text-sm font-semibold text-white hover:bg-white/10"
              >
                Log in
              </Link>
              <Link
                href="/register"
                onClick={() => setOpen(false)}
                className="rounded-[3px] border border-amber bg-amber px-3 py-2.5 text-center text-sm font-semibold text-[#0D1B2E] hover:bg-[#e3a900]"
              >
                Create account
              </Link>
            </li>
          </ul>
        </div>
      )}
    </header>
  );
}
