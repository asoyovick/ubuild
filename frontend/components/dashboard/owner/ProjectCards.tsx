import Link from "next/link";
import { ArrowRight, History, MapPin, Users } from "lucide-react";
import type { ProjectAccess } from "@/lib/backend-projects";
import { PROJECT_ROLE_LABELS } from "@/lib/projects/types";
import { stageLabel } from "@/lib/ubuild-shared";

function formatUpdated(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { dateStyle: "medium" });
}

/**
 * Real project cards built from GET /api/projects. Used by the overview
 * (first few) and the full Projects view, which additionally passes per-
 * project member/activity counts and workspace shortcuts.
 */
export function ProjectCards({
  projects,
  memberCounts,
  changeCounts,
  showWorkspaceLinks = false,
}: {
  projects: ProjectAccess[];
  memberCounts?: Record<string, number>;
  changeCounts?: Record<string, number>;
  showWorkspaceLinks?: boolean;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {projects.map(({ project, membership }) => (
        <article
          key={project.id}
          className="flex flex-col rounded-xl border border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.55)] p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <h3 className="heading-display text-base text-[#f2f6fb]">
              {project.name}
            </h3>
            <span className="shrink-0 rounded-full border border-[rgba(245,183,0,0.5)] px-2 py-0.5 text-xs font-bold text-[#f5b700]">
              {PROJECT_ROLE_LABELS[membership.role] ?? membership.role}
            </span>
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[#9fb3cc]">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{project.location}</span>
          </p>
          <p className="mt-1 text-sm text-[#9fb3cc]">
            {project.type}
            {project.constructionStage
              ? ` · ${stageLabel(project.constructionStage)}`
              : ""}
          </p>

          {(memberCounts || changeCounts) && (
            <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#9fb3cc]">
              {memberCounts && (
                <div className="flex items-center gap-1.5">
                  <dt className="sr-only">Team members</dt>
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  <dd className="tabular-nums">
                    {memberCounts[project.id] ?? 0} member
                    {(memberCounts[project.id] ?? 0) === 1 ? "" : "s"}
                  </dd>
                </div>
              )}
              {changeCounts && (
                <div className="flex items-center gap-1.5">
                  <dt className="sr-only">Recorded changes</dt>
                  <History className="h-3.5 w-3.5" aria-hidden="true" />
                  <dd className="tabular-nums">
                    {changeCounts[project.id] ?? 0} change
                    {(changeCounts[project.id] ?? 0) === 1 ? "" : "s"}
                  </dd>
                </div>
              )}
            </dl>
          )}

          <p className="mt-2 text-xs text-[#9fb3cc]">
            Last updated {formatUpdated(project.updatedAt)}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[rgba(190,214,245,0.16)] pt-3">
            <Link
              href={`/dashboard/projects/${project.id}`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#f5b700] hover:underline"
            >
              Workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            {showWorkspaceLinks && (
              <>
                <Link
                  href={`/dashboard/projects/${project.id}/team`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9fb3cc] hover:text-[#f2f6fb] hover:underline"
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  Team
                </Link>
                <Link
                  href={`/owner/dashboard?view=activity&project=${project.id}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9fb3cc] hover:text-[#f2f6fb] hover:underline"
                >
                  <History className="h-4 w-4" aria-hidden="true" />
                  Activity
                </Link>
              </>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
