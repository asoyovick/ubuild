"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { TopBar } from "@/components/glass/TopBar";

const STAFF_LINKS = [{ href: "/staff/verifications", label: "Verification queue" }];

/**
 * Chrome for the authenticated verification-staff area. Staff accounts only
 * ever see the review queue; they have no owner or professional workspace.
 */
export function StaffShell({ userName, children }: { userName: string; children: ReactNode }) {
  return (
    <div className="glass-page glass-scope">
      <div className="mx-auto w-full max-w-[1400px] px-4 pb-16 pt-5 sm:px-6 lg:px-8">
        <TopBar userName={userName} pendingInvitations={0} searchAction="/staff/verifications" />

        <nav
          aria-label="Verification staff sections"
          className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold"
        >
          {STAFF_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex items-center gap-2 text-[#f5b700] underline-offset-4 hover:underline"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {link.label}
            </Link>
          ))}
        </nav>

        <main className="mt-6">{children}</main>
      </div>
    </div>
  );
}
