import Link from "next/link";
import { FolderKanban } from "lucide-react";
import { listBackendProjects } from "@/lib/backend-projects";
import { viewHref } from "@/lib/owner-dashboard";
import { GlassSection } from "@/components/glass/GlassSection";
import { ProjectCards } from "@/components/dashboard/owner/ProjectCards";

/** "Your projects" section at the bottom of the overview. */
export async function ProjectsOverview() {
  const projects = await listBackendProjects();
  const visible = projects.slice(0, 6);

  return (
    <GlassSection
      title="Your projects"
      subtitle="Jump back into a project workspace."
      action={
        projects.length > 0 ? (
          <Link
            href={viewHref("projects")}
            className="text-sm font-semibold text-[#f5b700] hover:underline"
          >
            View all
          </Link>
        ) : undefined
      }
    >
      {projects.length === 0 ? (
        <div className="flex flex-col items-start gap-3 py-2">
          <FolderKanban className="h-6 w-6 text-[#9fb3cc]" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[#f2f6fb]">
              No construction projects yet.
            </p>
            <p className="mt-1 max-w-xl text-sm text-[#9fb3cc]">
              Start by creating your project. Define what you want to build,
              establish your budget, and organize the professionals and
              resources needed to bring your plans to life.
            </p>
          </div>
          <Link
            href="/owner/projects"
            className="inline-flex items-center justify-center rounded-full bg-[#f5b700] px-4 py-2.5 text-sm font-bold text-[#041c3d] transition-colors hover:bg-[#ffc928]"
          >
            Create your first project
          </Link>
        </div>
      ) : (
        <ProjectCards projects={visible} />
      )}
    </GlassSection>
  );
}
