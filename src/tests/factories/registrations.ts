// Sign-up requests from the site. Type-only imports keep this file importable
// from Cypress specs, which do not resolve the "@/" alias.
import type { Schema } from "./schemas";

/** A pending request from someone the org has never seen. */
export function makeRegistrationRequest(
  overrides: Partial<Schema<"RegistrationRequestOut">> = {},
): Schema<"RegistrationRequestOut"> {
  return {
    id: "req-1",
    alias: "Nube",
    phone: "+5491155551234",
    telegram_username: "nube_tg",
    referred_by: null,
    status: "pending",
    created_at: "2026-09-25T18:00:00Z",
    decided_at: null,
    decided_by_id: null,
    decided_by: null,
    decided_by_token: null,
    contacted_at: null,
    contacted_by: null,
    contacted_by_token: null,
    guest_id: null,
    signals: {
      guest_id: null,
      guest_banned: false,
      already_rsvped: false,
      previous_requests: 0,
      previous_rejected: 0,
      guest_telegram_username: null,
      telegram_owner: null,
    },
    ...overrides,
  };
}
