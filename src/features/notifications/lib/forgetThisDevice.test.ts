import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forgetLocalSubscription, forgetThisDevice } from "./forgetThisDevice";
import { pushBrowser } from "./pushBrowser";

const mockDelete = vi.fn();
vi.mock("@/api/client", () => ({
  api: { DELETE: (...a: unknown[]) => mockDelete(...a) },
}));

const subscription = {
  endpoint: "https://push.example/1",
} as unknown as PushSubscription;

describe("forgetThisDevice", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    vi.spyOn(pushBrowser, "support").mockReturnValue("supported");
    vi.spyOn(pushBrowser, "getSubscription").mockResolvedValue(subscription);
    vi.spyOn(pushBrowser, "unsubscribe").mockResolvedValue(true);
    mockDelete.mockResolvedValue({ response: { ok: true } });
  });
  afterEach(() => vi.useRealTimers());

  it("deletes the endpoint on the server, then unsubscribes", async () => {
    await forgetThisDevice();
    expect(mockDelete).toHaveBeenCalledWith("/push/subscriptions", {
      body: { endpoint: "https://push.example/1" },
      signal: expect.any(AbortSignal),
    });
    expect(pushBrowser.unsubscribe).toHaveBeenCalledWith(subscription);
  });

  it("does nothing without a subscription or on an unsupported browser", async () => {
    vi.spyOn(pushBrowser, "getSubscription").mockResolvedValue(null);
    await forgetThisDevice();
    vi.spyOn(pushBrowser, "support").mockReturnValue("unsupported");
    await forgetThisDevice();
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it("does not throw when the request fails", async () => {
    mockDelete.mockRejectedValue(new Error("offline"));
    await expect(forgetThisDevice()).resolves.toBeUndefined();
  });

  it("unsubscribes locally even when the request fails", async () => {
    mockDelete.mockRejectedValue(new Error("offline"));
    await forgetThisDevice();
    expect(pushBrowser.unsubscribe).toHaveBeenCalledWith(subscription);
  });

  it("aborts a slow request at the timeout, so it cannot go out later", async () => {
    vi.useFakeTimers();
    mockDelete.mockReturnValue(new Promise(() => {}));
    const done = forgetThisDevice();
    await vi.advanceTimersByTimeAsync(2000);
    await done;
    const { signal } = mockDelete.mock.calls[0][1] as { signal: AbortSignal };
    expect(signal.aborted).toBe(true);
  });

  it("gives up after two seconds", async () => {
    vi.useFakeTimers();
    mockDelete.mockReturnValue(new Promise(() => {}));
    const done = forgetThisDevice();
    await vi.advanceTimersByTimeAsync(2000);
    await expect(done).resolves.toBeUndefined();
  });
});

describe("forgetLocalSubscription", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    vi.spyOn(pushBrowser, "support").mockReturnValue("supported");
    vi.spyOn(pushBrowser, "getSubscription").mockResolvedValue(subscription);
    vi.spyOn(pushBrowser, "unsubscribe").mockResolvedValue(true);
  });

  it("unsubscribes the browser without calling the server", async () => {
    await forgetLocalSubscription();
    expect(pushBrowser.unsubscribe).toHaveBeenCalledWith(subscription);
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it("does nothing on an unsupported browser and never throws", async () => {
    vi.spyOn(pushBrowser, "support").mockReturnValue("unsupported");
    await forgetLocalSubscription();
    expect(pushBrowser.unsubscribe).not.toHaveBeenCalled();
    vi.spyOn(pushBrowser, "support").mockReturnValue("supported");
    vi.spyOn(pushBrowser, "getSubscription").mockRejectedValue(new Error("x"));
    await expect(forgetLocalSubscription()).resolves.toBeUndefined();
  });
});
