import { useId } from "react";
import type { components } from "@/api/types";
import { GuestAvatar } from "@/components/GuestAvatar";
import { formatApiDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import { formatCount } from "../../lib/statsFormat";
import { StatsLink } from "../StatsLink";
import { StatsListMore } from "../StatsListMore";

type SegmentGuest = components["schemas"]["SegmentGuestPublic"];

/** The people of the group, most attendances first, each linked to their guest page. */
export function SegmentPeople({
  guests,
  total,
}: {
  guests: SegmentGuest[];
  total: number;
}) {
  const { t, lang } = useLanguage();
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="space-y-2">
      <h3 id={headingId} className="text-sm font-medium">
        {t("statsSegmentPeopleList")}
      </h3>
      <ul
        data-cy="stats-segment-people-list"
        className="grid gap-x-4 sm:grid-cols-2"
      >
        {guests.map((guest) => (
          <li
            key={guest.guest_id}
            data-cy={`stats-segment-person-${guest.guest_id}`}
            className="flex min-w-0 items-center gap-2.5 border-b py-2"
          >
            <GuestAvatar
              name={guest.displayname}
              src={guest.avatar_url}
              size="sm"
            />
            <div className="min-w-0 flex-1 text-sm">
              <StatsLink to={`/guests/${guest.guest_id}`}>
                {guest.displayname}
              </StatsLink>
              <p className="text-xs text-muted-foreground tabular-nums">
                <span data-cy="stats-segment-person-times">
                  {t("statsSegmentCameMissed")
                    .replace("{0}", formatCount(guest.attended, lang))
                    .replace("{1}", formatCount(guest.no_show, lang))}
                </span>
                {guest.last_attended && (
                  <> · {formatApiDate(guest.last_attended)}</>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <StatsListMore
        count={total - guests.length}
        data-cy="stats-segment-people-more"
      />
    </section>
  );
}
