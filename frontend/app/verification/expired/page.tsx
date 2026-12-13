"use client";
import Link from "next/link";
import { VerificationShell } from "@/components/auth/VerificationShell";
export default function ExpiredPage() { return <VerificationShell><h1 className="text-3xl font-bold">Your licence has expired</h1><p className="mt-4 text-[#c7d4e5]">Submit updated professional registration details so our team can review your renewal.</p><Link href="/verification/submit" className="mt-7 inline-block rounded-md bg-[#f5b700] px-4 py-2 font-semibold text-[#041c3d]">Start renewal</Link></VerificationShell>; }
