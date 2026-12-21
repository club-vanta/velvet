import { api } from "@/api/client";
import { pushBrowser } from "./pushBrowser";

const TIMEOUT_MS = 2000;

async function forget(signal: AbortSignal): Promise<void> {
  if (pushBrowser.support() !== "supported") return;
  const subscription = await pushBrowser.getSubscription();
  if (!subscription) return;
  try {
    // The login token is still valid here, which is why this runs before
    // logout. The signal keeps a slow request from going out without it.
    await api.DELETE("/push/subscriptions", {
      body: { endpoint: subscription.endpoint },
      signal,
    });
  } finally {
    // Whatever happened to the request, this device stops getting alerts.
    await pushBrowser.unsubscribe(subscription);
  }
}

/**
 * Removes this device's alert subscription, so a shared phone stops warning
 * the previous user. Best effort: it never throws and never takes longer than
 * two seconds, because signing out must not wait on it.
 */
export async function forgetThisDevice(): Promise<void> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      forget(controller.signal),
      new Promise<void>((resolve) => {
        timer = setTimeout(() => {
          controller.abort();
          resolve();
        }, TIMEOUT_MS);
      }),
    ]);
  } catch {
    // Nothing to do: the server drops dead subscriptions when it next sends.
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Unsubscribes this browser without telling the server, for a session the
 * server already ended (the token is invalid, so a DELETE would fail). It
 * stops the device from receiving the previous user's alerts. Never throws.
 */
export async function forgetLocalSubscription(): Promise<void> {
  try {
    if (pushBrowser.support() !== "supported") return;
    const subscription = await pushBrowser.getSubscription();
    if (subscription) await pushBrowser.unsubscribe(subscription);
  } catch {
    // Nothing to do: the server drops dead subscriptions when it next sends.
  }
}
