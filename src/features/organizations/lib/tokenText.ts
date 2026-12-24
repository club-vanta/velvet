// Human text for the token catalog, which itself comes from the backend.
// `satisfies Record<...>` makes a permission or resource added in the backend
// fail the typecheck until it gets its text here.
import type { TranslationKey } from "@/lib/i18n";
import type { ApiTokenPermission } from "./apiTokens";
import type { TokenResource } from "./tokenGrid";

export const TOKEN_PERMISSION_LABEL = {
  "organization:read": "tokenPermOrganizationRead",
  "meetups:read": "tokenPermMeetupsRead",
  "meetups:edit": "tokenPermMeetupsEdit",
  "rsvps:read": "tokenPermRsvpsRead",
  "rsvps:edit": "tokenPermRsvpsEdit",
  "payments:edit": "tokenPermPaymentsEdit",
  "guests:read": "tokenPermGuestsRead",
  "guests:edit": "tokenPermGuestsEdit",
  "merges:edit": "tokenPermMergesEdit",
  "contact:read": "tokenPermContactRead",
  "contact:edit": "tokenPermContactEdit",
  "bans:read": "tokenPermBansRead",
  "bans:edit": "tokenPermBansEdit",
  "registrations:read": "tokenPermRegistrationsRead",
  "registrations:edit": "tokenPermRegistrationsEdit",
  "registrations:create": "tokenPermRegistrationsCreate",
  "events:read": "tokenPermEventsRead",
  "stats:read": "tokenPermStatsRead",
  "weather:read": "tokenPermWeatherRead",
  "weather:edit": "tokenPermWeatherEdit",
  "sync:edit": "tokenPermSyncEdit",
  "members:read": "tokenPermMembersRead",
} as const satisfies Record<ApiTokenPermission, TranslationKey>;

export type TokenGroup =
  "meetups" | "guests" | "registrations" | "data" | "organization";

export const TOKEN_RESOURCE_TEXT = {
  meetups: {
    label: "tokenResMeetups",
    hint: "tokenResMeetupsHint",
    group: "meetups",
  },
  rsvps: {
    label: "tokenResRsvps",
    hint: "tokenResRsvpsHint",
    group: "meetups",
  },
  payments: {
    label: "tokenResPayments",
    hint: "tokenResPaymentsHint",
    group: "meetups",
  },
  weather: {
    label: "tokenResWeather",
    hint: "tokenResWeatherHint",
    group: "meetups",
  },
  sync: { label: "tokenResSync", hint: "tokenResSyncHint", group: "meetups" },
  guests: {
    label: "tokenResGuests",
    hint: "tokenResGuestsHint",
    group: "guests",
  },
  merges: {
    label: "tokenResMerges",
    hint: "tokenResMergesHint",
    group: "guests",
  },
  contact: {
    label: "tokenResContact",
    hint: "tokenResContactHint",
    group: "guests",
  },
  bans: { label: "tokenResBans", hint: "tokenResBansHint", group: "guests" },
  registrations: {
    label: "tokenResRegistrations",
    hint: "tokenResRegistrationsHint",
    group: "registrations",
  },
  events: {
    label: "tokenResEvents",
    hint: "tokenResEventsHint",
    group: "data",
  },
  stats: { label: "tokenResStats", hint: "tokenResStatsHint", group: "data" },
  organization: {
    label: "tokenResOrganization",
    hint: "tokenResOrganizationHint",
    group: "organization",
  },
  members: {
    label: "tokenResMembers",
    hint: "tokenResMembersHint",
    group: "organization",
  },
} as const satisfies Record<
  TokenResource,
  { label: TranslationKey; hint: TranslationKey; group: TokenGroup }
>;

/** The grid's sections, in display order (spec 14.2). */
export const TOKEN_GROUPS: readonly {
  key: TokenGroup;
  label: TranslationKey;
}[] = [
  { key: "meetups", label: "tokenGroupMeetups" },
  { key: "guests", label: "tokenGroupGuests" },
  { key: "registrations", label: "tokenGroupRegistrations" },
  { key: "data", label: "tokenGroupData" },
  { key: "organization", label: "tokenGroupOrganization" },
];

/** The resources of a group, in display order. */
export function resourcesInGroup(group: TokenGroup): TokenResource[] {
  return (Object.keys(TOKEN_RESOURCE_TEXT) as TokenResource[]).filter(
    (r) => TOKEN_RESOURCE_TEXT[r].group === group,
  );
}

export interface TemplateText {
  label: TranslationKey;
  hint: TranslationKey;
  /** The suggested expiry, filled in when the template is picked. */
  expiresInDays?: number;
  suggestFixedIp?: boolean;
}

/** Text of the backend's templates (spec 4.5), by their stable key. */
export const TOKEN_TEMPLATE_TEXT: Readonly<Record<string, TemplateText>> = {
  website_registrations: {
    label: "tokenTplWebsite",
    hint: "tokenTplWebsiteHint",
  },
  door_app: {
    label: "tokenTplDoor",
    hint: "tokenTplDoorHint",
    expiresInDays: 90,
  },
  cashier: {
    label: "tokenTplCashier",
    hint: "tokenTplCashierHint",
    expiresInDays: 90,
  },
  read_only: { label: "tokenTplReadOnly", hint: "tokenTplReadOnlyHint" },
  analytics: { label: "tokenTplAnalytics", hint: "tokenTplAnalyticsHint" },
  audit_export: {
    label: "tokenTplAudit",
    hint: "tokenTplAuditHint",
    suggestFixedIp: true,
  },
  mazmo_sync_cron: {
    label: "tokenTplSync",
    hint: "tokenTplSyncHint",
    suggestFixedIp: true,
  },
  registrations_bot: {
    label: "tokenTplRegistrationsBot",
    hint: "tokenTplRegistrationsBotHint",
    expiresInDays: 30,
  },
};
