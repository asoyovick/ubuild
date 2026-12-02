"use client";

import { useState } from "react";
import { sendContactForm, type FormErrors } from "@/lib/forms";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

const PROJECT_TYPES = [
  "New build",
  "Renovation",
  "Multi-unit development",
  "Not sure yet",
] as const;

const INITIAL = {
  name: "",
  email: "",
  phone: "",
  projectType: "",
  location: "",
  budget: "",
  message: "",
};

export default function ContactPage() {
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [serverMessage, setServerMessage] = useState("");

  function update(field: keyof typeof INITIAL, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => {
      if (!e[field]) return e;
      const next = { ...e };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setStatus("submitting");
    setServerMessage("");
    const result = await sendContactForm(form);
    if (result.ok) {
      setStatus("success");
      setForm(INITIAL);
    } else {
      setStatus("error");
      setErrors(result.errors ?? {});
      setServerMessage(result.error ?? "We couldn't send your message. Please try again.");
    }
  }

  const inputClasses = (field: keyof typeof INITIAL) =>
    `w-full rounded-[3px] border bg-[var(--surface)] px-4 py-3 text-base text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 ${
      errors[field]
        ? "border-red-400 focus:ring-red-200"
        : "border-[var(--border)] focus:border-amber focus:ring-amber/30"
    }`;

  return (
    <>
      <section className="border-b border-[var(--border)] bg-[var(--bg)] py-16 sm:py-20">
        <div className="mx-auto max-w-none px-4 sm:px-6 lg:px-8">
          <div className="max-w-none">
            <h1 className="font-heading text-5xl font-extrabold leading-[1.05] tracking-[-0.02em] text-[var(--text)] sm:text-6xl">
              Tell us about your build.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[var(--muted)] sm:text-lg">
              Where you are in the process and what support you need.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[var(--bg)] py-16 sm:py-20">
        <div className="mx-auto grid max-w-none gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:px-8">
          <div>
            <div className="border border-[var(--border)] bg-[var(--surface-soft)] p-6 sm:p-8">
              <h2 className="font-heading text-2xl font-bold leading-[1.1] text-[var(--text)]">UBuild</h2>
              <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
                Nairobi, Kenya. Serving property owners across Kenya and abroad.
              </p>
              <div className="mt-8 space-y-4 text-base text-[var(--muted)]">
                <p>Share your project details and we’ll respond with the right next step.</p>
                <p>Every coordination engagement starts with a written scope and quote.</p>
              </div>
            </div>
          </div>

          <div className="border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
            {status === "success" ? (
              <div role="status" className="flex flex-col items-start py-8">
                <CheckCircle2 className="h-8 w-8 text-amber" aria-hidden="true" />
                <h2 className="mt-4 font-heading text-3xl font-bold leading-[1.1] text-[var(--text)]">Your inquiry has been received</h2>
                <p className="mt-3 max-w-none text-base leading-relaxed text-[var(--muted)]">
                  We’ve recorded the project details you sent. A coordinator will review your inquiry and follow up.
                </p>
                <button
                  type="button"
                  onClick={() => setStatus("idle")}
                  className="mt-6 inline-flex items-center justify-center rounded-[3px] border border-[var(--border)] px-5 py-3 text-base font-semibold text-[var(--text)] hover:border-[var(--text)]"
                >
                  Send another inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="mb-1.5 block text-base font-semibold text-[var(--text)]">Full name</label>
                    <input id="contact-name" type="text" autoComplete="name" value={form.name} onChange={(e) => update("name", e.target.value)} className={inputClasses("name")} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "contact-name-error" : undefined} />
                    {errors.name && <p id="contact-name-error" className="mt-1.5 flex items-center gap-1.5 text-sm text-red-600" role="alert"><AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />{errors.name}</p>}
                  </div>

                  <div>
                    <label htmlFor="contact-email" className="mb-1.5 block text-base font-semibold text-[var(--text)]">Email</label>
                    <input id="contact-email" type="email" autoComplete="email" value={form.email} onChange={(e) => update("email", e.target.value)} className={inputClasses("email")} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "contact-email-error" : undefined} />
                    {errors.email && <p id="contact-email-error" className="mt-1.5 flex items-center gap-1.5 text-sm text-red-600" role="alert"><AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />{errors.email}</p>}
                  </div>

                  <div>
                    <label htmlFor="contact-location" className="mb-1.5 block text-base font-semibold text-[var(--text)]">Where you live</label>
                    <input id="contact-location" type="text" value={form.location} onChange={(e) => update("location", e.target.value)} placeholder="e.g. London, UK" className={inputClasses("location")} />
                  </div>

                  <div>
                    <label htmlFor="contact-type" className="mb-1.5 block text-base font-semibold text-[var(--text)]">Project type</label>
                    <select id="contact-type" value={form.projectType} onChange={(e) => update("projectType", e.target.value)} className={inputClasses("projectType")}>
                      <option value="">Select one</option>
                      {PROJECT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="contact-message" className="mb-1.5 block text-base font-semibold text-[var(--text)]">Message</label>
                    <textarea id="contact-message" rows={5} value={form.message} onChange={(e) => update("message", e.target.value)} placeholder="Tell us about your project, timeline, and what support you need." className={`${inputClasses("message")} resize-y`} aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? "contact-message-error" : undefined} />
                    {errors.message && <p id="contact-message-error" className="mt-1.5 flex items-center gap-1.5 text-sm text-red-600" role="alert"><AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />{errors.message}</p>}
                  </div>
                </div>

                {status === "error" && serverMessage && (
                  <p role="alert" className="mt-5 flex items-center gap-2 rounded-[3px] border border-red-200 bg-red-50 px-4 py-3 text-base text-red-700">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    {serverMessage}
                  </p>
                )}

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-[var(--muted)]">We’ll use this information to respond to your inquiry.</p>
                  <button type="submit" disabled={status === "submitting"} className="inline-flex items-center justify-center gap-2 rounded-[3px] border border-amber bg-amber px-5 py-3 text-base font-semibold text-[#0D1B2E] hover:bg-[#e3a900] disabled:opacity-60">
                    {status === "submitting" ? (<><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Sending…</>) : "Send inquiry"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
