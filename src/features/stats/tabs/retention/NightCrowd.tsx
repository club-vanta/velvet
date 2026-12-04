import type { components } from "@/api/types";
import { useLanguage } from "@/lib/i18n";
import { ChartTextTable } from "../../components/ChartTextTable";
import { Face } from "../../components/faces/Face";
import { useFaceCard } from "../../components/faces/useFaceCard";
import { bandStyle, visitBand } from "../../lib/visitBands";
import { CompositionBar, CrowdLegend } from "./CrowdParts";
import {
  BAND_LABELS,
  formatGap,
  groupByVisits,
  visitLabel,
} from "./nightCrowd";
import { NightFaceDetails } from "./NightFaceDetails";
import { formatCount, NO_VALUE } from "../../lib/statsFormat";

type NightGuest = components["schemas"]["NightGuestPublic"];

/** The faces ripple in one after another, but the last starts within this. */
const MAX_DELAY_MS = 700;

/**
 * Everyone who came that night as a face, in rows by how many times they had
 * come, vivid when they came back later and faded when they have not. The
 * faces are a picture for pointer users; screen readers get each person as a
 * table row instead.
 */
export function NightCrowd({
  guests,
  labelledBy,
}: {
  guests: NightGuest[];
  labelledBy: string;
}) {
  const { t, lang } = useLanguage();
  const { show, card, containerProps } = useFaceCard((guest: NightGuest) => (
    <NightFaceDetails guest={guest} showBack />
  ));
  const groups = groupByVisits(guests);
  const step = Math.min(18, MAX_DELAY_MS / Math.max(1, guests.length));
  // Where each row starts in the ripple, so it runs top to bottom.
  const firstIndex = groups.map((_, i) =>
    groups.slice(0, i).reduce((n, g) => n + g.guests.length, 0),
  );

  return (
    <div className="space-y-4">
      <CrowdLegend
        hint={t("statsNightCrowdHint")}
        vivid={t("statsCameBackLater")}
        faded={t("statsNotBackYet")}
      />
      <div aria-hidden className="space-y-4">
        <CompositionBar
          bands={groups.map((g) => ({ band: g.band, count: g.guests.length }))}
        />
        <div
          data-cy="stats-crowd"
          className="relative space-y-3"
          {...containerProps}
        >
          {groups.map(({ band, guests: members }, row) => (
            <div
              key={band}
              data-cy={`stats-crowd-band-${band}`}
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
                  {formatCount(members.length, lang)}
                </span>
                {t(BAND_LABELS[band])}
              </p>
              {members.length > 0 && (
                <div className="flex flex-wrap gap-2.5">
                  {members.map((guest, i) => (
                    <Face
                      key={guest.guest_id}
                      person={guest}
                      band={visitBand(guest.visit)}
                      faded={!guest.came_back}
                      delayMs={(firstIndex[row] + i) * step}
                      onShow={show}
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
          {card}
        </div>
      </div>
      <ChartTextTable
        labelledBy={labelledBy}
        headers={[
          t("statsPersonHeader"),
          t("statsVisitHeader"),
          t("statsSincePrevious"),
          t("statsCameBackHeader"),
        ]}
        rows={groups.flatMap(({ guests: members }) =>
          members.map((g) => ({
            key: g.guest_id,
            cells: [
              g.displayname,
              visitLabel(g.visit, t, lang),
              g.days_since_previous === null
                ? NO_VALUE
                : formatGap(g.days_since_previous, t),
              t(g.came_back ? "statsCameBackLater" : "statsNotBackYet"),
            ],
          })),
        )}
      />
    </div>
  );
}
