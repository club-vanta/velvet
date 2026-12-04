import { describe, expect, it } from "vitest";
import { translations, type TranslationKey } from "@/lib/i18n";
import {
  arrivalSide,
  formatArrival,
  formatArrivalGap,
  formatLead,
  shareOf,
} from "./segmentFormat";

const es = (key: TranslationKey) => translations.es[key];

describe("formatArrival", () => {
  it("says how long after or before the start, or at it", () => {
    expect(formatArrival(35, es)).toBe("35 min después del inicio");
    expect(formatArrival(-10, es)).toBe("10 min antes del inicio");
    expect(formatArrival(0, es)).toBe("justo al inicio");
    expect(formatArrival(null, es)).toBe("–");
  });
});

describe("formatLead", () => {
  it("counts the days ahead, with words for the same day and one day", () => {
    expect(formatLead(0, es)).toBe("El mismo día");
    expect(formatLead(1, es)).toBe("1 día antes");
    expect(formatLead(6, es)).toBe("6 días antes");
    expect(formatLead(null, es)).toBe("–");
  });
});

describe("shareOf", () => {
  it("divides, and has no share of nothing", () => {
    expect(shareOf(1, 4)).toBe(0.25);
    expect(shareOf(0, 0)).toBeNull();
  });
});

describe("formatArrivalGap and arrivalSide", () => {
  it("split a typical arrival into the gap and its side of the start", () => {
    expect(formatArrivalGap(99, es)).toBe("1 h 39 min");
    expect(arrivalSide(99, es)).toBe("después del inicio");
    expect(arrivalSide(-5, es)).toBe("antes del inicio");
    expect(formatArrivalGap(0, es)).toBe("Al inicio");
    expect(arrivalSide(0, es)).toBeUndefined();
    expect(arrivalSide(null, es)).toBeUndefined();
  });
});
