import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { useId } from "react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { components } from "@/api/types";
import { formatApiDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import { eventNameLabel } from "../../lib/chartLabels";
import { BAR_END_UP, BAR_GAP } from "../../lib/chartMarks";
import { useStatsScope } from "../../hooks/useStatsScope";
import { openEventBar } from "../../lib/openEvent";
import { shareOf } from "../../lib/segmentFormat";
import {
  formatCount,
  formatRate,
  shareTicks,
  withEventDays,
} from "../../lib/statsFormat";
import { ChartTextTable } from "../ChartTextTable";
import { OpenEventHint } from "../OpenEventHint";
import { percentFormatter } from "../percentTooltip";

type SegmentMeetup = components["schemas"]["SegmentMeetupPublic"];

/**
 * The group's share of who came, event by event, so a rise or a fall shows.
 * Only for a period with two events or more; a bar opens its event.
 */
export function SegmentTrend({ meetups }: { meetups: SegmentMeetup[] }) {
  const { t, lang } = useLanguage();
  const { onShowEvent } = useStatsScope();
  const headingId = useId();
  if (meetups.length < 2) return null;

  const config: ChartConfig = {
    share: { label: t("statsSegmentTrendSeries"), color: "var(--chart-1)" },
  };
  const data = withEventDays(meetups).map((m) => ({
    ...m,
    share: shareOf(m.attended, m.total_attended) ?? 0,
  }));
  const percent = (value: number) => formatRate(value, lang);
  const ticks = shareTicks(Math.max(0, ...data.map((d) => d.share)));

  return (
    <section
      aria-labelledby={headingId}
      data-cy="stats-segment-trend"
      className="space-y-2"
    >
      <h3 id={headingId} className="text-sm font-medium">
        {t("statsSegmentTrend")}
      </h3>
      <ChartContainer config={config} className="aspect-auto h-48 w-full">
        <BarChart data={data}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="day"
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            minTickGap={16}
          />
          <YAxis
            width={40}
            domain={[0, ticks[ticks.length - 1]]}
            ticks={ticks}
            tickFormatter={percent}
            tickLine={false}
            axisLine={false}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                labelFormatter={eventNameLabel}
                formatter={percentFormatter(config, percent)}
              />
            }
          />
          <Bar
            dataKey="share"
            fill="var(--color-share)"
            radius={BAR_END_UP}
            {...BAR_GAP}
            {...openEventBar(data, onShowEvent)}
          />
        </BarChart>
      </ChartContainer>
      <OpenEventHint />
      <ChartTextTable
        labelledBy={headingId}
        headers={[
          t("statsEventHeader"),
          t("statsDateHeader"),
          t("statsSegmentCameHeader"),
          t("statsSegmentTrendSeries"),
        ]}
        rows={data.map((m) => ({
          key: m.meetup_id,
          cells: [
            m.name,
            formatApiDate(m.date),
            formatCount(m.attended, lang),
            formatRate(m.share, lang),
          ],
        }))}
      />
    </section>
  );
}
