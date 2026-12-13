"use client";
import Link from "next/link";
import { VerificationShell } from "@/components/auth/VerificationShell";
import { useAuth } from "@/lib/auth-context";
export default function RejectedPage() { const { user } = useAuth(); return <VerificationShell><h1 className="text-3xl font-bold">Verification needs attention</h1><p className="mt-4 text-[#c7d4e5]">{user?.verification?.reason || "Your verification application was not approved."}</p><Link href="/verification/submit" className="mt-7 inline-block rounded-md bg-[#f5b700] px-4 py-2 font-semibold text-[#041c3d]">Submit again</Link></VerificationShell>; }
