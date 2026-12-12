// An org's API tokens. Type-only imports keep this file importable from
// Cypress specs, which do not resolve the "@/" alias.
import type { Schema } from "./schemas";
import { USERS } from "./session";

/** An active token for the site's sign-up form, never used and not expiring. */
export function makeApiToken(
  overrides: Partial<Schema<"ApiToken">> = {},
): Schema<"ApiToken"> {
  return {
    id: "tok-1",
    name: "Sitio club-vanta.com",
    permissions: ["registrations:create"],
    status: "active",
    expires_at: null,
    created_at: "2026-12-01T15:00:00Z",
    created_by_id: USERS.orgAdmin.id,
    last_used_at: null,
    prev_expires_at: null,
    ...overrides,
  };
}

/** A token as create and roll return it: the only time its secret is sent. */
export function makeApiTokenCreated(
  overrides: Partial<Schema<"ApiTokenCreated">> = {},
): Schema<"ApiTokenCreated"> {
  return { ...makeApiToken(), secret: "vnt_" + "a".repeat(46), ...overrides };
}
