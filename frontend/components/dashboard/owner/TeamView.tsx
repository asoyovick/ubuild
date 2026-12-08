import Link from "next/link";
import { UserPlus } from "lucide-react";
import { listBackendProjects } from "@/lib/backend-projects";
import { fetchTeamRows } from "@/lib/owner-dashboard-data";
import { PROJECT_ROLE_LABELS, type ProjectRole } from "@/lib/projects/types";
import { ROLE_COLORS } from "@/lib/owner-dashboard";
import { GlassSection } from "@/components/glass/GlassSection";

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "border-[rgba(125,211,160,0.5)] text-[#7DD3A0]",
  PENDING: "border-[rgba(245,183,0,0.5)] text-[#f5b700]",
  ACCEPTED: "border-[rgba(125,211,160,0.5)] text-[#7DD3A0]",
  EXPIRED: "border-[rgba(157,180,200,0.45)] text-[#9fb3cc]",
  REVOKED: "border-[rgba(157,180,200,0.45)] text-[#9fb3cc]",
  REMOVED: "border-[rgba(157,180,200,0.45)] text-[#9fb3cc]",
};

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { dateStyle: "medium" });
}

/**
 * Team & roles view: every member and invitation across the user's
 * projects, from GET /api/projects/{id}/members and /invitations.
 * The invite action links into the existing per-project invite flow
 * (ProjectInviteForm on the project's team page) — no new endpoint.
 */
export async function TeamView() {
  const projects = await listBackendProjects();
  const rows = await fetchTeamRows(projects);
  const sorted = [...rows].sort(
    (a, b) =>
      a.projectName.localeCompare(b.projectName) ||
      a.personName.localeCompare(b.personName),
  );

  return (
    <GlassSection
      title="Your project team"
      subtitle="Know who is involved in your construction, what they are responsible for, and how their work is progressing."
      action={
        <details className="group relative">
          <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-full bg-[#f5b700] px-4 py-2 text-sm font-bold text-[#041c3d] transition-colors hover:bg-[#ffc928]">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Invite a member
          </summary>
          <div className="absolute right-0 z-40 mt-2 w-72 rounded-xl border border-[rgba(190,214,245,0.18)] bg-[#052544] p-4 shadow-xl">
            <p className="text-sm font-semibold text-[#f2f6fb]">
              Choose a project
            </p>
            <p className="mt-1 text-xs text-[#9fb3cc]">
              Invitations are sent from a project&apos;s team page.
            </p>
            {projects.length === 0 ? (
              <p className="mt-3 text-sm text-[#9fb3cc]">
                Create your first project to start inviting your team.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {projects.map(({ project }) => (
                  <li key={project.id}>
                    <Link
                      href={`/dashboard/projects/${project.id}/team`}
                      className="block rounded-md border border-[rgba(190,214,245,0.16)] px-3 py-2 text-sm font-semibold text-[#f2f6fb] hover:bg-white/5"
                    >
                      {project.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </details>
      }
    >
      {sorted.length === 0 ? (
        <div className="flex items-start gap-3 py-2">
          <UserPlus className="mt-0.5 h-5 w-5 shrink-0 text-[#9fb3cc]" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[#f2f6fb]">
              No team members yet.
            </p>
            <p className="mt-1 max-w-xl text-sm text-[#9fb3cc]">
              Once you invite architects, engineers, contractors or suppliers
              to a project, they will be listed here with their role and
              invitation status.
            </p>
          </div>
        </div>
      ) : (
        <div className="-mx-5 overflow-x-auto px-5">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[rgba(190,214,245,0.16)]">
                <th scope="col" className="py-2 pr-4 text-xs font-semibold uppercase tracking-wide text-[#9fb3cc]">
                  Person
                </th>
                <th scope="col" className="py-2 pr-4 text-xs font-semibold uppercase tracking-wide text-[#9fb3cc]">
                  Project
                </th>
                <th scope="col" className="py-2 pr-4 text-xs font-semibold uppercase tracking-wide text-[#9fb3cc]">
                  Role
                </th>
                <th scope="col" className="py-2 pr-4 text-xs font-semibold uppercase tracking-wide text-[#9fb3cc]">
                  Status
                </th>
                <th scope="col" className="py-2 text-xs font-semibold uppercase tracking-wide text-[#9fb3cc]">
                  Since
                </th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((row) => (
                <tr
                  key={row.key}
                  className="border-b border-[rgba(190,214,245,0.1)] last:border-0"
                >
                  <td className="py-3 pr-4">
                    <p className="text-sm font-semibold text-[#f2f6fb]">
                      {row.personName}
                    </p>
                    <p className="text-xs text-[#9fb3cc]">{row.email}</p>
                  </td>
                  <td className="py-3 pr-4 text-sm text-[#f2f6fb]">
                    {row.projectName}
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold"
                      style={{
                        borderColor: `${ROLE_COLORS[row.role as ProjectRole] ?? "#9fb3cc"}80`,
                        color: ROLE_COLORS[row.role as ProjectRole] ?? "#9fb3cc",
                      }}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor:
                            ROLE_COLORS[row.role as ProjectRole] ?? "#9fb3cc",
                        }}
                        aria-hidden="true"
                      />
                      {PROJECT_ROLE_LABELS[row.role as ProjectRole] ?? row.role}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                        STATUS_STYLES[row.status] ?? STATUS_STYLES.REMOVED
                      }`}
                    >
                      {row.status.charAt(0) + row.status.slice(1).toLowerCase()}
                    </span>
                  </td>
                  <td className="py-3 text-sm text-[#9fb3cc]">
                    {formatDate(row.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </GlassSection>
  );
}
