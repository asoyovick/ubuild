"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { workspaceRequest } from "@/lib/workspace-client";
import {
  formatMoment,
  type ProfessionalVerification,
  type VerificationStatus,
} from "@/lib/ubuild-shared";

const CATEGORIES = [
  "ARCHITECT",
  "ENGINEER",
  "QUANTITY_SURVEYOR",
  "CONTRACTOR",
  "SITE_SUPERVISOR",
  "INTERIOR_DESIGNER",
  "ELECTRICIAN",
  "PLUMBER",
  "OTHER_PROFESSIONAL",
] as const;

const CATEGORY_LABELS: Record<string, string> = {
  ARCHITECT: "Architect",
  ENGINEER: "Engineer",
  QUANTITY_SURVEYOR: "Quantity Surveyor",
  CONTRACTOR: "Contractor",
  SITE_SUPERVISOR: "Site Supervisor",
  INTERIOR_DESIGNER: "Interior Designer",
  ELECTRICIAN: "Electrician",
  PLUMBER: "Plumber",
  OTHER_PROFESSIONAL: "Other construction professional",
};

const REGULATOR_FOR_CATEGORY: Record<string, string> = {
  CONTRACTOR: "NCA",
  ENGINEER: "EBK",
  ARCHITECT: "BORAQS",
  QUANTITY_SURVEYOR: "BORAQS",
  ELECTRICIAN: "EPRA",
};

function regulatorFor(category: string): string {
  return REGULATOR_FOR_CATEGORY[category] ?? "NONE";
}

const STATUS_LABELS: Record<VerificationStatus, string> = {
  unverified: "Not verified",
  submitted: "Submitted for review",
  under_review: "Under staff review",
  verified: "Verified",
  expiring_soon: "Verified — renewal due soon",
  expired: "Verification expired",
  rejected: "Verification rejected",
};

const STATUS_TONE: Record<VerificationStatus, string> = {
  unverified: "bg-[rgba(190,214,245,0.12)] text-[#9fb3cc]",
  submitted: "bg-[rgba(245,183,0,0.18)] text-[#f5d98a]",
  under_review: "bg-[rgba(245,183,0,0.18)] text-[#f5d98a]",
  verified: "bg-[rgba(125,211,160,0.18)] text-[#7DD3A0]",
  expiring_soon: "bg-[rgba(245,183,0,0.22)] text-[#f5b700]",
  expired: "bg-[rgba(240,149,140,0.18)] text-[#F0958C]",
  rejected: "bg-[rgba(240,149,140,0.18)] text-[#F0958C]",
};

const CAN_SUBMIT: VerificationStatus[] = ["unverified", "rejected", "expired"];

const SUBMIT_HEADING: Partial<Record<VerificationStatus, string>> = {
  rejected: "Resubmit your application",
  expired: "Submit a new application",
};

