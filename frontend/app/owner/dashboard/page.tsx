import Link from "next/link";
import { Suspense } from "react";
import { ArrowUpRight } from "lucide-react";
import { requireAccountType } from "@/lib/authorization";
import { listBackendProjects } from "@/lib/backend-projects";
import { parseView } from "@/lib/owner-dashboard";
import { countPendingInvitations } from "@/lib/owner-dashboard-data";
import { TopBar } from "@/components/glass/TopBar";
import { DockNav } from "@/components/glass/DockNav";
import { LoadingPanel } from "@/components/glass/GlassSection";
import {
  OverviewView,
  OverviewSkeleton,
} from "@/components/dashboard/owner/OverviewView";
import { ProjectsView } from "@/components/dashboard/owner/ProjectsView";
import { TeamView } from "@/components/dashboard/owner/TeamView";
import { ActivityView } from "@/components/dashboard/owner/ActivityView";
import { SettingsView } from "@/components/dashboard/owner/SettingsView";

export const metadata = { title: "Your construction dashboard" };

export default async function OwnerDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{
    view?: string | string[];
    q?: string | string[];
    project?: string | string[];
  }>;
}) {
  const user = await requireAccountType("PROJECT_OWNER");
  const params = await searchParams;
  const view = parseView(params.view);
  const query = Array.isArray(params.q) ? params.q[0] : params.q;
  const project = Array.isArray(params.project) ? params.project[0] : params.project;
  const firstName = user.name.split(" ")[0] || user.name;
  const projects = await listBackendProjects();
  const pendingInvitations = await countPendingInvitations(projects);
  const workspaceTarget = projects[0]
    ? `/dashboard/projects/${projects[0].project.id}`
    : "/owner/projects";

  return (
    <div className="glass-page">
      <div className="mx-auto w-full max-w-[1400px] px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-14">
        <TopBar
          userName={user.name}
          pendingInvitations={pendingInvitations}
        />

        <header className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#f5b700]">
              Project owner
            </p>
            <h1 className="heading-display mt-2 text-3xl text-[#f2f6fb] sm:text-4xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-2 text-base font-medium text-[#f2f6fb]">
              Your projects, your decisions, your control.
            </p>
            <p className="mt-1.5 text-base text-[#9fb3cc]">
              Plan your construction, manage your team, track costs, and stay
              informed at every stage.
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
              <Link
                href="/owner/professionals"
                className="text-[#f5b700] underline-offset-4 hover:underline"
              >
                Find professionals
              </Link>
              <Link
                href="/owner/opportunities"
                className="text-[#f5b700] underline-offset-4 hover:underline"
              >
                Applications &amp; engagements
              </Link>
            </div>
          </div>
          <Link
            href={workspaceTarget}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#f5b700] px-5 py-3 text-sm font-bold text-[#041c3d] transition-colors hover:bg-[#ffc928]"
          >
            {projects.length > 0 ? "Open project workspace" : "Create your first project"}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </header>

        <DockNav active={view} />

        <div className="mt-6">
          {view === "overview" ? (
            <Suspense fallback={<OverviewSkeleton />}>
              <OverviewView />
            </Suspense>
          ) : null}
          {view === "projects" ? (
            <Suspense fallback={<LoadingPanel label="Loading your projects…" />}>
              <ProjectsView query={query} />
            </Suspense>
          ) : null}
          {view === "team" ? (
            <Suspense fallback={<LoadingPanel label="Loading your team…" />}>
              <TeamView />
            </Suspense>
          ) : null}
          {view === "activity" ? (
            <Suspense fallback={<LoadingPanel label="Loading activity…" />}>
              <ActivityView project={project} />
            </Suspense>
          ) : null}
          {view === "settings" ? (
            <Suspense fallback={<LoadingPanel label="Loading your settings…" />}>
              <SettingsView />
            </Suspense>
          ) : null}
        </div>
      </div>
    </div>
  );
}
