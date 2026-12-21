// Service worker for new sign-up alerts.
// It shows the notification the backend pushes and opens Velvet when it is tapped.
// It has no cache and no fetch handler: it never serves or stores a page.
// The text is already localized and written by the backend, so nothing is translated here.
// It cannot renew a subscription on its own (the login token lives in localStorage),
// so the app re-syncs the subscription on every load.

const FALLBACK_URL = "/dashboard";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Every push must show something, or the browser shows its own generic notice.
function readPayload(event) {
  try {
    const data = event.data ? event.data.json() : null;
    if (data && data.v === 1 && typeof data.title === "string") {
      return data;
    }
  } catch {
    // Not JSON: fall through to the generic notification.
  }
  return null;
}

self.addEventListener("push", (event) => {
  const payload = readPayload(event);
  const title = payload ? payload.title : "Velvet";
  const options = {
    icon: "/icons/icon-192.png",
    data: { url: payload ? payload.url : FALLBACK_URL },
  };
  if (payload) {
    options.body = typeof payload.body === "string" ? payload.body : undefined;
    options.tag = typeof payload.tag === "string" ? payload.tag : undefined;
    options.renotify = Boolean(options.tag);
  }
  event.waitUntil(self.registration.showNotification(title, options));
});

// Only same-origin targets are allowed: anything else opens the dashboard.
function resolveUrl(raw) {
  try {
    const url = new URL(
      typeof raw === "string" ? raw : "",
      self.location.origin,
    );
    if (typeof raw === "string" && url.origin === self.location.origin) {
      return url.href;
    }
  } catch {
    // Unparseable: use the fallback.
  }
  return new URL(FALLBACK_URL, self.location.origin).href;
}

async function openTarget(url) {
  const windows = await self.clients.matchAll({
    type: "window",
    includeUncontrolled: true,
  });
  const open = windows.find(
    (w) => new URL(w.url).origin === self.location.origin,
  );
  if (open) {
    // Focus first: the tap's user activation may expire while the page loads.
    // A window that cannot be focused or navigated falls through to a new one.
    try {
      await open.focus();
    } catch {
      // Focus is a nicety: still try to navigate.
    }
    try {
      await open.navigate(url);
      return;
    } catch {
      // An uncontrolled window cannot navigate: open a new one.
    }
  }
  await self.clients.openWindow(url);
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = resolveUrl(
    event.notification.data && event.notification.data.url,
  );
  event.waitUntil(openTarget(url));
});
