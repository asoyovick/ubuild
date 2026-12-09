"use client";

import { useState, type FormEvent } from "react";
import { workspaceRequest } from "@/lib/workspace-client";

const ROLES = [
  ["COORDINATOR", "Coordinator"],
  ["ARCHITECT", "Architect"],
  ["ENGINEER", "Engineer"],
  ["QUANTITY_SURVEYOR", "Quantity surveyor"],
  ["SITE_SUPERVISOR", "Site supervisor"],
  ["CONTRACTOR", "Contractor"],
  ["SUPPLIER", "Supplier"],
] as const;

export function ProjectInviteForm({ projectId }: { projectId: string }) {
  const [error, setError] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    setSaving(true);
    setError("");
    setInviteUrl("");
    setCopied(false);

    const result = await workspaceRequest<{ token: string }>(
      `projects/${projectId}/invitations`,
      "POST",
      values,
    );
    setSaving(false);
    if (!result.ok || !result.data) {
      setError(result.error);
      return;
    }
    setInviteEmail(String(values.email));
    setInviteUrl(
      `${window.location.origin}/dashboard/projects/accept-invitation?token=${encodeURIComponent(result.data.token)}`,
    );
    form.reset();
  }

  async function copyInvite() {
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
  }

  return (
    <section className="border-y border-[rgba(190,214,245,0.16)] py-5" aria-labelledby="invite-heading">
      <h2 id="invite-heading" className="font-semibold text-[#f2f6fb]">Invite a team member</h2>
      <p className="mt-1 text-sm text-[#9fb3cc]">Create a seven-day link for the invited person to accept using their account.</p>
      <form onSubmit={handleSubmit} className="mt-4 grid gap-3 sm:grid-cols-[1fr_13rem_auto]">
        <label className="sr-only" htmlFor="invite-email">Email address</label>
        <input id="invite-email" name="email" type="email" required placeholder="Email address" className="rounded border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb] placeholder:text-[#9fb3cc] focus:border-[#f5b700] focus:outline-none focus:ring-2 focus:ring-primary-light" />
        <label className="sr-only" htmlFor="invite-role">Project role</label>
        <select id="invite-role" name="role" required defaultValue="" className="rounded border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb] focus:border-[#f5b700] focus:outline-none focus:ring-2 focus:ring-primary-light">
          <option value="" disabled>Select a project role</option>
          {ROLES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <button type="submit" disabled={saving} className="rounded bg-accent px-4 py-2 text-sm font-semibold text-ink hover:bg-accent-dark disabled:opacity-60">
          {saving ? "Creating…" : "Create link"}
        </button>
      </form>
      {error && <p className="mt-3 text-sm text-[#F0958C]" role="alert">{error}</p>}
      {inviteUrl && (
        <div className="mt-4 border-l-2 border-[#f5b700] pl-4" role="status">
          <p className="text-sm font-medium text-[#f2f6fb]">Invitation created for {inviteEmail}</p>
          <p className="mt-1 break-all text-xs text-[#9fb3cc]">{inviteUrl}</p>
          <button type="button" onClick={copyInvite} className="mt-2 text-sm font-semibold text-[#f5b700] underline-offset-4 hover:underline">
            {copied ? "Copied" : "Copy invitation link"}
          </button>
        </div>
      )}
    </section>
  );
}
