import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, it, expect, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { components } from "@/api/types";
import { LanguageProvider } from "@/lib/i18n";
import {
  makeMembership,
  makeOrg,
  makeUser,
  makeUserWithPermissions,
} from "@/tests/factories";
import { OrgProvider, useCan, useOrg } from "./OrgContext";

type User = components["schemas"]["UserPublic"];

let mockUser: User = makeUser();

vi.mock("@/api/client", () => ({
  api: {
    GET: () =>
      Promise.resolve({
        data: {
          total: 2,
          organizations: [
            makeOrg(),
            makeOrg({ id: "org-2", name: "Club Norte", slug: "club-norte" }),
          ],
        },
      }),
  },
}));
vi.mock("./AuthContext", () => ({
  useAuth: () => ({ user: mockUser }),
}));

function renderInProvider<T>(hook: () => T) {
  return renderHook(hook, {
    wrapper: ({ children }) => (
      <LanguageProvider>
        <QueryClientProvider client={new QueryClient()}>
          <OrgProvider>{children}</OrgProvider>
        </QueryClientProvider>
      </LanguageProvider>
    ),
  });
}

function can(
  user: User,
  permission: Parameters<typeof useCan>[0],
  orgId?: string,
) {
  mockUser = user;
  return renderInProvider(() => useCan(permission, orgId)).result.current;
}

beforeEach(() => localStorage.clear());

describe("useCan", () => {
  it("lets an admin of the active org manage members", () => {
    const user = makeUser({
      org_memberships: [makeMembership({ role: "ADMIN" })],
    });
    expect(can(user, "members:manage")).toBe(true);
  });

  it("gives staff of the active org check-in but not members", () => {
    const user = makeUser({
      org_memberships: [makeMembership({ role: "STAFF" })],
    });
    expect(can(user, "door:checkin")).toBe(true);
    expect(can(user, "members:manage")).toBe(false);
  });

  it("follows a custom role's permissions", () => {
    const user = makeUserWithPermissions(["payments:manage"]);
    expect(can(user, "payments:manage")).toBe(true);
    expect(can(user, "door:checkin")).toBe(false);
  });

  it("lets a site admin do anything", () => {
    const user = makeUser({
      role: { id: 2, name: "SITE_ADMIN" },
      org_memberships: [],
    });
    expect(can(user, "roles:manage")).toBe(true);
  });

  it("reads another org than the active one when given its id", () => {
    localStorage.setItem("active_org_id", "org-1");
    const user = makeUser({
      org_memberships: [
        makeMembership({ role: "ADMIN" }),
        makeMembership({ org_id: "org-2", org_name: "Club Norte" }),
      ],
    });
    expect(can(user, "members:manage")).toBe(true);
    expect(can(user, "members:manage", "org-2")).toBe(false);
  });
});

describe("useOrg", () => {
  it("restores the stored organization among the memberships", () => {
    localStorage.setItem("active_org_id", "org-2");
    mockUser = makeUser({
      org_memberships: [
        makeMembership(),
        makeMembership({ org_id: "org-2", org_name: "Club Norte" }),
      ],
    });
    const { result } = renderInProvider(() => useOrg());
    expect(result.current.activeOrg?.org_name).toBe("Club Norte");
  });

  it("falls back to the first organization and stores it", () => {
    localStorage.setItem("active_org_id", "org-deleted");
    mockUser = makeUser();
    const { result } = renderInProvider(() => useOrg());
    expect(result.current.activeOrg?.org_id).toBe("org-1");
    expect(localStorage.getItem("active_org_id")).toBe("org-1");
  });

  it("lists every organization for a site admin, as admin", async () => {
    mockUser = makeUser({
      role: { id: 2, name: "SITE_ADMIN" },
      org_memberships: [],
    });
    const { result } = renderInProvider(() => useOrg());
    await waitFor(() => expect(result.current.orgs).toHaveLength(2));
    expect(result.current.orgs.map((o) => o.org_id)).toEqual([
      "org-1",
      "org-2",
    ]);
  });
});

describe("useCan outside the provider", () => {
  it("throws like useOrg", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useCan("door:checkin"))).toThrow(
      "useOrg must be used within <OrgProvider>",
    );
  });
});
