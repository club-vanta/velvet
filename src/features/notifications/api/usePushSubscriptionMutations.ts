import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { extractApiError } from "@/api/errors";
import { pushConfigKey } from "@/api/queryKeys";
import { useAuth } from "@/domain/session";
import { useLanguage } from "@/lib/i18n";

/** The endpoint is stored for another user: a fresh subscription fixes it. */
export class PushEndpointTakenError extends Error {}

/** The push service of this browser is not one the backend sends to. */
export class PushUnsupportedServiceError extends Error {}

/** Saves this browser's subscription for the signed-in user (upsert). */
export function useSavePushSubscription() {
  const { t, lang } = useLanguage();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  return useMutation<void, Error, PushSubscription>({
    mutationFn: async (subscription) => {
      // toJSON() types the keys as optional, so build the body by hand and
      // refuse to send an incomplete one.
      const { p256dh, auth } = subscription.toJSON().keys ?? {};
      if (!p256dh || !auth) throw new Error(t("pushEnableFailed"));
      const { error, response } = await api.PUT("/push/subscriptions", {
        body: {
          endpoint: subscription.endpoint,
          keys: { p256dh, auth },
          lang,
        },
      });
      if (response.ok) return;
      const detail = (error as { detail?: unknown } | undefined)?.detail;
      if (detail === "push_disabled") {
        void queryClient.invalidateQueries({
          queryKey: pushConfigKey(user?.id ?? 0),
        });
      }
      if (detail === "push_endpoint_taken") throw new PushEndpointTakenError();
      if (detail === "unsupported_push_service") {
        throw new PushUnsupportedServiceError(t("pushUnsupported"));
      }
      throw new Error(extractApiError(error, t("pushEnableFailed")));
    },
  });
}

/** Removes a subscription of the signed-in user. It never fails on the server. */
export function useDeletePushSubscription() {
  const { t } = useLanguage();
  return useMutation<void, Error, string>({
    mutationFn: async (endpoint) => {
      const { response } = await api.DELETE("/push/subscriptions", {
        body: { endpoint },
      });
      if (!response.ok) throw new Error(t("pushEnableFailed"));
    },
  });
}
