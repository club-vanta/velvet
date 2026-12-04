import type { TranslationKey } from "@/lib/i18n";
import { formatDuration, NO_VALUE } from "./statsFormat";

type T = (key: TranslationKey) => string;

/** How far from the start a typical arrival is, without the direction: `1 h 39 min`. */
export function formatArrivalGap(minutes: number | null, t: T): string {
  if (minutes === null) return NO_VALUE;
  if (minutes === 0) return t("statsSegmentAtStart");
  return formatDuration(minutes, t);
}

/** Whether a typical arrival is after or before the start, or nothing at the start. */
export function arrivalSide(minutes: number | null, t: T): string | undefined {
  if (minutes === null || minutes === 0) return undefined;
  return t(
    minutes > 0
      ? "statsSegmentAfterStartShort"
      : "statsSegmentBeforeStartShort",
  );
}

/** A typical arrival in minutes from the start: `35 min después del inicio`. */
export function formatArrival(minutes: number | null, t: T): string {
  if (minutes === null) return NO_VALUE;
  if (minutes === 0) return t("statsAtStart");
  return t(minutes > 0 ? "statsAfterStart" : "statsBeforeStart").replace(
    "{0}",
    formatDuration(minutes, t),
  );
}

/** A typical sign-up in local days before the event: `6 días antes`. */
export function formatLead(days: number | null, t: T): string {
  if (days === null) return NO_VALUE;
  if (days === 0) return t("statsSegmentLeadSameDay");
  if (days === 1) return t("statsSegmentLeadOneDay");
  return t("statsSegmentLeadDays").replace("{0}", String(days));
}

/** count as a share of total, or null when total is zero. */
export function shareOf(count: number, total: number): number | null {
  return total > 0 ? count / total : null;
}
