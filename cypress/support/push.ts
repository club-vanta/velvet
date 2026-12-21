// Shared by the specs of the alerts feature: a stubbed browser and config.
import { makePushConfig, type Schema } from "../../src/tests/factories";
import { pushBrowser } from "../../src/features/notifications/lib/pushBrowser";

export const PUSH_KEY = "A".repeat(87);
export const ENDPOINT = "https://fcm.googleapis.com/fcm/send/abc";

export const ELIGIBLE: Schema<"PushConfigPublic"> = makePushConfig({
  enabled: true,
  public_key: PUSH_KEY,
  eligible: true,
});

export function fakeSubscription(endpoint = ENDPOINT) {
  return {
    endpoint,
    options: { applicationServerKey: new ArrayBuffer(0) },
    toJSON: () => ({ endpoint, keys: { p256dh: "P-key", auth: "A-key" } }),
  } as unknown as PushSubscription;
}

type BrowserState = {
  support?: "supported" | "needs-install" | "unsupported";
  permission?: NotificationPermission;
  requested?: NotificationPermission;
  subscription?: PushSubscription | null;
};

/** Stubs every `pushBrowser` method, with a granted request by default. */
export function stubBrowser({
  support = "supported",
  permission = "default",
  requested = "granted",
  subscription = null,
}: BrowserState = {}) {
  const registration = {} as ServiceWorkerRegistration;
  cy.stub(pushBrowser, "support").returns(support);
  cy.stub(pushBrowser, "permission").returns(permission);
  cy.stub(pushBrowser, "requestPermission").resolves(requested);
  cy.stub(pushBrowser, "register").resolves(registration);
  cy.stub(pushBrowser, "ready").resolves(registration);
  cy.stub(pushBrowser, "getSubscription").resolves(subscription);
  cy.stub(pushBrowser, "subscribe").resolves(fakeSubscription());
  cy.stub(pushBrowser, "unsubscribe").resolves(true);
}
