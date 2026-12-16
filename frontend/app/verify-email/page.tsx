"use client";

import { useEffect, useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { VerificationShell } from "@/components/auth/VerificationShell";

export default function VerifyEmailPage() {
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) return;
    void apiRequest("auth/email/verify", { method: "POST", body: JSON.stringify({ token }) })
      .then(() => setMessage("Email verified. You can continue."))
      .then(() => undefined)
      .catch((reason: unknown) => setError(reason instanceof ApiError ? reason.message : "This verification link is invalid or has expired."));
  }, []);
  useEffect(() => { if (!cooldown) return; const timer = window.setInterval(() => setCooldown((value) => Math.max(0, value - 1)), 1000); return () => window.clearInterval(timer); }, [cooldown]);
  async function resend() {
    setError("");
    try { await apiRequest("auth/email/resend", { method: "POST" }); setMessage("Verification email queued."); setCooldown(60); }
    catch (reason) { setError(reason instanceof ApiError && reason.status === 429 ? "Too many attempts, try again later." : reason instanceof Error ? reason.message : "Unable to resend the email."); }
  }
  return <VerificationShell><h1 className="text-3xl font-bold">Check your inbox</h1><p className="mt-4 text-[#c7d4e5]">We sent a verification link to <strong>{user?.email ?? "your email address"}</strong>.</p>{message && <p className="mt-4 text-[#7DD3A0]" role="status">{message}</p>}{error && <p className="mt-4 text-[#F0958C]" role="alert">{error}</p>}<button disabled={cooldown > 0} onClick={() => void resend()} className="mt-7 rounded-md bg-[#f5b700] px-3 py-1.5 text-sm font-semibold text-[#041c3d] disabled:opacity-60">{cooldown ? `Resend in ${cooldown}s` : "Resend email"}</button></VerificationShell>;
}
