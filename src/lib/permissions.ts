import { createAccessControl } from "better-auth/plugins/access";
import {
  adminAc,
  defaultStatements,
  userAc,
} from "better-auth/plugins/admin/access";

export const ROLES = {
  superAdmin: "super_admin",
  staff: "staff",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<Role, string> = {
  [ROLES.superAdmin]: "Super admin",
  [ROLES.staff]: "Staff",
};

export const ac = createAccessControl(defaultStatements);

export const roles = {
  [ROLES.superAdmin]: ac.newRole(adminAc.statements),
  [ROLES.staff]: ac.newRole(userAc.statements),
};
