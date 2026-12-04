"use client";

import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";

const SERVICES = [
  "Project planning and budgeting",
  "Site coordination and monitoring",
  "Approvals and documentation",
  "UBuild workspace",
  "Not sure yet",
];

const STAGES = ["Planning", "Quotations", "Under construction", "Nearing handover", "Not sure yet"];

type FormState = {
  name: string;
  email: string;
  service: string;
  stage: string;
  message: string;
};

const INITIAL: FormState = { name: "", email: "", service: "", stage: "", message: "" };

export function FloatingEnquiryForm() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormState>(INITIAL);
  const tabRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const first = panelRef.current?.querySelector<HTMLElement>("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])");
    first?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        tabRef.current?.focus();
      }
      if (e.key === "Tab" && panelRef.current) {
        const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")).filter((el) => !el.hasAttribute("disabled"));
        if (focusable.length === 0) return;
        const firstEl = focusable[0];
        const lastEl = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [open]);

  function close() {
    setOpen(false);
    tabRef.current?.focus();
  }

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // TODO: Connect to an existing enquiry/contact backend when a matching handler is available.
    // Current /api/contact accepts name,email,phone,projectType,location,budget,message; this form collects service and project stage instead.
    setOpen(false);
    setStep(1);
    setForm(INITIAL);
    tabRef.current?.focus();
  }

  return (
    <>
      <button
        ref={tabRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-5 right-5 z-[60] rounded-[2px] border border-amber bg-amber px-4 py-3 text-sm font-semibold text-[#0D1B2E] shadow-[0_8px_24px_rgba(13,27,46,0.18)] hover:bg-[#FFC928]"
        aria-expanded={open}
        aria-controls="floating-enquiry-panel"
      >
        Get in touch
      </button>

      {open && (
        <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-labelledby={titleId}>
          <div className="absolute inset-0 bg-[#0D1B2E]/35" onClick={close} aria-hidden="true" />
          <div
            id="floating-enquiry-panel"
            ref={panelRef}
            className="absolute bottom-20 right-5 w-[min(calc(100vw-2.5rem),420px)] border border-[var(--border)] bg-[var(--bg)] p-5 shadow-[0_16px_40px_rgba(13,27,46,0.2)]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">Step {step} of 3</p>
                <h2 id={titleId} className="mt-1 font-heading text-2xl font-bold text-[var(--text)]">Get in touch</h2>
              </div>
              <button type="button" onClick={close} aria-label="Close enquiry form" className="rounded-[2px] p-2 text-[var(--muted)] hover:bg-[var(--bg-alt)] hover:text-[var(--text)]">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form className="mt-5 space-y-4" onSubmit={onSubmit}>
              {step === 1 && (
                <>
                  <div>
                    <label htmlFor="fe-name" className="block text-sm font-medium text-[var(--text)]">Full name</label>
                    <input id="fe-name" value={form.name} onChange={(e) => update("name", e.target.value)} className="mt-1 w-full rounded-[2px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base text-[var(--text)]" autoComplete="name" />
                  </div>
                  <div>
                    <label htmlFor="fe-email" className="block text-sm font-medium text-[var(--text)]">Email</label>
                    <input id="fe-email" type="email" value={form.email} onChange={(e) => update("email", e.target.value)} className="mt-1 w-full rounded-[2px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base text-[var(--text)]" autoComplete="email" />
                  </div>
                </>
              )}
              {step === 2 && (
                <>
                  <div>
                    <label htmlFor="fe-service" className="block text-sm font-medium text-[var(--text)]">Service</label>
                    <select id="fe-service" value={form.service} onChange={(e) => update("service", e.target.value)} className="mt-1 w-full rounded-[2px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base text-[var(--text)]">
                      <option value="">Select a service</option>
                      {SERVICES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="fe-stage" className="block text-sm font-medium text-[var(--text)]">Project stage</label>
                    <select id="fe-stage" value={form.stage} onChange={(e) => update("stage", e.target.value)} className="mt-1 w-full rounded-[2px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base text-[var(--text)]">
                      <option value="">Select a stage</option>
                      {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </>
              )}
              {step === 3 && (
                <div>
                  <label htmlFor="fe-message" className="block text-sm font-medium text-[var(--text)]">Message</label>
                  <textarea id="fe-message" rows={5} value={form.message} onChange={(e) => update("message", e.target.value)} className="mt-1 w-full rounded-[2px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base text-[var(--text)]" />
                  <p className="mt-2 text-sm text-[var(--muted)]">This form is a visual placeholder until enquiry fields are wired to the backend.</p>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-2">
                {step > 1 ? (
                  <button type="button" onClick={() => setStep((s) => s - 1)} className="rounded-[2px] border border-[var(--border)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] hover:bg-[var(--bg-alt)]">Previous</button>
                ) : <span />}
                {step < 3 ? (
                  <button type="button" onClick={() => setStep((s) => s + 1)} className="rounded-[2px] border border-amber bg-amber px-4 py-2.5 text-sm font-semibold text-[#0D1B2E] hover:bg-[#FFC928]">Next</button>
                ) : (
                  <button type="submit" className="rounded-[2px] border border-amber bg-amber px-4 py-2.5 text-sm font-semibold text-[#0D1B2E] hover:bg-[#FFC928]">Send enquiry</button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
