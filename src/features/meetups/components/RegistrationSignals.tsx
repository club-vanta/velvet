import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import type { components } from "@/api/types";
import { useLanguage } from "@/lib/i18n";

type Signals = components["schemas"]["RegistrationSignalsPublic"];

/**
 * What the org already knows about a request: a guest its phone belongs
 * to, a ban, an RSVP to this meetup, earlier requests, and another guest
 * with its Telegram (admins only). Nothing known, nothing shown.
 */
export function RegistrationSignals({ signals }: { signals: Signals }) {
  const { t } = useLanguage();
  const asked = signals.previous_requests;
  const rejected = signals.previous_rejected;
  const owner = signals.telegram_owner;
  if (
    !signals.guest_id &&
    !signals.guest_banned &&
    !signals.already_rsvped &&
    asked === 0 &&
    !owner
  )
    return null;

  const askedText =
    asked === 1
      ? t("signalAskedOnce")
      : t("signalAskedMany").replace("{0}", String(asked));
  const rejectedText =
    rejected === 1
      ? t("signalRejectedOne")
      : t("signalRejectedMany").replace("{0}", String(rejected));

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      {signals.guest_id && (
        <Link
          to={`/guests/${signals.guest_id}`}
          className="rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          data-cy="signal-known-guest"
        >
          <Badge variant="secondary">{t("signalKnownGuest")}</Badge>
        </Link>
      )}
      {signals.guest_banned && (
        <Badge variant="destructive" data-cy="signal-banned">
          {t("signalBanned")}
        </Badge>
      )}
      {signals.already_rsvped && (
        <Badge variant="outline" data-cy="signal-rsvped">
          {t("signalRsvped")}
        </Badge>
      )}
      {owner && (
        <Link
          to={`/guests/${owner.id}`}
          className="rounded-sm text-muted-foreground underline underline-offset-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          data-cy="signal-telegram-owner"
        >
          {t("signalTelegramOwner").replace("{0}", () => owner.displayname)}
        </Link>
      )}
      {asked > 0 && (
        <span className="text-muted-foreground" data-cy="signal-previous">
          {rejected > 0 ? `${askedText} (${rejectedText})` : askedText}
        </span>
      )}
    </div>
  );
}
