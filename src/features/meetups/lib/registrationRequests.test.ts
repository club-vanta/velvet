import { describe, expect, it } from "vitest";
import { makeRegistrationRequest } from "@/tests/factories";
import {
  groupRequests,
  replacedTelegram,
  splitApproved,
} from "./registrationRequests";

const request = (
  id: string,
  status: "pending" | "approved" | "rejected" | "expired",
  created_at: string,
) => makeRegistrationRequest({ id, status, created_at });

describe("groupRequests", () => {
  it("groups by status, pending oldest first and the rest newest first", () => {
    const groups = groupRequests([
      request("p-new", "pending", "2026-09-26T10:00:00Z"),
      request("a-old", "approved", "2026-09-20T10:00:00Z"),
      request("p-old", "pending", "2026-09-24T10:00:00Z"),
      request("a-new", "approved", "2026-09-27T10:00:00Z"),
      request("r-1", "rejected", "2026-09-21T10:00:00Z"),
      request("e-1", "expired", "2026-09-22T10:00:00Z"),
    ]);
    const ids = (filter: keyof typeof groups) =>
      groups[filter].map((r) => r.id);

    expect(ids("pending")).toEqual(["p-old", "p-new"]);
    expect(ids("approved")).toEqual(["a-new", "a-old"]);
    expect(ids("rejected")).toEqual(["r-1"]);
    expect(ids("expired")).toEqual(["e-1"]);
  });

  it("gives empty groups for no requests", () => {
    expect(groupRequests([])).toEqual({
      pending: [],
      approved: [],
      rejected: [],
      expired: [],
    });
  });
});

describe("splitApproved", () => {
  it("splits on whether someone wrote to them, keeping the order", () => {
    const first = makeRegistrationRequest({ id: "a-1", status: "approved" });
    const written = makeRegistrationRequest({
      id: "a-2",
      status: "approved",
      contacted_at: "2026-09-28T21:30:00Z",
      contacted_by: { id: 1, username: "rami" },
    });
    const second = makeRegistrationRequest({ id: "a-3", status: "approved" });

    const { toContact, contacted } = splitApproved([first, written, second]);

    expect(toContact.map((r) => r.id)).toEqual(["a-1", "a-3"]);
    expect(contacted.map((r) => r.id)).toEqual(["a-2"]);
  });
});

describe("replacedTelegram", () => {
  const withSaved = (saved: string | null, telegram: string | null) =>
    makeRegistrationRequest({
      telegram_username: telegram,
      signals: {
        ...makeRegistrationRequest().signals,
        guest_telegram_username: saved,
      },
    });

  it("is the saved handle when the request brings another one", () => {
    expect(replacedTelegram(withSaved("viejo_tg", "nube_tg"))).toBe("viejo_tg");
  });

  it("is null when the guest has the same handle", () => {
    expect(replacedTelegram(withSaved("nube_tg", "nube_tg"))).toBeNull();
  });

  it("is null when nothing is saved: approving just stores it", () => {
    expect(replacedTelegram(withSaved(null, "nube_tg"))).toBeNull();
  });

  it("is null for staff, who get neither handle", () => {
    expect(replacedTelegram(withSaved(null, null))).toBeNull();
  });
});
