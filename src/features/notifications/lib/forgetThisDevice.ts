import { api } from "@/api/client";
import { pushBrowser } from "./pushBrowser";

const TIMEOUT_MS = 2000;

async function forget(): Promise<void> {
  if (pushBrowser.support() !== "supported") return;
  const subscription = await pushBrowser.getSubscription();
  if (!subscription) return;
  // The login token is still valid here, which is why this runs before logout.
  await api.DELETE("/push/subscriptions", {
    body: { endpoint: subscription.endpoint },
  });
  await pushBrowser.unsubscribe(subscription);
}

/**
 * Removes this device's alert subscription, so a shared phone stops warning
 * the previous user. Best effort: it never throws and never takes longer than
 * two seconds, because signing out must not wait on it.
 */
export async function forgetThisDevice(): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      forget(),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, TIMEOUT_MS);
      }),
    ]);
  } catch {
    // Nothing to do: the server drops dead subscriptions when it next sends.
  } finally {
    clearTimeout(timer);
  }
}
