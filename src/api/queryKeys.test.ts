import { describe, it, expect, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import {
  allGuestsKey,
  bannedGuestsKey,
  guestHistoryKey,
  guestKey,
  guestOrgKey,
  guestMeetupsKey,
  guestMeetupsOrgKey,
  invalidateAllGuestIdentities,
  invalidateGuestBan,
  invalidateGuestIdentity,
  invalidateGuestsMerged,
  invalidateMeetupGuests,
  invalidateMeetupLocation,
  invalidateMeetupWeather,
  invalidateRegistrationApproved,
  invalidateRegistrationRejected,
  invalidateRegistrationRequests,
  meetupKey,
  meetupsKey,
  meetupWeatherKey,
  meetupGuestsKey,
  registrationRequestsKey,
  orgMeetupGuestsKey,
  orgRegistrationRequestsKey,
  pendingStaffKey,
  staffKey,
  statsOrgKey,
  statsRetentionKey,
  statsRootKey,
} from "./queryKeys";

describe("invalidateMeetupGuests", () => {
  it("also refreshes every guest's meetup attendance in the org", () => {
    const queryClient = new QueryClient();
    const spy = vi.spyOn(queryClient, "invalidateQueries");

    invalidateMeetupGuests(queryClient, "org-1", "meetup-1");

    expect(spy).toHaveBeenCalledWith({ queryKey: guestMeetupsOrgKey("org-1") });
  });

  it("refreshes the org's stats, which count finalized check-ins", () => {
    const queryClient = new QueryClient();
    const spy = vi.spyOn(queryClient, "invalidateQueries");

    invalidateMeetupGuests(queryClient, "org-1", "meetup-1");

    expect(spy).toHaveBeenCalledWith({ queryKey: ["stats", "org-1"] });
  });

  it("scopes the attendance prefix so it matches a guest's query", () => {
    const [prefixA, prefixB] = guestMeetupsOrgKey("org-1");

    expect(guestMeetupsKey("org-1", "g-1").slice(0, 2)).toEqual([
      prefixA,
      prefixB,
    ]);
  });
});

describe("guest keys", () => {
  it("keeps one org's guest caches apart from another's", () => {
    expect(allGuestsKey("A")).toEqual(["guests", "A"]);
    expect(allGuestsKey("A")).not.toEqual(allGuestsKey("B"));
    expect(guestKey("A", "g1")).toEqual(["guest", "A", "g1"]);
    expect(guestKey("A", "g1")).not.toEqual(guestKey("B", "g1"));
  });

  it("puts the name history under the guest's key", () => {
    expect(guestHistoryKey("A", "g1")).toEqual([
      ...guestKey("A", "g1"),
      "displayname-history",
    ]);
  });
});

describe("guest identity invalidation", () => {
  function keysInvalidated(run: (queryClient: QueryClient) => void) {
    const queryClient = new QueryClient();
    const spy = vi.spyOn(queryClient, "invalidateQueries");
    run(queryClient);
    return spy.mock.calls.map(([filters]) => filters?.queryKey);
  }

  it("refreshes only the org's caches after one guest's identity changes", () => {
    const keys = keysInvalidated((qc) =>
      invalidateGuestIdentity(qc, "A", "g1"),
    );

    expect(keys).toEqual(
      expect.arrayContaining([
        guestKey("A", "g1"),
        allGuestsKey("A"),
        bannedGuestsKey("A"),
        orgMeetupGuestsKey("A"),
        statsOrgKey("A"),
        orgRegistrationRequestsKey("A"),
      ]),
    );
    expect(keys).toHaveLength(6);
  });

  it("refreshes only the org's caches after a Mazmo sync, stats included", () => {
    const keys = keysInvalidated((qc) => invalidateAllGuestIdentities(qc, "A"));

    expect(keys).toEqual(
      expect.arrayContaining([
        allGuestsKey("A"),
        guestOrgKey("A"),
        bannedGuestsKey("A"),
        orgMeetupGuestsKey("A"),
        statsOrgKey("A"),
      ]),
    );
    expect(keys).toHaveLength(5);
  });

  it("drops the absorbed guest and refreshes the org after a merge", () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(guestKey("A", "g2"), {});
    queryClient.setQueryData(allGuestsKey("A"), []);
    queryClient.setQueryData(guestMeetupsOrgKey("A"), []);
    queryClient.setQueryData(registrationRequestsKey("A", "m1"), []);
    queryClient.setQueryData(allGuestsKey("B"), []);

    invalidateGuestsMerged(queryClient, "A", "g2");

    expect(queryClient.getQueryState(guestKey("A", "g2"))).toBeUndefined();
    expect(queryClient.getQueryState(allGuestsKey("A"))?.isInvalidated).toBe(
      true,
    );
    expect(
      queryClient.getQueryState(guestMeetupsOrgKey("A"))?.isInvalidated,
    ).toBe(true);
    // A request's signals can point at the absorbed guest.
    expect(
      queryClient.getQueryState(registrationRequestsKey("A", "m1"))
        ?.isInvalidated,
    ).toBe(true);
    expect(queryClient.getQueryState(allGuestsKey("B"))?.isInvalidated).toBe(
      false,
    );
  });

  it("leaves another org's guest caches alone", async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(allGuestsKey("A"), []);
    queryClient.setQueryData(allGuestsKey("B"), []);
    queryClient.setQueryData(guestKey("B", "g1"), {});
    queryClient.setQueryData(statsOrgKey("B"), {});

    invalidateGuestIdentity(queryClient, "A", "g1");
    invalidateAllGuestIdentities(queryClient, "A");

    expect(queryClient.getQueryState(allGuestsKey("A"))?.isInvalidated).toBe(
      true,
    );
    expect(queryClient.getQueryState(allGuestsKey("B"))?.isInvalidated).toBe(
      false,
    );
    expect(queryClient.getQueryState(guestKey("B", "g1"))?.isInvalidated).toBe(
      false,
    );
    expect(queryClient.getQueryState(statsOrgKey("B"))?.isInvalidated).toBe(
      false,
    );
  });

  it("prefixes every org's stats keys with the stats root", () => {
    expect(statsRootKey).toEqual(["stats"]);
    expect(statsOrgKey("org-1").slice(0, 1)).toEqual([...statsRootKey]);
    expect(statsRetentionKey("org-1", null).slice(0, 1)).toEqual([
      ...statsRootKey,
    ]);
  });
});

