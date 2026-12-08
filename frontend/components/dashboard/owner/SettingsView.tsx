import Link from "next/link";
import { requireAccountType } from "@/lib/authorization";
import { listBackendProjects } from "@/lib/backend-projects";
import { PROJECT_ROLE_LABELS, type ProjectRole } from "@/lib/projects/types";
import { GlassSection } from "@/components/glass/GlassSection";
import { SignOutButton } from "@/components/glass/SignOutButton";

/**
 * Settings view: only account data that actually exists in the backend
 * (name, email, profile role, memberships). No notification or appearance
 * preferences exist yet, so none are invented here.
 */
export async function SettingsView() {
  const user = await requireAccountType("PROJECT_OWNER");
  const projects = await listBackendProjects();

  return (
    <div className="space-y-5">
      <GlassSection
        title="Account settings"
        subtitle="Your registered UBuild account details."
      >
        <dl className="grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#9fb3cc]">
              Full name
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[#f2f6fb]">
              {user.name}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#9fb3cc]">
              Email address
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[#f2f6fb]">
              {user.email}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#9fb3cc]">
              Profile role
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[#f2f6fb]">
              {user.profileRole
                ? PROJECT_ROLE_LABELS[user.profileRole as ProjectRole] ??
                  user.profileRole
                : "Not set"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#9fb3cc]">
              Account type
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[#f2f6fb]">
              Project owner
            </dd>
          </div>
        </dl>
        <p className="mt-5 text-sm text-[#9fb3cc]">
          Notification and appearance preferences are not available yet — only
          settings backed by your account record are shown here.
        </p>
      </GlassSection>

      <GlassSection
        title="Project memberships"
        subtitle={`${projects.length} active project${projects.length === 1 ? "" : "s"}.`}
      >
        {projects.length === 0 ? (
          <p className="text-sm text-[#9fb3cc]">
            You do not have any active project memberships yet.
          </p>
        ) : (
          <ul className="divide-y divide-[rgba(190,214,245,0.14)]">
            {projects.map(({ project, membership }) => (
              <li
                key={membership.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <Link
                    href={`/dashboard/projects/${project.id}`}
                    className="truncate text-sm font-semibold text-[#f2f6fb] hover:text-[#f5b700] hover:underline"
                  >
                    {project.name}
                  </Link>
                  <p className="text-xs text-[#9fb3cc]">
                    {project.location} · {project.type}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-[rgba(245,183,0,0.5)] px-2.5 py-0.5 text-xs font-bold text-[#f5b700]">
                  {PROJECT_ROLE_LABELS[membership.role] ?? membership.role}
                </span>
              </li>
            ))}
          </ul>
        )}
      </GlassSection>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <SignOutButton />
        <Link
          href="/dashboard/settings"
          className="text-sm font-semibold text-[#f5b700] hover:underline"
        >
          Open full account page
        </Link>
      </div>
    </div>
  );
}
