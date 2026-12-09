"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { workspaceRequest } from "@/lib/workspace-client";
import {
  PROJECT_STAGES,
  formatCents,
  formatMoment,
  stageLabel,
  type Opportunity,
  type OpportunityApplication,
} from "@/lib/ubuild-shared";

const STATUS_STYLES: Record<string, string> = {
  OPEN: "bg-transparent border border-[rgba(147,197,253,0.45)] text-[#93C5FD]",
  AWARDED: "bg-transparent border border-[rgba(125,211,160,0.45)] text-[#7DD3A0]",
  CLOSED: "bg-[rgba(190,214,245,0.10)] text-[#f2f6fb]",
  SUBMITTED: "bg-transparent border border-[rgba(245,183,0,0.5)] text-[#f5b700]",
  SHORTLISTED: "bg-transparent border border-[rgba(147,197,253,0.45)] text-[#93C5FD]",
  SELECTED: "bg-transparent border border-[rgba(125,211,160,0.45)] text-[#7DD3A0]",
  REJECTED: "bg-transparent border border-[rgba(240,149,140,0.45)] text-[#F0958C]",
  WITHDRAWN: "bg-[rgba(190,214,245,0.10)] text-[#f2f6fb]",
};

function Status({ value }: { value: string }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[value] ?? "bg-[rgba(190,214,245,0.10)] text-[#f2f6fb]"}`}>
      {value.toLowerCase()}
    </span>
  );
}

export function OpportunityMarketplace({
  opportunities,
  myApplications,
  stage,
  query,
}: {
  opportunities: Opportunity[];
  myApplications: OpportunityApplication[];
  stage: string;
  query: string;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");
  const [openId, setOpenId] = useState("");

  const applicationFor = (opportunityId: string) =>
    myApplications.find((application) => application.opportunityId === opportunityId);

  async function apply(opportunityId: string, event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(`apply-${opportunityId}`);
    setError("");
    setNotice("");
    const result = await workspaceRequest(`opportunities/${opportunityId}/applications`, "POST", {
      message: String(values.get("message") ?? ""),
      proposedFeeCents: Math.round(Number(values.get("fee") ?? 0) * 100),
      availabilityNote: String(values.get("availability") ?? ""),
    });
    setBusy("");
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setOpenId("");
    setNotice("Application submitted. The client will review it and may propose an engagement.");
    router.refresh();
  }

  async function withdraw(application: OpportunityApplication) {
    if (!window.confirm("Withdraw this application?")) return;
    setBusy(`withdraw-${application.id}`);
    setError("");
    setNotice("");
    const result = await workspaceRequest(`projects/${application.projectId}/applications/${application.id}/withdraw`, "POST");
    setBusy("");
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setNotice("Application withdrawn.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {error && <p className="rounded-md border border-[rgba(240,149,140,0.45)] bg-transparent px-3 py-2 text-sm text-[#F0958C]">{error}</p>}
      {notice && <p className="rounded-md border border-[rgba(147,197,253,0.45)] bg-transparent px-3 py-2 text-sm text-[#93C5FD]">{notice}</p>}

      <form method="get" action="/dashboard/opportunities" className="grid gap-3 sm:grid-cols-[180px_1fr_auto]">
        <label className="text-sm font-medium text-[#9fb3cc]">
          Construction stage
          <select name="stage" defaultValue={stage} className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb] placeholder:text-[#9fb3cc]">
            <option value="">All stages</option>
            {PROJECT_STAGES.map((item) => (
              <option key={item} value={item}>{stageLabel(item)}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-[#9fb3cc]">
          Search
          <input
            name="q"
            defaultValue={query}
            placeholder="Foundation, Nairobi, three-bedroom…"
            className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb] placeholder:text-[#9fb3cc]"
          />
        </label>
        <button type="submit" className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-deep">
          Filter opportunities
        </button>
      </form>

      <section className="space-y-4">
        {opportunities.length === 0 ? (
          <p className="text-sm text-[#9fb3cc]">No open opportunities match this filter yet.</p>
        ) : (
          opportunities.map((opportunity) => {
            const application = applicationFor(opportunity.id);
            return (
              <article key={opportunity.id} className="rounded-xl border border-[rgba(190,214,245,0.16)] bg-[rgba(4,28,61,0.55)] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-[#f2f6fb]">{opportunity.title}</h2>
                      <Status value={opportunity.status} />
                      {application && <Status value={application.status} />}
                    </div>
                    <p className="mt-1 text-sm text-[#9fb3cc]">
                      {opportunity.projectName || "Project"} · {stageLabel(opportunity.constructionStage)} ·{" "}
                      {opportunity.location || "Location not stated"} ·{" "}
                      {formatCents(opportunity.budgetCents, opportunity.currency)}
                    </p>
                    <p className="mt-1 text-xs text-[#9fb3cc]">{opportunity.scope}</p>
                    {opportunity.deliverables && (
                      <p className="mt-1 text-xs text-[#9fb3cc]">Deliverables: {opportunity.deliverables}</p>
                    )}
                    <p className="mt-1 text-xs text-[#9fb3cc]">
                      {opportunity.applicationCount} applicant{opportunity.applicationCount === 1 ? "" : "s"}
                      {opportunity.deadline ? ` · apply by ${formatMoment(opportunity.deadline)}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!application && opportunity.status === "OPEN" && (
                      <button
                        onClick={() => setOpenId(openId === opportunity.id ? "" : opportunity.id)}
                        className="rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-ink hover:bg-accent-dark"
                      >
                        {openId === opportunity.id ? "Cancel" : "Apply"}
                      </button>
                    )}
                    {application && (application.status === "SUBMITTED" || application.status === "SHORTLISTED") && (
                      <button
                        onClick={() => withdraw(application)}
                        disabled={busy === `withdraw-${application.id}`}
                        className="rounded-md border border-[rgba(190,214,245,0.16)] px-3 py-1.5 text-xs font-semibold text-[#f2f6fb] hover:border-[rgba(190,214,245,0.35)] disabled:opacity-60"
                      >
                        Withdraw application
                      </button>
                    )}
                  </div>
                </div>

                {application && (
                  <p className="mt-3 rounded-md bg-[rgba(190,214,245,0.10)] px-3 py-2 text-xs text-[#9fb3cc]">
                    Your application: {application.message || "No message"} · proposed{" "}
                    {formatCents(application.proposedFeeCents, application.currency)}
                  </p>
                )}

                {openId === opportunity.id && (
                  <form onSubmit={(event) => apply(opportunity.id, event)} className="mt-3 space-y-3 border-t border-[rgba(190,214,245,0.16)] pt-3">
                    <label className="block text-sm font-medium text-[#9fb3cc]">
                      Why are you a good fit?
                      <textarea name="message" required rows={2} className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb] placeholder:text-[#9fb3cc]" />
                    </label>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-sm font-medium text-[#9fb3cc]">
                        Proposed fee ({opportunity.currency})
                        <input name="fee" type="number" min={0} step="0.01" defaultValue={(opportunity.budgetCents ?? 0) / 100} className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb] placeholder:text-[#9fb3cc]" />
                      </label>
                      <label className="block text-sm font-medium text-[#9fb3cc]">
                        Availability
                        <input name="availability" placeholder="Available from next week" className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb] placeholder:text-[#9fb3cc]" />
                      </label>
                    </div>
                    <button
                      type="submit"
                      disabled={busy === `apply-${opportunity.id}`}
                      className="rounded-md bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy-deep disabled:opacity-60"
                    >
                      {busy === `apply-${opportunity.id}` ? "Submitting…" : "Submit application"}
                    </button>
                  </form>
                )}
              </article>
            );
          })
        )}
      </section>

      <section className="rounded-xl border border-[rgba(190,214,245,0.16)] bg-[rgba(4,28,61,0.55)] p-5">
        <h2 className="text-base font-bold text-[#f2f6fb]">My applications</h2>
        <p className="mt-1 text-xs text-[#9fb3cc]">
          An application is not an engagement and creates no payment rights.
        </p>
        {myApplications.length === 0 ? (
          <p className="mt-3 text-sm text-[#9fb3cc]">You have not applied to any opportunity yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[rgba(190,214,245,0.14)]">
            {myApplications.map((application) => (
              <li key={application.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="text-sm font-semibold text-[#f2f6fb]">
                    Proposed {formatCents(application.proposedFeeCents, application.currency)}
                  </p>
                  <p className="text-xs text-[#9fb3cc]">
                    {application.message || "No message"} · applied {formatMoment(application.createdAt)}
                  </p>
                </div>
                <Status value={application.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