describe("invalidateMeetupLocation", () => {
  it("refreshes the meetup, the list, the weather and the org stats", () => {
    const queryClient = new QueryClient();
    const spy = vi.spyOn(queryClient, "invalidateQueries");

    invalidateMeetupLocation(queryClient, "org-1", "meetup-1");

    expect(spy).toHaveBeenCalledTimes(4);
    expect(spy).toHaveBeenCalledWith({
      queryKey: meetupKey("org-1", "meetup-1"),
    });
    expect(spy).toHaveBeenCalledWith({ queryKey: meetupsKey("org-1") });
    expect(spy).toHaveBeenCalledWith({
      queryKey: meetupWeatherKey("org-1", "meetup-1"),
    });
    expect(spy).toHaveBeenCalledWith({ queryKey: statsOrgKey("org-1") });
  });
});

describe("invalidateMeetupWeather", () => {
  it("refreshes the meetup's weather and the org stats", () => {
    const queryClient = new QueryClient();
    const spy = vi.spyOn(queryClient, "invalidateQueries");

    invalidateMeetupWeather(queryClient, "org-1", "meetup-1");

    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy).toHaveBeenCalledWith({
      queryKey: meetupWeatherKey("org-1", "meetup-1"),
    });
    expect(spy).toHaveBeenCalledWith({ queryKey: statsOrgKey("org-1") });
  });
});

describe("invalidateGuestBan", () => {
  it("refreshes the banned list, meetup guest lists, the guest and the org stats", () => {
    const queryClient = new QueryClient();
    const spy = vi.spyOn(queryClient, "invalidateQueries");

    invalidateGuestBan(queryClient, "org-1", "g-1");

    expect(spy).toHaveBeenCalledTimes(4);
    expect(spy).toHaveBeenCalledWith({ queryKey: ["guests-banned", "org-1"] });
    expect(spy).toHaveBeenCalledWith({
      queryKey: orgMeetupGuestsKey("org-1"),
    });
    expect(spy).toHaveBeenCalledWith({
      queryKey: guestKey("org-1", "g-1"),
    });
    expect(spy).toHaveBeenCalledWith({ queryKey: statsOrgKey("org-1") });
  });
});

describe("pendingStaffKey", () => {
  it("sits under the staff root, so staff changes refresh the nav badge", async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(pendingStaffKey, []);

    await queryClient.invalidateQueries({ queryKey: staffKey });

    expect(queryClient.getQueryState(pendingStaffKey)?.isInvalidated).toBe(
      true,
    );
  });

  it("keeps the key the staff and dashboard pages read", () => {
    expect(pendingStaffKey).toEqual(["staff", "pending"]);
  });
});

describe("registration invalidation", () => {
  function invalidatedKeys(run: (qc: QueryClient) => void) {
    const queryClient = new QueryClient();
    const spy = vi.spyOn(queryClient, "invalidateQueries");
    run(queryClient);
    return spy.mock.calls.map(([filters]) => filters?.queryKey);
  }

  it("refreshes the requests, the meetup, its guests and the org's guests on approve", () => {
    const keys = invalidatedKeys((qc) =>
      invalidateRegistrationApproved(qc, "A", "m1"),
    );
    expect(keys).toContainEqual(meetupKey("A", "m1"));
    expect(keys).toContainEqual(meetupsKey("A"));
    expect(keys).toContainEqual(meetupGuestsKey("A", "m1"));
    expect(keys).toContainEqual(allGuestsKey("A"));
    // The approval may replace the guest's Telegram, shown on their profile and in every list.
    expect(keys).toContainEqual(guestOrgKey("A"));
    expect(keys).toContainEqual(orgMeetupGuestsKey("A"));
    // Signals of other meetups' requests name guests by phone and Telegram.
    expect(keys).toContainEqual(orgRegistrationRequestsKey("A"));
  });

  it("refreshes only the meetup's requests after a contact", () => {
    const keys = invalidatedKeys((qc) =>
      invalidateRegistrationRequests(qc, "A", "m1"),
    );
    expect(keys).toEqual([registrationRequestsKey("A", "m1")]);
  });

  it("leaves the guest list alone on reject", () => {
    const keys = invalidatedKeys((qc) =>
      invalidateRegistrationRejected(qc, "A", "m1"),
    );
    expect(keys).toContainEqual(registrationRequestsKey("A", "m1"));
    expect(keys).toContainEqual(meetupKey("A", "m1"));
    expect(keys).toContainEqual(meetupsKey("A"));
    expect(keys).not.toContainEqual(meetupGuestsKey("A", "m1"));
  });
});
