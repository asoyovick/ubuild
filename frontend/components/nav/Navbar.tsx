"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import { NAV_LINKS, type NavItem } from "@/lib/data";

function Logo() {
  return (
    <Link href="/" className="inline-flex items-center" aria-label="UBuild home">
      <Image
        src="/images/ubuildlogo.png"
        alt="UBuild"
        width={2172}
        height={724}
        sizes="132px"
        className="h-10 w-auto sm:h-11"
      />
    </Link>
  );
}

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavDropdown({ item, pathname }: { item: Extract<NavItem, { children: unknown[] }>; pathname: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLLIElement>(null);
  const active = isActive(pathname, item.href) || item.children.some((c) => isActive(pathname, c.href.split("#")[0]));
  const current = isActive(pathname, item.href);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        if (ref.current?.contains(document.activeElement)) {
          (ref.current.querySelector('button[data-dropdown-toggle]') as HTMLButtonElement | null)?.focus();
        }
      }
    }
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  return (
    <li
      ref={ref}
      className="group relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(e) => {
        if (!ref.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <div className="inline-flex items-center gap-1">
        <Link
          href={item.href}
          aria-current={current ? "page" : undefined}
          className={`relative py-2 text-base font-medium transition-colors ${active ? "text-[var(--text)]" : "text-[var(--muted)] hover:text-[var(--text)]"}`}
          onClick={() => setOpen(false)}
        >
          <span className="relative">
            {item.label}
            <span className={`absolute inset-x-0 -bottom-2 h-[2px] bg-amber transition-opacity ${active ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"}`} aria-hidden="true" />
          </span>
        </Link>
        <button
          type="button"
          data-dropdown-toggle
          aria-expanded={open}
          aria-haspopup="true"
          aria-label={`${item.label} menu`}
          className={`inline-flex items-center py-2 text-base font-medium transition-colors ${active ? "text-[var(--text)]" : "text-[var(--muted)] hover:text-[var(--text)]"}`}
          onClick={() => setOpen((v) => !v)}
        >
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
      </div>
      <div className={`${open ? "block" : "hidden"} absolute left-0 top-full z-50 min-w-[280px] border border-[var(--border)] bg-[var(--surface)] py-2 shadow-[0_8px_30px_rgba(13,27,46,0.08)] group-hover:block group-focus-within:block`}>
        {item.children.map((child) => (
          <Link
            key={child.href + child.label}
            href={child.href}
            className="block px-4 py-2.5 text-base text-[var(--muted)] hover:bg-[var(--bg-alt)] hover:text-[var(--text)]"
            onClick={() => setOpen(false)}
          >
            {child.label}
          </Link>
        ))}
      </div>
    </li>
  );
}

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  return (
    <>
      <div className="bg-[#041C3D] text-white">
        <div className="site-container flex min-h-10 items-center justify-between gap-4 py-2 text-sm">
          <p className="text-white">Nairobi, Kenya · Serving property owners across Kenya and abroad</p>
          <div className="hidden items-center gap-5 sm:flex lg:hidden">
            <Link href="/login" className="text-white hover:text-amber">Log in</Link>
            <Link href="/register" className="text-white hover:text-amber">Create account</Link>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-sm">
        <nav aria-label="Main navigation" className="site-container flex h-[72px] items-center justify-between gap-6">
          <Logo />

          <ul className="hidden items-center gap-7 lg:flex">
            {NAV_LINKS.map((item) => {
              if (item.children) {
                return <NavDropdown key={item.label} item={item} pathname={pathname} />;
              }
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href} className="group">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative py-2 text-base font-medium transition-colors ${active ? "text-[var(--text)]" : "text-[var(--muted)] hover:text-[var(--text)]"}`}
                  >
                    {item.label}
                    <span className={`absolute inset-x-0 -bottom-2 h-[2px] bg-amber transition-opacity ${active ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`} aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="hidden items-center gap-4 lg:flex">
            <Link
              href="/login"
              className="inline-flex items-center px-1 py-2.5 text-base font-semibold text-[var(--text)] transition-colors hover:text-amber"
            >
              Log in
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center rounded-[2px] border border-[var(--border)] px-5 py-2.5 text-base font-semibold text-[var(--text)] transition-colors hover:border-amber hover:text-amber"
            >
              Get in touch
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center justify-center rounded-[2px] border border-amber bg-amber px-5 py-2.5 text-base font-semibold text-[#0D1B2E] transition-colors hover:bg-[#FFC928]"
            >
              Create account
            </Link>
          </div>

          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-[2px] border border-[var(--border)] px-3 py-2 text-base font-medium text-[var(--text)] lg:hidden"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            Menu
          </button>
        </nav>

        {mobileOpen && (
          <div id="mobile-nav" className="border-t border-[var(--border)] bg-[var(--bg)] lg:hidden">
            <div className="site-container py-4">
              <ul className="space-y-1">
                {NAV_LINKS.map((item) => {
                  const active = isActive(pathname, item.href);
                  if (item.children) {
                    return (
                      <li key={item.label} className="py-2">
                        <Link href={item.href} aria-current={isActive(pathname, item.href) ? "page" : undefined} onClick={() => setMobileOpen(false)} className={`block py-2 text-base font-semibold ${active ? "text-[var(--text)]" : "text-[var(--text)]"}`}>
                          {item.label}
                        </Link>
                        <ul className="ml-4 border-l border-[var(--border)] pl-4">
                          {item.children.map((child) => (
                            <li key={child.href + child.label}>
                              <Link href={child.href} onClick={() => setMobileOpen(false)} className="block py-2 text-base text-[var(--muted)] hover:text-[var(--text)]">
                                {child.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </li>
                    );
                  }
                  return (
                    <li key={item.href}>
                      <Link href={item.href} aria-current={active ? "page" : undefined} onClick={() => setMobileOpen(false)} className={`block py-2.5 text-base font-medium ${active ? "text-[var(--text)]" : "text-[var(--muted)] hover:text-[var(--text)]"}`}>
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-4 grid gap-2 border-t border-[var(--border)] pt-4">
                <Link href="/contact" onClick={() => setMobileOpen(false)} className="inline-flex items-center justify-center rounded-[2px] border border-amber bg-amber px-5 py-3 text-base font-semibold text-[#0D1B2E]">Get in touch</Link>
                <div className="grid grid-cols-2 gap-2">
                  <Link href="/login" onClick={() => setMobileOpen(false)} className="inline-flex items-center justify-center rounded-[2px] border border-[var(--border)] px-4 py-3 text-base font-semibold text-[var(--text)]">Log in</Link>
                  <Link href="/register" onClick={() => setMobileOpen(false)} className="inline-flex items-center justify-center rounded-[2px] border border-[var(--border)] px-4 py-3 text-base font-semibold text-[var(--text)]">Create account</Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
