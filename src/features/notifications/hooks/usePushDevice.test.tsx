import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { LanguageProvider } from "@/lib/i18n";
import { makeUser } from "@/tests/factories";
import { pushBrowser } from "../lib/pushBrowser";
import { isTurnedOff } from "../lib/promptDismissal";
import { usePushDevice } from "./usePushDevice";

const mockGet = vi.fn();
const mockPut = vi.fn();
const mockDelete = vi.fn();
vi.mock("@/api/client", () => ({
  api: {
    GET: (...a: unknown[]) => mockGet(...a),
    PUT: (...a: unknown[]) => mockPut(...a),
    DELETE: (...a: unknown[]) => mockDelete(...a),
  },
}));
vi.mock("@/domain/session", () => ({ useAuth: () => ({ user: makeUser() }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

// 65 bytes of 1, as base64url: the shape of a real VAPID public key.
const KEY =
  "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE";
const OLD_KEY =
  "AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgI";

function keyBuffer(key: string): ArrayBuffer {
  const bin = atob(
    key
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(Math.ceil(key.length / 4) * 4, "="),
  );
  return Uint8Array.from(bin, (c) => c.charCodeAt(0)).buffer;
}

function fakeSubscription(endpoint: string, key = KEY) {
  return {
    endpoint,
    options: { applicationServerKey: keyBuffer(key) },
    toJSON: () => ({ endpoint, keys: { p256dh: "P", auth: "A" } }),
  } as unknown as PushSubscription;
}

const registration = {} as ServiceWorkerRegistration;

function mockBrowser(opts: {
  support?: "supported" | "needs-install" | "unsupported";
  permission?: NotificationPermission;
  subscription?: PushSubscription | null;
  requested?: NotificationPermission;
}) {
  const calls: string[] = [];
  const log = <T,>(name: string, value: T) =>
    vi.fn(() => {
      calls.push(name);
      return value;
    });
  vi.spyOn(pushBrowser, "support").mockReturnValue(opts.support ?? "supported");
  vi.spyOn(pushBrowser, "permission").mockReturnValue(
    opts.permission ?? "default",
  );
  vi.spyOn(pushBrowser, "requestPermission").mockImplementation(
    log("requestPermission", Promise.resolve(opts.requested ?? "granted")),
  );
  vi.spyOn(pushBrowser, "register").mockImplementation(
    log("register", Promise.resolve(registration)),
  );
  vi.spyOn(pushBrowser, "ready").mockImplementation(
    log("ready", Promise.resolve(registration)),
  );
  vi.spyOn(pushBrowser, "getSubscription").mockResolvedValue(
    opts.subscription ?? null,
  );
  vi.spyOn(pushBrowser, "subscribe").mockImplementation(() => {
    calls.push("subscribe");
    return Promise.resolve(fakeSubscription("https://push.example/new"));
  });
  vi.spyOn(pushBrowser, "unsubscribe").mockResolvedValue(true);
  return calls;
}

function setup(
  client = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  }),
) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <LanguageProvider>{children}</LanguageProvider>
    </QueryClientProvider>
  );
  return { client, ...renderHook(() => usePushDevice(), { wrapper }) };
}

const ok = { response: { ok: true, status: 204 } };

