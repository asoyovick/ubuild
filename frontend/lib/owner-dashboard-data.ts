import {
  listBackendAudit,
  listBackendInvitations,
  listBackendMembers,
  type ProjectAccess,
} from "@/lib/backend-projects";
import type { ProjectRole } from "@/lib/projects/types";

/**
 * Shared loaders for the owner dashboard views.
 *
 * Everything here is derived from existing backend endpoints:
 * - members:        GET /api/projects/{id}/members
 * - invitations:    GET /api/projects/{id}/invitations
 * - activity:       GET /api/projects/{id}/audit (full history, no limit)
 * No endpoint is added or changed; per-project calls run in parallel.
 */

export interface TeamRow {
  key: string;
  projectId: string;
  projectName: string;
  userId?: string;
  personName: string;
  email: string;
  role: ProjectRole;
  status: string;
  createdAt: string;
  kind: "member" | "invitation";
}

export interface ActivityRow {
  id: string;
  projectId: string;
  projectName: string;
  userId: string;
  action: string;
  details: string;
  createdAt: string;
}

export interface DashboardCounts {
  activeProjects: number;
  teamMembers: number;
  pendingInvitations: number;
  recordedChanges: number;
}

export async function fetchTeamRows(
  projects: ProjectAccess[],
): Promise<TeamRow[]> {
  const perProject = await Promise.all(
    projects.map(async ({ project }) => {
      const [members, invitations] = await Promise.all([
        listBackendMembers(project.id),
        listBackendInvitations(project.id),
      ]);
      const memberRows: TeamRow[] = members.map((member) => ({
        key: `member-${member.id}`,
        projectId: project.id,
        projectName: project.name,
        userId: member.userId,
        personName: member.name,
        email: member.email,
        role: member.role,
        status: member.status,
        createdAt: member.joinedAt,
        kind: "member",
      }));
      const invitationRows: TeamRow[] = invitations.map((invitation) => ({
        key: `invitation-${invitation.id}`,
        projectId: project.id,
        projectName: project.name,
        personName: invitation.email,
        email: invitation.email,
        role: invitation.role,
        status: invitation.status,
        createdAt: invitation.createdAt,
        kind: "invitation",
      }));
      return [...memberRows, ...invitationRows];
    }),
  );
  return perProject.flat();
}

export async function fetchActivity(
  projects: ProjectAccess[],
): Promise<ActivityRow[]> {
  const perProject = await Promise.all(
    projects.map(async ({ project }) => {
      const entries = await listBackendAudit(project.id);
      return entries.map((entry) => ({
        ...entry,
        projectName: project.name,
      }));
    }),
  );
  return perProject
    .flat()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function fetchCounts(
  projects: ProjectAccess[],
): Promise<DashboardCounts> {
  const [teamRows, activity] = await Promise.all([
    fetchTeamRows(projects),
    fetchActivity(projects),
  ]);
  const activeMemberIds = new Set(
    teamRows
      .filter((row) => row.kind === "member" && row.status === "ACTIVE" && row.userId)
      .map((row) => row.userId),
  );
  const pendingInvitations = teamRows.filter(
    (row) => row.kind === "invitation" && row.status === "PENDING",
  ).length;
  return {
    activeProjects: projects.length,
    teamMembers: activeMemberIds.size,
    pendingInvitations,
    recordedChanges: activity.length,
  };
}

/** Pending invitations across every project (feeds the top bar bell). */
export async function countPendingInvitations(
  projects: ProjectAccess[],
): Promise<number> {
  const perProject = await Promise.all(
    projects.map(async ({ project }) => {
      const invitations = await listBackendInvitations(project.id);
      return invitations.filter(
        (invitation) => invitation.status === "PENDING",
      ).length;
    }),
  );
  return perProject.reduce((sum, count) => sum + count, 0);
}
