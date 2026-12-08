"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * Chooses the chrome for the authenticated owner area.
 *
 * The glass-panel treatment is scoped to /owner/dashboard: that page renders
 * its own full-bleed glass page (top bar, header, dock). Every other owner
 * route keeps the existing light header so its working navigation and
 * contrast behaviour stay untouched.
 */
export function OwnerShell({
  children,
  legacyHeader,
}: {
  children: ReactNode;
  legacyHeader: ReactNode;
}) {
  const pathname = usePathname();

  if (pathname.startsWith("/owner/dashboard")) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-pale">
      {legacyHeader}
      <main className="mx-auto max-w-none px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
