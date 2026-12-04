import type { components } from "@/api/types";
import type { TranslationKey } from "@/lib/i18n";
import { formatCount } from "../../lib/statsFormat";
import { VISIT_BANDS, visitBand, type VisitBand } from "../../lib/visitBands";

type NightGuest = components["schemas"]["NightGuestPublic"];

/** The name of each visit band: "Primera vez", "3 a 5 visitas". */
export const BAND_LABELS: Record<VisitBand, TranslationKey> = {
  first: "statsBandFirst",
  second: "statsBandSecond",
  few: "statsBandFew",
  regular: "statsBandRegular",
};

/** "Primera vez" for a first visit, else "Visita 4". */
export function visitLabel(
  visit: number,
  t: (key: TranslationKey) => string,
  lang: string,
): string {
  return visit === 1
    ? t("statsBandFirst")
    : t("statsVisitNumber").replace("{0}", formatCount(visit, lang));
}

/** A regular is someone for whom the night was their 6th visit or later. */
export function isRegular(visit: number): boolean {
  return visitBand(visit) === "regular";
}

/** The night's guests by band, every band in order even when empty. */
export function groupByVisits(
  guests: NightGuest[],
): { band: VisitBand; guests: NightGuest[] }[] {
  return VISIT_BANDS.map((band) => ({
    band,
    guests: guests.filter((g) => visitBand(g.visit) === band),
  }));
}

const DAYS_IN_MONTH = 30.44;

/** Days between two visits in plain words: `28 días`, `3 meses`, `2 años`. */
export function formatGap(
  days: number,
  t: (key: TranslationKey) => string,
): string {
  if (days === 0) return t("statsGapSameDay");
  if (days < 60) {
    return t(days === 1 ? "statsGapDay" : "statsGapDays").replace(
      "{0}",
      String(days),
    );
  }
  if (days < 365) {
    return t("statsGapMonths").replace(
      "{0}",
      String(Math.round(days / DAYS_IN_MONTH)),
    );
  }
  const years = Math.floor(days / 365);
  return t(years === 1 ? "statsGapYear" : "statsGapYears").replace(
    "{0}",
    String(years),
  );
}
