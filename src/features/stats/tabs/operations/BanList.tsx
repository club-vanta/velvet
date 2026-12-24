import type { components } from "@/api/types";
import { actorName } from "@/domain/actor";
import { formatApiDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import { StatsLink } from "../../components/StatsLink";
import { StatsListMore } from "../../components/StatsListMore";
import { NO_VALUE } from "../../lib/statsFormat";

type Operations = components["schemas"]["OperationsStatsPublic"];

/** The newest bans, each guest linked to their page. */
export function BanList({
  bans,
  total,
}: {
  bans: Operations["ban_list"];
  total: number;
}) {
  const { t } = useLanguage();
  const more = total - bans.length;

  return (
    <>
      <ul className="divide-y text-sm">
        {bans.map((ban) => (
          <li
            key={`${ban.guest_id}-${ban.timestamp}`}
            data-cy={`stats-ban-${ban.guest_id}`}
            className="space-y-0.5 py-1.5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <StatsLink to={`/guests/${ban.guest_id}`}>
                {ban.displayname}
              </StatsLink>
              <span
                data-cy="stats-ban-date"
                className="text-muted-foreground tabular-nums"
              >
                {formatApiDate(ban.timestamp)}
              </span>
            </div>
            <p className="text-muted-foreground break-words">
              <span data-cy="stats-ban-reason">{ban.reason ?? NO_VALUE}</span>
              {" · "}
              <span data-cy="stats-ban-actor">
                {actorName(ban.actor_username, ban.actor_token_name, t) ??
                  NO_VALUE}
              </span>
            </p>
          </li>
        ))}
      </ul>
      <StatsListMore count={more} data-cy="stats-bans-more" />
    </>
  );
}
