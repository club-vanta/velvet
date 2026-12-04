import type { components } from "@/api/types";
import { formatApiDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import { ChartTextTable } from "../../components/ChartTextTable";
import { Face } from "../../components/faces/Face";
import { FaceCardName } from "../../components/faces/FaceCard";
import { useFaceCard } from "../../components/faces/useFaceCard";
import { formatCount, NO_VALUE, sortByDate } from "../../lib/statsFormat";
import { CrowdLegend } from "./CrowdParts";

type Retention = components["schemas"]["RetentionStatsPublic"];
type FirstTimer = components["schemas"]["FirstTimerPublic"];

/** Each row's faces ripple in a little after the row before. */
const ROW_DELAY_MS = 80;
const FACE_DELAY_MS = 20;

/**
 * Each event of the period, newest first, with the people who came for the
 * first time: vivid when they came back later, faded when they have not yet.
 * A row counts only its event, so it reads without the rows around it.
 */
export function FirstTimersByEvent({
  meetups,
  labelledBy,
}: {
  meetups: Retention["meetups"];
  labelledBy: string;
}) {
  const { t, lang } = useLanguage();
  const { show, card, containerProps } = useFaceCard((person: FirstTimer) => (
    <>
      <FaceCardName>{person.displayname}</FaceCardName>
      <p data-cy="stats-face-card-back">
        {t(person.came_back ? "statsCameBackLater" : "statsNotBackYet")}
      </p>
    </>
  ));
  const rows = sortByDate(meetups)
    .reverse()
    .map((meetup) => ({
      meetup,
      back: meetup.first_timers.filter((f) => f.came_back).length,
    }));

  return (
    <div className="space-y-3">
      <CrowdLegend
        hint={t("statsFirstTimersHint")}
        vivid={t("statsCameBackLater")}
        faded={t("statsNotBackYet")}
      />
      <div
        aria-hidden
        data-cy="stats-first-timers"
        className="relative"
        {...containerProps}
      >
        <ol className="divide-y">
          {rows.map(({ meetup, back }, row) => (
            <li
              key={meetup.meetup_id}
              data-cy={`stats-first-timers-${meetup.meetup_id}`}
              className="space-y-2 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="text-sm font-medium">{meetup.name}</p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {formatApiDate(meetup.date)}
                </p>
              </div>
              <p
                data-cy="stats-first-timers-back"
                className="text-xs text-muted-foreground"
              >
                {meetup.first_timers.length === 0
                  ? t("statsFirstTimersNone")
                  : t("statsFirstTimersBack")
                      .replace("{0}", formatCount(back, lang))
                      .replace(
                        "{1}",
                        formatCount(meetup.first_timers.length, lang),
                      )}
              </p>
              {meetup.first_timers.length > 0 && (
                <div className="flex flex-wrap gap-2.5">
                  {meetup.first_timers.map((person, i) => (
                    <Face
                      key={person.guest_id}
                      // The period's faces show the same people on this tab.
                      data-cy={`stats-first-timer-face-${person.guest_id}`}
                      person={person}
                      band="first"
                      faded={!person.came_back}
                      delayMs={row * ROW_DELAY_MS + i * FACE_DELAY_MS}
                      onShow={show}
                    />
                  ))}
                </div>
              )}
            </li>
          ))}
        </ol>
        {card}
      </div>
      <ChartTextTable
        labelledBy={labelledBy}
        headers={[
          t("statsEventHeader"),
          t("statsDateHeader"),
          t("statsFirstTimersNewHeader"),
          t("statsFirstTimersBackHeader"),
        ]}
        rows={rows.map(({ meetup, back }) => ({
          key: meetup.meetup_id,
          cells: [
            meetup.name,
            formatApiDate(meetup.date),
            meetup.first_timers.length === 0
              ? NO_VALUE
              : meetup.first_timers.map((f) => f.displayname).join(", "),
            formatCount(back, lang),
          ],
        }))}
      />
    </div>
  );
}
