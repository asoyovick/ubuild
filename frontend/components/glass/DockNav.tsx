import Link from "next/link";
import { DOCK_ITEMS, viewHref, type DashboardView } from "@/lib/owner-dashboard";

/**
 * Pill navigation dock for the owner dashboard.
 *
 * Rendered as a single horizontally scrollable pill row here; a bottom-bar
 * variant for narrow screens is added separately.
 */
export function DockNav({ active }: { active: DashboardView }) {
  return (
    <nav
      aria-label="Dashboard views"
      className="sticky top-3 z-30 mt-5"
    >
      <ul className="glass-panel flex items-center gap-1 overflow-x-auto rounded-full px-2 py-1.5">
        {DOCK_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.view === active;
          return (
            <li key={item.view} className="shrink-0">
              <Link
                href={viewHref(item.view)}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                  isActive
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
  );
}
