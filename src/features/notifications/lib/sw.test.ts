// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import swSource from "../../../../public/sw.js?raw";

const ORIGIN = "https://velvet.example";

type Handler = (event: unknown) => void;

interface FakeWindow {
  url: string;
  navigate: ReturnType<typeof vi.fn>;
  focus: ReturnType<typeof vi.fn>;
}

function makeWindow(url: string, navigates = true): FakeWindow {
  const win: FakeWindow = {
    url,
    navigate: vi.fn(),
    focus: vi.fn().mockResolvedValue(undefined),
  };
  win.navigate.mockImplementation(
    navigates
      ? () => Promise.resolve(win)
      : () => Promise.reject(new TypeError("not controlled")),
  );
  return win;
}

function loadWorker(windows: FakeWindow[] = []) {
  const handlers = new Map<string, Handler>();
  const self = {
    addEventListener: (type: string, handler: Handler) =>
      handlers.set(type, handler),
    registration: { showNotification: vi.fn().mockResolvedValue(undefined) },
    clients: {
      matchAll: vi.fn().mockResolvedValue(windows),
      openWindow: vi.fn().mockResolvedValue(null),
      claim: vi.fn().mockResolvedValue(undefined),
    },
    location: { origin: ORIGIN },
    skipWaiting: vi.fn(),
  };
  new Function("self", swSource)(self);

  async function fire(type: string, event: Record<string, unknown>) {
    const waits: Promise<unknown>[] = [];
    const handler = handlers.get(type);
    if (!handler) throw new Error(`no ${type} handler`);
    handler({ ...event, waitUntil: (p: Promise<unknown>) => waits.push(p) });
    await Promise.all(waits);
  }

  async function push(data: { json: () => unknown } | null) {
    await fire("push", { data });
  }

  function click(url: unknown) {
    const notification = { close: vi.fn(), data: { url } };
    return { notification, done: fire("notificationclick", { notification }) };
  }

  return { self, fire, push, click };
}

const payload = {
  v: 1,
  title: "3 solicitudes nuevas para Alter #12",
  body: "Pendientes de revisar: 5",
  tag: "registration-requests:m1",
  url: "/meetups/m1?tab=requests&org=o1",
};

describe("sw.js", () => {
  it("skips waiting on install and claims clients on activate", async () => {
    const sw = loadWorker();
    await sw.fire("install", {});
    await sw.fire("activate", {});
    expect(sw.self.skipWaiting).toHaveBeenCalledTimes(1);
    expect(sw.self.clients.claim).toHaveBeenCalledTimes(1);
  });

  it("shows the payload's title, body and tag with renotify", async () => {
    const sw = loadWorker();
    await sw.push({ json: () => payload });
    expect(sw.self.registration.showNotification).toHaveBeenCalledWith(
      payload.title,
      {
        body: payload.body,
        tag: payload.tag,
        renotify: true,
        icon: "/icons/icon-192.png",
        data: { url: payload.url },
      },
    );
  });

  it("shows a generic notification for a payload it cannot read", async () => {
    const unreadable = [
      { json: () => JSON.parse("not json") },
      { json: () => ({ ...payload, v: 2 }) },
      null,
    ];
    for (const data of unreadable) {
      const sw = loadWorker();
      await sw.push(data);
      expect(sw.self.registration.showNotification).toHaveBeenCalledWith(
        "Velvet",
        { icon: "/icons/icon-192.png", data: { url: "/dashboard" } },
      );
    }
  });

  it("navigates and focuses an open window on click", async () => {
    const win = makeWindow(`${ORIGIN}/guests`);
    const sw = loadWorker([win]);
    const { notification, done } = sw.click(payload.url);
    await done;
    expect(notification.close).toHaveBeenCalled();
    expect(win.navigate).toHaveBeenCalledWith(`${ORIGIN}${payload.url}`);
    expect(win.focus).toHaveBeenCalled();
    expect(sw.self.clients.openWindow).not.toHaveBeenCalled();
  });

  it("does not open a second window when focus fails but navigate works", async () => {
    const win = makeWindow(`${ORIGIN}/guests`);
    win.focus.mockRejectedValue(new TypeError("no user activation"));
    const sw = loadWorker([win]);
    await sw.click(payload.url).done;
    expect(win.navigate).toHaveBeenCalledWith(`${ORIGIN}${payload.url}`);
    expect(sw.self.clients.openWindow).not.toHaveBeenCalled();
  });

  it("focuses the window before navigating it", async () => {
    const win = makeWindow(`${ORIGIN}/guests`);
    const sw = loadWorker([win]);
    await sw.click(payload.url).done;
    expect(win.focus.mock.invocationCallOrder[0]).toBeLessThan(
      win.navigate.mock.invocationCallOrder[0],
    );
  });

  it("opens a window when none is open", async () => {
    const sw = loadWorker([]);
    await sw.click(payload.url).done;
    expect(sw.self.clients.openWindow).toHaveBeenCalledWith(
      `${ORIGIN}${payload.url}`,
    );
  });

  it("ignores windows of other origins", async () => {
    const sw = loadWorker([makeWindow("https://other.example/")]);
    await sw.click(payload.url).done;
    expect(sw.self.clients.openWindow).toHaveBeenCalledTimes(1);
  });

  it("opens a window when navigate fails", async () => {
    const win = makeWindow(`${ORIGIN}/guests`, false);
    const sw = loadWorker([win]);
    await sw.click(payload.url).done;
    expect(sw.self.clients.openWindow).toHaveBeenCalledWith(
      `${ORIGIN}${payload.url}`,
    );
  });

  it("closes the notification on click", async () => {
    const sw = loadWorker();
    const { notification, done } = sw.click(payload.url);
    await done;
    expect(notification.close).toHaveBeenCalledTimes(1);
  });

  it("resolves the url against its own origin and ignores absolute urls of other origins", async () => {
    const cases: [unknown, string][] = [
      ["/meetups/x?tab=requests", `${ORIGIN}/meetups/x?tab=requests`],
      ["https://evil.example/", `${ORIGIN}/dashboard`],
      ["//evil.example/x", `${ORIGIN}/dashboard`],
      ["http://[bad", `${ORIGIN}/dashboard`],
      ["javascript:alert(1)", `${ORIGIN}/dashboard`],
      ["data:text/html,<script>alert(1)</script>", `${ORIGIN}/dashboard`],
      [undefined, `${ORIGIN}/dashboard`],
    ];
    for (const [raw, expected] of cases) {
      const sw = loadWorker();
      await sw.click(raw).done;
      expect(sw.self.clients.openWindow).toHaveBeenCalledWith(expected);
    }
  });
});
