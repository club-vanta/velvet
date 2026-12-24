import { useId } from "react";
import { RestrictedValue } from "@/components/RestrictedValue";
import { Button } from "@/components/ui/button";
import type { components } from "@/api/types";
import { actorName } from "@/domain/actor";
import { formatDateTime } from "@/lib/format";
import { fillPlaceholders, useLanguage } from "@/lib/i18n";
import { approvalMessage } from "../lib/approvalMessage";
import { ChatButton } from "./ChatButton";
import { RegistrationSignals } from "./RegistrationSignals";

type RegistrationRequest = components["schemas"]["RegistrationRequestOut"];
type Meetup = components["schemas"]["MeetupPublic"];

/**
 * One sign-up request: who asked, their phone and Telegram (`canSeeContact`),
 * who referred them and what the org knows about them. A reviewer
 * (`canReview`) decides pending ones and, once approved, writes to them on
 * WhatsApp or Telegram and records it.
 */
export function RegistrationRequestCard({
  request,
  meetup,
  headingLevel = "h3",
  canReview,
  canSeeContact,
  readOnly,
  deciding,
  marking,
  onApprove,
  onReject,
  onMarkContacted,
}: {
  request: RegistrationRequest;
  meetup: Meetup;
  /** h4 when the card sits under a group heading. */
  headingLevel?: "h3" | "h4";
  /** `registrations:review`: approve, reject and record the contact. */
  canReview: boolean;
  /** `guests:contact`: the phone and Telegram values. */
  canSeeContact: boolean;
  /** The meetup is finalized: nothing can change. */
  readOnly: boolean;
  /** This request's approve or reject in flight. */
  deciding: "approve" | "reject" | null;
  /** This request's "I wrote to them" in flight. */
  marking: boolean;
  onApprove: () => void;
  onReject: () => void;
  onMarkContacted: () => void;
}) {
  const { t } = useLanguage();
  const hintId = useId();
  const decidedBy = actorName(
    request.decided_by?.username,
    request.decided_by_token?.name,
    t,
  );
  const contactedBy = actorName(
    request.contacted_by?.username,
    request.contacted_by_token?.name,
    t,
  );
  const Heading = headingLevel;
  const canAct = canReview && !readOnly;
  const banned = request.signals.guest_banned;
  const message = approvalMessage({
    alias: request.alias,
    meetupName: meetup.name,
    date: meetup.date,
  });

  return (
    <article
      className="space-y-2 rounded-lg border bg-card p-3 text-card-foreground"
      aria-labelledby={`${hintId}-alias`}
      data-cy={`request-${request.status}-${request.id}`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <Heading
          id={`${hintId}-alias`}
          className="min-w-0 font-medium break-words"
          data-cy="request-alias"
        >
          {request.alias}
        </Heading>
        <span
          className="shrink-0 text-xs text-muted-foreground"
          data-cy="request-date"
        >
          {formatDateTime(request.created_at)}
        </span>
      </div>

      <dl className="space-y-1 text-sm">
        <div className="flex gap-2">
          <dt className="text-muted-foreground">{t("requestPhone")}</dt>
          <dd data-cy="request-phone">
            {canSeeContact ? request.phone : <RestrictedValue />}
          </dd>
        </div>
        <div className="flex min-w-0 gap-2">
          <dt className="text-muted-foreground">{t("requestTelegram")}</dt>
          <dd className="min-w-0 break-words" data-cy="request-telegram">
            {canSeeContact ? (
              `@${request.telegram_username}`
            ) : (
              <RestrictedValue />
            )}
          </dd>
        </div>
      </dl>
      {request.referred_by && (
        <p
          className="text-sm text-muted-foreground"
          data-cy="request-referred-by"
        >
          {t("requestReferredBy").replace(
            "{0}",
            () => request.referred_by ?? "",
          )}
        </p>
      )}

      {/* Signals help decide. After approval they describe the guest the
          approval itself created or RSVPed, so they would mislead. */}
      {request.status === "pending" && (
        <RegistrationSignals signals={request.signals} />
      )}

      {request.status === "approved" && decidedBy && (
        <p className="text-xs text-muted-foreground" data-cy="request-decided">
          {fillPlaceholders(t("approvedBy"), [decidedBy])}
        </p>
      )}
      {request.status === "rejected" && decidedBy && (
        <p className="text-xs text-muted-foreground" data-cy="request-decided">
          {fillPlaceholders(t("rejectedBy"), [decidedBy])}
        </p>
      )}
      {request.contacted_at && contactedBy && (
        <p
          className="text-xs text-muted-foreground"
          data-cy="request-contacted"
        >
          {fillPlaceholders(t("contactedBy"), [
            contactedBy,
            formatDateTime(request.contacted_at),
          ])}
        </p>
      )}

      {request.status === "pending" && !canReview && !readOnly && (
        <p
          className="text-xs text-muted-foreground"
          data-cy="request-admin-decides"
        >
          {t("requestAdminDecides")}
        </p>
      )}

      {request.status === "pending" && canAct && (
        <div className="space-y-1">
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              data-cy="request-approve"
              disabled={banned || deciding !== null}
              aria-describedby={banned ? hintId : undefined}
              onClick={onApprove}
            >
              {deciding === "approve"
                ? t("approvingRequest")
                : t("approveRequest")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              data-cy="request-reject"
              disabled={deciding !== null}
              onClick={onReject}
            >
              {deciding === "reject"
                ? t("rejectingRequest")
                : t("rejectRequest")}
            </Button>
          </div>
          {banned && (
            <p
              id={hintId}
              className="text-xs text-muted-foreground"
              data-cy="request-approve-hint"
            >
              {t("requestBannedHint")}
            </p>
          )}
        </div>
      )}

      {request.status === "approved" && canAct && !banned && (
        <div className="flex flex-wrap gap-2">
          {request.phone && (
            <ChatButton
              channel="whatsapp"
              to={request.phone}
              text={message}
              again={request.contacted_at !== null}
            />
          )}
          {request.telegram_username && (
            <ChatButton
              channel="telegram"
              to={request.telegram_username}
              text={message}
              again={request.contacted_at !== null}
            />
          )}
          {request.contacted_at === null && (
            <Button
              size="sm"
              data-cy="request-mark-contacted"
              disabled={marking}
              onClick={onMarkContacted}
            >
              {marking ? t("markingContacted") : t("markContacted")}
            </Button>
          )}
        </div>
      )}
    </article>
  );
}
