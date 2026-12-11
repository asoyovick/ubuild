"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { workspaceRequest } from "@/lib/workspace-client";
import type { ProfessionalVerification } from "@/lib/ubuild-shared";

const STATUS_LABELS: Record<string, string> = {
  submitted: "Submitted",
  under_review: "Under review",
  verified: "Verified",
  expiring_soon: "Verified — renewing soon",
  expired: "Expired",
  rejected: "Rejected",
  unverified: "Not verified",
};

const CAN_DECIDE = ["submitted", "under_review"];

export function VerificationReviewPanel({ initial }: { initial: ProfessionalVerification }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [action, setAction] = useState<"START_REVIEW" | "VERIFY" | "REJECT">(
    initial.status === "submitted" ? "START_REVIEW" : "VERIFY",
  );

  const submission = initial.submission;
  const canDecide = submission ? CAN_DECIDE.includes(initial.status) : false;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!submission) return;
    const values = new FormData(event.currentTarget);
    const reference = String(values.get("regulatorCheckReference") ?? "").trim();
    const note = String(values.get("note") ?? "").trim();
    if (action === "VERIFY" && !reference) {
      setError("Record the regulator check reference before verifying.");
      return;
    }
    if (action === "REJECT" && !note) {
      setError("Give the applicant a reason before rejecting.");
      return;
    }
    setSaving(true);
    setError("");
    setMessage("");
    const result = await workspaceRequest(
      `staff/verifications/${submission.id}/review`,
      "POST",
      {
        action,
         regulatorCheckReference: reference,
         note,
        expiresAt: String(values.get("expiresAt") ?? ""),
        worksValueLimitCents: Math.round(Number(values.get("worksValueLimit") ?? 0) * 100),
      },
    );
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setMessage("Decision recorded in the append-only audit log. Moving this application out of the queue…");
    router.push("/staff/verifications");
    router.refresh();
  }

  if (!submission) {
    return (
      <p className="text-base text-[var(--muted)]">This professional has not submitted an application.</p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 text-sm sm:grid-cols-2">
        <p className="text-[#9fb3cc]">
          Applicant: <span className="text-[#f2f6fb]">{initial.professionalName}</span>
        </p>
        <p className="text-[#9fb3cc]">
          Email: <span className="text-[#f2f6fb]">{initial.professionalEmail}</span>
        </p>
        <p className="text-[#9fb3cc]">
          Current status:{" "}
          <span className="text-[#f2f6fb]">{STATUS_LABELS[initial.status] ?? initial.status}</span>
        </p>
        <p className="text-[#9fb3cc]">
          Category / regulator:{" "}
          <span className="text-[#f2f6fb]">
            {submission.category.replaceAll("_", " ")} · {submission.regulator}
          </span>
        </p>
        <p className="text-[#9fb3cc]">
          Registration number: <span className="text-[#f2f6fb]">{submission.registrationNumber}</span>
        </p>
        <p className="text-[#9fb3cc]">
          Consent:{" "}
          <span className="text-[#f2f6fb]">
            {submission.consentGiven ? "Given at submission and upload" : "Not given"}
          </span>
        </p>
      </div>

      {initial.documents.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-[#f2f6fb]">Private documents</h3>
          <ul className="mt-2 space-y-1 text-sm text-[#9fb3cc]">
            {initial.documents.map((document) => (
              <li key={document.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {document.kind === "ID_DOCUMENT" ? "Identity document" : "Registration certificate"} ·{" "}
                  {document.fileName}
                </span>
                <a
                  href={`/api/backend/staff/verifications/${submission.id}/documents/${document.id}/download`}
                  className="text-xs font-semibold text-[#f5b700] hover:underline"
                >
                  Open
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {initial.history.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-[#f2f6fb]">Audit history</h3>
          <ul className="mt-2 space-y-1 text-sm text-[#9fb3cc]">
            {initial.history.map((review) => (
              <li key={review.id}>
                {review.fromStatus.replaceAll("_", " ")} → {review.toStatus.replaceAll("_", " ")} by{" "}
                {review.reviewerName || "staff"}
                {review.regulatorCheckReference ? ` · ref ${review.regulatorCheckReference}` : ""}
                {review.note ? ` · ${review.note}` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      {canDecide ? (
        <form onSubmit={submit} className="space-y-4 border-t border-[rgba(190,214,245,0.16)] pt-4">
          <h3 className="text-sm font-semibold text-[#f2f6fb]">Record a decision</h3>
          <label className="block text-sm font-medium text-[#9fb3cc]">
            Action
            <select
              value={action}
              onChange={(event) => setAction(event.target.value as typeof action)}
              className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb]"
            >
              {initial.status === "submitted" && <option value="START_REVIEW">Start review</option>}
              <option value="VERIFY">Verify</option>
              <option value="REJECT">Reject</option>
            </select>
          </label>
          <label className="block text-sm font-medium text-[#9fb3cc]">
            Regulator check reference (required to verify)
            <input
              name="regulatorCheckReference"
              placeholder="e.g. NCA online register check 2026-06-01"
              className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb] placeholder:text-[#9fb3cc]"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-[#9fb3cc]">
              Licence expiry
              <input
                type="date"
                name="expiresAt"
                className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb]"
              />
            </label>
            <label className="block text-sm font-medium text-[#9fb3cc]">
              Works-value limit ({submission.regulator}) in KES
              <input
                type="number"
                min={0}
                step="1"
                name="worksValueLimit"
                defaultValue={0}
                className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb]"
              />
            </label>
          </div>
          {submission.regulator === "NCA" && (
            <p className="text-xs text-[#9fb3cc]">
              NCA verifications require the works-value limit from the regulator check. TODO: replace manual entry
              with the official NCA fee bands when the schedule is available.
            </p>
          )}
          <label className="block text-sm font-medium text-[#9fb3cc]">
            Reason / note (required to reject)
            <textarea
              name="note"
              rows={2}
              className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb]"
            />
          </label>
          {error && <p className="text-sm text-[#F0958C]">{error}</p>}
          {message && <p className="text-sm text-[#7DD3A0]">{message}</p>}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex rounded-md bg-accent px-4 py-2 text-sm font-semibold text-ink hover:bg-accent-dark disabled:opacity-60"
          >
            {saving ? "Recording…" : "Record decision"}
          </button>
        </form>
      ) : (
        <p className="rounded-md border border-[rgba(190,214,245,0.16)] px-4 py-3 text-sm text-[#9fb3cc]">
          This application has already been decided. Its history is kept below and cannot be edited.
        </p>
      )}
    </div>
  );
}
