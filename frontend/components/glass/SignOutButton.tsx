"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

/**
 * Signs out through the existing POST /api/backend/auth/logout endpoint —
 * the same call the dashboard sidebar already uses.
 */
export function SignOutButton() {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/backend"}/auth/logout`, {
        method: "POST",
      });
    } finally {
      setSigningOut(false);
      router.push("/");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={signingOut}
      className="inline-flex items-center gap-2 rounded-full border border-[rgba(190,214,245,0.28)] px-4 py-2.5 text-sm font-semibold text-[#f2f6fb] transition-colors hover:bg-white/5 disabled:opacity-60"
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      {signingOut ? "Signing out…" : "Sign out"}
    </button>
  );
}