export function VerificationPanel({ initial }: { initial: ProfessionalVerification }) {
  const router = useRouter();
  const [category, setCategory] = useState<string>(
    initial.submission?.category ?? "CONTRACTOR",
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const status = initial.status;
  const canSubmit = CAN_SUBMIT.includes(status);
  const canUpload = status === "submitted" || status === "under_review";
  const latestRejection = [...initial.reviews]
    .reverse()
    .find((review) => review.toStatus === "rejected");
  const renewalWindowDays = initial.expiryWindowDays > 0 ? initial.expiryWindowDays : 30;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    setMessage("");
    const result = await workspaceRequest("professionals/me/verification", "POST", {
      professionalType: category,
      regulator: regulatorFor(category),
      registrationNumber: String(values.get("registrationNumber") ?? ""),
      category,
      consent: values.get("consent") === "on",
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
     router.push("/professional/verification");
     router.refresh();
  }

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const file = values.get("file");
    if (!(file instanceof File) || file.size === 0) {
      setError("Choose a file to upload.");
      return;
    }
    setUploading(true);
    setError("");
    setMessage("");
    const body = new FormData();
    body.set("kind", String(values.get("kind") ?? "ID_DOCUMENT"));
    body.set("consent", values.get("consent") === "on" ? "true" : "false");
    body.set("file", file);
    const result = await workspaceRequest("professionals/me/verification/documents", "POST", body);
    setUploading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setMessage("Document uploaded privately. Only verification staff can open it.");
    form.reset();
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_TONE[status]}`}>
          {STATUS_LABELS[status]}
        </span>
        {initial.expiresAt && (status === "verified" || status === "expiring_soon") && (
          <span className="text-sm text-[#9fb3cc]">Licence valid until {formatMoment(initial.expiresAt)}</span>
        )}
      </div>

        {initial.submission && (
          <dl className="grid gap-3 rounded-md border border-[rgba(190,214,245,0.14)] bg-[rgba(4,28,61,0.35)] p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[#9fb3cc]">Category</dt>
              <dd className="mt-1 text-[#f2f6fb]">{CATEGORY_LABELS[initial.submission.category] ?? initial.submission.category}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[#9fb3cc]">Regulator</dt>
              <dd className="mt-1 text-[#f2f6fb]">{initial.submission.regulator}</dd>
            </div>
          </dl>
        )}

        <p className="text-sm text-[#9fb3cc]">
        Your status is decided only by UBuild verification staff after they check the regulator register. Only
        the outcome — verified, under review, rejected or expired — is visible to clients. Your registration
        number and documents stay private.
      </p>

      {status === "submitted" && (
        <p className="rounded-md border border-[rgba(245,183,0,0.3)] bg-[rgba(245,183,0,0.08)] px-4 py-3 text-sm text-[#f5d98a]">
          Your application is waiting for a staff reviewer. It will stay in the queue until a person reviews it;
          it is never approved automatically.
        </p>
      )}
      {status === "under_review" && (
        <p className="rounded-md border border-[rgba(245,183,0,0.3)] bg-[rgba(245,183,0,0.08)] px-4 py-3 text-sm text-[#f5d98a]">
          A staff reviewer has opened your application and is checking it against the regulator register.
        </p>
      )}
      {status === "expiring_soon" && (
        <div className="space-y-3 rounded-md border border-[rgba(245,183,0,0.3)] bg-[rgba(245,183,0,0.08)] px-4 py-3 text-sm text-[#f5d98a]">
          <p>
            Your licence expires on {formatMoment(initial.expiresAt)}. UBuild flags licences {renewalWindowDays} days
            before expiry. Renew through staff before it lapses so clients keep seeing you as verified.
          </p>
          <a
            href="/contact"
            className="inline-flex rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-ink hover:bg-accent-dark focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5B700]"
          >
            Contact staff to renew
          </a>
        </div>
      )}
      {status === "expired" && (
        <p className="rounded-md border border-[rgba(240,149,140,0.3)] bg-[rgba(240,149,140,0.08)] px-4 py-3 text-sm text-[#F0958C]">
          Your licence has expired and your profile is hidden from clients. Submit a new application to restore it.
        </p>
      )}
      {status === "rejected" && (
        <div className="rounded-md border border-[rgba(240,149,140,0.3)] bg-[rgba(240,149,140,0.08)] px-4 py-3 text-sm text-[#F0958C]">
          <p>Your last application was rejected.</p>
          {latestRejection?.note && <p className="mt-1 text-[#f2f6fb]">{latestRejection.note}</p>}
        </div>
      )}

      {canSubmit && (
        <form onSubmit={submit} className="space-y-4 border-t border-[rgba(190,214,245,0.16)] pt-4">
          <h3 className="text-sm font-semibold text-[#f2f6fb]">
             {SUBMIT_HEADING[status] ?? "Apply for verification"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-[#9fb3cc]">
              Professional category
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb]"
              >
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {CATEGORY_LABELS[item]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-[#9fb3cc]">
              Regulator
              <input
                value={regulatorFor(category)}
                readOnly
                className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.4)] px-3 py-2 text-sm text-[#9fb3cc]"
              />
            </label>
          </div>
          <label className="block text-sm font-medium text-[#9fb3cc]">
            Registration number
            <input
              name="registrationNumber"
              required
              placeholder="e.g. NCA/12345"
              className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb] placeholder:text-[#9fb3cc]"
            />
          </label>
          <label className="flex items-start gap-2 text-sm text-[#9fb3cc]">
            <input type="checkbox" name="consent" required className="mt-1" />
            <span>
              I consent to UBuild submitting my registration details to the regulator for verification and to
              storing my identity and certificate documents privately for this purpose.
            </span>
          </label>
          {error && <p className="text-sm text-[#F0958C]">{error}</p>}
          {message && <p className="text-sm text-[#7DD3A0]">{message}</p>}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex rounded-md bg-accent px-4 py-2 text-sm font-semibold text-ink hover:bg-accent-dark disabled:opacity-60"
          >
            {saving ? "Submitting…" : status === "unverified" ? "Submit application" : "Submit new application"}
          </button>
        </form>
      )}

      {canUpload && (
        <form onSubmit={upload} className="space-y-3 border-t border-[rgba(190,214,245,0.16)] pt-4">
          <h3 className="text-sm font-semibold text-[#f2f6fb]">Upload supporting documents</h3>
          <p className="text-xs text-[#9fb3cc]">
            Upload your national ID and registration certificate. Files are private and only visible to
            verification staff.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-[#9fb3cc]">
              Document type
              <select
                name="kind"
                className="mt-1 w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb]"
              >
                <option value="ID_DOCUMENT">National ID or passport</option>
                <option value="REGISTRATION_CERTIFICATE">Registration certificate</option>
              </select>
            </label>
            <label className="block text-sm font-medium text-[#9fb3cc]">
              File
              <input
                type="file"
                name="file"
                 accept="image/jpeg,image/png,image/gif,image/webp,image/bmp,image/tiff,image/heic,image/heif,application/pdf,text/plain,text/csv,.doc,.docx,.xls,.xlsx,.zip"
                className="mt-1 w-full text-sm text-[#9fb3cc]"
              />
            </label>
          </div>
          <label className="flex items-start gap-2 text-sm text-[#9fb3cc]">
            <input type="checkbox" name="consent" required className="mt-1" />
            <span>I consent to storing this document privately for verification only.</span>
          </label>
          <button
            type="submit"
            disabled={uploading}
            className="inline-flex rounded-md bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy-deep disabled:opacity-60"
          >
            {uploading ? "Uploading…" : "Upload document"}
          </button>
        </form>
      )}

      {initial.documents.length > 0 && (
        <div className="border-t border-[rgba(190,214,245,0.16)] pt-4">
          <h3 className="text-sm font-semibold text-[#f2f6fb]">Your private documents</h3>
          <ul className="mt-2 space-y-1 text-sm text-[#9fb3cc]">
            {initial.documents.map((document) => (
              <li key={document.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {document.kind === "ID_DOCUMENT" ? "Identity document" : "Registration certificate"} ·{" "}
                  {document.fileName}
                </span>
                <a
                  href={`/api/backend/professionals/me/verification/documents/${document.id}/download`}
                  className="text-xs font-semibold text-[#f5b700] hover:underline"
                >
                  Download
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {initial.history.length > 0 && (
        <div className="border-t border-[rgba(190,214,245,0.16)] pt-4">
          <h3 className="text-sm font-semibold text-[#f2f6fb]">Review history</h3>
          <ul className="mt-2 space-y-2 text-sm text-[#9fb3cc]">
            {initial.history.map((review) => (
              <li key={review.id} className="rounded-md border border-[rgba(190,214,245,0.12)] px-3 py-2">
                <p className="text-[#f2f6fb]">
                  {review.fromStatus.replaceAll("_", " ")} → {review.toStatus.replaceAll("_", " ")}
                </p>
                <p className="text-xs">
                  {formatMoment(review.createdAt)} · {review.reviewerName || "UBuild staff"}
                </p>
                {review.note && <p className="mt-1 text-xs text-[#f2f6fb]">{review.note}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
