import type { QueryClient } from "@tanstack/react-query";
import type { StatsQuery } from "./statsQuery";

export const meetupsKey = (orgId: string) => ["meetups", orgId] as const;

export const meetupKey = (orgId: string, meetupId: string) =>
  ["meetup", orgId, meetupId] as const;

/** Every meetup guest list of the org (the prefix of meetupGuestsKey). */
export const orgMeetupGuestsKey = (orgId: string) =>
  ["meetup-guests", orgId] as const;

export const meetupGuestsKey = (orgId: string, meetupId: string) =>
  [...orgMeetupGuestsKey(orgId), meetupId] as const;

/** Every meetup's sign-up requests of the org (the prefix of registrationRequestsKey). */
export const orgRegistrationRequestsKey = (orgId: string) =>
  ["registration-requests", orgId] as const;

// A meetup's sign-up requests from the site, every status.
export const registrationRequestsKey = (orgId: string, meetupId: string) =>
  [...orgRegistrationRequestsKey(orgId), meetupId] as const;

export const meetupWeatherKey = (orgId: string, meetupId: string) =>
  ["meetup-weather", orgId, meetupId] as const;

export const meetupStatsKey = (orgId: string, meetupId: string) =>
  ["meetup-stats", orgId, meetupId] as const;

// Every guest of the org (GET /organizations/{org_id}/guests/). The Guests
// page, the dashboard and the walk-in picker share this one cache entry. A
// guest belongs to one org, so the key carries the org: the walk-in picker
// never shows another org's cached guests.
export const allGuestsKey = (orgId: string) => ["guests", orgId] as const;

// Prefix of every per-guest identity query of the org, so invalidating it
// also refreshes the displayname history.
export const guestOrgKey = (orgId: string) => ["guest", orgId] as const;

export const guestKey = (orgId: string, guestId: string) =>
  [...guestOrgKey(orgId), guestId] as const;

export const guestHistoryKey = (orgId: string, guestId: string) =>
  [...guestKey(orgId, guestId), "displayname-history"] as const;

// The org's vanted list.
const bannedGuestsRootKey = ["guests-banned"] as const;

export const bannedGuestsKey = (orgId: string) =>
  [...bannedGuestsRootKey, orgId] as const;

// Prefixed by org, not by guest: RSVP changes on a meetup page touch many
// guests at once, so they invalidate the whole org prefix.
export const guestMeetupsOrgKey = (orgId: string) =>
  ["guest-meetups", orgId] as const;

export const guestMeetupsKey = (orgId: string, guestId: string) =>
  [...guestMeetupsOrgKey(orgId), guestId] as const;

// Prefix of every org's stats.
export const statsRootKey = ["stats"] as const;

// Prefixed by org: check-ins and finalizing change every period's numbers,
// so they invalidate the whole org prefix.
export const statsOrgKey = (orgId: string) => [...statsRootKey, orgId] as const;

// `null` filters key the query that waits for the event filter, so it never
// shows another period's cached numbers.
export const statsAttendanceKey = (orgId: string, filters: StatsQuery | null) =>
  [...statsOrgKey(orgId), "attendance", filters] as const;

export const statsArrivalsKey = (orgId: string, filters: StatsQuery | null) =>
  [...statsOrgKey(orgId), "arrivals", filters] as const;

export const statsNoShowsKey = (orgId: string, filters: StatsQuery | null) =>
  [...statsOrgKey(orgId), "no-shows", filters] as const;

export const statsDemographicsKey = (
  orgId: string,
  filters: StatsQuery | null,
) => [...statsOrgKey(orgId), "demographics", filters] as const;

export const statsRetentionKey = (orgId: string, filters: StatsQuery | null) =>
  [...statsOrgKey(orgId), "retention", filters] as const;

export const statsOperationsKey = (orgId: string, filters: StatsQuery | null) =>
  [...statsOrgKey(orgId), "operations", filters] as const;

export const statsWeatherKey = (orgId: string, filters: StatsQuery | null) =>
  [...statsOrgKey(orgId), "weather", filters] as const;

// One group of people (a StatsSegmentKind and its value) in the filters.
export const statsSegmentKey = (
  orgId: string,
  filters: StatsQuery | null,
  segment: { kind: string; value: string },
) => [...statsOrgKey(orgId), "segment", filters, segment] as const;

// Address search results; the query is the trimmed text typed so far.
export const geocodeKey = (orgId: string, q: string) =>
  ["geocode", orgId, q] as const;

// Staff accounts (site admins). The pending list sits under the same root, so
// invalidating staffKey refreshes both tabs and the pending badges.
export const staffKey = ["staff"] as const;

export const pendingStaffKey = [...staffKey, "pending"] as const;

// Organizations and their members. Every org list (all orgs for site admins,
// member orgs for the rest) sits under the same root.
export const organizationsKey = ["organizations"] as const;

export const memberOrganizationsKey = (orgIds: readonly string[]) =>
  [...organizationsKey, "member", orgIds] as const;

export const organizationKey = (orgId: string) => ["org", orgId] as const;

export const orgMembersKey = (orgId: string) => ["org-members", orgId] as const;

