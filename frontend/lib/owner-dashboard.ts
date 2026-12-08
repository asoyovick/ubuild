import {
  FolderKanban,
  History,
  LayoutGrid,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

/**
 * The owner dashboard is a single page with URL-state views
 * (/owner/dashboard?view=team) instead of scroll-driven tabs.
 */
export const DASHBOARD_VIEWS = [
  "overview",
  "projects",
  "team",
  "activity",
  "settings",
] as const;

export type DashboardView = (typeof DASHBOARD_VIEWS)[number];

export const DEFAULT_VIEW: DashboardView = "overview";

export function parseView(value: string | string[] | undefined): DashboardView {
  const single = Array.isArray(value) ? value[0] : value;
  return DASHBOARD_VIEWS.includes(single as DashboardView)
    ? (single as DashboardView)
    : DEFAULT_VIEW;
}

export interface DockItem {
  view: DashboardView;
  label: string;
  icon: LucideIcon;
}

export const DOCK_ITEMS: DockItem[] = [
  { view: "overview", label: "Overview", icon: LayoutGrid },
  { view: "projects", label: "Projects", icon: FolderKanban },
  { view: "team", label: "Team & roles", icon: Users },
  { view: "activity", label: "Activity", icon: History },
  { view: "settings", label: "Settings", icon: Settings },
];

export function viewHref(view: DashboardView, query?: string): string {
  const q = query?.trim();
  const search = new URLSearchParams({ view: view });
  if (q) search.set("q", q);
  return `/owner/dashboard?${search.toString()}`;
}
