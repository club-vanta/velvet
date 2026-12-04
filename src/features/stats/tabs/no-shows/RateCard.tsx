import { useLanguage } from "@/lib/i18n";
import { ChartCard } from "../../components/ChartCard";
import { DrillCard } from "../../components/segment/DrillCard";
import type { SegmentKind } from "../../lib/segment";
import type { NoShowView } from "./noShowShare";
import { RateBars, type RateRow } from "./RateBars";

/**
 * A card of rate bars, one per group. With `segments` (the kind and each
 * row's value), every group can open in detail under the card.
 */
export function RateCard({
  title,
  rows,
  view,
  segments,
}: {
  title: string;
  rows: RateRow[];
  view: NoShowView;
  segments?: { kind: SegmentKind; values: string[] };
}) {
  const { t } = useLanguage();
  const bars = (headingId: string) => (
    <RateBars
      rows={rows}
      groupHeader={t("statsGroupHeader")}
      rateHeader={t(
        view === "share" ? "statsShareOfNoShows" : "statsNoShowRate",
      )}
      labelledBy={headingId}
      // A share is an exact count of who missed, not a shaky rate.
      dimSmallSamples={view === "rate"}
    />
  );

  if (!segments) return <ChartCard title={title}>{bars}</ChartCard>;
  return (
    <DrillCard
      title={title}
      kind={segments.kind}
      options={rows.map((row, i) => ({
        value: segments.values[i],
        label: row.label,
      }))}
    >
      {bars}
    </DrillCard>
  );
}
