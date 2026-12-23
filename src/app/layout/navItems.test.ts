import { describe, expect, it } from "vitest";
import { orgPermissions, type SessionUser } from "@/domain/session";
import type { Schema } from "@/tests/factories";
import { makeUserWithPermissions, ORG_ID, USERS } from "@/tests/factories";
import { canAccess, type Viewer } from "../access";
import { visibleNavItems } from "./navItems";

function viewerOf(user: SessionUser): Viewer {
  return {
    isSiteAdmin: user.role.name === "SITE_ADMIN",
    permissions: orgPermissions(user, ORG_ID),
  };
}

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

const ids = (user: SessionUser) =>
  visibleNavItems(viewerOf(user)).map((item) => item.id);

// The menus before roles PR 4, when an "orgAdmin" level decided them.
const BEFORE = {
  staff: ["dashboard", "meetups", "guests"],
  orgAdmin: [
    "dashboard",
    "meetups",
    "guests",
    "stats",
    "events",
    "organizations",
  ],
  siteAdmin: [
    "dashboard",
    "meetups",
    "guests",
    "stats",
    "staff",
    "events",
    "organizations",
  ],
};

describe("visibleNavItems", () => {
  for (const role of ["staff", "orgAdmin", "siteAdmin"] as const) {
    it(`shows ${role} the same menu as before roles`, () => {
      expect(ids(USERS[role])).toEqual(BEFORE[role]);
    });

    it(`shows ${role} the same menu from a backend without permissions`, () => {
      expect(ids(legacy(USERS[role]))).toEqual(BEFORE[role]);
    });
  }

  it("shows a custom role the pages its permissions open", () => {
    const user = makeUserWithPermissions(["stats:view"]);
    expect(ids(user)).toEqual(["dashboard", "meetups", "guests", "stats"]);
  });
});

describe("canAccess", () => {
  it("lets everyone open pages for everyone", () => {
    expect(canAccess("everyone", viewerOf(makeUserWithPermissions([])))).toBe(
      true,
    );
  });

  it("keeps site-admin pages from org admins", () => {
    expect(canAccess("siteAdmin", viewerOf(USERS.orgAdmin))).toBe(false);
  });

  it("opens a permission's page only with that permission", () => {
    const access = { permission: "events:view_all" } as const;
    expect(canAccess(access, viewerOf(USERS.orgAdmin))).toBe(true);
    expect(canAccess(access, viewerOf(USERS.staff))).toBe(false);
  });
});
