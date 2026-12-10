import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { guestHistoryKey } from "@/api/queryKeys";
import { useActiveOrgId } from "@/domain/session";

/** Every name a guest has had, newest first. */
export function useGuestHistory(guestId: string) {
  const orgId = useActiveOrgId();
  return useQuery({
    queryKey: guestHistoryKey(orgId, guestId),
    queryFn: async () => {
      const { data, error } = await api.GET(
        "/organizations/{org_id}/guests/{guest_id}/displayname-history",
        { params: { path: { org_id: orgId, guest_id: guestId } } },
      );
      if (error) throw new Error("Failed to load name history");
      return data;
    },
    enabled: !!orgId,
  });
}
