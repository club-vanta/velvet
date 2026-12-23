import type { components } from "@/api/types";

export type OrgPermission = components["schemas"]["OrgPermission"];
type User = components["schemas"]["UserPublic"];
type Membership = components["schemas"]["OrgMembershipPublic"];

// The generated types have the union only, so the values live here.
// `satisfies` makes a permission added in the backend fail the typecheck
// until it is listed.
const CATALOG = {
  "door:checkin": true,
  "guests:edit": true,
  "meetups:import": true,
  "door:guest_type": true,
  "payments:manage": true,
  "meetups:manage": true,
  "guests:ban": true,
  "guests:merge": true,
  "guests:contact": true,
  "registrations:review": true,
  "events:view_all": true,
  "stats:view": true,
  "api_tokens:manage": true,
  "members:manage": true,
  "roles:manage": true,
} satisfies Record<OrgPermission, true>;

/**
 * A membership as any backend sends it: `permissions` is missing from one
 * older than roles PR 3.
 */
export type SessionMembership = Pick<Membership, "org_id" | "role"> & {
  permissions?: readonly OrgPermission[];
};

/** The parts of the signed-in user that decide permissions. */
export type SessionUser = Pick<User, "role"> & {
  org_memberships: readonly SessionMembership[];
};

/** Every org permission, in the backend's catalog order. */
// Object.keys widens to string[]; `satisfies` above makes the keys exactly
// OrgPermission.
export const ORG_PERMISSIONS = Object.keys(CATALOG) as OrgPermission[];

/** What the system STAFF role has unless an admin changes it. */
export const STAFF_DEFAULT_PERMISSIONS: readonly OrgPermission[] = [
  "door:checkin",
  "guests:edit",
  "meetups:import",
];

/**
 * A membership's permissions. A backend older than roles PR 3 (during a
 * rollback) sends no `permissions`: then the legacy `role` decides, ADMIN
 * being the whole catalog and anything else the STAFF defaults.
 */
export function membershipPermissions(
  membership: Pick<SessionMembership, "role" | "permissions">,
): ReadonlySet<OrgPermission> {
  if (membership.permissions) return new Set(membership.permissions);
  return new Set(
    membership.role === "ADMIN" ? ORG_PERMISSIONS : STAFF_DEFAULT_PERMISSIONS,
  );
}

/**
 * What `user` may do in `orgId`: everything for a site admin, their role's
 * permissions for a member, nothing for anyone else.
 */
export function orgPermissions(
  user: SessionUser | null,
  orgId: string | undefined,
): ReadonlySet<OrgPermission> {
  if (user?.role.name === "SITE_ADMIN") return new Set(ORG_PERMISSIONS);
  const membership = user?.org_memberships.find((m) => m.org_id === orgId);
  return membership ? membershipPermissions(membership) : new Set();
}
