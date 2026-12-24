import type { components } from "@/api/types";
import type { TranslationKey } from "@/lib/i18n";

export type OrgPermission = components["schemas"]["OrgPermission"];
export type OrgPermissionGroup = components["schemas"]["OrgPermissionGroup"];
type User = components["schemas"]["UserPublic"];
type Membership = components["schemas"]["OrgMembershipPublic"];

// The generated types have the union only, so the values live here, each
// with its name and description in the roles settings. Which group a
// permission is in, what it requires and whether only Admin has it come from
// the backend (GET roles), never from here. `satisfies` makes a permission
// added in the backend fail the typecheck until it is listed.
const CATALOG = {
  "door:checkin": {
    label: "rolePermDoorCheckin",
    description: "rolePermDoorCheckinHint",
  },
  "guests:edit": {
    label: "rolePermGuestsEdit",
    description: "rolePermGuestsEditHint",
  },
  "meetups:import": {
    label: "rolePermMeetupsImport",
    description: "rolePermMeetupsImportHint",
  },
  "door:guest_type": {
    label: "rolePermDoorGuestType",
    description: "rolePermDoorGuestTypeHint",
  },
  "payments:manage": {
    label: "rolePermPaymentsManage",
    description: "rolePermPaymentsManageHint",
  },
  "meetups:manage": {
    label: "rolePermMeetupsManage",
    description: "rolePermMeetupsManageHint",
  },
  "guests:ban": {
    label: "rolePermGuestsBan",
    description: "rolePermGuestsBanHint",
  },
  "guests:merge": {
    label: "rolePermGuestsMerge",
    description: "rolePermGuestsMergeHint",
  },
  "guests:contact": {
    label: "rolePermGuestsContact",
    description: "rolePermGuestsContactHint",
  },
  "registrations:review": {
    label: "rolePermRegistrationsReview",
    description: "rolePermRegistrationsReviewHint",
  },
  "events:view_all": {
    label: "rolePermEventsViewAll",
    description: "rolePermEventsViewAllHint",
  },
  "stats:view": {
    label: "rolePermStatsView",
    description: "rolePermStatsViewHint",
  },
  "api_tokens:manage": {
    label: "rolePermApiTokensManage",
    description: "rolePermApiTokensManageHint",
  },
  "members:manage": {
    label: "rolePermMembersManage",
    description: "rolePermMembersManageHint",
  },
  "roles:manage": {
    label: "rolePermRolesManage",
    description: "rolePermRolesManageHint",
  },
} as const satisfies Record<
  OrgPermission,
  { label: TranslationKey; description: TranslationKey }
>;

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

/** A permission's name and one-line description in the roles settings. */
export function permissionText(permission: OrgPermission): {
  label: TranslationKey;
  description: TranslationKey;
} {
  return CATALOG[permission];
}

/** The heading of each group of the roles settings. */
export const PERMISSION_GROUP_LABEL = {
  door: "rolePermGroupDoor",
  guests: "rolePermGroupGuests",
  meetups: "rolePermGroupMeetups",
  registrations: "rolePermGroupRegistrations",
  audit: "rolePermGroupAudit",
  stats: "rolePermGroupStats",
  admin: "rolePermGroupAdmin",
} as const satisfies Record<OrgPermissionGroup, TranslationKey>;
