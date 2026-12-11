import Link from "next/link";
import { Bell, Search } from "lucide-react";

/**
 * Pill-shaped glass top bar for the owner dashboard.
 *
 * The search field submits as a plain GET to the dashboard's Projects view
 * (`?view=projects&q=…`), so it works without any client JS or new endpoint.
 * The bell shows the real count of pending project invitations.
 */
export function TopBar({
  userName,
  pendingInvitations = 0,
  searchAction = "/owner/dashboard",
}: {
  userName: string;
  pendingInvitations?: number;
  searchAction?: string;
}) {
  const initials = userName
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="glass-panel flex flex-wrap items-center gap-3 rounded-full px-3 py-2 sm:px-4">
      <Link
        href="/owner/dashboard"
        className="flex shrink-0 items-center gap-2"
        aria-label="UBuild owner dashboard home"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-[#f5b700]">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
            <path
              d="M4 4h4v9a4 4 0 0 0 8 0V4"
              stroke="#041c3d"
              strokeWidth="3"
              strokeLinecap="square"
            />
            <path d="M4 20h16" stroke="#041c3d" strokeWidth="3" strokeLinecap="square" />
          </svg>
        </span>
        <span className="heading-display hidden text-lg tracking-wider text-[#f2f6fb] sm:inline">
          UBUILD
        </span>
      </Link>

      {/* TODO: no global search endpoint exists; this filters the loaded
          project list via the Projects view's `q` parameter. */}
      <form
        action={searchAction}
        method="get"
        className="relative order-3 flex w-full min-w-0 items-center gap-2 sm:order-none sm:w-auto sm:flex-1"
        role="search"
      >
        <input type="hidden" name="view" value="projects" />
        <span className="pointer-events-none absolute left-3 text-[#9fb3cc]" aria-hidden="true">
          <Search className="h-4 w-4" />
        </span>
        <input
          type="search"
          name="q"
          placeholder="Search your projects"
          aria-label="Search your projects"
          className="w-full rounded-full border border-[rgba(190,214,245,0.18)] bg-[#041c3d]/70 px-4 py-2 pl-9 text-sm text-[#f2f6fb] placeholder:text-[#9fb3cc]"
        />
      </form>

      <div className="ml-auto flex shrink-0 items-center gap-2.5">
        <Link
          href="/owner/dashboard?view=team"
          aria-label={
            pendingInvitations > 0
              ? `Notifications: ${pendingInvitations} pending invitation${pendingInvitations === 1 ? "" : "s"}`
              : "No pending invitations"
          }
          className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[rgba(190,214,245,0.24)] text-[#9fb3cc] transition-colors hover:bg-white/5 hover:text-[#f2f6fb]"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {pendingInvitations > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f5b700] px-1 text-[10px] font-bold text-[#041c3d]">
              {pendingInvitations > 9 ? "9+" : pendingInvitations}
            </span>
          )}
        </Link>
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[rgba(245,183,0,0.5)] bg-[#062a59] text-sm font-bold text-[#f5b700]">
          {initials}
        </span>
        <span className="hidden text-sm font-semibold text-[#f2f6fb] sm:inline">
          {userName}
        </span>
      </div>
    </div>
  );
}
