"use client";

import { useState, type FormEvent } from "react";

export function NewsletterForm() {
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.get("email") }),
      });
      const result = await response.json();
      setMessage(response.ok ? "Your email address has been recorded." : result.errors?.email ?? "We couldn't record your email. Please try again.");
      if (response.ok) form.reset();
    } catch {
      setMessage("We couldn't reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="mt-6" onSubmit={handleSubmit} aria-label="Newsletter subscription">
      <h3 className="text-base font-semibold text-white">Project insights</h3>
      <p className="mt-3 text-sm leading-relaxed text-[#A8B8C8]">Occasional notes on planning and managing builds remotely.</p>
      <div className="mt-3 flex overflow-hidden rounded-[3px] border border-[#243A56] bg-[#112136] focus-within:ring-2 focus-within:ring-amber">
        <label htmlFor="footer-email" className="sr-only">Email address</label>
        <input id="footer-email" name="email" type="email" autoComplete="email" required placeholder="Your email" className="w-full bg-transparent px-3 py-2.5 text-base text-[#E8EDF3] placeholder:text-[#8FA3B8] focus:outline-none" />
        <button type="submit" disabled={submitting} className="shrink-0 bg-amber px-4 text-base font-semibold text-[#0D1B2E] transition-colors hover:bg-[#e3a900] disabled:opacity-60">
          {submitting ? "Joining…" : "Join"}
        </button>
      </div>
      {message && <p className="mt-2 text-sm text-[#A8B8C8]" role="status" aria-live="polite">{message}</p>}
    </form>
  );
}
