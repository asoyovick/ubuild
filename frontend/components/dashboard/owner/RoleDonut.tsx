import { listBackendProjects } from "@/lib/backend-projects";
import { fetchTeamRows } from "@/lib/owner-dashboard-data";
import { PROJECT_ROLE_LABELS, type ProjectRole } from "@/lib/projects/types";
import { GlassSection } from "@/components/glass/GlassSection";

/**
 * Decorative-but-real donut: active members grouped by project role across
 * every project the user owns or coordinates. Segments are sized from the
 * actual membership counts; the legend carries the readable text.
 */
const ROLE_COLORS: Record<ProjectRole, string> = {
  OWNER: "#F5B700",
  COORDINATOR: "#5B9BD5",
  ARCHITECT: "#7DD3A0",
  ENGINEER: "#C084FC",
  QUANTITY_SURVEYOR: "#F0958C",
  SITE_SUPERVISOR: "#5FC9D8",
  CONTRACTOR: "#F5A623",
  SUPPLIER: "#9DB4C8",
};

const RADIUS = 54;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export async function RoleDonut() {
  const projects = await listBackendProjects();
  const rows = await fetchTeamRows(projects);
  const activeMembers = rows.filter(
    (row) => row.kind === "member" && row.status === "ACTIVE",
  );

  const counts = new Map<ProjectRole, number>();
  for (const member of activeMembers) {
    counts.set(member.role, (counts.get(member.role) ?? 0) + 1);
  }
  const segments = ([...counts.entries()] as [ProjectRole, number][])
    .sort((a, b) => b[1] - a[1])
    .map(([role, count]) => ({ role, count }));
  const total = segments.reduce((sum, segment) => sum + segment.count, 0);

  const geometry = segments.map(({ role, count }, index) => {
    const length = total > 0 ? (count / total) * CIRCUMFERENCE : 0;
    const consumed = segments
      .slice(0, index)
      .reduce((sum, prev) => sum + (prev.count / total) * CIRCUMFERENCE, 0);
    return { role, count, length, dashOffset: -consumed };
  });

  return (
    <GlassSection
      title="Team by role"
      subtitle="Active members grouped by their project role."
    >
      {total === 0 ? (
        <p className="text-sm text-[#9fb3cc]">
          No team members yet. Invite professionals from a project&apos;s team
          page and their roles will appear here.
        </p>
      ) : (
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
          <svg
            viewBox="0 0 140 140"
            className="h-36 w-36 shrink-0"
            role="img"
            aria-label={`Team by role: ${total} active member${total === 1 ? "" : "s"}`}
          >
            <circle
              cx="70"
              cy="70"
              r={RADIUS}
              fill="none"
              stroke="rgba(190,214,245,0.12)"
              strokeWidth="18"
            />
            {geometry.map(({ role, count, length, dashOffset }) => {
              return (
                <circle
                  key={role}
                  cx="70"
                  cy="70"
                  r={RADIUS}
                  fill="none"
                  stroke={ROLE_COLORS[role]}
                  strokeWidth="18"
                  strokeDasharray={`${length} ${CIRCUMFERENCE - length}`}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 70 70)"
                >
                  <title>{`${PROJECT_ROLE_LABELS[role]}: ${count}`}</title>
                </circle>
              );
            })}
            <text
              x="70"
              y="66"
              textAnchor="middle"
              className="fill-[#f2f6fb] text-[22px] font-bold"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              {total}
            </text>
            <text
              x="70"
              y="86"
              textAnchor="middle"
              className="fill-[#9fb3cc] text-[10px] font-semibold uppercase"
              style={{ letterSpacing: "0.08em" }}
            >
              members
            </text>
          </svg>
          <ul className="w-full space-y-2">
            {segments.map(({ role, count }) => (
              <li
                key={role}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: ROLE_COLORS[role] }}
                    aria-hidden="true"
                  />
                  <span className="truncate text-[#f2f6fb]">
                    {PROJECT_ROLE_LABELS[role]}
                  </span>
                </span>
                <span className="shrink-0 tabular-nums text-[#9fb3cc]">
                  {count}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </GlassSection>
  );
}
