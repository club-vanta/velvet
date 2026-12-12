import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/api/client";
import { extractApiError } from "@/api/errors";
import {
  invalidateRegistrationApproved,
  invalidateRegistrationRejected,
  registrationRequestsKey,
} from "@/api/queryKeys";
import type { components } from "@/api/types";
import { useLanguage, type TranslationKey } from "@/lib/i18n";

type RegistrationRequest = components["schemas"]["RegistrationRequestOut"];

/** The 409 codes of the request endpoints, each with the line staff see. */
const CONFLICTS: Record<string, TranslationKey> = {
  already_decided: "requestAlreadyDecided",
  meetup_finalized: "requestMeetupFinalized",
  guest_banned: "requestGuestBanned",
  not_approved: "requestAlreadyDecided",
};

/** A 409: the request changed under the viewer, so the list is stale. */
class RequestConflictError extends Error {}

type RequestAction = "approve" | "reject" | "contacted";

const FAILED: Record<RequestAction, TranslationKey> = {
  approve: "failedApproveRequest",
  reject: "failedRejectRequest",
  contacted: "failedMarkContacted",
};

/**
 * One POST on a request. Every action answers with the request as it is
 * now; a 409 means someone else got there first, and is told apart so the
 * caller refreshes the list.
 */
function usePostRequestAction(
  orgId: string,
  meetupId: string,
  action: RequestAction,
  onDone: (queryClient: QueryClient) => void,
) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  return useMutation<RegistrationRequest, Error, string>({
    mutationFn: async (requestId) => {
      const { data, error, response } = await api.POST(
        `/organizations/{org_id}/meetups/{meetup_id}/registration-requests/{request_id}/${action}`,
        {
          params: {
            path: { org_id: orgId, meetup_id: meetupId, request_id: requestId },
          },
        },
      );
      if (data) return data;
      const detail = (error as { detail?: unknown } | undefined)?.detail;
      const conflict = typeof detail === "string" && CONFLICTS[detail];
      if (response.status === 409 && conflict)
        throw new RequestConflictError(t(conflict));
      throw new Error(extractApiError(error, t(FAILED[action])));
    },
    onSuccess: () => onDone(queryClient),
    onError: (err) => {
      toast.error(err.message);
      // Someone else changed the request: show it as it is now.
      if (err instanceof RequestConflictError)
        invalidateRegistrationRejected(queryClient, orgId, meetupId);
    },
  });
}

/**
 * Every request of the meetup, any status (a few per meetup, so the filters
 * count from one answer). Only the requests tab calls it, so nothing is
 * fetched until the tab opens.
 */
export function useRegistrationRequests(orgId: string, meetupId: string) {
  const { t } = useLanguage();
  return useQuery({
    queryKey: registrationRequestsKey(orgId, meetupId),
    queryFn: async () => {
      const { data, error } = await api.GET(
        "/organizations/{org_id}/meetups/{meetup_id}/registration-requests",
        { params: { path: { org_id: orgId, meetup_id: meetupId } } },
      );
      if (error || !data) throw new Error(t("failedLoadRequests"));
      return data;
    },
    enabled: !!orgId && !!meetupId,
  });
}

export function useApproveRegistration(orgId: string, meetupId: string) {
  return usePostRequestAction(orgId, meetupId, "approve", (qc) =>
    invalidateRegistrationApproved(qc, orgId, meetupId),
  );
}

export function useRejectRegistration(orgId: string, meetupId: string) {
  return usePostRequestAction(orgId, meetupId, "reject", (qc) =>
    invalidateRegistrationRejected(qc, orgId, meetupId),
  );
}

/** Records that the viewer wrote to an approved guest on WhatsApp. */
export function useMarkContacted(orgId: string, meetupId: string) {
  return usePostRequestAction(
    orgId,
    meetupId,
    "contacted",
    (qc) =>
      void qc.invalidateQueries({
        queryKey: registrationRequestsKey(orgId, meetupId),
      }),
  );
}
