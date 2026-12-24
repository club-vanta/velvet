import { describe, expect, it } from "vitest";
import { makeApiTokenCatalog } from "@/tests/factories";
import type { ApiTokenPermission } from "./apiTokens";
import {
  canGrant,
  effectivePermissions,
  impliedBy,
  levelOf,
  levelsOf,
  normalizePermissions,
  setCreate,
  setLevel,
} from "./tokenGrid";

const catalog = makeApiTokenCatalog().permissions;
const set = (...keys: ApiTokenPermission[]) => new Set(keys);

describe("levelOf and levelsOf", () => {
  it("reads the level of a resource from its stored key", () => {
    const selected = set("guests:edit", "meetups:read");
    expect(levelOf(selected, "guests", catalog)).toBe("edit");
    expect(levelOf(selected, "meetups", catalog)).toBe("read");
    expect(levelOf(selected, "bans", catalog)).toBe("none");
  });

  it("knows which levels each resource has", () => {
    expect(Object.keys(levelsOf("payments", catalog))).toEqual(["edit"]);
    expect(Object.keys(levelsOf("stats", catalog))).toEqual(["read"]);
    expect(Object.keys(levelsOf("registrations", catalog))).toEqual([
      "read",
      "edit",
      "create",
    ]);
  });
});

describe("setLevel", () => {
  it("replaces the resource's key", () => {
    const { next, on, off } = setLevel(
      set("guests:read"),
      "guests",
      "edit",
      catalog,
    );
    expect([...next]).toEqual(["guests:edit"]);
    expect(on).toEqual([]);
    expect(off).toEqual([]);
  });

  it("turns on what a key requires, transitively", () => {
    const { next, on } = setLevel(set(), "registrations", "edit", catalog);
    expect(normalizeOrder(next)).toEqual([
      "guests:edit",
      "contact:edit",
      "registrations:edit",
    ]);
    expect(on).toEqual(["guests:edit", "contact:edit"]);
  });

  it("raises a required resource that has a lower level", () => {
    const { next, on } = setLevel(
      set("guests:read"),
      "contact",
      "edit",
      catalog,
    );
    expect(normalizeOrder(next)).toEqual(["guests:edit", "contact:edit"]);
    expect(on).toEqual(["guests:edit"]);
  });

  it("counts a requirement met by an implied read", () => {
    const { next, on } = setLevel(
      set("rsvps:edit"),
      "payments",
      "edit",
      catalog,
    );
    expect(normalizeOrder(next)).toEqual(["rsvps:edit", "payments:edit"]);
    expect(on).toEqual([]);
  });

  it("turns off whatever needs a key it removes, transitively", () => {
    const { next, off } = setLevel(
      set("guests:edit", "contact:edit", "merges:edit", "registrations:edit"),
      "guests",
      "read",
      catalog,
    );
    expect(normalizeOrder(next)).toEqual(["guests:read"]);
    expect(off).toEqual(["merges:edit", "contact:edit", "registrations:edit"]);
  });

  it("never leaves a read behind for a dependent it turns off", () => {
    const { next } = setLevel(
      set("guests:edit", "contact:edit"),
      "guests",
      "none",
      catalog,
    );
    expect([...next]).toEqual([]);
  });

  it("turns off a dependent when its requirement drops to a lower level", () => {
    const { next, off } = setLevel(
      set("rsvps:edit", "payments:edit"),
      "rsvps",
      "none",
      catalog,
    );
    expect([...next]).toEqual([]);
    expect(off).toEqual(["payments:edit"]);
  });

  it("keeps a dependent whose requirement still holds at a lower level", () => {
    const { next, off } = setLevel(
      set("rsvps:edit", "payments:edit"),
      "rsvps",
      "read",
      catalog,
    );
    expect(normalizeOrder(next)).toEqual(["rsvps:read", "payments:edit"]);
    expect(off).toEqual([]);
  });

  it("turns off the exclusive create key when anything else turns on", () => {
    const result = setLevel(
      set("registrations:create"),
      "meetups",
      "read",
      catalog,
    );
    expect([...result.next]).toEqual(["meetups:read"]);
    expect(result.off).toEqual(["registrations:create"]);
    expect(result.exclusive).toBe(true);
  });
});

describe("setCreate", () => {
  it("turning it on leaves it alone", () => {
    const result = setCreate(
      set("meetups:read", "registrations:read"),
      true,
      catalog,
    );
    expect([...result.next]).toEqual(["registrations:create"]);
    expect(result.off).toEqual(["meetups:read", "registrations:read"]);
    expect(result.exclusive).toBe(true);
  });

  it("turning it off empties the selection", () => {
    const result = setCreate(set("registrations:create"), false, catalog);
    expect([...result.next]).toEqual([]);
    expect(result.exclusive).toBe(false);
  });
});

describe("effective permissions", () => {
  it("adds each edit's read, in catalog order", () => {
    expect(
      effectivePermissions(set("contact:edit", "guests:edit"), catalog),
    ).toEqual(["guests:read", "guests:edit", "contact:read", "contact:edit"]);
  });

  it("says which stored key implies a read", () => {
    const selected = set("guests:edit");
    expect(impliedBy("guests:read", selected, catalog)).toBe("guests:edit");
    expect(impliedBy("guests:edit", selected, catalog)).toBeNull();
  });

  it("normalizes a list: an edit drops its read", () => {
    expect(
      normalizePermissions(
        ["guests:read", "guests:edit", "meetups:read"],
        catalog,
      ),
    ).toEqual(["meetups:read", "guests:edit"]);
  });
});

function normalizeOrder(keys: ReadonlySet<ApiTokenPermission>) {
  return catalog.map((p) => p.key).filter((k) => keys.has(k));
}

describe("canGrant", () => {
  it("refuses a key that requires one the caller may not give", () => {
    const capped = makeApiTokenCatalog({
      notGrantable: ["contact:edit"],
    }).permissions;
    expect(canGrant("contact:edit", capped)).toBe(false);
    expect(canGrant("registrations:edit", capped)).toBe(false);
    expect(canGrant("merges:edit", capped)).toBe(false);
    expect(canGrant("guests:edit", capped)).toBe(true);
    expect(canGrant("registrations:edit", catalog)).toBe(true);
  });
});

describe("setLevel with a requirement the grid cannot place", () => {
  it("drops the key instead of looping", () => {
    const odd = catalog.map((p) =>
      p.key === "sync:edit"
        ? { ...p, requires: ["registrations:create" as const] }
        : p,
    );
    const { next } = setLevel(set(), "sync", "edit", odd);
    expect([...next]).toEqual([]);
  });
});
