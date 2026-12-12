import type { components } from "@/api/types";
import type { TranslationKey } from "@/lib/i18n";

type ApiToken = components["schemas"]["ApiToken"];
export type ApiTokenPermission = components["schemas"]["ApiTokenPermission"];
export type ApiTokenState = "active" | "disabled" | "expired";

/** Every permission a token can get, with its label. */
export const API_TOKEN_PERMISSIONS: readonly {
  value: ApiTokenPermission;
  label: TranslationKey;
}[] = [{ value: "registrations:create", label: "permRegistrationsCreate" }];

/** How long the previous secret keeps working after a roll. */
export const GRACE_OPTIONS: readonly {
  seconds: number;
  label: TranslationKey;
}[] = [
  { seconds: 0, label: "graceNow" },
  { seconds: 3600, label: "grace1h" },
  { seconds: 86400, label: "grace24h" },
  { seconds: 604800, label: "grace7d" },
  { seconds: 2592000, label: "grace30d" },
];

/** A day gives the site time to deploy the new secret. */
export const DEFAULT_GRACE_SECONDS = 86400;

/**
 * The expiry for a date input's value: the end of that day in local time, so
 * a token "until March 1st" works all of March 1st. No date, no expiry.
 */
export function expiresAtFromDate(date: string): string | null {
  if (!date) return null;
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day, 23, 59, 59).toISOString();
}

/** What the token does now: a disabled token says so even once expired. */
export function apiTokenState(token: ApiToken, now: Date): ApiTokenState {
  if (token.status === "disabled") return "disabled";
  if (token.expires_at && new Date(token.expires_at) <= now) return "expired";
  return "active";
}

/** The secret before the last roll still works. */
export function inGrace(token: ApiToken, now: Date): boolean {
  return (
    token.prev_expires_at !== null && new Date(token.prev_expires_at) > now
  );
}