// An org's roles and the permission catalog (GET roles, one request).
export const orgRolesKey = (orgId: string) => ["org-roles", orgId] as const;

/** A role change writes an audit event and changes the org's roles. */
export function invalidateOrgRoles(
  queryClient: QueryClient,
  orgId: string,
): void {
  void queryClient.invalidateQueries({ queryKey: orgRolesKey(orgId) });
  void queryClient.invalidateQueries({ queryKey: orgEventsRootKey(orgId) });
}

/**
 * A member change writes an audit event and shows in the roles too (member
 * counts), so all three are refreshed together.
 */
export function invalidateOrgMembers(
  queryClient: QueryClient,
  orgId: string,
): void {
  void queryClient.invalidateQueries({ queryKey: orgMembersKey(orgId) });
  invalidateOrgRoles(queryClient, orgId);
}

// Whether web push is on at the backend and this user may turn it on.
export const pushConfigKey = (userId: number) =>
  ["push-config", userId] as const;

// What this browser can do about alerts: unsupported, needs-install, denied,
// off or on. It is read from the browser, not the backend, but it is shared by
// every component that shows it, so it lives in the cache.
export const pushDeviceKey = (userId: number) =>
  ["push-device", userId] as const;

// Whether this device is turning alerts on or off, shared by every component.
export const pushBusyKey = (userId: number) => ["push-busy", userId] as const;

// An org's API tokens, never with their secrets.
export const apiTokensKey = (orgId: string) => ["api-tokens", orgId] as const;

// What a token may get in an org, for the caller. Its own root, so a token
// mutation (which invalidates apiTokensKey) does not refetch it.
export const apiTokenCatalogKey = (orgId: string) =>
  ["api-token-catalog", orgId] as const;

export function invalidateApiTokens(
  queryClient: QueryClient,
  orgId: string,
): void {
  void queryClient.invalidateQueries({ queryKey: apiTokensKey(orgId) });
}

// Users matching the add-member search; the query is the text typed so far.
export const userSearchKey = (q: string) => ["user-search", q] as const;

// An org's audit log, one entry per type filter ("all" for none).
export const orgEventsRootKey = (orgId: string) => ["events", orgId] as const;

export const orgEventsKey = (orgId: string, type: string) =>
  [...orgEventsRootKey(orgId), type] as const;

/**
 * Anything that changes an RSVP (check-in, payment, guest type, walk-in,
 * sync) also changes the meetup stats, the attendance shown on guest
 * profiles, and the org statistics, so all four are always refreshed
 * together.
 */
export function invalidateMeetupGuests(
  queryClient: QueryClient,
  orgId: string,
  meetupId: string,
): void {
  void queryClient.invalidateQueries({
    queryKey: meetupGuestsKey(orgId, meetupId),
  });
  void queryClient.invalidateQueries({
    queryKey: meetupStatsKey(orgId, meetupId),
  });
  void queryClient.invalidateQueries({ queryKey: guestMeetupsOrgKey(orgId) });
  void queryClient.invalidateQueries({ queryKey: statsOrgKey(orgId) });
}

/**
 * A Mazmo sync can rename any synced guest of the org and refreshes every
 * synced guest's Mazmo profile, so every guest-identity query of the org is
 * refreshed, and so are its stats, which show displaynames and read Mazmo
 * profiles. A guest belongs to one org, so no other org's caches are touched.
 */
export function invalidateAllGuestIdentities(
  queryClient: QueryClient,
  orgId: string,
): void {
  void queryClient.invalidateQueries({ queryKey: allGuestsKey(orgId) });
  void queryClient.invalidateQueries({ queryKey: orgMeetupGuestsKey(orgId) });
  void queryClient.invalidateQueries({ queryKey: bannedGuestsKey(orgId) });
  void queryClient.invalidateQueries({ queryKey: guestOrgKey(orgId) });
  void queryClient.invalidateQueries({ queryKey: statsOrgKey(orgId) });
}

/**
 * A merge deletes the absorbed guest and moves its RSVPs, vants and history
 * to the guest that stays, so the absorbed guest's cache is dropped (a
 * refetch would 404), and every guest identity and attendance of the org is
 * refreshed.
 */
export function invalidateGuestsMerged(
  queryClient: QueryClient,
  orgId: string,
  absorbedId: string,
): void {
  queryClient.removeQueries({ queryKey: guestKey(orgId, absorbedId) });
  invalidateAllGuestIdentities(queryClient, orgId);
  void queryClient.invalidateQueries({ queryKey: guestMeetupsOrgKey(orgId) });
  // A request's signals can point at the absorbed guest.
  void queryClient.invalidateQueries({
    queryKey: orgRegistrationRequestsKey(orgId),
  });
}

/**
 * A guest's identity (name, Mazmo link, profile snapshot) shows up in the
 * org's guest list, its vanted list, every meetup guest list, the guest's own
 * profile and the org's stats, and the guest's Telegram feeds the signals of
 * the org's sign-up requests. A guest belongs to one org, so no other org's
 * caches are touched.
 */
