// With only the system roles, each gate's permission must resolve for every
// viewer to what the old "is org admin" rule gave. This checks the table of
// gates against the resolver and the legacy fallback; that each component
// reads the permission named here is covered by its own component spec.
import { describe, expect, it } from "vitest";
import { ORG_ID, USERS, type Schema } from "@/tests/factories";
import { orgPermissions, type OrgPermission, type SessionUser } from ".";

/**
 * Every gate of spec 2.4 and the rule it had before: "admin" was
 * `useIsOrgAdmin` (site admin or ADMIN of the active org), "member" was no
 * gate at all.
 */
const GATES: [
  gate: string,
  permission: OrgPermission,
  before: "admin" | "member",
][] = [
  ["stats route and menu", "stats:view", "admin"],
  ["audit log route and menu", "events:view_all", "admin"],
  ["organizations route and menu, members section", "members:manage", "admin"],
  ["API tokens section", "api_tokens:manage", "admin"],
  [
    "payment toggle, finalize, weather refresh, location",
    "meetups:manage",
    "admin",
  ],
  ["sign-up requests: decide, notice, badges", "registrations:review", "admin"],
  ["guest type menu", "door:guest_type", "admin"],
  ["mark paid and undo payment", "payments:manage", "admin"],
  ["contact values and contact fields", "guests:contact", "admin"],
  ["merge guests", "guests:merge", "admin"],
  ["ban and unban", "guests:ban", "admin"],
  ["check-in, undo check-in, walk-in", "door:checkin", "member"],
  ["sync meetup, new meetup", "meetups:import", "member"],
  ["add, edit, link, unlink, refresh from Mazmo", "guests:edit", "member"],
];

const WAS_ADMIN = { staff: false, orgAdmin: true, siteAdmin: true } as const;

/** The same user as a backend older than roles PR 3 sends it. */
function legacy(user: Schema<"UserPublic">): SessionUser {
  return {
    role: user.role,
    org_memberships: user.org_memberships.map(({ org_id, role }) => ({
      org_id,
      role,
    })),
  };
}

describe("permission gates with system roles", () => {
  for (const role of ["staff", "orgAdmin", "siteAdmin"] as const) {
    for (const [source, user] of [
      ["permissions", USERS[role]],
      ["legacy role", legacy(USERS[role])],
    ] as const) {
      it(`show ${role} what they showed before (${source})`, () => {
        const can = orgPermissions(user, ORG_ID);
        const shown = GATES.map(([gate, permission]) => [
          gate,
          can.has(permission),
        ]);
        const before = GATES.map(([gate, , rule]) => [
          gate,
          rule === "member" || WAS_ADMIN[role],
        ]);
        expect(shown).toEqual(before);
      });
    }
  }
});
