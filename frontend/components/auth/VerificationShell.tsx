"use client";

import Link from "next/link";
import { useAuth, useVerificationPolling } from "@/lib/auth-context";

export function VerificationShell({ children }: { children: React.ReactNode }) {
  useVerificationPolling();
  const { logout } = useAuth();
  return <main className="mx-auto min-h-[70vh] max-w-xl px-6 py-20"><div className="rounded-lg border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.88)] p-7 text-white shadow-xl">{children}<button onClick={() => void logout()} className="mt-8 text-sm font-semibold text-[#f5b700] underline">Log out</button><span className="mx-2 text-white/40">·</span><Link className="text-sm text-[#9fb3cc] underline" href="/contact">Need help?</Link></div></main>;
}
