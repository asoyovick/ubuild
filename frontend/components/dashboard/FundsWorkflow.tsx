"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { workspaceRequest } from "@/lib/workspace-client";
import {
  PROJECT_STAGES,
  formatCents,
  formatMoment,
  stageLabel,
  type Engagement,
  type FundsAccount,
  type FundsAllocation,
  type LedgerEntry,
  type ProviderAccount,
} from "@/lib/ubuild-shared";

export function FundsWorkflow({
  projectId,
  role,
  funds,
  availableCents,
  provider,
  entries,
  allocations,
  engagements,
}: {
  projectId: string;
  role: string;
  funds: FundsAccount | null;
  availableCents: number;
  provider: ProviderAccount | null;
  entries: LedgerEntry[];
  allocations: FundsAllocation[];
  engagements: Engagement[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");
  const isClient = role === "OWNER";

  async function run(
    key: string,
    path: string,
    method: "POST" | "PUT",
    body?: unknown,
    successNotice = "Saved. Provider confirmation is still required before the ledger balance changes.",
  ) {
    setBusy(key);
    setError("");
    setNotice("");
    const result = await workspaceRequest(path, method, body);
    setBusy("");
    if (!result.ok) {
      setError(result.error);
      return false;
    }
    setNotice(successNotice);
    router.refresh();
    return true;
  }

  async function saveProvider(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    await run("provider", `projects/${projectId}/provider`, "PUT", {
      arrangement: String(values.get("arrangement") ?? "A"),
      name: String(values.get("name") ?? ""),
      displayAccount: String(values.get("displayAccount") ?? ""),
    });
  }

  async function openAccount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    await run("account", `projects/${projectId}/funds`, "POST", {
      source: String(values.get("source") ?? ""),
    });
  }

  async function deposit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const done = await run("deposit", `projects/${projectId}/deposits`, "POST", {
      amountCents: Math.round(Number(values.get("amount") ?? 0) * 100),
    });
    if (done) form.reset();
  }

  async function allocate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const done = await run(
      "allocate",
      `projects/${projectId}/funds/allocate`,
      "POST",
      {
        amountCents: Math.round(Number(values.get("amount") ?? 0) * 100),
        stage: String(values.get("stage") ?? "DESIGN"),
        engagementId: String(values.get("engagementId") ?? ""),
        note: String(values.get("note") ?? ""),
      },
      "Earmark saved. No money moved; the confirmed balance is unchanged.",
    );
    if (done) form.reset();
  }

  async function cancelAllocation(allocationId: string) {
    if (!window.confirm("Remove this earmark? No money moves and the confirmed balance is unchanged.")) return;
    await run(
      `cancel-${allocationId}`,
      `projects/${projectId}/allocations/${allocationId}/cancel`,
      "POST",
      undefined,
      "Earmark released. No money moved; the confirmed balance is unchanged.",
    );
  }

  const approvedEngagements = engagements.filter(
    (engagement) => engagement.status === "APPROVED" || engagement.status === "PENDING",
  );

  return (
    <div className="space-y-6">
      {error && <p className="rounded-md border border-[rgba(240,149,140,0.45)] bg-transparent px-3 py-2 text-sm text-[#F0958C]">{error}</p>}
      {notice && <p className="rounded-md border border-[rgba(147,197,253,0.45)] bg-transparent px-3 py-2 text-sm text-[#93C5FD]">{notice}</p>}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[rgba(190,214,245,0.16)] bg-[rgba(4,28,61,0.55)] p-5">
          <p className="text-xs uppercase tracking-wide text-[#9fb3cc]">Confirmed balance</p>
          <p className="mt-1 text-2xl font-bold text-[#f2f6fb]">
            {formatCents(funds?.balanceCents ?? 0, funds?.currency ?? "KES")}
          </p>
          <p className="mt-1 text-xs text-[#9fb3cc]">{funds ? funds.source : "No project funds account yet"}</p>
        </div>
        <div className="rounded-xl border border-[rgba(190,214,245,0.16)] bg-[rgba(4,28,61,0.55)] p-5">
          <p className="text-xs uppercase tracking-wide text-[#9fb3cc]">Available to authorize</p>
          <p className="mt-1 text-2xl font-bold text-[#f2f6fb]">{formatCents(availableCents, funds?.currency ?? "KES")}</p>
          <p className="mt-1 text-xs text-[#9fb3cc]">Confirmed balance less releases awaiting provider confirmation.</p>
        </div>
        <div className="rounded-xl border border-[rgba(190,214,245,0.16)] bg-[rgba(4,28,61,0.55)] p-5">
          <p className="text-xs uppercase tracking-wide text-[#9fb3cc]">Earmarked (planning)</p>
          <p className="mt-1 text-2xl font-bold text-[#f2f6fb]">
            {formatCents(funds?.allocatedCents ?? 0, funds?.currency ?? "KES")}
          </p>
          <p className="mt-1 text-xs text-[#9fb3cc]">Earmarks never move money; they only reserve a plan.</p>
        </div>
        <div className="rounded-xl border border-[rgba(190,214,245,0.16)] bg-[rgba(4,28,61,0.55)] p-5">
          <p className="text-xs uppercase tracking-wide text-[#9fb3cc]">Payment arrangement</p>
          <p className="mt-1 text-base font-semibold text-[#f2f6fb]">
            {provider
              ? `${provider.name} (${provider.arrangement === "A" ? "existing account" : "dedicated project account"})`
              : "Not configured"}
          </p>
          <p className="mt-1 text-xs text-[#9fb3cc]">{provider?.displayAccount || "Configure a bank or mobile money provider"}</p>
        </div>
      </section>

      {provider?.disclosures && (
        <p className="rounded-md bg-[rgba(190,214,245,0.10)] px-3 py-2 text-xs leading-relaxed text-[#9fb3cc]">{provider.disclosures}</p>
      )}

      {isClient && (
        <section className="grid gap-4 lg:grid-cols-3">
          <form onSubmit={saveProvider} className="space-y-3 rounded-xl border border-[rgba(190,214,245,0.16)] bg-[rgba(4,28,61,0.55)] p-5">
            <h2 className="font-semibold text-[#f2f6fb]">Payment provider</h2>
            <label className="block text-sm font-medium text-[#9fb3cc]">
              Arrangement
              <select name="arrangement" defaultValue={provider?.arrangement ?? "A"} className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb]">
                <option value="A">A — my existing bank or mobile money account</option>
                <option value="B">B — dedicated project account</option>
              </select>
            </label>
            <label className="block text-sm font-medium text-[#9fb3cc]">
              Bank or provider name
              <input name="name" required defaultValue={provider?.name ?? ""} className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb]" />
            </label>
            <label className="block text-sm font-medium text-[#9fb3cc]">
              Account label
              <input name="displayAccount" defaultValue={provider?.displayAccount ?? ""} placeholder="**** 4242" className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb]" />
            </label>
            <button type="submit" disabled={busy === "provider"} className="rounded-md bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy-deep disabled:opacity-60">
              Save arrangement
            </button>
          </form>

          {!funds ? (
            <form onSubmit={openAccount} className="space-y-3 rounded-xl border border-[rgba(190,214,245,0.16)] bg-[rgba(4,28,61,0.55)] p-5">
              <h2 className="font-semibold text-[#f2f6fb]">Project funds account</h2>
              <p className="text-sm text-[#9fb3cc]">Record where the project money is held.</p>
              <label className="block text-sm font-medium text-[#9fb3cc]">
                Funding source
                <input name="source" required placeholder="Equity Bank **** 4242" className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb]" />
              </label>
              <button type="submit" disabled={busy === "account"} className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-ink hover:bg-accent-dark disabled:opacity-60">
                Open funds account
              </button>
            </form>
          ) : (
            <form onSubmit={deposit} className="space-y-3 rounded-xl border border-[rgba(190,214,245,0.16)] bg-[rgba(4,28,61,0.55)] p-5">
              <h2 className="font-semibold text-[#f2f6fb]">Record a deposit</h2>
              <p className="text-sm text-[#9fb3cc]">
                Balances change only after the provider confirms the deposit.
              </p>
              <label className="block text-sm font-medium text-[#9fb3cc]">
                Amount ({funds.currency || "KES"})
                <input name="amount" type="number" min={1} step="0.01" required className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb]" />
              </label>
              <button type="submit" disabled={busy === "deposit"} className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-ink hover:bg-accent-dark disabled:opacity-60">
                Record deposit
              </button>
            </form>
          )}

          {funds && (
            <form onSubmit={allocate} className="space-y-3 rounded-xl border border-[rgba(190,214,245,0.16)] bg-[rgba(4,28,61,0.55)] p-5">
              <h2 className="font-semibold text-[#f2f6fb]">Earmark funds</h2>
              <p className="text-sm text-[#9fb3cc]">
                An earmark is a planning record for a stage or engagement. It never moves money and is
                limited by the provider-confirmed balance.
              </p>
              <label className="block text-sm font-medium text-[#9fb3cc]">
                Amount ({funds.currency || "KES"})
                <input name="amount" type="number" min={1} step="0.01" required className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb]" />
              </label>
              <label className="block text-sm font-medium text-[#9fb3cc]">
                Construction stage
                <select name="stage" required defaultValue={funds.constructionStage || "DESIGN"} className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb]">
                  {PROJECT_STAGES.map((stage) => (
                    <option key={stage} value={stage}>{stageLabel(stage)}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium text-[#9fb3cc]">
                Link to an engagement <span className="font-normal text-[#9fb3cc]">(optional)</span>
                <select name="engagementId" defaultValue="" className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb]">
                  <option value="">Stage earmark only</option>
                  {approvedEngagements.map((engagement) => (
                    <option key={engagement.id} value={engagement.id}>
                      {stageLabel(engagement.constructionStage)} — {engagement.scope}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium text-[#9fb3cc]">
                Note <span className="font-normal text-[#9fb3cc]">(optional)</span>
                <input name="note" placeholder="What this earmark covers" className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb]" />
              </label>
              <button
                type="submit"
                disabled={busy === "allocate"}
                className="rounded-md bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy-deep disabled:opacity-60"
              >
                Earmark funds
              </button>
            </form>
          )}
        </section>
      )}

      <section className="overflow-x-auto rounded-xl border border-[rgba(190,214,245,0.16)] bg-[rgba(4,28,61,0.55)]">
        <div className="border-b border-[rgba(190,214,245,0.16)] px-4 py-3">
          <h2 className="font-semibold text-[#f2f6fb]">Fund allocations</h2>
          <p className="text-xs text-[#9fb3cc]">
            Plan by construction stage. Cancelling an earmark releases it without moving money.
          </p>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-[rgba(190,214,245,0.10)] text-left text-xs uppercase tracking-wide text-[#9fb3cc]">
            <tr>
              <th className="px-4 py-3">Stage</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Engagement</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Created</th>
              {isClient && <th className="px-4 py-3" />}
            </tr>
          </thead>
          <tbody>
            {allocations.map((allocation) => (
              <tr key={allocation.id} className="border-t border-[rgba(190,214,245,0.16)]">
                <td className="px-4 py-3">
                  <p className="font-medium text-[#f2f6fb]">{stageLabel(allocation.constructionStage)}</p>
                  {allocation.note && <p className="text-xs text-[#9fb3cc]">{allocation.note}</p>}
                </td>
                <td className="px-4 py-3 font-semibold text-[#f2f6fb]">
                  {formatCents(allocation.amountCents, allocation.currency)}
                </td>
                <td className="px-4 py-3 text-xs text-[#9fb3cc]">
                  {allocation.engagementId || "Stage earmark only"}
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-[rgba(190,214,245,0.10)] px-2.5 py-0.5 text-[11px] font-semibold text-[#f2f6fb]">
                    {allocation.status.toLowerCase()}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-[#9fb3cc]">{formatMoment(allocation.createdAt)}</td>
                {isClient && (
                  <td className="px-4 py-3 text-right">
                    {allocation.status === "ACTIVE" && (
                      <button
                        onClick={() => cancelAllocation(allocation.id)}
                        disabled={busy === `cancel-${allocation.id}`}
                        className="rounded-md border border-[rgba(190,214,245,0.16)] px-2.5 py-1 text-xs font-semibold text-[#f2f6fb] hover:border-[rgba(190,214,245,0.35)] disabled:opacity-60"
                      >
                        Cancel earmark
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {allocations.length === 0 && (
              <tr>
                <td colSpan={isClient ? 6 : 5} className="px-4 py-6 text-sm text-[#9fb3cc]">
                  No funds have been earmarked yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section className="overflow-x-auto rounded-xl border border-[rgba(190,214,245,0.16)] bg-[rgba(4,28,61,0.55)]">
        <table className="w-full text-sm">
          <thead className="bg-[rgba(190,214,245,0.10)] text-left text-xs uppercase tracking-wide text-[#9fb3cc]">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Entry</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Provider reference</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id} className="border-t border-[rgba(190,214,245,0.16)]">
                <td className="px-4 py-3 text-[#9fb3cc]">{formatMoment(entry.createdAt)}</td>
                <td className="px-4 py-3">
                  <p className="font-medium text-[#f2f6fb]">{entry.entryType.toLowerCase()}</p>
                  <p className="text-xs text-[#9fb3cc]">{entry.description}</p>
                </td>
                <td className="px-4 py-3 font-semibold text-[#f2f6fb]">
                  {entry.direction === "CREDIT" ? "+" : "−"}
                  {formatCents(entry.amountCents, entry.currency)}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-[#9fb3cc]">{entry.providerReference}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-[rgba(190,214,245,0.10)] px-2.5 py-0.5 text-[11px] font-semibold text-[#f2f6fb]">
                    {entry.status.toLowerCase().replaceAll("_", " ")}
                  </span>
                </td>
              </tr>
            ))}
            {entries.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-sm text-[#9fb3cc]">
                  No ledger entries yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
