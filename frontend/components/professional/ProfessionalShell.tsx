"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  Briefcase,
  Handshake,
  LayoutGrid,
  Megaphone,
  ShieldCheck,
  UserRound,
  Wallet,
} from "lucide-react";
import { TopBar } from "@/components/glass/TopBar";
import { RouteDock } from "@/components/glass/RouteDock";
import type { RouteDockItem } from "@/components/glass/RouteDock";

const PROFESSIONAL_DOCK: RouteDockItem[] = [
  { href: "/professional/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/professional/verification", label: "Verification", icon: ShieldCheck },
  { href: "/professional/profile", label: "Profile", icon: UserRound },
  { href: "/professional/opportunities", label: "Opportunities", icon: Megaphone },
  { href: "/professional/applications", label: "Applications", icon: Briefcase },
  { href: "/professional/engagements", label: "Engagements", icon: Handshake },
  { href: "/professional/payments", label: "Payments", icon: Wallet },
];

/**
 * Glass chrome for the authenticated professional area: top bar, route-based
 * pill dock (desktop) / bottom bar (mobile), and the settings link.
 */
export function ProfessionalShell({
  userName,
  pendingInvitations,
  children,
}: {
  userName: string;
  pendingInvitations: number;
  children: ReactNode;
}) {
  return (
    <div className="glass-page glass-scope">
      <div className="mx-auto w-full max-w-[1400px] px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-14">
        <TopBar
          userName={userName}
          pendingInvitations={pendingInvitations}
          searchAction="/professional/dashboard"
        />

        <nav
          aria-label="Professional sections"
          className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold"
        >
          <Link
            href="/dashboard/settings"
            className="text-[#f5b700] underline-offset-4 hover:underline"
          >
            Settings
          </Link>
        </nav>

        <RouteDock items={PROFESSIONAL_DOCK} />

        <main className="mt-6">{children}</main>
      </div>
    </div>
  );
}
