import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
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
 * (first few) and the full Projects view.
 */
export function ProjectCards({ projects }: { projects: ProjectAccess[] }) {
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
          <p className="mt-1 text-xs text-[#9fb3cc]">
            Last updated {formatUpdated(project.updatedAt)}
          </p>
          <Link
            href={`/dashboard/projects/${project.id}`}
            className="mt-4 inline-flex items-center gap-1.5 self-start text-sm font-semibold text-[#f5b700] hover:underline"
          >
            View project
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </article>
      ))}
    </div>
  );
}
