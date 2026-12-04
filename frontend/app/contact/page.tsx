"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { sendContactForm, type FormErrors } from "@/lib/forms";

const SERVICES = [
  "Project Review",
  "Project Coordination",
  "Full Project Management",
  "UBuild workspace",
  "Not sure yet",
] as const;

const STAGES = ["Planning", "Quotations", "Under construction", "Nearing handover"] as const;

const INITIAL = {
  name: "",
  email: "",
  location: "",
  service: "",
  projectStage: "",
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

    const messageWithStage = form.projectStage
      ? `Project stage: ${form.projectStage}\n\n${form.message}`
      : form.message;

    const result = await sendContactForm({
      name: form.name,
      email: form.email,
      phone: "",
      projectType: form.service,
      location: form.location,
      budget: "",
      message: messageWithStage,
    });

    if (result.ok) {
      setStatus("success");
      setForm(INITIAL);
    } else {
      setStatus("error");
      setErrors(result.errors ?? {});
      setServerMessage(result.error ?? "Something went wrong while sending your enquiry.");
    }
  }

  return (
    <>
      <section className="bg-[#041C3D] py-16 text-white sm:py-20">
        <div className="site-container">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-amber">Contact</p>
          <h1 className="mt-4 max-w-4xl font-heading text-5xl font-extrabold leading-[1.08] tracking-[-0.02em] sm:text-6xl">Tell us about your build.</h1>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-white/82">Share your project details and we’ll respond with the right next step.</p>
        </div>
      </section>

      <section className="bg-[var(--bg)] py-16 sm:py-20">
        <div className="site-container grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="border border-[var(--border)] bg-[var(--bg)] p-6 sm:p-8">
            {status === "success" ? (
              <div className="flex items-start gap-3 border border-[#2F855A]/30 bg-[#2F855A]/10 p-4 text-[var(--text)]" role="status">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2F855A]" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Enquiry sent.</p>
                  <p className="mt-1 text-sm text-[var(--muted)]">We’ve received your details and will get back to you.</p>
                </div>
              </div>
            ) : null}

            {status === "error" && serverMessage ? (
              <div className="mb-6 flex items-start gap-3 border border-[#C53030]/30 bg-[#C53030]/10 p-4 text-[var(--text)]" role="alert">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#C53030]" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Your enquiry could not be sent.</p>
                  <p className="mt-1 text-sm text-[var(--muted)]">{serverMessage}</p>
                </div>
              </div>
            ) : null}

            <form className="mt-6 space-y-5" onSubmit={handleSubmit} noValidate>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Name" id="name" error={errors.name}>
                  <input id="name" name="name" autoComplete="name" value={form.name} onChange={(e) => update("name", e.target.value)} className={inputClass(errors.name)} />
                </Field>
                <Field label="Email" id="email" error={errors.email}>
                  <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={(e) => update("email", e.target.value)} className={inputClass(errors.email)} />
                </Field>
              </div>
              <Field label="Where you live" id="location" error={errors.location}>
                <input id="location" name="location" autoComplete="country-name" value={form.location} onChange={(e) => update("location", e.target.value)} className={inputClass(errors.location)} />
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Service" id="service">
                  <select id="service" name="service" value={form.service} onChange={(e) => update("service", e.target.value)} className={inputClass()}>
                    <option value="">Select a service</option>
                    {SERVICES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </Field>
                <Field label="Project stage" id="projectStage">
                  <select id="projectStage" name="projectStage" value={form.projectStage} onChange={(e) => update("projectStage", e.target.value)} className={inputClass()}>
                    <option value="">Select a stage</option>
                    {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </Field>
              </div>
              <Field label="Message" id="message" error={errors.message}>
                <textarea id="message" name="message" rows={6} value={form.message} onChange={(e) => update("message", e.target.value)} className={inputClass(errors.message)} />
              </Field>
              {/* TODO: Wire service and project stage as first-class backend fields when /api/contact supports them. Project stage is currently appended to the message. */}
              <button type="submit" disabled={status === "submitting"} className="inline-flex items-center justify-center gap-2 rounded-[2px] border border-amber bg-amber px-6 py-3.5 text-base font-semibold text-[#0D1B2E] hover:bg-[#FFC928] disabled:opacity-60">
                {status === "submitting" ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Sending...</> : "Send enquiry"}
              </button>
            </form>
          </div>

          <aside className="border border-[var(--border)] bg-[var(--bg-alt)] p-6 sm:p-8">
            <h2 className="font-heading text-2xl font-bold text-[var(--text)]">UBuild</h2>
            <p className="mt-4 text-base text-[var(--muted)]">Nairobi, Kenya</p>
            <p className="mt-6 text-base leading-relaxed text-[var(--muted)]">We work with property owners across Kenya and abroad. Send us your project details and we’ll recommend the right next step.</p>
          </aside>
        </div>
      </section>
    </>
  );
}

function Field({ label, id, error, children }: { label: string; id: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-[var(--text)]">{label}</label>
      <div className="mt-1">{children}</div>
      {error ? <p className="mt-2 text-sm text-[#C53030]" role="status">{error}</p> : null}
    </div>
  );
}

function inputClass(error?: string) {
  return `w-full rounded-[2px] border bg-[var(--bg)] px-3 py-3 text-base text-[var(--text)] ${error ? "border-[#C53030]" : "border-[var(--border)]"}`;
}
