import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { LanguageProvider } from "@/lib/i18n";
import { pushConfigKey } from "@/api/queryKeys";
import { makeUser } from "@/tests/factories";
import {
  PushEndpointTakenError,
  useDeletePushSubscription,
  useSavePushSubscription,
} from "./usePushSubscriptionMutations";

const mockApiPut = vi.fn();
const mockApiDelete = vi.fn();
vi.mock("@/api/client", () => ({
  api: {
    PUT: (...a: unknown[]) => mockApiPut(...a),
    DELETE: (...a: unknown[]) => mockApiDelete(...a),
  },
}));

const user = makeUser();
vi.mock("@/domain/session", () => ({ useAuth: () => ({ user }) }));

function fakeSubscription(keys: Record<string, string> | undefined) {
  return {
    endpoint: "https://fcm.googleapis.com/fcm/send/abc",
    toJSON: () => ({ endpoint: "ignored", expirationTime: null, keys }),
  } as unknown as PushSubscription;
}

function setup<T>(useHook: () => T) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <LanguageProvider>{children}</LanguageProvider>
    </QueryClientProvider>
  );
  return { ...renderHook(useHook, { wrapper }), invalidate };
}

describe("useSavePushSubscription", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("lang", "es");
  });

  it("sends the exact body with the UI language", async () => {
    mockApiPut.mockResolvedValue({ response: { ok: true, status: 204 } });
    const { result } = setup(useSavePushSubscription);
    await act(() =>
      result.current.mutateAsync(
        fakeSubscription({ p256dh: "P-key", auth: "A-key" }),
      ),
    );
    expect(mockApiPut).toHaveBeenCalledWith("/push/subscriptions", {
      body: {
        endpoint: "https://fcm.googleapis.com/fcm/send/abc",
        keys: { p256dh: "P-key", auth: "A-key" },
        lang: "es",
      },
    });
  });

  it("refuses to send a body without keys", async () => {
    const { result } = setup(useSavePushSubscription);
    await act(async () => {
      await expect(
        result.current.mutateAsync(fakeSubscription({ p256dh: "P-key" })),
      ).rejects.toThrow();
    });
    expect(mockApiPut).not.toHaveBeenCalled();
  });

  it("refreshes the push config when the backend says push is disabled", async () => {
    mockApiPut.mockResolvedValue({
      error: { detail: "push_disabled" },
      response: { ok: false, status: 409 },
    });
    const { result, invalidate } = setup(useSavePushSubscription);
    await act(async () => {
      await expect(
        result.current.mutateAsync(
          fakeSubscription({ p256dh: "P", auth: "A" }),
        ),
      ).rejects.toThrow();
    });
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: pushConfigKey(user.id),
    });
  });

  it("throws a typed error when the endpoint belongs to another user", async () => {
    mockApiPut.mockResolvedValue({
      error: { detail: "push_endpoint_taken" },
      response: { ok: false, status: 409 },
    });
    const { result } = setup(useSavePushSubscription);
    await act(async () => {
      await expect(
        result.current.mutateAsync(
          fakeSubscription({ p256dh: "P", auth: "A" }),
        ),
      ).rejects.toBeInstanceOf(PushEndpointTakenError);
    });
  });

  it("explains an unsupported push service", async () => {
    mockApiPut.mockResolvedValue({
      error: { detail: "unsupported_push_service" },
      response: { ok: false, status: 422 },
    });
    const { result } = setup(useSavePushSubscription);
    await act(async () => {
      await expect(
        result.current.mutateAsync(
          fakeSubscription({ p256dh: "P", auth: "A" }),
        ),
      ).rejects.toThrow("Este navegador no puede recibir avisos.");
    });
  });
});

describe("useDeletePushSubscription", () => {
  beforeEach(() => vi.clearAllMocks());

  it("sends the endpoint as the body", async () => {
    mockApiDelete.mockResolvedValue({ response: { ok: true, status: 204 } });
    const { result } = setup(useDeletePushSubscription);
    await act(() => result.current.mutateAsync("https://push.example/1"));
    expect(mockApiDelete).toHaveBeenCalledWith("/push/subscriptions", {
      body: { endpoint: "https://push.example/1" },
    });
  });
});
