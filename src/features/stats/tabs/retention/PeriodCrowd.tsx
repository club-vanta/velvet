import type { components } from "@/api/types";
import { formatApiDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import { ChartTextTable } from "../../components/ChartTextTable";
import { Face } from "../../components/faces/Face";
import { FaceCardName } from "../../components/faces/FaceCard";
import { useFaceCard } from "../../components/faces/useFaceCard";
import { formatCount } from "../../lib/statsFormat";
import {
  BAND_BUCKETS,
  bandStyle,
  VISIT_BANDS,
  visitBand,
} from "../../lib/visitBands";
import { CompositionBar, CrowdLegend } from "./CrowdParts";
import { BAND_LABELS } from "./nightCrowd";

type Retention = components["schemas"]["RetentionStatsPublic"];
type CrowdGuest = components["schemas"]["CrowdGuestPublic"];

/** The faces ripple in one after another, but the last starts within this. */
const MAX_DELAY_MS = 700;

/** The card of one face of the period: who, how many times, the last one, and whether they still come. */
function CrowdFaceDetails({ guest }: { guest: CrowdGuest }) {
  const { t, lang } = useLanguage();
  return (
    <>
      <FaceCardName>{guest.displayname}</FaceCardName>
      <p data-cy="stats-face-card-times" className="text-muted-foreground">
        {guest.attended === 1
          ? t("statsCrowdCameOnce")
          : t("statsCrowdCameTimes").replace(
              "{0}",
              formatCount(guest.attended, lang),
            )}
      </p>
      <p className="text-muted-foreground">
        {t("statsCrowdLast").replace("{0}", formatApiDate(guest.last_attended))}
      </p>
      <p data-cy="stats-face-card-recent">
        {t(guest.recent ? "statsCrowdRecent" : "statsCrowdNotRecent")}
      </p>
    </>
  );
}

/**
 * Everyone who came in the period as a face, in rows by how many times they
 * came, vivid when they came to one of the last events and faded when they
 * have not. A row shows its most regular people; the rest of a row opens
 * with `onMore`, the band's detail. Screen readers get a table instead.
 */
export function PeriodCrowd({
  crowd,
  frequency,
  labelledBy,
  onMore,
}: {
  crowd: Retention["crowd"];
  frequency: Retention["frequency"];
  labelledBy: string;
  onMore: (bucket: (typeof BAND_BUCKETS)[keyof typeof BAND_BUCKETS]) => void;
}) {
  const { t, lang } = useLanguage();
  const { show, card, containerProps } = useFaceCard((guest: CrowdGuest) => (
    <CrowdFaceDetails guest={guest} />
  ));
  const totals = new Map(frequency.map((r) => [r.bucket, r.guests]));
  const rows = VISIT_BANDS.map((band) => ({
    band,
    total: totals.get(BAND_BUCKETS[band]) ?? 0,
    guests: crowd.filter((g) => visitBand(g.attended) === band),
  }));
  const step = Math.min(18, MAX_DELAY_MS / Math.max(1, crowd.length));
  const firstIndex = rows.map((_, i) =>
    rows.slice(0, i).reduce((n, r) => n + r.guests.length, 0),
  );

  return (
    <div className="space-y-4">
      <CrowdLegend
        hint={t("statsPeriodCrowdHint")}
        vivid={t("statsCrowdRecent")}
        faded={t("statsCrowdNotRecent")}
      />
      <CompositionBar
        bands={rows.map((r) => ({ band: r.band, count: r.total }))}
      />
      <div
        data-cy="stats-period-crowd"
        className="relative space-y-3"
        {...containerProps}
      >
        {rows.map(({ band, total, guests }, row) => (
          <div
            key={band}
            data-cy={`stats-period-crowd-${band}`}
            className="grid gap-2 sm:grid-cols-[10rem_1fr] sm:items-center sm:gap-3"
          >
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <span
                className="size-2 shrink-0 rounded-full bg-(--band)"
                style={bandStyle(band)}
              />
              <span
                data-cy="stats-crowd-count"
                className="text-sm font-semibold text-foreground tabular-nums"
              >
                {formatCount(total, lang)}
              </span>
              {t(BAND_LABELS[band])}
            </p>
            {total > 0 && (
              <div className="flex flex-wrap items-center gap-2.5">
                <span aria-hidden className="contents">
                  {guests.map((guest, i) => (
                    <Face
                      key={guest.guest_id}
                      person={guest}
                      band={band}
                      faded={!guest.recent}
                      delayMs={(firstIndex[row] + i) * step}
                      onShow={show}
                    />
                  ))}
                </span>
                {total > guests.length && (
                  <button
                    type="button"
                    data-cy={`stats-period-crowd-more-${band}`}
                    onClick={() => onMore(BAND_BUCKETS[band])}
                    className="rounded-full px-2 py-1 text-xs font-medium text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {t("statsCrowdMore").replace(
                      "{0}",
                      formatCount(total - guests.length, lang),
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
        {card}
      </div>
      <ChartTextTable
        labelledBy={labelledBy}
        headers={[
          t("statsSegmentPersonHeader"),
          t("statsSegmentCameHeader"),
          t("statsSegmentLastHeader"),
          t("statsCrowdRecentHeader"),
        ]}
        rows={crowd.map((g) => ({
          key: g.guest_id,
          cells: [
            g.displayname,
            formatCount(g.attended, lang),
            formatApiDate(g.last_attended),
            t(g.recent ? "statsCrowdRecent" : "statsCrowdNotRecent"),
          ],
        }))}
      />
    </div>
  );
}
