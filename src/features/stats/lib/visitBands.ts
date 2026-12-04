import type { CSSProperties } from "react";
import type { components } from "@/api/types";

type FrequencyBucket = components["schemas"]["StatsFrequencyBucket"];

/**
 * How many times someone came, in the steps the stats use everywhere: 1, 2,
 * 3 to 5, 6 or more. For one night it is which visit that night was; for a
 * period, how many times they came in it.
 */
export const VISIT_BANDS = ["first", "second", "few", "regular"] as const;

export type VisitBand = (typeof VISIT_BANDS)[number];

export function visitBand(visits: number): VisitBand {
  if (visits === 1) return "first";
  if (visits === 2) return "second";
  return visits <= 5 ? "few" : "regular";
}

/** The API's frequency bucket of each band, in the same order. */
export const BAND_BUCKETS: Record<VisitBand, FrequencyBucket> = {
  first: "ONE",
  second: "TWO",
  few: "THREE_FIVE",
  regular: "SIX_PLUS",
};

// First-timers in the "new" colour of the period view, then one blue that
// deepens with the visits, so the eye reads newcomers against regulars.
const BAND_COLORS: Record<VisitBand, string> = {
  first: "var(--chart-1)",
  second: "color-mix(in oklab, var(--chart-2) 50%, var(--card))",
  few: "color-mix(in oklab, var(--chart-2) 75%, var(--card))",
  regular: "var(--chart-2)",
};

/** The band colour for Tailwind's arbitrary-value classes, set at runtime. */
export const bandStyle = (band: VisitBand): CSSProperties =>
  ({ "--band": BAND_COLORS[band] }) as CSSProperties;

/** Someone still around looks vivid; who is not, faded. The ring keeps its colour. */
export const FADED = "opacity-50 grayscale";
