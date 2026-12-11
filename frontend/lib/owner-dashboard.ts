import {
  FolderKanban,
  History,
  LayoutGrid,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { ProjectRole } from "@/lib/projects/types";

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

/** Chip/segment colors per project role (decorative; labels carry meaning). */
export const ROLE_COLORS: Record<ProjectRole, string> = {
  OWNER: "#F5B700",
  COORDINATOR: "#5B9BD5",
  ARCHITECT: "#7DD3A0",
  ENGINEER: "#C084FC",
  QUANTITY_SURVEYOR: "#F0958C",
  SITE_SUPERVISOR: "#5FC9D8",
  CONTRACTOR: "#F5A623",
  SUPPLIER: "#9DB4C8",
};

/** "project_created" -> "Project Created" */
export function formatActionLabel(action: string): string {
  return action
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { dateStyle: "medium" });
}
