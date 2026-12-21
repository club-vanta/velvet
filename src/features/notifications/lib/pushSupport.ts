export type DeviceSupport = "supported" | "needs-install" | "unsupported";

interface NavigatorLike {
  userAgent: string;
  platform?: string;
  maxTouchPoints?: number;
  standalone?: boolean;
}

/** iPhone, iPod, iPad, and the iPad that reports itself as a Mac. */
export function isIos(nav: NavigatorLike): boolean {
  if (/iPhone|iPad|iPod/.test(nav.userAgent)) return true;
  return nav.platform === "MacIntel" && (nav.maxTouchPoints ?? 0) > 1;
}

/** True when the page runs from the home screen icon, not a browser tab. */
export function isStandalone(win: {
  matchMedia?: (query: string) => { matches: boolean };
  navigator: NavigatorLike;
}): boolean {
  return (
    win.matchMedia?.("(display-mode: standalone)").matches === true ||
    win.navigator.standalone === true
  );
}

/**
 * Web Push needs a service worker, the Push API and notifications.
 * iOS only has them in an installed web app, so it is told to install first.
 */
export function deviceSupport(win: {
  navigator: NavigatorLike & { serviceWorker?: unknown };
  matchMedia?: (query: string) => { matches: boolean };
  PushManager?: unknown;
  Notification?: unknown;
}): DeviceSupport {
  const hasPush =
    "serviceWorker" in win.navigator &&
    win.PushManager !== undefined &&
    win.Notification !== undefined;
  if (hasPush) return "supported";
  if (isIos(win.navigator) && !isStandalone(win)) return "needs-install";
  return "unsupported";
}
