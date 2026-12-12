import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/api/client";
import { invalidateGuestsMerged } from "@/api/queryKeys";
import type { components } from "@/api/types";
import { useActiveOrgId } from "@/domain/session";
import { useLanguage } from "@/lib/i18n";
import { apiErrorMessage } from "../lib/apiErrorMessage";
import { apiErrorCode } from "../lib/guestConflict";

type Guest = components["schemas"]["GuestPublic"];

/**
 * Merges the guest `absorbId` into `keepId` (an org admin's action). The
 * absorbed guest is deleted, and its RSVPs, vants and history move.
 */
export function useMergeGuests(keepId: string) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  return useMutation<Guest, Error, string>({
    mutationFn: async (absorbId) => {
      const { data, error, response } = await api.POST(
        "/organizations/{org_id}/guests/{keep_id}/merge",
        {
          params: { path: { org_id: orgId, keep_id: keepId } },
          body: { absorb_id: absorbId },
        },
      );
      if (!data) {
        if (apiErrorCode(error) === "merge_conflict") {
          const field = (error as { detail: { field?: unknown } }).detail.field;
          throw new Error(
            t(field === "phone" ? "mergeConflictPhone" : "mergeConflictMazmo"),
          );
        }
        throw new Error(
          apiErrorMessage(response.status, error, {}, "failedMergeGuests", t),
        );
      }
      return data;
    },
    onSuccess: (_, absorbId) => {
      invalidateGuestsMerged(queryClient, orgId, absorbId);
      toast.success(t("guestsMerged"));
    },
    onError: (err) => toast.error(err.message),
  });
}
