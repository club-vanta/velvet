import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { guestKey } from "@/api/queryKeys";
import { useActiveOrgId } from "@/domain/session";

export class GuestNotFoundError extends Error {}

/** One guest's identity (GET /organizations/{org_id}/guests/{guest_id}). */
export function useGuest(guestId: string) {
  const orgId = useActiveOrgId();
  return useQuery({
    queryKey: guestKey(orgId, guestId),
    queryFn: async () => {
      const { data, error, response } = await api.GET(
        "/organizations/{org_id}/guests/{guest_id}",
        { params: { path: { org_id: orgId, guest_id: guestId } } },
      );
      if (response.status === 404) throw new GuestNotFoundError();
      if (error) throw new Error("Failed to load guest");
      return data;
    },
    // A 404 will not fix itself; anything else gets the app's single retry.
    enabled: !!orgId,
    retry: (count, err) => !(err instanceof GuestNotFoundError) && count < 1,
  });
}
