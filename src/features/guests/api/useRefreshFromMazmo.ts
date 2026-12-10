import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/api/client";
import { invalidateAllGuestIdentities } from "@/api/queryKeys";
import { useActiveOrgId } from "@/domain/session";
import { useLanguage } from "@/lib/i18n";
import { apiErrorMessage } from "../lib/apiErrorMessage";
import { refreshSummary } from "../lib/refreshSummary";

/**
 * Re-fetches the name and profile of every Mazmo-linked guest of the active
 * org. Any guest can be renamed, so every guest-identity query of the org is
 * refreshed.
 */
export function useRefreshFromMazmo() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  return useMutation({
    mutationFn: async () => {
      const { data, error, response } = await api.POST(
        "/organizations/{org_id}/guests/refresh-mazmo",
        { params: { path: { org_id: orgId } } },
      );
      // Every success has a body; no body means the request failed.
      if (!data) {
        throw new Error(
          apiErrorMessage(
            response.status,
            error,
            { 504: "mazmoUnreachable" },
            "somethingWentWrong",
            t,
          ),
        );
      }
      return data;
    },
    onSuccess: (data) => {
      invalidateAllGuestIdentities(queryClient, orgId);
      toast.success(refreshSummary(data, t));
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