export function invalidateGuestIdentity(
  queryClient: QueryClient,
  orgId: string,
  guestId: string,
): void {
  void queryClient.invalidateQueries({ queryKey: allGuestsKey(orgId) });
  void queryClient.invalidateQueries({ queryKey: bannedGuestsKey(orgId) });
  void queryClient.invalidateQueries({ queryKey: orgMeetupGuestsKey(orgId) });
  void queryClient.invalidateQueries({ queryKey: guestKey(orgId, guestId) });
  void queryClient.invalidateQueries({ queryKey: statsOrgKey(orgId) });
  void queryClient.invalidateQueries({
    queryKey: orgRegistrationRequestsKey(orgId),
  });
}

/**
 * A meetup's weather shows on its page and feeds the weather tab of the org
 * stats, so both are refreshed together.
 */
export function invalidateMeetupWeather(
  queryClient: QueryClient,
  orgId: string,
  meetupId: string,
): void {
  void queryClient.invalidateQueries({
    queryKey: meetupWeatherKey(orgId, meetupId),
  });
  void queryClient.invalidateQueries({ queryKey: statsOrgKey(orgId) });
}

/**
 * A meetup's location shows on its page and in the meetup list, and a change
 * replaces its weather, so the meetup, the list and the weather are refreshed
 * together.
 */
export function invalidateMeetupLocation(
  queryClient: QueryClient,
  orgId: string,
  meetupId: string,
): void {
  void queryClient.invalidateQueries({ queryKey: meetupKey(orgId, meetupId) });
  void queryClient.invalidateQueries({ queryKey: meetupsKey(orgId) });
  invalidateMeetupWeather(queryClient, orgId, meetupId);
}

/**
 * Banning or unbanning a guest changes the banned list, the is_banned flag
 * the meetup guest lists derive server-side, the guest's own profile and the
 * ban numbers of the org stats, so all four are refreshed together.
 */
export function invalidateGuestBan(
  queryClient: QueryClient,
  orgId: string,
  guestId: string,
): void {
  void queryClient.invalidateQueries({ queryKey: bannedGuestsKey(orgId) });
  void queryClient.invalidateQueries({ queryKey: orgMeetupGuestsKey(orgId) });
  void queryClient.invalidateQueries({ queryKey: guestKey(orgId, guestId) });
  void queryClient.invalidateQueries({ queryKey: statsOrgKey(orgId) });
}

/**
 * An org's name and slug show on its page, in every org list and in the org
 * switcher (which reads the site admin's org list), so all are refreshed
 * together.
 */
export function invalidateOrganization(
  queryClient: QueryClient,
  orgId: string,
): void {
  void queryClient.invalidateQueries({ queryKey: organizationsKey });
  void queryClient.invalidateQueries({ queryKey: organizationKey(orgId) });
}

/** A new or changed meetup shows in the org's meetup list. */
export function invalidateMeetups(
  queryClient: QueryClient,
  orgId: string,
): void {
  void queryClient.invalidateQueries({ queryKey: meetupsKey(orgId) });
}

/**
 * Finalizing or reopening a meetup changes which earlier visits count, so
 * every guest list of the org may change its first-time guests.
 */
export function invalidateOrgMeetupGuests(
  queryClient: QueryClient,
  orgId: string,
): void {
  void queryClient.invalidateQueries({ queryKey: orgMeetupGuestsKey(orgId) });
}

/**
 * A meetup's own fields (payment requirement, finalized state) show on its
 * page and in the meetup list, so both are refreshed together.
 */
export function invalidateMeetup(
  queryClient: QueryClient,
  orgId: string,
  meetupId: string,
): void {
  void queryClient.invalidateQueries({ queryKey: meetupKey(orgId, meetupId) });
  invalidateMeetups(queryClient, orgId);
}

/** Marking a request as contacted changes only the request list. */
export function invalidateRegistrationRequests(
  queryClient: QueryClient,
  orgId: string,
  meetupId: string,
): void {
  void queryClient.invalidateQueries({
    queryKey: registrationRequestsKey(orgId, meetupId),
  });
}

/**
 * A rejected request (or one another admin already decided) changes the
 * request list and the meetup's pending count, shown on its page and in the
 * meetup list.
 */
export function invalidateRegistrationRejected(
  queryClient: QueryClient,
  orgId: string,
  meetupId: string,
): void {
  invalidateRegistrationRequests(queryClient, orgId, meetupId);
  invalidateMeetup(queryClient, orgId, meetupId);
}

/**
 * Approving also RSVPs the guest to the meetup, may create the guest and
 * may change their Telegram, so every guest identity of the org is
 * refreshed, and so are the requests of every meetup, whose signals name
 * the guest that has a phone or a Telegram.
 */
export function invalidateRegistrationApproved(
  queryClient: QueryClient,
  orgId: string,
  meetupId: string,
): void {
  invalidateMeetup(queryClient, orgId, meetupId);
  invalidateMeetupGuests(queryClient, orgId, meetupId);
  invalidateAllGuestIdentities(queryClient, orgId);
  void queryClient.invalidateQueries({
    queryKey: orgRegistrationRequestsKey(orgId),
  });
}
