import { describe, expect, it } from "vitest";
import { makeApiToken } from "@/tests/factories";
import { apiTokenState, inGrace } from "./apiTokens";

const NOW = new Date("2026-12-11T12:00:00Z");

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

  it("is pending before its not_before", () => {
    const token = makeApiToken({ not_before: "2026-12-11T12:00:01Z" });
    expect(apiTokenState(token, NOW)).toBe("pending");
  });

  it("is active once its not_before passed", () => {
    const token = makeApiToken({ not_before: "2026-12-11T12:00:00Z" });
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
