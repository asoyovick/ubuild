"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  Handshake,
  Megaphone,
  Settings,
  HelpCircle,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { PROJECT_ROLE_LABELS, type ProjectRole } from "@/lib/projects/types";

const NAV = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Projects", href: "/dashboard/projects", icon: FolderKanban },
  { label: "Professionals", href: "/dashboard/professionals", icon: Handshake },
  { label: "Opportunities", href: "/dashboard/opportunities", icon: Megaphone },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
  { label: "Help & Support", href: "/dashboard/help", icon: HelpCircle },
] as const;

export function DashboardSidebar({
  userName,
  userEmail,
  profileRole,
  projects,
}: {
  userName: string;
  userEmail: string;
  profileRole: ProjectRole | null;
  projects: Array<{ id: string; name: string; role: ProjectRole }>;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const activeProject = projects.find((project) =>
    pathname.startsWith(`/dashboard/projects/${project.id}`),
  );

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/backend"}/auth/logout`, { method: "POST" });
    } finally {
      setSigningOut(false);
      router.push("/");
      router.refresh();
    }
  }

  const initials = userName
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-[var(--border)] bg-white text-[var(--text)]">
      <div className="flex items-center justify-between px-6 py-5">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber">
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" aria-hidden="true">
              <path
                d="M4 4h4v9a4 4 0 0 0 8 0V4"
                stroke="#0D1B2E"
                strokeWidth="3"
                strokeLinecap="square"
              />
              <path d="M4 20h16" stroke="#0D1B2E" strokeWidth="3" strokeLinecap="square" />
            </svg>
          </span>
          <span className="heading-display text-xl tracking-wider">UBUILD</span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close menu"
          className="rounded p-1 text-[var(--muted)] hover:text-[var(--text)] lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Dashboard navigation" className="flex-1 overflow-y-auto px-4 py-4">
        <ul className="space-y-1">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#062A59]/10 text-[#062A59]"
                      : "text-[var(--muted)] hover:bg-[var(--bg-alt)] hover:text-[var(--text)]"
                  }`}
                >
                  <Icon
                    className={`h-4.5 w-4.5 ${active ? "text-[#062A59]" : "text-[var(--muted)]"}`}
                    aria-hidden="true"
                  />
                  {item.label}
                  {active && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-amber" aria-hidden="true" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-6 border-t border-[var(--border)] pt-4">
          <div className="flex items-center justify-between px-3">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[var(--muted)]">
              Project workspaces
            </p>
            {projects.length > 0 && (
              <span className="text-[10px] text-[var(--muted)]">
                {projects.length} active
              </span>
            )}
          </div>
          {projects.length === 0 ? (
            <p className="mt-2 px-3 text-xs leading-relaxed text-[var(--muted)]">
              No active projects yet. Create one from Projects.
            </p>
          ) : (
            <>
              <div className="mt-2.5 px-3">
                <label htmlFor="sidebar-project-selector" className="sr-only">
                  Switch project
                </label>
                <select
                  id="sidebar-project-selector"
                  value={activeProject?.id ?? ""}
                  onChange={(e) => {
                    if (e.target.value) {
                      router.push(`/dashboard/projects/${e.target.value}`);
                      setOpen(false);
                    }
                  }}
                  className="w-full rounded border border-[var(--border)] bg-[var(--bg-alt)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] focus:border-amber focus:outline-none focus:ring-1 focus:ring-amber"
                >
                  <option value="" disabled>
                    Select active project…
                  </option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name} ({PROJECT_ROLE_LABELS[project.role]})
                    </option>
                  ))}
                </select>
              </div>
              <ul className="mt-2 space-y-1">
                {projects.map((project) => {
                  const active = activeProject?.id === project.id;
                  return (
                    <li key={project.id}>
                      <Link
                        href={`/dashboard/projects/${project.id}`}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={`block rounded-md px-3 py-2 text-xs transition-colors ${
                          active
                            ? "bg-[#062A59]/10 text-[#062A59]"
                            : "text-[var(--muted)] hover:bg-[var(--bg-alt)] hover:text-[var(--text)]"
                        }`}
                      >
                        <span className="block truncate font-semibold">
                          {project.name}
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] text-[var(--muted)]">
                          {PROJECT_ROLE_LABELS[project.role]}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </nav>

      <div className="border-t border-white/10 px-4 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-light text-sm font-bold text-navy">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{userName}</p>
            <p className="truncate text-xs text-[var(--muted)]">{userEmail}</p>
            <p className="truncate text-xs text-white/50">
              {profileRole ? PROJECT_ROLE_LABELS[profileRole] : "Profile role not set"}
            </p>
          </div>
        </div>
        <div className="mt-4">
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="inline-flex items-center justify-center rounded-md border border-[var(--border)] px-3 py-2 text-xs font-semibold text-[var(--muted)] transition-colors hover:border-[#062A59] hover:text-[var(--text)] disabled:opacity-50"
          >
            <LogOut className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {signingOut ? "…" : "Sign out"}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-[var(--border)] bg-white px-4 py-3 text-[var(--text)] lg:hidden">
        <span className="heading-display text-lg tracking-wider text-[var(--text)]">UBUILD</span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="rounded p-2 text-[var(--text)] hover:bg-[var(--bg-alt)]"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-navy-deep/70"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute top-0 bottom-0 left-0 w-72 shadow-lift">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        {sidebarContent}
      </aside>
    </>
  );
}
