// Org roles factories: the permission catalog and the roles of an org.
// Type-only imports keep this file importable from Cypress specs, which do not
// resolve the "@/" alias.
import {
  ORG_PERMISSIONS,
  STAFF_DEFAULT_PERMISSIONS,
} from "../../domain/session/permissions";
import type { Schema } from "./schemas";

type PermissionInfo = Schema<"OrgPermissionInfo">;
type Role = Schema<"OrgRolePublic">;

const info = (
  key: PermissionInfo["key"],
  group: PermissionInfo["group"],
  extra: Partial<PermissionInfo> = {},
): PermissionInfo => ({
  key,
  group,
  reserved_for_admin: false,
  requires: [],
  ...extra,
});

/** The catalog as the backend sends it today, in its order. */
export function makePermissionCatalog(): PermissionInfo[] {
  return [
    info("door:checkin", "door"),
    info("guests:edit", "guests"),
    info("meetups:import", "meetups"),
    info("door:guest_type", "door", { requires: ["payments:manage"] }),
    info("payments:manage", "door"),
    info("meetups:manage", "meetups"),
    info("guests:ban", "guests"),
    info("guests:merge", "guests", { requires: ["guests:contact"] }),
    info("guests:contact", "guests"),
    info("registrations:review", "registrations", {
      requires: ["guests:contact"],
    }),
    info("events:view_all", "audit"),
    info("stats:view", "stats"),
    info("api_tokens:manage", "admin", { reserved_for_admin: true }),
    info("members:manage", "admin", { reserved_for_admin: true }),
    info("roles:manage", "admin", { reserved_for_admin: true }),
  ];
}

/** A custom role: no members and no permissions unless given. */
export function makeOrgRole(overrides: Partial<Role> = {}): Role {
  return {
    id: "role-custom",
    name: "Caja",
    system_key: null,
    permissions: [],
    member_count: 0,
    editable: true,
    deletable: true,
    ...overrides,
  };
}

/** The system ADMIN role: every permission, locked. */
export function makeAdminRole(overrides: Partial<Role> = {}): Role {
  return makeOrgRole({
    id: "role-admin",
    name: "Admin",
    system_key: "ADMIN",
    permissions: [...ORG_PERMISSIONS],
    member_count: 1,
    editable: false,
    deletable: false,
    ...overrides,
  });
}

/** The system STAFF role with its default permissions. */
export function makeStaffRole(overrides: Partial<Role> = {}): Role {
  return makeOrgRole({
    id: "role-staff",
    name: "Staff",
    system_key: "STAFF",
    permissions: [...STAFF_DEFAULT_PERMISSIONS],
    member_count: 2,
    editable: true,
    deletable: false,
    ...overrides,
  });
}

/** GET /organizations/{org_id}/roles: the catalog and the roles given. */
export function makeOrgRoleList(
  roles: Role[] = [makeAdminRole(), makeStaffRole()],
): Schema<"OrgRoleListResponse"> {
  return { permissions: makePermissionCatalog(), roles };
}
