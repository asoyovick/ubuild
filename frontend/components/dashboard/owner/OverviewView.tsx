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

/** Skeleton for the whole overview while its first data resolves. */
export function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className="glass-panel px-5 py-4"
            style={{ minHeight: "7.5rem" }}
          >
            <div className="h-3 w-24 animate-pulse rounded bg-white/10" />
            <div className="mt-3 h-8 w-16 animate-pulse rounded bg-white/10" />
            <div className="mt-3 h-3 w-32 animate-pulse rounded bg-white/10" />
          </div>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <LoadingPanel label="Loading recent activity…" />
        <LoadingPanel label="Loading team by role…" />
      </div>
      <LoadingPanel label="Loading your projects…" />
    </div>
  );
}
