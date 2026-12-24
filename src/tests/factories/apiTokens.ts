// An org's API tokens. Type-only imports keep this file importable from
// Cypress specs, which do not resolve the "@/" alias.
import type { Schema } from "./schemas";
import { USERS } from "./session";

type Permission = Schema<"ApiTokenPermission">;
type PermissionInfo = Schema<"ApiTokenPermissionInfo">;

/** An active token for the site's sign-up form, never used and not expiring. */
export function makeApiToken(
  overrides: Partial<Schema<"ApiToken">> = {},
): Schema<"ApiToken"> {
  return {
    id: "tok-1",
    name: "Sitio club-vanta.com",
    permissions: ["registrations:create"],
    status: "active",
    not_before: null,
    expires_at: null,
    ip_filter: { in: [], not_in: [] },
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

// The backend's catalog as GET .../api-tokens/catalog answered it (spec 4.2).
// Test data only: the app always reads the catalog from the API.
const CATALOG: [
  Permission,
  PermissionInfo["level"],
  Permission[],
  Permission[],
][] = [
  ["organization:read", "read", [], []],
  ["meetups:read", "read", [], []],
  ["meetups:edit", "edit", ["meetups:read"], []],
  ["rsvps:read", "read", [], []],
  ["rsvps:edit", "edit", ["rsvps:read"], []],
  ["payments:edit", "edit", [], ["rsvps:read"]],
  ["guests:read", "read", [], []],
  ["guests:edit", "edit", ["guests:read"], []],
  ["merges:edit", "edit", [], ["guests:edit", "contact:edit"]],
  ["contact:read", "read", [], []],
  ["contact:edit", "edit", ["contact:read"], ["guests:edit"]],
  ["bans:read", "read", [], []],
  ["bans:edit", "edit", ["bans:read"], []],
  ["registrations:read", "read", [], []],
  ["registrations:edit", "edit", ["registrations:read"], ["contact:edit"]],
  ["registrations:create", "create", [], []],
  ["events:read", "read", [], []],
  ["stats:read", "read", [], []],
  ["weather:read", "read", [], []],
  ["weather:edit", "edit", ["weather:read"], []],
  ["sync:edit", "edit", [], []],
  ["members:read", "read", [], []],
];

const TEMPLATES: Schema<"ApiTokenTemplate">[] = [
  { key: "website_registrations", permissions: ["registrations:create"] },
  {
    key: "door_app",
    permissions: ["meetups:read", "rsvps:edit", "guests:read", "bans:read"],
  },
  {
    key: "cashier",
    permissions: ["meetups:read", "rsvps:read", "payments:edit"],
  },
  {
    key: "read_only",
    permissions: [
      "organization:read",
      "meetups:read",
      "rsvps:read",
      "guests:read",
      "bans:read",
      "registrations:read",
      "events:read",
      "stats:read",
      "weather:read",
    ],
  },
  {
    key: "analytics",
    permissions: ["meetups:read", "stats:read", "weather:read"],
  },
  { key: "audit_export", permissions: ["events:read"] },
  { key: "mazmo_sync_cron", permissions: ["meetups:read", "sync:edit"] },
  {
    key: "registrations_bot",
    permissions: ["guests:edit", "contact:edit", "registrations:edit"],
  },
];

/** The token catalog; `notGrantable` lists keys the caller may not give. */
export function makeApiTokenCatalog({
  notGrantable = [],
}: { notGrantable?: Permission[] } = {}): Schema<"ApiTokenCatalog"> {
  return {
    permissions: CATALOG.map(([key, level, implies, requires]) => ({
      key,
      resource: key.split(":")[0] as PermissionInfo["resource"],
      level,
      implies,
      requires,
      grantable: !notGrantable.includes(key),
    })),
    templates: TEMPLATES,
    limits: { max_ip_entries: 20, contact_max_days: 365 },
  };
}
