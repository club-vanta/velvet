import { useEffect } from "react";
import {
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { pushBusyKey, pushDeviceKey } from "@/api/queryKeys";
import { useAuth } from "@/domain/session";
import { useLanguage } from "@/lib/i18n";
import { usePushConfig } from "../api/usePushConfig";
import {
  PushEndpointTakenError,
  PushUnsupportedServiceError,
  useDeletePushSubscription,
  useSavePushSubscription,
} from "../api/usePushSubscriptionMutations";
import { sameKey } from "../lib/base64url";
import { markTurnedOff } from "../lib/promptDismissal";
import { pushBrowser } from "../lib/pushBrowser";
import type { DeviceSupport } from "../lib/pushSupport";

export type DeviceState =
  Exclude<DeviceSupport, "supported"> | "denied" | "off" | "on";

const READY_TIMEOUT_MS = 10_000;

// One re-sync per session and user, however many components use the hook.
const syncedUsers = new WeakMap<QueryClient, number>();
// The running sync, so a click during it waits instead of racing it.
const syncing = new WeakMap<QueryClient, Promise<void>>();

async function readDeviceState(): Promise<DeviceState> {
  const support = pushBrowser.support();
  if (support !== "supported") return support;
  if (pushBrowser.permission() === "denied") return "denied";
  return (await pushBrowser.getSubscription()) ? "on" : "off";
}

// `ready` never settles when no worker is registered: do not leave the UI busy forever.
// Registering again is a no-op when the worker is there, and repairs the case
// where the registration on mount failed.
function readyOrTimeout(): Promise<ServiceWorkerRegistration> {
  return Promise.race([
    pushBrowser.register().then(() => pushBrowser.ready()),
    new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error("service worker not ready")),
        READY_TIMEOUT_MS,
      ),
    ),
  ]);
}

/**
 * The device's alert state for the signed-in admin, and the actions on it.
 * It does nothing unless the backend has push on and the user is eligible.
 */
export function usePushDevice() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: config } = usePushConfig();
  const save = useSavePushSubscription();
  const remove = useDeletePushSubscription();

  const publicKey = config?.public_key ?? null;
  const available =
    !!user && !!config?.enabled && config.eligible && !!publicKey;
  const userId = user?.id ?? 0;
  const stateKey = pushDeviceKey(userId);
  const setState = (state: DeviceState) =>
    queryClient.setQueryData(stateKey, state);

  // Re-read on window focus: the person may have changed the permission in
  // the browser settings meanwhile.
  const { data: state } = useQuery({
    queryKey: stateKey,
    queryFn: readDeviceState,
    enabled: available,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });

  // Whether an enable or disable is running, shared by the banner and the bell.
  const busyKey = pushBusyKey(userId);
  const { data: busy = false } = useQuery({
    queryKey: busyKey,
    queryFn: () => false,
    initialData: false,
    staleTime: Infinity,
    enabled: false,
  });
  const setBusy = (value: boolean) => queryClient.setQueryData(busyKey, value);

  // Stores a subscription. When its endpoint belongs to another user (a shared
  // browser) it is replaced by a fresh one, once. A subscription this call made
  // is removed on any failure: the backend does not know it. One that existed
  // before is kept on a transient failure, so the next load retries it.
  async function saveSubscription(
    key: string,
    subscription: PushSubscription,
    created: boolean,
  ): Promise<void> {
    try {
      await save.mutateAsync(subscription);
      return;
    } catch (error) {
      const taken = error instanceof PushEndpointTakenError;
      if (created || taken) {
        await pushBrowser.unsubscribe(subscription).catch(() => false);
      }
      if (!taken) throw error;
    }
    const fresh = await pushBrowser.subscribe(await readyOrTimeout(), key);
    try {
      await save.mutateAsync(fresh);
    } catch (error) {
      await pushBrowser.unsubscribe(fresh).catch(() => false);
      throw error;
    }
  }

  async function subscribeAndSave(key: string): Promise<void> {
    const subscription = await pushBrowser.subscribe(
      await readyOrTimeout(),
      key,
    );
    await saveSubscription(key, subscription, true);
  }

  // Registers the worker, and keeps an existing subscription alive and current.
  useEffect(() => {
    if (!available || !publicKey) return;
    if (pushBrowser.support() !== "supported") return;
    if (syncedUsers.get(queryClient) === userId) return;
    syncedUsers.set(queryClient, userId);

    async function sync(key: string) {
      try {
        await pushBrowser.register();
        if (pushBrowser.permission() !== "granted") return;
        const existing = await pushBrowser.getSubscription();
        if (!existing) return;
        if (sameKey(existing.options.applicationServerKey, key)) {
          await saveSubscription(key, existing, false);
        } else {
          await remove.mutateAsync(existing.endpoint).catch(() => undefined);
          await pushBrowser.unsubscribe(existing);
          await subscribeAndSave(key);
        }
        setState("on");
      } catch {
        // Best effort: the menu still shows what the browser has.
        syncedUsers.delete(queryClient);
        void queryClient.invalidateQueries({ queryKey: stateKey });
      }
    }
    syncing.set(queryClient, sync(publicKey));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per user and query client
  }, [available, publicKey, userId, queryClient]);

  // Called straight from a click: the permission prompt has to be the first
  // asynchronous thing it does, or Safari refuses to show it.
  async function enable() {
    if (!publicKey) return;
    setBusy(true);
    try {
      const permission = await pushBrowser.requestPermission();
      await syncing.get(queryClient);
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }
      await subscribeAndSave(publicKey);
      markTurnedOff(userId, false);
      setState("on");
      toast.success(t("pushEnabledToast"));
    } catch (error) {
      setState("off");
      toast.error(
        error instanceof PushUnsupportedServiceError
          ? error.message
          : t("pushEnableFailed"),
      );
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    try {
      await syncing.get(queryClient);
      const subscription = await pushBrowser.getSubscription();
      if (subscription) {
        await remove.mutateAsync(subscription.endpoint).catch(() => undefined);
        await pushBrowser.unsubscribe(subscription);
      }
      markTurnedOff(userId, true);
      setState("off");
      toast.success(t("pushDisabledToast"));
    } catch {
      toast.error(t("pushEnableFailed"));
    } finally {
      setBusy(false);
    }
  }

  return { available, state, busy, enable, disable };
}
