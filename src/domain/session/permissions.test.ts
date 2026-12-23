import { describe, expect, it } from "vitest";
// The generated types, as text: the only copy of the backend's enums here.
import generatedTypes from "@/api/types.ts?raw";
import { translations } from "@/lib/i18n";
import {
  makeMembership,
  makeUser,
  makeUserWithPermissions,
  USERS,
} from "@/tests/factories";
import {
  membershipPermissions,
  ORG_PERMISSIONS,
  orgPermissions,
  PERMISSION_GROUP_LABEL,
  permissionText,
  STAFF_DEFAULT_PERMISSIONS,
} from "./permissions";

/** The members of a generated string union, in the backend's enum order. */
function generatedUnion(name: string): string[] {
  const match = new RegExp(`\\b${name}:\\s*([^;]+);`).exec(generatedTypes);
  if (!match?.[1]) throw new Error(`${name} is not in src/api/types.ts`);
  return [...match[1].matchAll(/"([^"]+)"/g)].map((m) => m[1] ?? "");
}

const sorted = (set: ReadonlySet<string>) => [...set].sort();

/** A membership as a backend older than roles PR 3 sends it. */
function legacy(role: "ADMIN" | "STAFF") {
  const { org_id, org_name } = makeMembership();
  return { org_id, org_name, role };
}

describe("ORG_PERMISSIONS", () => {
  it("mirrors the backend's OrgPermission enum, in its order", () => {
    expect(ORG_PERMISSIONS).toEqual(generatedUnion("OrgPermission"));
  });

  it("names and describes every permission in both languages", () => {
    for (const permission of ORG_PERMISSIONS) {
      const { label, description } = permissionText(permission);
      for (const lang of [translations.en, translations.es]) {
        expect(lang[label]).not.toBe("");
        expect(lang[description]).not.toBe("");
      }
    }
  });

  it("has a heading for each group of the backend's OrgPermissionGroup enum", () => {
    expect(Object.keys(PERMISSION_GROUP_LABEL)).toEqual(
      generatedUnion("OrgPermissionGroup"),
    );
  });

  it("lists the fifteen permissions of the backend catalog once each", () => {
    expect(ORG_PERMISSIONS).toHaveLength(15);
    expect(new Set(ORG_PERMISSIONS).size).toBe(15);
  });

  it("gives STAFF check-in, guest edits and meetup import by default", () => {
    expect([...STAFF_DEFAULT_PERMISSIONS].sort()).toEqual([
      "door:checkin",
      "guests:edit",
      "meetups:import",
    ]);
  });
});

describe("membershipPermissions", () => {
  it("uses the permissions the backend sent", () => {
    const m = makeMembership({ permissions: ["payments:manage"] });
    expect(sorted(membershipPermissions(m))).toEqual(["payments:manage"]);
  });

  it("trusts an empty list rather than falling back", () => {
    const m = makeMembership({ role: "ADMIN", permissions: [] });
    expect(membershipPermissions(m).size).toBe(0);
  });

  it("gives a legacy ADMIN without permissions the whole catalog", () => {
    expect(sorted(membershipPermissions(legacy("ADMIN")))).toEqual(
      [...ORG_PERMISSIONS].sort(),
    );
  });

  it("gives a legacy STAFF without permissions the STAFF defaults", () => {
    expect(sorted(membershipPermissions(legacy("STAFF")))).toEqual([
      "door:checkin",
      "guests:edit",
      "meetups:import",
    ]);
  });
});

describe("orgPermissions", () => {
  it("gives a site admin every permission in any org", () => {
    expect(orgPermissions(USERS.siteAdmin, "any-org").size).toBe(15);
  });

  it("reads the membership of the org asked for", () => {
    const user = makeUser({
      org_memberships: [
        makeMembership(),
        makeMembership({ org_id: "org-2", role: "ADMIN" }),
      ],
    });
    expect(orgPermissions(user, "org-1").has("members:manage")).toBe(false);
    expect(orgPermissions(user, "org-2").has("members:manage")).toBe(true);
  });

  it("gives a custom role exactly its permissions", () => {
    const user = makeUserWithPermissions(["door:checkin", "payments:manage"]);
    expect(sorted(orgPermissions(user, "org-1"))).toEqual([
      "door:checkin",
      "payments:manage",
    ]);
  });

  it("gives nothing outside the viewer's orgs, or without a user", () => {
    expect(orgPermissions(USERS.orgAdmin, "org-2").size).toBe(0);
    expect(orgPermissions(USERS.orgAdmin, undefined).size).toBe(0);
    expect(orgPermissions(null, "org-1").size).toBe(0);
  });
});
