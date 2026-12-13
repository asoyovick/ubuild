"use client";

import { useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { VerificationShell } from "@/components/auth/VerificationShell";

export default function VerifyPhonePage() {
  const { user } = useAuth();
  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent) { event.preventDefault(); setError(""); try { await apiRequest("auth/phone/verify", { method: "POST", body: JSON.stringify({ phone: user?.phone ?? "", otp }) }); setMessage("Phone verified. You can continue."); } catch (reason) { setError(reason instanceof ApiError && reason.status === 429 ? "Too many attempts, try again later." : "Incorrect or expired code."); } }
  async function resend() { setError(""); try { await apiRequest("auth/phone/resend", { method: "POST" }); setMessage("A new code was sent."); } catch (reason) { setError(reason instanceof ApiError && reason.status === 429 ? "Too many attempts, try again later." : reason instanceof Error ? reason.message : "Unable to resend the code."); } }
  return <VerificationShell><h1 className="text-3xl font-bold">Verify your phone</h1><p className="mt-4 text-[#c7d4e5]">Enter the six-digit code sent to <strong>{user?.phone}</strong>.</p><form onSubmit={submit} className="mt-6"><input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))} className="w-full rounded-md bg-[#2a3544] px-4 py-3 text-2xl tracking-[0.5em] text-white" aria-label="Six digit code" /><button className="mt-4 rounded-md bg-[#f5b700] px-4 py-2 font-semibold text-[#041c3d]">Verify code</button></form><button onClick={() => void resend()} className="mt-4 text-sm font-semibold text-[#f5b700] underline">Resend code</button>{message && <p className="mt-4 text-[#7DD3A0]" role="status">{message}</p>}{error && <p className="mt-4 text-[#F0958C]" role="alert">{error}</p>}</VerificationShell>;
}
