import { describe, expect, it } from "vitest";
import { arrivalBand, genderValue, UNKNOWN_GENDER } from "./segment";

describe("arrivalBand", () => {
  it("matches the backend's bands at every edge", () => {
    expect([-1, 0, 59, 60, 119, 120].map(arrivalBand)).toEqual([
      "EARLY",
      "FIRST_HOUR",
      "FIRST_HOUR",
      "SECOND_HOUR",
      "SECOND_HOUR",
      "LATER",
    ]);
  });
});

describe("genderValue", () => {
  it("sends unknown gender as UNKNOWN", () => {
    expect(genderValue(null)).toBe(UNKNOWN_GENDER);
    expect(genderValue("FEMALE")).toBe("FEMALE");
  });
});
