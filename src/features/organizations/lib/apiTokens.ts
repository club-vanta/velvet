import type { components } from "@/api/types";
import type { TranslationKey } from "@/lib/i18n";

type ApiToken = components["schemas"]["ApiToken"];
export type ApiTokenPermission = components["schemas"]["ApiTokenPermission"];
export type ApiTokenState = "active" | "pending" | "disabled" | "expired";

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
 * What the token does now: a disabled token says so even once expired, and
 * one before its `not_before` is not valid yet (the backend answers 401).
 */
export function apiTokenState(token: ApiToken, now: Date): ApiTokenState {
  if (token.status === "disabled") return "disabled";
  if (token.expires_at && new Date(token.expires_at) <= now) return "expired";
  if (token.not_before && new Date(token.not_before) > now) return "pending";
  return "active";
}

/** The secret before the last roll still works. */
export function inGrace(token: ApiToken, now: Date): boolean {
  return (
    token.prev_expires_at !== null && new Date(token.prev_expires_at) > now
  );
}
