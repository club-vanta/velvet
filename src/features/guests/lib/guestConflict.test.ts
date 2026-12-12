import { describe, expect, it } from "vitest";
import { apiErrorCode, conflictGuestId } from "./guestConflict";

describe("conflictGuestId", () => {
  it("reads the guest id from a detail object", () => {
    expect(
      conflictGuestId({ detail: { code: "phone_taken", guest_id: "g-2" } }),
    ).toBe("g-2");
  });

  it("is null for a string detail", () => {
    expect(conflictGuestId({ detail: "Cannot link..." })).toBeNull();
  });

  it("is null without an error", () => {
    expect(conflictGuestId(undefined)).toBeNull();
  });
});

describe("apiErrorCode", () => {
  it("reads a string detail", () => {
    expect(apiErrorCode({ detail: "invalid_phone" })).toBe("invalid_phone");
  });

  it("reads the code of a detail object", () => {
    expect(
      apiErrorCode({ detail: { code: "merge_conflict", field: "phone" } }),
    ).toBe("merge_conflict");
  });

  it("is null for a Pydantic error", () => {
    expect(
      apiErrorCode({
        detail: [{ loc: ["body", "phone"], msg: "bad", type: "value_error" }],
      }),
    ).toBeNull();
  });
});
