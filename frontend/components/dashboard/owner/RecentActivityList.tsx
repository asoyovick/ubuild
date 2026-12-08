import Link from "next/link";
import { History } from "lucide-react";
import { getBackendDashboard } from "@/lib/backend-projects";
import { viewHref } from "@/lib/owner-dashboard";
import { GlassSection } from "@/components/glass/GlassSection";

function formatAction(action: string): string {
  return action
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

/**
 * Recent activity column on the dashboard overview.
 * Data: GET /api/dashboard (latest recorded audit entries across projects).
 */
export async function RecentActivityList() {
  const result = await getBackendDashboard();
  const activity = (result.ok ? result.data?.activity : null) ?? [];

  return (
    <GlassSection
      title="Recent activity"
      subtitle="The latest recorded changes across your projects."
      action={
        <Link
          href={viewHref("activity")}
          className="text-sm font-semibold text-[#f5b700] hover:underline"
        >
          View all
        </Link>
      }
    >
      {activity.length === 0 ? (
        <div className="flex items-start gap-3 py-2">
          <History className="mt-0.5 h-5 w-5 shrink-0 text-[#9fb3cc]" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[#f2f6fb]">
              No recorded changes yet.
            </p>
            <p className="mt-1 text-sm text-[#9fb3cc]">
              Activity appears as soon as your project records change —
              invitations, membership updates and project edits are all recorded.
            </p>
          </div>
        </div>
      ) : (
        <ol className="space-y-4">
          {activity.slice(0, 6).map((entry) => (
            <li key={entry.id} className="flex items-start gap-3">
              <span
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#f5b700]"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#f2f6fb]">
                  {formatAction(entry.action)}
                </p>
                {entry.details && (
                  <p className="mt-0.5 break-words text-sm text-[#9fb3cc]">
                    {entry.details}
                  </p>
                )}
                <p className="mt-1 text-xs text-[#9fb3cc]">
                  {entry.projectName} · {formatWhen(entry.createdAt)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </GlassSection>
  );
}
