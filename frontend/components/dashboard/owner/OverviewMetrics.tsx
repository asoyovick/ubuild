import Link from "next/link";
import { listBackendProjects } from "@/lib/backend-projects";
import { fetchCounts } from "@/lib/owner-dashboard-data";
import { MetricCard } from "@/components/glass/MetricCard";

/**
 * Overview metrics: four real counts derived from the user's projects,
 * their memberships, invitations and audit history. The last card is the
 * single amber-highlighted metric.
 */
export async function OverviewMetrics() {
  const projects = await listBackendProjects();
  const counts = await fetchCounts(projects);

  return (
    <section aria-labelledby="metrics-heading">
      <h2 id="metrics-heading" className="sr-only">
        Dashboard summary
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Active projects"
          value={counts.activeProjects}
          note="Projects you own or coordinate"
        />
        <MetricCard
          label="Team members"
          value={counts.teamMembers}
          note="People with an active role"
        />
        <MetricCard
          label="Pending invitations"
          value={counts.pendingInvitations}
          note={
            counts.pendingInvitations > 0 ? (
              <Link href="/owner/dashboard?view=team" className="underline">
                Review in Team &amp; roles
              </Link>
            ) : (
              "None waiting for acceptance"
            )
          }
        />
        <MetricCard
          label="Recorded changes"
          value={counts.recordedChanges}
          note="Activity entries across your projects"
          accent
        />
      </div>
    </section>
  );
}
