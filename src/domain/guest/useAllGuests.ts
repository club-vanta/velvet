import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { allGuestsKey } from "@/api/queryKeys";
import { useActiveOrgId } from "@/domain/session";

/**
 * Every guest of the active org (GET /organizations/{org_id}/guests/). The
 * Guests page, the dashboard, and the walk-in picker share this one cache
 * entry, so they share this one query.
 */
export function useAllGuests() {
  const orgId = useActiveOrgId();
  return useQuery({
    queryKey: allGuestsKey(orgId),
    queryFn: async () => {
      const { data, error } = await api.GET("/organizations/{org_id}/guests/", {
        params: { path: { org_id: orgId } },
      });
      if (error) throw new Error("Failed to load guests");
      return data;
    },
    enabled: !!orgId,
  });
}
