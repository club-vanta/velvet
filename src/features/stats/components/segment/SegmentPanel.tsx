import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatsNote } from "@/components/StatsNote";
import { useLanguage } from "@/lib/i18n";
import { useSegmentStats } from "../../api/useSegmentStats";
import { useStatsScope } from "../../hooks/useStatsScope";
import type { Segment } from "../../lib/segment";
import { StatsErrorState } from "../StatsErrorState";
import { SegmentHeadlines } from "./SegmentHeadlines";
import { SegmentPeople } from "./SegmentPeople";
import { SegmentSplits } from "./SegmentSplits";
import { SegmentTrend } from "./SegmentTrend";

/**
 * Everything about one group of people, under the chart it was opened from:
 * headline numbers against everyone, how the group splits, how it moved event
 * by event, and who is in it. It scrolls into view when a group opens, and
 * takes a whole row when its card sits in a grid.
 */
export function SegmentPanel({
  id,
  segment,
  label,
  onClose,
}: {
  id: string;
  segment: Segment;
  label: string;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const { orgId, query } = useStatsScope();
  const statsQ = useSegmentStats(orgId, query, segment);
  const headingId = useId();
  const panel = useRef<HTMLElement>(null);
  const { kind, value } = segment;

  useEffect(() => {
    panel.current?.scrollIntoView({ block: "nearest" });
  }, [kind, value]);

  return (
    <section
      ref={panel}
      id={id}
      aria-labelledby={headingId}
      data-cy="stats-segment-panel"
      className="col-span-full animate-in space-y-4 rounded-xl bg-card p-3 ring-2 ring-chart-1/40 duration-300 fade-in slide-in-from-top-2 motion-reduce:animate-none sm:p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 id={headingId} className="text-base font-semibold">
          {t("statsSegmentTitle").replace("{0}", label)}
        </h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("statsSegmentClose")}
          data-cy="stats-segment-close"
          onClick={onClose}
        >
          <X aria-hidden />
        </Button>
      </div>
      {statsQ.isPending ? (
        <div data-cy="stats-segment-skeleton" className="space-y-3">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      ) : statsQ.isError || !statsQ.data ? (
        <StatsErrorState onRetry={() => statsQ.refetch()} />
      ) : statsQ.data.guests_total === 0 ? (
        <p
          data-cy="stats-segment-empty"
          className="text-sm text-muted-foreground"
        >
          {t("statsSegmentEmpty")}
        </p>
      ) : (
        <>
          {(kind === "LEAD_TIME" || kind === "ARRIVAL") && (
            <StatsNote>{t("statsSegmentNoteRsvp")}</StatsNote>
          )}
          {kind === "VISITS" && (
            <StatsNote>{t("statsSegmentNoteVisits")}</StatsNote>
          )}
          <SegmentHeadlines data={statsQ.data} />
          <SegmentSplits data={statsQ.data} />
          <SegmentTrend meetups={statsQ.data.meetups} />
          <SegmentPeople
            guests={statsQ.data.guests}
            total={statsQ.data.guests_total}
          />
        </>
      )}
    </section>
  );
}
