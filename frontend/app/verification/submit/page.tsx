"use client";

import { useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";
import { VerificationShell } from "@/components/auth/VerificationShell";

export default function VerificationSubmitPage() {
  const [category, setCategory] = useState("CONTRACTOR");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      await apiRequest("professionals/me/verification", { method: "POST", body: JSON.stringify({ professionalType: category, regulator: category === "CONTRACTOR" ? "NCA" : "NONE", registrationNumber, category, consent: true }) });
      if (file) { const form = new FormData(); form.set("kind", "CERTIFICATE"); form.set("consent", "true"); form.set("file", file); await apiRequest("professionals/me/verification/documents", { method: "POST", body: form }); }
      setMessage("Your application was submitted for review.");
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : "Unable to submit your application."); }
    finally { setSaving(false); }
  }
  return <VerificationShell><h1 className="text-3xl font-bold">Submit professional verification</h1><p className="mt-4 text-[#c7d4e5]">Provide your regulator registration details for staff review.</p><form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm">Professional category<select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1 block w-full rounded-md bg-[#2a3544] px-3 py-3 text-white"><option>CONTRACTOR</option><option>ARCHITECT</option><option>ENGINEER</option><option>QUANTITY_SURVEYOR</option><option>ELECTRICIAN</option><option>PLUMBER</option><option>OTHER_PROFESSIONAL</option></select></label><label className="block text-sm">Registration number<input required value={registrationNumber} onChange={(event) => setRegistrationNumber(event.target.value)} className="mt-1 block w-full rounded-md bg-[#2a3544] px-3 py-3 text-white" /></label><label className="block text-sm">Supporting document<input type="file" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm" /></label><button disabled={saving} className="rounded-md bg-[#f5b700] px-4 py-2 font-semibold text-[#041c3d] disabled:opacity-60">{saving ? "Submitting…" : "Submit application"}</button></form>{message && <p className="mt-4 text-[#7DD3A0]">{message}</p>}{error && <p className="mt-4 text-[#F0958C]" role="alert">{error}</p>}</VerificationShell>;
}
