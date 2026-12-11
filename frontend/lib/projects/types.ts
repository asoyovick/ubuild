export type ProjectRole =
  | "OWNER"
  | "COORDINATOR"
  | "ARCHITECT"
  | "ENGINEER"
  | "QUANTITY_SURVEYOR"
  | "SITE_SUPERVISOR"
  | "CONTRACTOR"
  | "SUPPLIER";

export const PROJECT_ROLE_LABELS: Record<ProjectRole, string> = {
  OWNER: "Owner",
  COORDINATOR: "Coordinator",
  ARCHITECT: "Architect",
  ENGINEER: "Engineer",
  QUANTITY_SURVEYOR: "Quantity Surveyor",
  SITE_SUPERVISOR: "Site Supervisor",
  CONTRACTOR: "Contractor",
  SUPPLIER: "Supplier",
};

export type AccountType = "PROJECT_OWNER" | "PROFESSIONAL" | "STAFF";

export type ProfessionalCategory =
  | "ARCHITECT"
  | "ENGINEER"
  | "QUANTITY_SURVEYOR"
  | "CONTRACTOR"
  | "SITE_SUPERVISOR"
  | "INTERIOR_DESIGNER"
  | "ELECTRICIAN"
  | "PLUMBER"
  | "OTHER_PROFESSIONAL";

export const PROFESSIONAL_CATEGORIES: ProfessionalCategory[] = [
  "ARCHITECT",
  "ENGINEER",
  "QUANTITY_SURVEYOR",
  "CONTRACTOR",
  "SITE_SUPERVISOR",
  "INTERIOR_DESIGNER",
  "ELECTRICIAN",
  "PLUMBER",
  "OTHER_PROFESSIONAL",
];

export const PROFESSIONAL_CATEGORY_LABELS: Record<ProfessionalCategory, string> = {
  ARCHITECT: "Architect",
  ENGINEER: "Engineer",
  QUANTITY_SURVEYOR: "Quantity Surveyor",
  CONTRACTOR: "Contractor",
  SITE_SUPERVISOR: "Site Supervisor",
  INTERIOR_DESIGNER: "Interior Designer",
  ELECTRICIAN: "Electrician",
  PLUMBER: "Plumber",
  OTHER_PROFESSIONAL: "Other Construction Professional",
};

export type MembershipStatus = "ACTIVE" | "PENDING" | "REMOVED";

export interface Project {
  id: string;
  ownerId: string;
  name: string;
  location: string;
  type: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMembership {
  id: string;
  userId: string;
  projectId: string;
  role: ProjectRole;
  status: MembershipStatus;
  joinedAt: string;
  updatedAt: string;
}

export interface Invitation {
  id: string;
  projectId: string;
  invitedByUserId: string;
  email: string;
  role: ProjectRole;
  token: string;
  status: "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED";
  createdAt: string;
  expiresAt: string;
  acceptedAt?: string;
}

export interface PasswordReset {
  id: string;
  userId: string;
  token: string;
  expiresAt: string;
  usedAt?: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  projectId: string;
  userId: string;
  action: string;
  details: string;
  createdAt: string;
}

export const PROJECT_ROLES: ProjectRole[] = [
  "OWNER",
  "COORDINATOR",
  "ARCHITECT",
  "ENGINEER",
  "QUANTITY_SURVEYOR",
  "SITE_SUPERVISOR",
  "CONTRACTOR",
  "SUPPLIER",
];

export const ROLE_ALLOWED_TO_INVITE = [
  "OWNER",
  "COORDINATOR",
] as const;

export const OWNER_ONLY_ACTIONS = ["removeMember", "changeRole", "deleteProject"] as const;
