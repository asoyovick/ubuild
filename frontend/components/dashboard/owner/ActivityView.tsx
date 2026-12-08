import Link from "next/link";
import { History } from "lucide-react";
import { listBackendProjects } from "@/lib/backend-projects";
import { fetchActivity, fetchTeamRows } from "@/lib/owner-dashboard-data";
import {
  formatActionLabel,
  formatTimestamp,
} from "@/lib/owner-dashboard";
import { GlassSection } from "@/components/glass/GlassSection";

/**
 * Full chronological activity log across the user's projects
 * (GET /api/projects/{id}/audit per project, newest first).
 * `project` narrows the list when arriving from a project card's
 * Activity link (?view=activity&project=…).
 */
export async function ActivityView({ project }: { project?: string }) {
  const projects = await listBackendProjects();
  const target = project
    ? projects.find(({ project: record }) => record.id === project)
    : undefined;
  const [activity, teamRows] = await Promise.all([
    fetchActivity(projects),
    fetchTeamRows(projects),
  ]);

  const actorNames = new Map(
    teamRows
      .filter((row) => row.kind === "member" && row.userId)
      .map((row) => [row.userId as string, row.personName]),
  );

  const entries = target
    ? activity.filter((entry) => entry.projectId === target.project.id)
    : activity;

  return (
    <GlassSection
      title="Project activity"
      subtitle="A record of important decisions, submissions, approvals, and changes made throughout your construction projects."
      action={
        target ? (
          <Link
            href="/owner/dashboard?view=activity"
            className="text-sm font-semibold text-[#f5b700] hover:underline"
          >
            Show all projects
          </Link>
        ) : undefined
      }
    >
      <p className="text-sm text-[#9fb3cc]">
        Stay informed about who did what, when it happened, and what followed.
        {target && (
          <>
            {" "}
            Showing only <span className="font-semibold text-[#f2f6fb]">{target.project.name}</span>.
          </>
        )}
      </p>

      {projects.length === 0 ? (
        <div className="mt-4 flex items-start gap-3">
          <History className="mt-0.5 h-5 w-5 shrink-0 text-[#9fb3cc]" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[#f2f6fb]">
              No projects yet.
            </p>
            <p className="mt-1 text-sm text-[#9fb3cc]">
              Activity is recorded once you create a project and start making
              changes to it.
            </p>
            <Link
              href="/owner/projects"
              className="mt-3 inline-flex items-center justify-center rounded-full bg-[#f5b700] px-4 py-2 text-sm font-bold text-[#041c3d] hover:bg-[#ffc928]"
            >
              Create your first project
            </Link>
          </div>
        </div>
      ) : entries.length === 0 ? (
        <div className="mt-4 flex items-start gap-3">
          <History className="mt-0.5 h-5 w-5 shrink-0 text-[#9fb3cc]" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[#f2f6fb]">
              No recorded changes here yet.
            </p>
            <p className="mt-1 text-sm text-[#9fb3cc]">
              Every invitation, membership update and project edit will be
              listed here with who made it and when.
            </p>
          </div>
        </div>
      ) : (
        <ol className="mt-5 space-y-5 border-l border-[rgba(190,214,245,0.16)] pl-5">
          {entries.map((entry) => {
            const actor = actorNames.get(entry.userId);
            return (
              <li key={entry.id} className="relative">
                <span
                  className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#041c3d] bg-[#f5b700]"
                  aria-hidden="true"
                />
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p className="text-sm font-semibold text-[#f2f6fb]">
                    {formatActionLabel(entry.action)}
                  </p>
                  <time
                    dateTime={entry.createdAt}
                    className="text-xs text-[#9fb3cc]"
                  >
                    {formatTimestamp(entry.createdAt)}
                  </time>
                </div>
                {entry.details && (
                  <p className="mt-1 break-words text-sm text-[#9fb3cc]">
                    {entry.details}
                  </p>
                )}
                <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#9fb3cc]">
                  <span className="rounded-full border border-[rgba(190,214,245,0.24)] px-2 py-0.5">
                    {entry.projectName}
                  </span>
                  {actor && <span>By {actor}</span>}
                </p>
              </li>
            );
          })}
        </ol>
      )}
    </GlassSection>
  );
}
