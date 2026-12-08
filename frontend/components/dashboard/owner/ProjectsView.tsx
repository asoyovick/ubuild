import Link from "next/link";
import { SearchX } from "lucide-react";
import { listBackendProjects } from "@/lib/backend-projects";
import { fetchActivity, fetchTeamRows } from "@/lib/owner-dashboard-data";
import { GlassSection } from "@/components/glass/GlassSection";
import { ProjectCards } from "@/components/dashboard/owner/ProjectCards";

function matches(query: string, project: { name: string; location: string; type: string }) {
  const needle = query.toLowerCase();
  return (
    project.name.toLowerCase().includes(needle) ||
    project.location.toLowerCase().includes(needle) ||
    project.type.toLowerCase().includes(needle)
  );
}

/**
 * Full Projects view: every project the user can access, filtered by the
 * top bar's `q` search parameter, with per-project team/activity counts and
 * links to the workspace, team page and activity log.
 */
export async function ProjectsView({ query }: { query?: string }) {
  const projects = await listBackendProjects();
  const trimmed = query?.trim() ?? "";
  const visible = trimmed
    ? projects.filter(({ project }) => matches(trimmed, project))
    : projects;

  const [teamRows, activity] = await Promise.all([
    fetchTeamRows(projects),
    fetchActivity(projects),
  ]);
  const memberCounts: Record<string, number> = {};
  for (const row of teamRows) {
    if (row.kind === "member" && row.status === "ACTIVE") {
      memberCounts[row.projectId] = (memberCounts[row.projectId] ?? 0) + 1;
    }
  }
  const changeCounts: Record<string, number> = {};
  for (const entry of activity) {
    changeCounts[entry.projectId] = (changeCounts[entry.projectId] ?? 0) + 1;
  }

  return (
    <GlassSection
      title="Your projects"
      subtitle={
        trimmed
          ? `${visible.length} of ${projects.length} project${projects.length === 1 ? "" : "s"} match “${trimmed}”.`
          : "Every construction project you own or coordinate."
      }
      action={
        trimmed ? (
          <Link
            href="/owner/dashboard?view=projects"
            className="text-sm font-semibold text-[#f5b700] hover:underline"
          >
            Clear search
          </Link>
        ) : undefined
      }
    >
      {projects.length === 0 ? (
        <div className="flex flex-col items-start gap-3 py-2">
          <div>
            <p className="text-sm font-semibold text-[#f2f6fb]">
              No construction projects yet.
            </p>
            <p className="mt-1 max-w-xl text-sm text-[#9fb3cc]">
              Create your first project to start planning, inviting your team
              and recording activity in one place.
            </p>
          </div>
          <Link
            href="/owner/projects"
            className="inline-flex items-center justify-center rounded-full bg-[#f5b700] px-4 py-2.5 text-sm font-bold text-[#041c3d] transition-colors hover:bg-[#ffc928]"
          >
            Create your first project
          </Link>
        </div>
      ) : visible.length === 0 ? (
        <div className="flex items-start gap-3 py-2">
          <SearchX className="mt-0.5 h-5 w-5 shrink-0 text-[#9fb3cc]" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[#f2f6fb]">
              No projects match your search.
            </p>
            <p className="mt-1 text-sm text-[#9fb3cc]">
              Try a different project name, location or construction type.
            </p>
          </div>
        </div>
      ) : (
        <ProjectCards
          projects={visible}
          memberCounts={memberCounts}
          changeCounts={changeCounts}
          showWorkspaceLinks
        />
      )}
    </GlassSection>
  );
}
