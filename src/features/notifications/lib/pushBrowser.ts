import { base64UrlToBytes } from "./base64url";
import { deviceSupport, type DeviceSupport } from "./pushSupport";

/**
 * Every call that touches the browser's push APIs, one line each.
 * It is an object so Cypress specs can stub a method: `cy.stub(pushBrowser, "permission")`.
 */
export const pushBrowser = {
  support: (): DeviceSupport => deviceSupport(window),
  permission: (): NotificationPermission => Notification.permission,
  requestPermission: (): Promise<NotificationPermission> =>
    Notification.requestPermission(),
  registration: (): Promise<ServiceWorkerRegistration | undefined> =>
    navigator.serviceWorker.getRegistration("/"),
  register: (): Promise<ServiceWorkerRegistration> =>
    navigator.serviceWorker.register("/sw.js", { scope: "/" }),
  ready: (): Promise<ServiceWorkerRegistration> =>
    navigator.serviceWorker.ready,
  getSubscription: async (): Promise<PushSubscription | null> =>
    (
      await navigator.serviceWorker.getRegistration("/")
    )?.pushManager.getSubscription() ?? null,
  subscribe: (
    registration: ServiceWorkerRegistration,
    publicKey: string,
  ): Promise<PushSubscription> =>
    registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToBytes(publicKey),
    }),
  unsubscribe: (subscription: PushSubscription): Promise<boolean> =>
    subscription.unsubscribe(),
};
