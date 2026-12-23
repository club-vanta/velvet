/**
 * Wraps a refresh so callers can ask for it as often as they like.
 * Calls made while one runs share it. `refreshIfStale` also skips a refresh
 * that ended less than `minIntervalMs` ago, so a trigger that keeps firing
 * (a 403 that will not go away) cannot turn into a loop of requests.
 * `run` must not reject: it handles its own errors.
 */
export function createCoalescedRefresh(
  run: () => Promise<void>,
  {
    minIntervalMs,
    now = Date.now,
  }: { minIntervalMs: number; now?: () => number },
) {
  let inFlight: Promise<void> | null = null;
  let lastEnded = Number.NEGATIVE_INFINITY;

  function refresh(): Promise<void> {
    inFlight ??= run().finally(() => {
      lastEnded = now();
      inFlight = null;
    });
    return inFlight;
  }

  function refreshIfStale(): Promise<void> {
    if (inFlight) return inFlight;
    if (now() - lastEnded < minIntervalMs) return Promise.resolve();
    return refresh();
  }

  return { refresh, refreshIfStale };
}
