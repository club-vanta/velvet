import type { components } from "@/api/types";

export type SegmentKind = components["schemas"]["StatsSegmentKind"];

/**
 * One group of people the stats can open in detail: what they share (kind)
 * and its value, the same strings the API takes. A GENDER value is a Mazmo
 * gender code, or UNKNOWN_GENDER for people without one.
 */
export type Segment = { kind: SegmentKind; value: string };

/** The GENDER value for people without a Mazmo gender. */
export const UNKNOWN_GENDER = "UNKNOWN";

/** A gender group's key (null: unknown) as a GENDER segment value. */
export function genderValue(key: string | null): string {
  return key ?? UNKNOWN_GENDER;
}

export type ArrivalBand = components["schemas"]["StatsArrivalBand"];

/** The arrival bands in order, as the API sends them. */
export const ARRIVAL_BANDS: ArrivalBand[] = [
  "EARLY",
  "FIRST_HOUR",
  "SECOND_HOUR",
  "LATER",
];

/** Arrival band of an arrival, in minutes from the start: the API's StatsArrivalBand. */
export function arrivalBand(offsetMinutes: number): ArrivalBand {
  if (offsetMinutes < 0) return "EARLY";
  if (offsetMinutes < 60) return "FIRST_HOUR";
  if (offsetMinutes < 120) return "SECOND_HOUR";
  return "LATER";
}
