import type { components } from "@/api/types";
import { formatDecimal } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import { headlineGrid } from "../../lib/headlineGrid";
import {
  arrivalSide,
  formatArrival,
  formatArrivalGap,
  formatLead,
  shareOf,
} from "../../lib/segmentFormat";
import { formatAge, formatCount, formatRate } from "../../lib/statsFormat";
import { HeadlineStat } from "../HeadlineStat";

type SegmentStats = components["schemas"]["SegmentStatsPublic"];

const CARDS = 8;

/** The group's numbers, each with everyone's under it to compare. */
export function SegmentHeadlines({ data }: { data: SegmentStats }) {
  const { t, lang } = useLanguage();
  const { summary: group, overall: all } = data;
  const everyone = (text: string) =>
    t("statsSegmentEveryone").replace("{0}", text);
  const visits = (avg: number | null) =>
    avg === null ? formatCount(null, lang) : formatDecimal(avg, lang);

  return (
    <div className={headlineGrid(CARDS)}>
      <HeadlineStat
        data-cy="stats-segment-people"
        label={t("statsSegmentPeople")}
        value={formatCount(group.people, lang)}
        subline={t("statsSegmentPeopleShare").replace(
          "{0}",
          formatRate(shareOf(group.people, all.people), lang),
        )}
      />
      <HeadlineStat
        data-cy="stats-segment-attended"
        label={t("statsSegmentAttended")}
        value={formatCount(group.attended, lang)}
        comparison={everyone(formatCount(all.attended, lang))}
      />
      <HeadlineStat
        data-cy="stats-segment-visits"
        label={t("statsSegmentAvgVisits")}
        value={visits(group.avg_visits)}
        comparison={everyone(visits(all.avg_visits))}
      />
      <HeadlineStat
        data-cy="stats-segment-no-show"
        label={t("statsSegmentNoShow")}
        value={formatRate(group.no_show_rate, lang)}
        comparison={everyone(formatRate(all.no_show_rate, lang))}
        n={group.no_show_rate === null ? undefined : group.expected}
      />
      <HeadlineStat
        data-cy="stats-segment-came-back"
        label={t("statsSegmentCameBack")}
        value={formatRate(group.first_timer_return_rate, lang)}
        subline={`${t("statsSegmentFirstTimers")}: ${formatCount(group.first_timers, lang)}`}
        comparison={everyone(formatRate(all.first_timer_return_rate, lang))}
        n={
          group.first_timer_return_rate === null
            ? undefined
            : group.first_timers
        }
      />
      <HeadlineStat
        data-cy="stats-segment-age"
        label={t("statsSegmentMedianAge")}
        value={formatAge(group.median_age, lang)}
        comparison={everyone(formatAge(all.median_age, lang))}
      />
      <HeadlineStat
        data-cy="stats-segment-arrival"
        label={t("statsSegmentArrival")}
        value={formatArrivalGap(group.median_arrival_minutes, t)}
        subline={arrivalSide(group.median_arrival_minutes, t)}
        comparison={everyone(formatArrival(all.median_arrival_minutes, t))}
      />
      <HeadlineStat
        data-cy="stats-segment-lead"
        label={t("statsSegmentLead")}
        value={formatLead(group.median_lead_days, t)}
        comparison={everyone(formatLead(all.median_lead_days, t))}
      />
    </div>
  );
}
