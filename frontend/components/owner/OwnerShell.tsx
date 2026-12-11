"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { TopBar } from "@/components/glass/TopBar";
import { DockNav } from "@/components/glass/DockNav";

/**
 * Chrome for the authenticated owner area.
 *
 * /owner/dashboard renders its own top bar, page header and dock (the
 * view-based dashboard shell), so it passes through untouched. Every other
 * owner route gets the same glass shell: top bar, section links and the
 * navigation dock, wrapping the page's own content.
 */
export function OwnerShell({
  userName,
  pendingInvitations,
  sectionLinks,
  children,
}: {
  userName: string;
  pendingInvitations: number;
  sectionLinks: Array<{ href: string; label: string }>;
  children: ReactNode;
}) {
  const pathname = usePathname();

  if (pathname.startsWith("/owner/dashboard")) {
    return <>{children}</>;
  }

  return (
    <div className="glass-page glass-scope">
      <div className="mx-auto w-full max-w-[1400px] px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-14">
        <TopBar userName={userName} pendingInvitations={pendingInvitations} />

        <nav
          aria-label="Owner sections"
          className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold"
        >
          {sectionLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-[#f5b700] underline-offset-4 hover:underline"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <DockNav />

        <main className="mt-6">{children}</main>
      </div>
    </div>
  );
}
