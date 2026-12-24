// Stubs for the organization pages (/organizations, /organizations/:orgId).
import {
  ORG_ID,
  USERS,
  makeApiTokenCatalog,
  makeOrg,
  makeOrgMember,
  makeOrgRoleList,
  makeUserSearchResult,
} from "../../../src/tests/factories";
import type { Schema } from "../../../src/tests/factories";

type Org = Schema<"OrgPublic">;
type Member = Schema<"OrgMemberPublic">;

export const VANTA = makeOrg();
export const NOCTURNA = makeOrg({
  id: "org-2",
  name: "Nocturna",
  slug: "nocturna",
  created_at: "2026-05-01T20:00:00Z",
});

/** The org's admin (the orgAdmin user), a door staffer and another admin. */
export const MEMBERS: Member[] = [
  makeOrgMember({
    user_id: USERS.orgAdmin.id,
    username: "owner",
    role: "ADMIN",
  }),
  makeOrgMember({ user_id: 10, username: "luz", role: "STAFF" }),
  makeOrgMember({ user_id: 11, username: "mar", role: "ADMIN" }),
];

export const SEARCH_RESULTS = [
  makeUserSearchResult({ id: 20, username: "sol" }),
  makeUserSearchResult({ id: 21, username: "soledad" }),
];

/** Site admins: every org (`@getOrgs`, also read by the org switcher). */
export function stubAllOrganizations(
  organizations: Org[] = [VANTA, NOCTURNA],
  { delay }: { delay?: number } = {},
): void {
  cy.stubApi("GET", "/organizations/", {
    body: { total: organizations.length, organizations },
    delay,
  }).as("getOrgs");
}

/** One org by id (`@getOrg`): the detail page, and each member org. */
export function stubOrganization(org: Org = VANTA): void {
  cy.stubApi("GET", "/organizations/{org_id}", {
    body: org,
    params: { org_id: org.id },
  }).as("getOrg");
}

export function stubMembers(
  members: Member[] = MEMBERS,
  { orgId = ORG_ID, delay }: { orgId?: string; delay?: number } = {},
): void {
  cy.stubApi("GET", "/organizations/{org_id}/members", {
    body: { total: members.length, members },
    params: { org_id: orgId },
    delay,
  }).as("getMembers");
}

/** What the token forms offer (`@getApiTokenCatalog`), asked when one opens. */
export function stubApiTokenCatalog({ orgId = ORG_ID } = {}): void {
  cy.stubApi("GET", "/organizations/{org_id}/api-tokens/catalog", {
    body: makeApiTokenCatalog(),
    params: { org_id: orgId },
  }).as("getApiTokenCatalog");
}

/** The org's API tokens (`@getApiTokens`), never with their secrets. */
export function stubApiTokens(
  tokens: Schema<"ApiToken">[] = [],
  { orgId = ORG_ID, delay }: { orgId?: string; delay?: number } = {},
): void {
  cy.stubApi("GET", "/organizations/{org_id}/api-tokens", {
    body: tokens,
    params: { org_id: orgId },
    delay,
  }).as("getApiTokens");
}

/** The org's roles and the permission catalog (`@getRoles`). */
export function stubOrgRoles(
  list: Schema<"OrgRoleListResponse"> = makeOrgRoleList(),
  { orgId = ORG_ID, delay }: { orgId?: string; delay?: number } = {},
): void {
  cy.stubApi("GET", "/organizations/{org_id}/roles", {
    body: list,
    params: { org_id: orgId },
    delay,
  }).as("getRoles");
}

/** The detail page of `org`: the org, its members, roles and tokens. */
export function stubOrganizationDetail(
  org: Org = VANTA,
  members: Member[] = MEMBERS,
): void {
  stubOrganization(org);
  stubMembers(members, { orgId: org.id });
  stubOrgRoles(undefined, { orgId: org.id });
  stubApiTokens([], { orgId: org.id });
}

/** The add-member search (`@searchUsers`), whatever was typed. */
export function stubUserSearch(
  results: Schema<"UserSearchResult">[] = SEARCH_RESULTS,
): void {
  cy.stubApi("GET", "/users/", { body: results }).as("searchUsers");
}
