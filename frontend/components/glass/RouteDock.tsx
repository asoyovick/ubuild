"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";

export interface RouteDockItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/**
 * Pill navigation dock for a route-based authenticated area (used by the
 * professional dashboard; the owner dashboard uses its view-based dock).
 * Active state derives from the current pathname. Collapses to an icon
 * bottom bar below the lg breakpoint, same as the owner dock.
 */
export function RouteDock({ items }: { items: RouteDockItem[] }) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/professional/dashboard"
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <nav aria-label="Dashboard views" className="sticky top-3 z-30 mt-5 hidden lg:block">
        <ul className="glass-panel flex items-center gap-1 overflow-x-auto rounded-full px-2 py-1.5">
          {items.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <li key={item.href} className="shrink-0">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? "bg-[#f5b700] text-[#041c3d]"
                      : "text-[#9fb3cc] hover:bg-white/5 hover:text-[#f2f6fb]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav
        aria-label="Dashboard views"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.94)] backdrop-blur-lg lg:hidden"
      >
        <ul className="mx-auto flex max-w-lg items-stretch justify-between px-1 py-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <li key={item.href} className="min-w-0 flex-1">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  aria-label={item.label}
                  className={`flex items-center justify-center rounded-lg px-2 py-2.5 transition-colors ${
                    active
                      ? "bg-[#f5b700] text-[#041c3d]"
                      : "text-[#9fb3cc] hover:text-[#f2f6fb]"
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span className="sr-only">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
