import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { components } from "@/api/types";
import { useOrgPermissions } from "@/domain/session";
import { fillPlaceholders, useLanguage } from "@/lib/i18n";
import {
  useApproveRegistration,
  useMarkContacted,
  useRegistrationRequests,
  useRejectRegistration,
  useRequestsInFlight,
} from "../api/useRegistrationRequests";
import {
  groupRequests,
  replacedTelegram,
  splitApproved,
  type RequestFilter,
} from "../lib/registrationRequests";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { RegistrationRequestCard } from "./RegistrationRequestCard";
import { RequestFilterBar } from "./RequestFilterBar";
import { RetryAlert } from "./RetryAlert";

type RegistrationRequest = components["schemas"]["RegistrationRequestOut"];
type Meetup = components["schemas"]["MeetupPublic"];

/**
 * The meetup's sign-up requests from the site, every status, filtered by
 * status. Approved ones split into who still needs a message and who got
 * one. On a finalized meetup the history stays, read only. Approving a
 * request that would replace the guest's saved Telegram asks first.
 */
export function RegistrationRequestsTab({
  orgId,
  meetup,
}: {
  orgId: string;
  meetup: Meetup;
}) {
  const { t } = useLanguage();
  const can = useOrgPermissions();
  const [filter, setFilter] = useState<RequestFilter>("pending");
  const [rejecting, setRejecting] = useState<RegistrationRequest | null>(null);
  const [replacing, setReplacing] = useState<{
    request: RegistrationRequest;
    saved: string;
  } | null>(null);
  const requestsQ = useRegistrationRequests(orgId, meetup.id);
  const approve = useApproveRegistration(orgId, meetup.id);
  const reject = useRejectRegistration(orgId, meetup.id);
  const markContacted = useMarkContacted(orgId, meetup.id);
  const inFlight = useRequestsInFlight(orgId, meetup.id);
  const readOnly = meetup.is_finalized;

  const requests = requestsQ.data ?? [];
  const groups = groupRequests(requests);
  const counts = {
    pending: groups.pending.length,
    approved: groups.approved.length,
    rejected: groups.rejected.length,
    expired: groups.expired.length,
  };

  function card(request: RegistrationRequest, headingLevel: "h3" | "h4") {
    const action = inFlight.get(request.id);
    const deciding =
      action === "approve" || action === "reject" ? action : null;
    return (
      <li key={request.id}>
        <RegistrationRequestCard
          request={request}
          meetup={meetup}
          headingLevel={headingLevel}
          canReview={can.has("registrations:review")}
          canSeeContact={can.has("guests:contact")}
          readOnly={readOnly}
          deciding={deciding}
          marking={action === "contacted"}
          onApprove={() => {
            const saved = replacedTelegram(request);
            if (saved) setReplacing({ request, saved });
            else approve.mutate(request.id);
          }}
          onReject={() => setRejecting(request)}
          onMarkContacted={() => markContacted.mutate(request.id)}
        />
      </li>
    );
  }

  // Under a group heading (h3) the cards' own headings go one level down.
  function list(
    items: RegistrationRequest[],
    dataCy: string,
    headingLevel: "h3" | "h4" = "h3",
  ) {
    return (
      <ul className="grid gap-3 @2xl:grid-cols-2" data-cy={dataCy}>
        {items.map((request) => card(request, headingLevel))}
      </ul>
    );
  }

  const shown = groups[filter];
  const { toContact, contacted } = splitApproved(groups.approved);

  return (
    <section className="space-y-4" data-cy="requests-tab">
      <h2 className="sr-only">{t("meetupTabRequests")}</h2>

      {readOnly && (
        <p
          className="text-sm text-muted-foreground"
          data-cy="requests-read-only"
        >
          {t("requestsReadOnly")}
        </p>
      )}

      {requestsQ.isLoading && (
        <div className="grid gap-3 @2xl:grid-cols-2" data-cy="requests-loading">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-lg" />
          ))}
        </div>
      )}

      {requestsQ.isError && (
        <RetryAlert
          message={t("failedLoadRequests")}
          onRetry={() => requestsQ.refetch()}
          data-cy="requests-error"
        />
      )}

      {requestsQ.isSuccess && requests.length === 0 && (
        <p
          className="py-6 text-center text-sm text-muted-foreground"
          data-cy="requests-empty"
        >
          {t("requestsNone")}
        </p>
      )}

      {requestsQ.isSuccess && requests.length > 0 && (
        <>
          <RequestFilterBar
            filter={filter}
            counts={counts}
            onFilter={setFilter}
          />
          {shown.length === 0 ? (
            <p
              className="py-6 text-center text-sm text-muted-foreground"
              data-cy="requests-filter-empty"
            >
              {t("requestsFilterEmpty")}
            </p>
          ) : filter === "approved" ? (
            <div className="space-y-4">
              {toContact.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-muted-foreground">
                    {t("requestsToContact")}
                  </h3>
                  {list(toContact, "requests-to-contact", "h4")}
                </div>
              )}
              {contacted.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-muted-foreground">
                    {t("requestsContacted")}
                  </h3>
                  {list(contacted, "requests-contacted", "h4")}
                </div>
              )}
            </div>
          ) : (
            list(shown, "requests-list")
          )}
        </>
      )}

      {rejecting && (
        <ConfirmDialog
          title={t("requestRejectConfirm").replace(
            "{0}",
            () => rejecting.alias,
          )}
          confirmLabel={t("rejectRequest")}
          pendingLabel={t("rejectingRequest")}
          destructive
          isPending={reject.isPending}
          onConfirm={() =>
            reject.mutate(rejecting.id, { onSettled: () => setRejecting(null) })
          }
          onClose={() => setRejecting(null)}
          data-cy="request-reject-dialog"
        />
      )}
      {replacing && (
        <ConfirmDialog
          title={t("telegramConflictTitle")}
          description={fillPlaceholders(t("telegramConflictBody"), [
            replacing.request.alias,
            replacing.request.telegram_username ?? "",
            replacing.saved,
          ])}
          confirmLabel={t("telegramConflictContinue")}
          pendingLabel={t("approvingRequest")}
          isPending={inFlight.get(replacing.request.id) === "approve"}
          onConfirm={() =>
            approve.mutate(replacing.request.id, {
              onSettled: () => setReplacing(null),
            })
          }
          onClose={() => setReplacing(null)}
          data-cy="request-telegram-conflict-dialog"
        />
      )}
    </section>
  );
}
