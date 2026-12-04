import type { components } from "@/api/types";
import { useLanguage, type TranslationKey } from "@/lib/i18n";
import { useGroupLabels } from "../../lib/groupLabels";
import type { SegmentKind } from "../../lib/segment";
import { shareOf } from "../../lib/segmentFormat";
import { formatRate } from "../../lib/statsFormat";

type SegmentStats = components["schemas"]["SegmentStatsPublic"];
type Row = { key: string; label: string; count: number; overall: number };

/** A group with nobody of this group shows only if this share of everyone is in it. */
const MIN_SHOWN_SHARE = 0.05;

/** One split: its groups' shares in the group against everyone's. */
function Split({
  title,
  rows,
  "data-cy": dataCy,
}: {
  title: string;
  rows: Row[];
  "data-cy": string;
}) {
  const { t, lang } = useLanguage();
  const groupTotal = rows.reduce((n, r) => n + r.count, 0);
  const allTotal = rows.reduce((n, r) => n + r.overall, 0);
  // Groups nobody here is in and few people overall only make the list long.
  const shown = rows.filter(
    (r) =>
      r.count > 0 || (shareOf(r.overall, allTotal) ?? 0) >= MIN_SHOWN_SHARE,
  );

  return (
    <section
      data-cy={dataCy}
      className="space-y-2 rounded-lg p-3 ring-1 ring-foreground/10"
    >
      <h3 className="text-sm font-medium">{title}</h3>
      <ul className="space-y-2">
        {shown.map((row) => {
          const group = shareOf(row.count, groupTotal) ?? 0;
          const all = shareOf(row.overall, allTotal) ?? 0;
          return (
            <li
              key={row.key}
              data-cy={`${dataCy}-${row.key}`}
              className="space-y-1"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-xs">
                <span className="font-medium">{row.label}</span>
                <span className="text-muted-foreground tabular-nums">
                  {t("statsSegmentShareRow")
                    .replace("{0}", formatRate(group, lang))
                    .replace("{1}", formatRate(all, lang))}
                </span>
              </div>
              <div aria-hidden className="relative h-2 rounded-full bg-muted">
                <div
                  className="h-full origin-left animate-bar-grow rounded-full bg-chart-1 motion-reduce:animate-none"
                  style={{ width: `${group * 100}%` }}
                />
                <div
                  className="absolute -top-0.5 h-3 w-0.5 rounded-full bg-foreground/70"
                  style={{ left: `calc(${all * 100}% - 1px)` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** How the group splits by every trait other than the one it was picked by. */
export function SegmentSplits({ data }: { data: SegmentStats }) {
  const { t } = useLanguage();
  const labels = useGroupLabels();
  const splits: {
    kind: SegmentKind;
    title: TranslationKey;
    rows: Row[];
  }[] = [
    {
      kind: "GENDER",
      title: "statsSegmentByGender",
      rows: data.gender.map((r) => ({
        ...r,
        key: r.key ?? "unknown",
        label: labels.gender(r.key),
      })),
    },
    {
      kind: "AGE",
      title: "statsSegmentByAge",
      rows: data.age.map((r) => ({ ...r, label: labels.age(r.key) })),
    },
    {
      kind: "VISITS",
      title: "statsSegmentByVisits",
      rows: data.frequency.map((r) => ({ ...r, label: labels.visits(r.key) })),
    },
    {
      kind: "LEAD_TIME",
      title: "statsSegmentByLead",
      rows: data.lead_time.map((r) => ({
        ...r,
        label: labels.leadTime(r.key),
      })),
    },
    {
      kind: "ARRIVAL",
      title: "statsSegmentByArrival",
      rows: data.arrival.map((r) => ({ ...r, label: labels.arrival(r.key) })),
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {splits
        .filter(
          (s) => s.kind !== data.kind && s.rows.some((r) => r.overall > 0),
        )
        .map((s) => (
          <Split
            key={s.kind}
            title={t(s.title)}
            rows={s.rows}
            data-cy={`stats-segment-split-${s.kind}`}
          />
        ))}
    </div>
  );
}
