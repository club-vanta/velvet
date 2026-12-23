import { beforeEach, describe, expect, it, vi } from "vitest";
import { api, onOrgForbidden, onSessionExpired, setAuthToken } from "./client";
import { NetworkError } from "./errors";

const offline = () => Promise.reject(new TypeError("Failed to fetch"));
const status = (code: number) => () =>
  Promise.resolve(
    new Response(JSON.stringify({ detail: "x" }), { status: code }),
  );

describe("api client", () => {
  beforeEach(() => {
    localStorage.clear();
    setAuthToken(null);
  });

  it("turns a failed fetch into a NetworkError in the UI language", async () => {
    localStorage.setItem("lang", "en");
    const request = api.GET("/auth/userinfo", { fetch: offline });
    await expect(request).rejects.toBeInstanceOf(NetworkError);
    await expect(request).rejects.toThrow(
      "Could not reach the server.\nCheck your connection.",
    );
  });

  it("rethrows errors that are not network failures", async () => {
    const aborted = new DOMException("Aborted", "AbortError");
    const fetch = vi.fn(() => Promise.reject(aborted));
    await expect(api.GET("/auth/userinfo", { fetch })).rejects.toBe(aborted);
  });

  it("signs out when an authenticated request gets a 401", async () => {
    setAuthToken("expired");
    await api.GET("/auth/userinfo", { fetch: status(401) });
    expect(localStorage.getItem("auth_token")).toBeNull();
  });

  it("runs the registered cleanup when a 401 ends the session", async () => {
    const cleanup = vi.fn(() => Promise.resolve());
    onSessionExpired(cleanup);
    setAuthToken("expired");
    await api.GET("/auth/userinfo", { fetch: status(401) });
    expect(cleanup).toHaveBeenCalledTimes(1);
    onSessionExpired(() => Promise.resolve());
  });

  it("still signs out when the cleanup fails", async () => {
    onSessionExpired(() => Promise.reject(new Error("boom")));
    setAuthToken("expired");
    await api.GET("/auth/userinfo", { fetch: status(401) });
    expect(localStorage.getItem("auth_token")).toBeNull();
    onSessionExpired(() => Promise.resolve());
  });

  it("keeps the token on a 401 from the login endpoint", async () => {
    setAuthToken("current");
    await api.POST("/auth/token", {
      fetch: status(401),
      body: { username: "door", password: "wrong", scope: "" },
    });
    expect(localStorage.getItem("auth_token")).toBe("current");
  });

  it("keeps the token on other errors", async () => {
    setAuthToken("current");
    await api.GET("/auth/userinfo", { fetch: status(403) });
    expect(localStorage.getItem("auth_token")).toBe("current");
  });

  describe("on a 403", () => {
    const orgRoute = (fetch: () => Promise<Response>) =>
      api.GET("/organizations/{org_id}/api-tokens", {
        params: { path: { org_id: "org-1" } },
        fetch,
      });

    it("tells the registered handler when an org route refuses", async () => {
      const handler = vi.fn();
      const off = onOrgForbidden(handler);
      setAuthToken("current");
      await orgRoute(status(403));
      expect(handler).toHaveBeenCalledTimes(1);
      off();
    });

    it("ignores 403s outside org routes, other statuses and anonymous calls", async () => {
      const handler = vi.fn();
      const off = onOrgForbidden(handler);
      setAuthToken("current");
      await api.GET("/auth/userinfo", { fetch: status(403) });
      await orgRoute(status(404));
      setAuthToken(null);
      await orgRoute(status(403));
      expect(handler).not.toHaveBeenCalled();
      off();
    });

    it("stops telling a handler once it is removed", async () => {
      const handler = vi.fn();
      onOrgForbidden(handler)();
      setAuthToken("current");
      await orgRoute(status(403));
      expect(handler).not.toHaveBeenCalled();
    });
  });
});
