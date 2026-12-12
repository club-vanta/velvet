import { describe, expect, it } from "vitest";
import { makeApiToken } from "@/tests/factories";
import { apiTokenState, expiresAtFromDate, inGrace } from "./apiTokens";

const NOW = new Date("2026-12-11T12:00:00Z");

describe("expiresAtFromDate", () => {
  it("is null when no date is picked", () => {
    expect(expiresAtFromDate("")).toBeNull();
  });

  it("is the end of the picked day in local time", () => {
    const expires = new Date(expiresAtFromDate("2027-03-01")!);
    expect(expires.getFullYear()).toBe(2027);
    expect(expires.getMonth()).toBe(2);
    expect(expires.getDate()).toBe(1);
    expect(expires.getHours()).toBe(23);
    expect(expires.getMinutes()).toBe(59);
    expect(expires.getSeconds()).toBe(59);
  });
});

describe("apiTokenState", () => {
  it("is disabled when disabled, even past its expiry", () => {
    const token = makeApiToken({
      status: "disabled",
      expires_at: "2026-01-01T00:00:00Z",
    });
    expect(apiTokenState(token, NOW)).toBe("disabled");
  });

  it("is expired past its expiry", () => {
    const token = makeApiToken({ expires_at: "2026-12-11T11:59:59Z" });
    expect(apiTokenState(token, NOW)).toBe("expired");
  });

  it("is active with no expiry", () => {
    expect(apiTokenState(makeApiToken({ expires_at: null }), NOW)).toBe(
      "active",
    );
  });

  it("is active before its expiry", () => {
    const token = makeApiToken({ expires_at: "2026-12-12T00:00:00Z" });
    expect(apiTokenState(token, NOW)).toBe("active");
  });
});

describe("inGrace", () => {
  it("is true while the previous secret still works", () => {
    const token = makeApiToken({ prev_expires_at: "2026-12-11T13:00:00Z" });
    expect(inGrace(token, NOW)).toBe(true);
  });

  it("is false with no previous secret", () => {
    expect(inGrace(makeApiToken({ prev_expires_at: null }), NOW)).toBe(false);
  });

  it("is false once the previous secret ended", () => {
    const token = makeApiToken({ prev_expires_at: "2026-12-11T11:00:00Z" });
    expect(inGrace(token, NOW)).toBe(false);
  });
});
