import { describe, expect, it } from "vitest";
import { base64UrlToBytes, sameKey } from "./base64url";

function toBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

describe("base64UrlToBytes", () => {
  it("round-trips bytes through base64url", () => {
    const bytes = Uint8Array.from({ length: 65 }, (_, i) => (i * 7 + 3) % 256);
    expect(Array.from(base64UrlToBytes(toBase64Url(bytes)))).toEqual(
      Array.from(bytes),
    );
  });

  it("decodes input without padding", () => {
    expect(Array.from(base64UrlToBytes("YQ"))).toEqual([97]);
    expect(Array.from(base64UrlToBytes("YWI"))).toEqual([97, 98]);
  });

  it("maps - and _ to the base64 alphabet", () => {
    // 0xfb 0xff 0xbf is "+/+/" in base64 and "-_-_" in base64url.
    expect(Array.from(base64UrlToBytes("-_-_"))).toEqual([0xfb, 0xff, 0xbf]);
  });
});

describe("sameKey", () => {
  const key = toBase64Url(Uint8Array.from([1, 2, 3, 250, 251, 252]));

  it("is true for the same bytes", () => {
    expect(sameKey(base64UrlToBytes(key).buffer, key)).toBe(true);
  });

  it("is false for different bytes, a different length, or no key", () => {
    expect(sameKey(Uint8Array.from([1, 2, 3, 250, 251, 0]).buffer, key)).toBe(
      false,
    );
    expect(sameKey(Uint8Array.from([1, 2, 3]).buffer, key)).toBe(false);
    expect(sameKey(null, key)).toBe(false);
  });
});
