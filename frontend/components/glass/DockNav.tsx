import Link from "next/link";
import { DOCK_ITEMS, viewHref, type DashboardView } from "@/lib/owner-dashboard";

function isActive(view: DashboardView, active: DashboardView) {
  return view === active;
}

/**
 * Navigation dock for the owner dashboard: a sticky pill row on desktop
 * that collapses to a fixed bottom bar (icon + label) on narrow screens.
 * One nav is display:none'd at each breakpoint, so screen readers only
 * ever see a single labelled navigation.
 */
export function DockNav({ active }: { active?: DashboardView }) {
  return (
    <>
      <nav aria-label="Dashboard views" className="sticky top-3 z-30 mt-5 hidden lg:block">
        <ul className="glass-panel flex items-center gap-1 overflow-x-auto rounded-full px-2 py-1.5">
          {DOCK_ITEMS.map((item) => {
            const Icon = item.icon;
            const activeState = active !== undefined && isActive(item.view, active);
            return (
              <li key={item.view} className="shrink-0">
                <Link
                  href={viewHref(item.view)}
                  aria-current={activeState ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                    activeState
                      ? "bg-[#f5b700] text-[#041c3d]"
                      : "text-[#9fb3cc] hover:bg-white/5 hover:text-[#f2f6fb]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav
        aria-label="Dashboard views"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[rgba(190,214,245,0.18)] bg-[rgba(4,28,61,0.94)] backdrop-blur-lg lg:hidden"
      >
        <ul className="mx-auto flex max-w-lg items-stretch justify-between px-1 py-1">
          {DOCK_ITEMS.map((item) => {
            const Icon = item.icon;
            const activeState = active !== undefined && isActive(item.view, active);
            return (
              <li key={item.view} className="min-w-0 flex-1">
                <Link
                  href={viewHref(item.view)}
                  aria-current={activeState ? "page" : undefined}
                  aria-label={item.label}
                  className={`flex items-center justify-center rounded-lg px-2 py-2.5 transition-colors ${
                    activeState
                      ? "bg-[#f5b700] text-[#041c3d]"
                      : "text-[#9fb3cc] hover:text-[#f2f6fb]"
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span className="sr-only">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
