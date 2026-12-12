import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/api/client";
import { invalidateGuestIdentity } from "@/api/queryKeys";
import { useActiveOrgId } from "@/domain/session";
import type { components } from "@/api/types";
import { useLanguage } from "@/lib/i18n";
import { apiErrorMessage } from "../lib/apiErrorMessage";
import {
  apiErrorCode,
  conflictGuestId,
  GuestConflictError,
} from "../lib/guestConflict";

type UpdateGuestBody = components["schemas"]["UpdateGuestRequest"];

/**
 * Edits a guest's name, Instagram handle, phone and Telegram handle (see
 * editGuestBody). A
 * phone that belongs to another guest throws a GuestConflictError with no
 * toast: the dialog shows it and offers the merge.
 */
export function useEditGuest(guestId: string) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  return useMutation({
    mutationFn: async (body: UpdateGuestBody) => {
      const { error, response } = await api.PATCH(
        "/organizations/{org_id}/guests/{guest_id}",
        { params: { path: { org_id: orgId, guest_id: guestId } }, body },
      );
      if (error) {
        const otherGuestId = conflictGuestId(error);
        if (response.status === 409 && otherGuestId) {
          throw new GuestConflictError(t("phoneTaken"), otherGuestId);
        }
        const code = apiErrorCode(error);
        if (code === "invalid_phone") throw new Error(t("invalidPhone"));
        if (code === "invalid_telegram") throw new Error(t("invalidTelegram"));
        throw new Error(
          apiErrorMessage(response.status, error, {}, "failedEditGuest", t),
        );
      }
    },
    onSuccess: () => {
      invalidateGuestIdentity(queryClient, orgId, guestId);
      toast.success(t("guestUpdated"));
    },
    onError: (err: Error) => {
      if (!(err instanceof GuestConflictError)) toast.error(err.message);
    },
  });
}
