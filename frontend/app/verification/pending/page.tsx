"use client";
import { VerificationShell } from "@/components/auth/VerificationShell";
import { useAuth } from "@/lib/auth-context";
export default function PendingPage() { const { user } = useAuth(); return <VerificationShell><h1 className="text-3xl font-bold">We&apos;re reviewing your documents</h1><p className="mt-4 text-[#c7d4e5]">Your professional verification is in the review queue.</p>{user?.verification?.submittedAt && <p className="mt-3 text-sm text-[#9fb3cc]">Submitted {new Date(user.verification.submittedAt).toLocaleDateString()}</p>}</VerificationShell>; }
