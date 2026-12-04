import { useLanguage } from "@/lib/i18n";
import type { SegmentKind } from "../../lib/segment";
import { cn } from "@/lib/utils";

export type SegmentOption = { value: string; label: string };

/**
 * The groups of a chart as toggle buttons: the way in for keyboards, screen
 * readers and thin bars on a phone. The pressed one is open in detail.
 */
export function SegmentPicker({
  options,
  selected,
  onToggle,
  controls,
  kind,
  barsToggle,
}: {
  options: SegmentOption[];
  selected: string | null;
  onToggle: (value: string) => void;
  /** The id of the detail panel the buttons open. */
  controls: string;
  /** What the groups share; it names each button for tests. */
  kind: SegmentKind;
  /** Whether the chart's bars open a group too, which the hint then offers. */
  barsToggle: boolean;
}) {
  const { t } = useLanguage();
  if (options.length === 0) return null;
  return (
    <div
      role="group"
      aria-label={t("statsSegmentPick")}
      data-cy="stats-segment-picker"
      className="space-y-1.5 border-t pt-2 sm:pt-3"
    >
      <p className="text-xs text-muted-foreground">
        {t(barsToggle ? "statsSegmentPickHint" : "statsSegmentPickHintGroups")}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {options.map(({ value, label }) => {
          const pressed = value === selected;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={pressed}
              aria-controls={pressed ? controls : undefined}
              data-cy={`stats-segment-option-${kind}-${value}`}
              onClick={() => onToggle(value)}
              className={cn(
                "min-h-8 rounded-full px-3 text-xs font-medium ring-1 ring-foreground/15 transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50",
                pressed &&
                  "bg-chart-1/15 text-foreground ring-chart-1 hover:bg-chart-1/20",
              )}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
