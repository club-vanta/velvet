import { describe, expect, it } from "vitest";
import { fillPlaceholders } from "./fillPlaceholders";

describe("fillPlaceholders", () => {
  it("fills every placeholder, repeated ones included", () => {
    expect(
      fillPlaceholders("{0} dice @{1}, guardado @{2}: @{1}", [
        "Nube",
        "a",
        "b",
      ]),
    ).toBe("Nube dice @a, guardado @b: @a");
  });
  it("never fills a placeholder that came inside a value", () => {
    expect(fillPlaceholders("{0} / {1}", ["Nube{1}", "x"])).toBe("Nube{1} / x");
  });
  it("leaves a placeholder without a value", () => {
    expect(fillPlaceholders("{0} {3}", ["a"])).toBe("a {3}");
  });
});
