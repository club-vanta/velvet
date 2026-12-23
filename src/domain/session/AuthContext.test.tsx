import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageProvider } from "@/lib/i18n";
import { makeMembership, makeUser, USERS } from "@/tests/factories";
import { AuthProvider, useAuth } from "./AuthContext";

type Answer = { data?: unknown; response: { status: number } };

const client = vi.hoisted(() => ({
  answers: [] as Answer[],
  get: vi.fn(),
  forbidden: null as (() => void) | null,
  token: "stub-token" as string | null,
  expireSession: vi.fn(() => Promise.resolve()),
}));

vi.mock("@/api/client", () => ({
  api: { GET: client.get },
  expireSession: client.expireSession,
  getAuthToken: () => client.token,
  setAuthToken: (token: string | null) => {
    client.token = token;
  },
  onOrgForbidden: (handler: () => void) => {
    client.forbidden = handler;
    return () => {
      client.forbidden = null;
    };
  },
}));

const ok = (data: unknown): Answer => ({ data, response: { status: 200 } });

function renderAuth() {
  return renderHook(() => useAuth(), {
    wrapper: ({ children }) => (
      <LanguageProvider>
        <AuthProvider>{children}</AuthProvider>
      </LanguageProvider>
    ),
  });
}

/** Renders signed in as `USERS.staff`, with the first userinfo answered. */
async function signedIn() {
  client.answers.push(ok(USERS.staff));
  const view = renderAuth();
  await waitFor(() => expect(view.result.current.user).not.toBeNull());
  client.get.mockClear();
  return view;
}

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => state,
  });
  document.dispatchEvent(new Event("visibilitychange"));
}

beforeEach(() => {
  client.answers = [];
  client.get.mockImplementation(() =>
    Promise.resolve(client.answers.shift() ?? ok(USERS.staff)),
  );
  client.expireSession.mockClear();
  client.token = "stub-token";
});

afterEach(() => vi.useRealTimers());

describe("refreshing the user", () => {
  it("asks userinfo once for several 403s together", async () => {
    await signedIn();
    act(() => {
      client.forbidden?.();
      client.forbidden?.();
      client.forbidden?.();
    });
    await waitFor(() => expect(client.get).toHaveBeenCalledTimes(1));
  });

  it("does not ask again for a 403 within 30 seconds of the last refresh", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    await signedIn();
    act(() => client.forbidden?.());
    await waitFor(() => expect(client.get).toHaveBeenCalledTimes(1));

    vi.setSystemTime(Date.now() + 29_000);
    await act(async () => client.forbidden?.());
    expect(client.get).toHaveBeenCalledTimes(1);

    vi.setSystemTime(Date.now() + 2_000);
    act(() => client.forbidden?.());
    await waitFor(() => expect(client.get).toHaveBeenCalledTimes(2));
  });

  it("loads new permissions when the tab comes back into view", async () => {
    const { result } = await signedIn();
    const promoted = makeUser({
      org_memberships: [makeMembership({ role: "ADMIN" })],
    });
    client.answers.push(ok(promoted));
    act(() => setVisibility("visible"));
    await waitFor(() =>
      expect(result.current.user?.org_memberships[0]?.role).toBe("ADMIN"),
    );
    expect(result.current.isLoading).toBe(false);
  });

  it("ignores the tab going out of view", async () => {
    await signedIn();
    act(() => setVisibility("hidden"));
    expect(client.get).not.toHaveBeenCalled();
  });

  it("keeps the same user object when nothing changed", async () => {
    const { result } = await signedIn();
    const before = result.current.user;
    await act(() => result.current.refreshUser());
    expect(result.current.user).toBe(before);
  });

  it("signs out when the refresh itself gets a 403", async () => {
    const { result } = await signedIn();
    client.answers.push({ response: { status: 403 } });
    await act(() => result.current.refreshUser());
    expect(client.expireSession).toHaveBeenCalledTimes(1);
    expect(result.current.user).toBeNull();
  });

  it("does not bring back a user who signed out during a refresh", async () => {
    const { result } = await signedIn();
    let answer: (a: Answer) => void = () => {};
    client.get.mockImplementationOnce(
      () => new Promise<Answer>((resolve) => (answer = resolve)),
    );
    let refresh: Promise<void> = Promise.resolve();
    act(() => {
      refresh = result.current.refreshUser();
    });
    act(() => result.current.logout());
    await act(async () => {
      answer(ok(USERS.orgAdmin));
      await refresh;
    });
    expect(result.current.user).toBeNull();
  });

  it("does not end a newer session with an older refresh's 403", async () => {
    const { result } = await signedIn();
    let answer: (a: Answer) => void = () => {};
    client.get.mockImplementationOnce(
      () => new Promise<Answer>((resolve) => (answer = resolve)),
    );
    let refresh: Promise<void> = Promise.resolve();
    act(() => {
      refresh = result.current.refreshUser();
    });
    act(() => result.current.logout());
    await act(async () => {
      answer({ response: { status: 403 } });
      await refresh;
    });
    expect(client.expireSession).not.toHaveBeenCalled();
  });

  it("listens for 403s only while signed in", async () => {
    const { result } = await signedIn();
    expect(client.forbidden).not.toBeNull();
    act(() => result.current.logout());
    expect(client.forbidden).toBeNull();
  });
});
