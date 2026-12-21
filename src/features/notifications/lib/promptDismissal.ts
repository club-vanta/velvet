const DAY_MS = 24 * 60 * 60 * 1000;
export const DISMISSAL_DAYS = 30;

const offKeyFor = (userId: number) => `push_turned_off:${userId}`;
const keyFor = (userId: number) => `push_prompt_dismissed:${userId}`;

/** Remembers that this user chose "Not now", for 30 days. */
export function dismissPrompt(userId: number, now: number): void {
  try {
    localStorage.setItem(keyFor(userId), String(now));
  } catch {
    // Storage is blocked: the banner comes back next time, nothing else breaks.
  }
}

/** A missing or unreadable value counts as not dismissed. */
export function isPromptDismissed(userId: number, now: number): boolean {
  try {
    const raw = localStorage.getItem(keyFor(userId));
    if (raw === null) return false;
    const at = Number(raw);
    if (!Number.isFinite(at)) return false;
    return now - at < DISMISSAL_DAYS * DAY_MS;
  } catch {
    return false;
  }
}

/**
 * Someone who turned alerts off in the bell is not asked again by the banner:
 * the bell is where they choose. Lasts until they turn alerts on again.
 */
export function markTurnedOff(userId: number, off: boolean): void {
  try {
    if (off) localStorage.setItem(offKeyFor(userId), "1");
    else localStorage.removeItem(offKeyFor(userId));
  } catch {
    // Storage is blocked: the banner may come back, nothing else breaks.
  }
}

export function isTurnedOff(userId: number): boolean {
  try {
    return localStorage.getItem(offKeyFor(userId)) === "1";
  } catch {
    return false;
  }
}