describe("usePushDevice", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    localStorage.setItem("lang", "en");
    mockGet.mockResolvedValue({
      data: { enabled: true, public_key: KEY, eligible: true },
      response: { ok: true },
    });
    mockPut.mockResolvedValue(ok);
    mockDelete.mockResolvedValue(ok);
  });

  it.each([
    ["unsupported", { support: "unsupported" as const }, "unsupported"],
    ["needs-install", { support: "needs-install" as const }, "needs-install"],
    ["denied", { permission: "denied" as const }, "denied"],
    ["off with permission default", { permission: "default" as const }, "off"],
    [
      "off with permission granted and no subscription",
      { permission: "granted" as const },
      "off",
    ],
    [
      "on",
      {
        permission: "granted" as const,
        subscription: fakeSubscription("https://push.example/1"),
      },
      "on",
    ],
  ])("starts as %s", async (_name, opts, expected) => {
    mockBrowser(opts);
    const { result } = setup();
    await waitFor(() => expect(result.current.state).toBe(expected));
  });

  it("does nothing when push is disabled or the user is not eligible", async () => {
    mockBrowser({ permission: "granted" });
    mockGet.mockResolvedValue({
      data: { enabled: true, public_key: KEY, eligible: false },
      response: { ok: true },
    });
    const { result } = setup();
    await waitFor(() => expect(mockGet).toHaveBeenCalled());
    expect(result.current.available).toBe(false);
    expect(result.current.state).toBeUndefined();
    expect(pushBrowser.register).not.toHaveBeenCalled();
  });

  it("registers the worker on mount without asking for permission", async () => {
    mockBrowser({ permission: "default" });
    setup();
    await waitFor(() => expect(pushBrowser.register).toHaveBeenCalledTimes(1));
    expect(pushBrowser.requestPermission).not.toHaveBeenCalled();
  });

  it("asks for permission first when enabling, then only registers, waits for the worker and subscribes", async () => {
    const calls = mockBrowser({ permission: "default" });
    const { result } = setup();
    await waitFor(() => expect(result.current.state).toBe("off"));
    calls.length = 0;
    await act(() => result.current.enable());
    expect(calls).toEqual([
      "requestPermission",
      "register",
      "ready",
      "subscribe",
    ]);
  });

  it("stays denied and sends nothing when the permission is denied", async () => {
    mockBrowser({ permission: "default", requested: "denied" });
    const { result } = setup();
    await waitFor(() => expect(result.current.state).toBe("off"));
    await act(() => result.current.enable());
    await waitFor(() => expect(result.current.state).toBe("denied"));
    expect(mockPut).not.toHaveBeenCalled();
    expect(pushBrowser.subscribe).not.toHaveBeenCalled();
  });

  it("subscribes with the public key, saves it and turns on", async () => {
    mockBrowser({ permission: "default" });
    const { result } = setup();
    await waitFor(() => expect(result.current.state).toBe("off"));
    await act(() => result.current.enable());
    expect(pushBrowser.subscribe).toHaveBeenCalledWith(registration, KEY);
    expect(mockPut).toHaveBeenCalledWith("/push/subscriptions", {
      body: {
        endpoint: "https://push.example/new",
        keys: { p256dh: "P", auth: "A" },
        lang: "en",
      },
    });
    await waitFor(() => expect(result.current.state).toBe("on"));
    expect(toast.success).toHaveBeenCalledWith(
      "Done: this device will get an alert when someone signs up on the website.",
    );
  });

  it("removes the subscription and shows an error when saving fails", async () => {
    mockBrowser({ permission: "default" });
    mockPut.mockResolvedValue({
      error: "Bad Gateway",
      response: { ok: false, status: 502 },
    });
    const { result } = setup();
    await waitFor(() => expect(result.current.state).toBe("off"));
    await act(() => result.current.enable());
    expect(pushBrowser.unsubscribe).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(
      "Could not turn on alerts. Try again.",
    );
    expect(result.current.state).toBe("off");
  });

  it("retries once with a fresh subscription when the endpoint belongs to another user", async () => {
    mockBrowser({ permission: "default" });
    mockPut
      .mockResolvedValueOnce({
        error: { detail: "push_endpoint_taken" },
        response: { ok: false, status: 409 },
      })
      .mockResolvedValueOnce(ok);
    const { result } = setup();
    await waitFor(() => expect(result.current.state).toBe("off"));
    await act(() => result.current.enable());
    expect(pushBrowser.subscribe).toHaveBeenCalledTimes(2);
    expect(pushBrowser.unsubscribe).toHaveBeenCalledTimes(1);
    expect(mockPut).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(result.current.state).toBe("on"));
  });

  it("shows the generic error when the retry is also taken", async () => {
    mockBrowser({ permission: "default" });
    mockPut.mockResolvedValue({
      error: { detail: "push_endpoint_taken" },
      response: { ok: false, status: 409 },
    });
    const { result } = setup();
    await waitFor(() => expect(result.current.state).toBe("off"));
    await act(() => result.current.enable());
    expect(pushBrowser.subscribe).toHaveBeenCalledTimes(2);
    expect(pushBrowser.unsubscribe).toHaveBeenCalledTimes(2);
    expect(toast.error).toHaveBeenCalledWith(
      "Could not turn on alerts. Try again.",
    );
  });

  it("unsubscribes and deletes the endpoint when turning off", async () => {
    const existing = fakeSubscription("https://push.example/1");
    mockBrowser({ permission: "granted", subscription: existing });
    const { result } = setup();
    await waitFor(() => expect(result.current.state).toBe("on"));
    await act(() => result.current.disable());
    expect(mockDelete).toHaveBeenCalledWith("/push/subscriptions", {
      body: { endpoint: "https://push.example/1" },
    });
    expect(pushBrowser.unsubscribe).toHaveBeenCalledWith(existing);
    await waitFor(() => expect(result.current.state).toBe("off"));
  });

  it("remembers the turn off, and forgets it when alerts are turned on again", async () => {
    mockBrowser({
      permission: "granted",
      subscription: fakeSubscription("https://push.example/1"),
    });
    const { result } = setup();
    await waitFor(() => expect(result.current.state).toBe("on"));
    await act(() => result.current.disable());
    expect(isTurnedOff(makeUser().id)).toBe(true);
    await act(() => result.current.enable());
    expect(isTurnedOff(makeUser().id)).toBe(false);
  });

  it("shares the busy flag between two components", async () => {
    mockBrowser({ permission: "default" });
    let finishPermission: (p: NotificationPermission) => void = () => {};
    vi.spyOn(pushBrowser, "requestPermission").mockImplementation(
      () => new Promise((resolve) => (finishPermission = resolve)),
    );
    const first = setup();
    await waitFor(() => expect(first.result.current.state).toBe("off"));
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={first.client}>
        <LanguageProvider>{children}</LanguageProvider>
      </QueryClientProvider>
    );
    const second = renderHook(() => usePushDevice(), { wrapper });
    let enabling: Promise<void> = Promise.resolve();
    act(() => {
      enabling = first.result.current.enable();
    });
    await waitFor(() => expect(second.result.current.busy).toBe(true));
    finishPermission("denied");
    await act(() => enabling);
    await waitFor(() => expect(second.result.current.busy).toBe(false));
  });

  it("replaces a subscription made with an old key", async () => {
    const old = fakeSubscription("https://push.example/old", OLD_KEY);
    mockBrowser({ permission: "granted", subscription: old });
    setup();
    await waitFor(() => expect(mockPut).toHaveBeenCalledTimes(1));
    expect(mockDelete).toHaveBeenCalledWith("/push/subscriptions", {
      body: { endpoint: "https://push.example/old" },
    });
    expect(pushBrowser.unsubscribe).toHaveBeenCalledWith(old);
    expect(pushBrowser.subscribe).toHaveBeenCalledWith(registration, KEY);
  });

  it("saves a subscription with the same key once per session", async () => {
    mockBrowser({
      permission: "granted",
      subscription: fakeSubscription("https://push.example/1"),
    });
    const first = setup();
    await waitFor(() => expect(mockPut).toHaveBeenCalledTimes(1));
    // A second component (the bell next to the banner) and a re-render do not repeat it.
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={first.client}>
        <LanguageProvider>{children}</LanguageProvider>
      </QueryClientProvider>
    );
    renderHook(() => usePushDevice(), { wrapper });
    first.rerender();
    await new Promise((r) => setTimeout(r, 20));
    expect(mockPut).toHaveBeenCalledTimes(1);
    expect(pushBrowser.unsubscribe).not.toHaveBeenCalled();
  });

  it("waits for the running sync before enabling, so the two do not race", async () => {
    let finishRegister: () => void = () => {};
    const calls = mockBrowser({ permission: "default" });
    // Only the first call (the sync on mount) waits; later ones resolve.
    vi.spyOn(pushBrowser, "register")
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            calls.push("register");
            finishRegister = () => resolve({} as ServiceWorkerRegistration);
          }),
      )
      .mockResolvedValue({} as ServiceWorkerRegistration);
    const { result } = setup();
    await waitFor(() => expect(result.current.available).toBe(true));
    await waitFor(() => expect(calls).toContain("register"));
    calls.length = 0;
    let enabling: Promise<void> = Promise.resolve();
    act(() => {
      enabling = result.current.enable();
    });
    await waitFor(() => expect(calls).toContain("requestPermission"));
    expect(calls).not.toContain("subscribe");
    finishRegister();
    await act(() => enabling);
    expect(calls).toContain("subscribe");
  });

  it("still turns off locally when the server delete fails", async () => {
    const existing = fakeSubscription("https://push.example/1");
    mockBrowser({ permission: "granted", subscription: existing });
    const { result } = setup();
    await waitFor(() => expect(result.current.state).toBe("on"));
    mockDelete.mockResolvedValue({ response: { ok: false, status: 500 } });
    await act(() => result.current.disable());
    expect(pushBrowser.unsubscribe).toHaveBeenCalledWith(existing);
    await waitFor(() => expect(result.current.state).toBe("off"));
  });

  it("keeps an existing subscription when a re-sync fails for a transient reason", async () => {
    mockBrowser({
      permission: "granted",
      subscription: fakeSubscription("https://push.example/1"),
    });
    mockPut.mockResolvedValue({
      error: "Bad Gateway",
      response: { ok: false, status: 502 },
    });
    const { result } = setup();
    await waitFor(() => expect(mockPut).toHaveBeenCalled());
    expect(pushBrowser.unsubscribe).not.toHaveBeenCalled();
    await waitFor(() => expect(result.current.state).toBe("on"));
  });
});
