// A token's validity window as the form edits it: a local date and an
// optional local time per edge, sent to the API in UTC (spec 14.2).

/** A date input's value and a time input's value; "" when empty. */
export interface LocalDateTime {
  date: string;
  time: string;
}

export const NO_DATE: LocalDateTime = { date: "", time: "" };

const pad = (n: number) => String(n).padStart(2, "0");

function toDate(
  { date, time }: LocalDateTime,
  [h, m, s]: [number, number, number],
): Date | null {
  if (!date) return null;
  const [year, month, day] = date.split("-").map(Number);
  if (time) {
    const [hour, minute] = time.split(":").map(Number);
    return new Date(year, month - 1, day, hour, minute, 0);
  }
  return new Date(year, month - 1, day, h, m, s);
}

/** "Valid from": the start of the local day without a time. No date, null. */
export function notBeforeFromLocal(value: LocalDateTime): Date | null {
  return toDate(value, [0, 0, 0]);
}

/**
 * "Expires": the end of the local day without a time, so a token "until
 * March 1st" works all of March 1st. No date, null.
 */
export function expiresAtFromLocal(value: LocalDateTime): Date | null {
  return toDate(value, [23, 59, 59]);
}

/** The local date of `when`, as a date input wants it. */
export function localDate(when: Date): string {
  return `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}`;
}

/**
 * The inputs for a stored instant. A time at the edge the date-only form
 * writes (00:00:00 for the start, 23:59:59 for the end) shows as no time.
 */
export function localFromIso(
  iso: string | null,
  edge: "start" | "end",
): LocalDateTime {
  if (!iso) return NO_DATE;
  const when = new Date(iso);
  const [h, m, s] = [when.getHours(), when.getMinutes(), when.getSeconds()];
  const atEdge =
    edge === "start"
      ? h === 0 && m === 0 && s === 0
      : h === 23 && m === 59 && s === 59;
  return { date: localDate(when), time: atEdge ? "" : `${pad(h)}:${pad(m)}` };
}

/** `days` days after `now`, as a local date. */
export function daysFrom(now: Date, days: number): string {
  const when = new Date(now);
  when.setDate(when.getDate() + days);
  return localDate(when);
}

/** The browser's time zone, written next to the date fields. */
export function localTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
