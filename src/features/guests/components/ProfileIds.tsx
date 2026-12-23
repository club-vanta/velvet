import { RestrictedValue } from "@/components/RestrictedValue";
import { useCan } from "@/domain/session";
import { useLanguage } from "@/lib/i18n";
import type { components } from "@/api/types";
import { ExternalProfileLink } from "./ExternalProfileLink";

type Guest = Pick<
  components["schemas"]["GuestPublic"],
  "mazmo_user_id" | "instagram_username" | "phone" | "telegram_username"
>;

/**
 * The card's footer: Mazmo ID, phone, Instagram and Telegram. Without `guests:contact` they see that the
 * contact fields exist but not their values, which the backend withholds.
 */
export function ProfileIds({ guest }: { guest: Guest }) {
  const { t } = useLanguage();
  const canSeeContact = useCan("guests:contact");
  const notSet = <span className="text-muted-foreground">{t("notSet")}</span>;
  const instagram = guest.instagram_username;
  const telegram = guest.telegram_username;
  return (
    <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 border-t bg-muted/30 px-4 py-3 text-sm @md:px-6">
      <dl className="contents">
        <div className="flex items-baseline gap-2">
          <dt className="text-xs text-muted-foreground">{t("mazmoId")}</dt>
          <dd className="tabular-nums" data-cy="guest-profile-mazmo-id">
            {guest.mazmo_user_id ?? notSet}
          </dd>
        </div>
        <div className="flex items-baseline gap-2">
          <dt className="text-xs text-muted-foreground">{t("phone")}</dt>
          <dd className="tabular-nums" data-cy="guest-profile-phone">
            {!canSeeContact ? <RestrictedValue /> : (guest.phone ?? notSet)}
          </dd>
        </div>
        <div className="flex min-w-0 items-baseline gap-2">
          <dt className="text-xs text-muted-foreground">{t("instagramCol")}</dt>
          <dd className="min-w-0" data-cy="guest-profile-instagram">
            {!canSeeContact ? (
              <RestrictedValue />
            ) : instagram ? (
              <ExternalProfileLink
                href={`https://instagram.com/${encodeURIComponent(instagram)}`}
                label={t("instagramProfileLink").replace("{0}", instagram)}
              >
                @{instagram}
              </ExternalProfileLink>
            ) : (
              notSet
            )}
          </dd>
        </div>
        <div className="flex min-w-0 items-baseline gap-2">
          <dt className="text-xs text-muted-foreground">{t("telegramCol")}</dt>
          <dd className="min-w-0" data-cy="guest-profile-telegram">
            {!canSeeContact ? (
              <RestrictedValue />
            ) : telegram ? (
              <ExternalProfileLink
                href={`https://t.me/${encodeURIComponent(telegram)}`}
                label={t("telegramProfileLink").replace("{0}", telegram)}
              >
                @{telegram}
              </ExternalProfileLink>
            ) : (
              notSet
            )}
          </dd>
        </div>
      </dl>
    </div>
  );
}
