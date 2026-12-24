import { describe, expect, it } from "vitest";
import { makePermissionCatalog } from "@/tests/factories";
import type { OrgPermission } from "@/domain/session";
import {
  groupCatalog,
  inCatalogOrder,
  samePermissions,
  setPermission,
} from "./rolePermissions";

const catalog = makePermissionCatalog();
const set = (...keys: OrgPermission[]) => new Set<OrgPermission>(keys);

describe("setPermission", () => {
  it("turns on one permission and nothing else when it needs nothing", () => {
    const { next, changed } = setPermission(
      set("door:checkin"),
      "stats:view",
      true,
      catalog,
    );
    expect([...next].sort()).toEqual(["door:checkin", "stats:view"]);
    expect(changed).toEqual([]);
  });

  it("turns on what a permission needs, and says so", () => {
    const { next, changed } = setPermission(
      set(),
      "registrations:review",
      true,
      catalog,
    );
    expect([...next].sort()).toEqual([
      "guests:contact",
      "registrations:review",
    ]);
    expect(changed).toEqual(["guests:contact"]);
  });

  it("does not report a needed permission that was already on", () => {
    const { changed } = setPermission(
      set("payments:manage"),
      "door:guest_type",
      true,
      catalog,
    );
    expect(changed).toEqual([]);
  });

  it("turns off every permission that needs the one turned off", () => {
    const { next, changed } = setPermission(
      set(
        "guests:contact",
        "guests:merge",
        "registrations:review",
        "stats:view",
      ),
      "guests:contact",
      false,
      catalog,
    );
    expect([...next]).toEqual(["stats:view"]);
    expect(changed).toEqual(["guests:merge", "registrations:review"]);
  });

  it("follows requirements more than one step away", () => {
    const chain = [
      {
        key: "stats:view",
        group: "stats",
        reserved_for_admin: false,
        requires: [],
      },
      {
        key: "events:view_all",
        group: "audit",
        reserved_for_admin: false,
        requires: ["stats:view"],
      },
      {
        key: "guests:ban",
        group: "guests",
        reserved_for_admin: false,
        requires: ["events:view_all"],
      },
    ] satisfies typeof catalog;
    expect(setPermission(set(), "guests:ban", true, chain).changed).toEqual([
      "stats:view",
      "events:view_all",
    ]);
    expect([
      ...setPermission(
        set("stats:view", "events:view_all", "guests:ban"),
        "stats:view",
        false,
        chain,
      ).next,
    ]).toEqual([]);
  });

  it("leaves the set it was given unchanged", () => {
    const current = set("guests:contact");
    setPermission(current, "guests:contact", false, catalog);
    expect([...current]).toEqual(["guests:contact"]);
  });
});

describe("groupCatalog", () => {
  it("keeps the backend's order of groups and of permissions", () => {
    const groups = groupCatalog(catalog);
    expect(groups.map((g) => g.group)).toEqual([
      "door",
      "guests",
      "meetups",
      "registrations",
      "audit",
      "stats",
      "admin",
    ]);
    expect(groups[0]?.permissions.map((p) => p.key)).toEqual([
      "door:checkin",
      "door:guest_type",
      "payments:manage",
    ]);
  });
});

describe("inCatalogOrder", () => {
  it("lists the permissions in the catalog's order", () => {
    expect(
      inCatalogOrder(set("stats:view", "door:checkin", "guests:ban"), catalog),
    ).toEqual(["door:checkin", "guests:ban", "stats:view"]);
  });
});

describe("samePermissions", () => {
  it("ignores order and tells apart different sets", () => {
    expect(
      samePermissions(set("door:checkin", "stats:view"), [
        "stats:view",
        "door:checkin",
      ]),
    ).toBe(true);
    expect(samePermissions(set("door:checkin"), ["stats:view"])).toBe(false);
    expect(samePermissions(set("door:checkin"), [])).toBe(false);
  });
});
