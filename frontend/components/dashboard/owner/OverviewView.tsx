import { Suspense } from "react";
import { OverviewMetrics } from "@/components/dashboard/owner/OverviewMetrics";
import { RecentActivityList } from "@/components/dashboard/owner/RecentActivityList";
import { RoleDonut } from "@/components/dashboard/owner/RoleDonut";
import { ProjectsOverview } from "@/components/dashboard/owner/ProjectsOverview";
import { LoadingPanel } from "@/components/glass/GlassSection";

/**
 * Dashboard overview: metric cards, recent activity and the team-by-role
 * donut. Each panel streams in its own Suspense boundary so the metrics
 * appear as soon as their counts resolve.
 */
export async function OverviewView() {
  return (
    <div className="space-y-6">
      <OverviewMetrics />
      <div className="grid gap-5 lg:grid-cols-2">
        <Suspense fallback={<LoadingPanel label="Loading recent activity…" />}>
          <RecentActivityList />
        </Suspense>
        <Suspense fallback={<LoadingPanel label="Loading team by role…" />}>
          <RoleDonut />
        </Suspense>
      </div>
      <Suspense fallback={<LoadingPanel label="Loading your projects…" />}>
        <ProjectsOverview />
      </Suspense>
    </div>
  );
}
