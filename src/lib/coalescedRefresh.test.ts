import { describe, expect, it, vi } from "vitest";
import { createCoalescedRefresh } from "./coalescedRefresh";

function setup() {
  let clock = 0;
  let finish: () => void = () => {};
  const run = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  const refresher = createCoalescedRefresh(run, {
    minIntervalMs: 30_000,
    now: () => clock,
  });
  return {
    run,
    ...refresher,
    finish: () => finish(),
    advance: (ms: number) => {
      clock += ms;
    },
  };
}

describe("createCoalescedRefresh", () => {
  it("runs once for several calls made together", async () => {
    const r = setup();
    const calls = [r.refreshIfStale(), r.refreshIfStale(), r.refresh()];
    r.finish();
    await Promise.all(calls);
    expect(r.run).toHaveBeenCalledTimes(1);
  });

  it("skips a stale-only refresh within the interval of the last one", async () => {
    const r = setup();
    const first = r.refreshIfStale();
    r.finish();
    await first;
    r.advance(29_999);
    await r.refreshIfStale();
    expect(r.run).toHaveBeenCalledTimes(1);
  });

  it("refreshes again once the interval has passed", async () => {
    const r = setup();
    const first = r.refreshIfStale();
    r.finish();
    await first;
    r.advance(30_000);
    const second = r.refreshIfStale();
    r.finish();
    await second;
    expect(r.run).toHaveBeenCalledTimes(2);
  });

  it("always refreshes when asked directly, even within the interval", async () => {
    const r = setup();
    const first = r.refresh();
    r.finish();
    await first;
    const second = r.refresh();
    r.finish();
    await second;
    expect(r.run).toHaveBeenCalledTimes(2);
  });
});
