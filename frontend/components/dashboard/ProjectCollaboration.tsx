"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { workspaceRequest } from "@/lib/workspace-client";
import { formatMoment, stageLabel, type Engagement, type ProjectMessage } from "@/lib/ubuild-shared";

export function ProjectCollaboration({
  projectId,
  userId,
  messages,
  engagements,
}: {
  projectId: string;
  userId: string;
  messages: ProjectMessage[];
  engagements: Engagement[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function post(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setSending(true);
    setError("");
    const result = await workspaceRequest(`projects/${projectId}/messages`, "POST", {
      engagementId: String(values.get("engagementId") ?? ""),
      body: String(values.get("body") ?? ""),
    });
    setSending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    form.reset();
    router.refresh();
  }

  const ordered = [...messages].reverse();

  return (
    <div className="space-y-6">
      {error && <p className="rounded-md border border-[rgba(240,149,140,0.45)] bg-transparent px-3 py-2 text-sm text-[#F0958C]">{error}</p>}

      <section className="rounded-xl border border-[rgba(190,214,245,0.16)] bg-[rgba(4,28,61,0.55)]">
        <div className="border-b border-[rgba(190,214,245,0.16)] px-4 py-3">
          <h2 className="font-semibold text-[#f2f6fb]">Project conversation</h2>
          <p className="text-xs text-[#9fb3cc]">
            Messages are visible to active project members and the professionals engaged on this project.
          </p>
        </div>
        <ul className="max-h-[28rem] space-y-3 overflow-y-auto px-4 py-4">
          {ordered.map((message) => {
            const mine = message.userId === userId;
            return (
              <li key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-lg px-3 py-2 ${mine ? "bg-navy text-white" : "bg-[rgba(190,214,245,0.10)] text-[#f2f6fb]"}`}>
                  <p className={`text-xs font-semibold ${mine ? "text-white" : "text-[#f2f6fb]"}`}>
                    {message.userName || message.userId}
                    {message.engagementId ? " · engagement message" : ""}
                  </p>
                  <p className="mt-0.5 whitespace-pre-wrap text-sm">{message.body}</p>
                  <p className={`mt-1 text-[10px] ${mine ? "text-white" : "text-[#9fb3cc]"}`}>
                    {formatMoment(message.createdAt)}
                  </p>
                </div>
              </li>
            );
          })}
          {messages.length === 0 && (
            <li className="py-6 text-center text-sm text-[#9fb3cc]">
              No messages yet. Start the conversation with the project team.
            </li>
          )}
        </ul>
        <form onSubmit={post} className="space-y-3 border-t border-[rgba(190,214,245,0.16)] px-4 py-4">
          <textarea
            name="body"
            required
            rows={3}
            placeholder="Share an update, ask a question, or confirm a deliverable…"
            className="w-full rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb] placeholder:text-[#9fb3cc]"
          />
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm font-medium text-[#9fb3cc]">
              Attach to engagement <span className="font-normal text-[#9fb3cc]">(optional)</span>
              <select name="engagementId" defaultValue="" className="ml-2 rounded-md border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.7)] px-3 py-2 text-sm text-[#f2f6fb]">
                <option value="">Project-wide</option>
                {engagements.map((engagement) => (
                  <option key={engagement.id} value={engagement.id}>
                    {stageLabel(engagement.constructionStage)} — {engagement.scope}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              disabled={sending}
              className="ml-auto rounded-md bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy-deep disabled:opacity-60"
            >
              {sending ? "Sending…" : "Send message"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
